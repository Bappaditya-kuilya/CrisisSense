import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { SEED_INCIDENTS } from './src/shared/datasets';
import { lookupCoordinatesForLabel } from './src/shared/gazetteer';
import { compareIncidentsForQueue, sanitizeRawInput, urgencyRank } from './src/shared/guardrails';
import type { BenchmarkSummary, Incident } from './src/shared/types';
import { runBenchmarkEvaluation, runMultiAgentTriage } from './src/server/pipeline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SingleTriageRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(1500, 'Message is too long'),
  sourceChannel: z.enum(['SMS', 'WhatsApp', 'Voice', 'Bulk Import', 'Night Replay', 'Manual']).default('Manual'),
});

const BulkTriageRequestSchema = z.object({
  messages: z.array(z.string().trim().min(1).max(1500)).min(1, 'Provide at least one message').max(25, 'Maximum 25 messages per batch'),
  sourceChannel: z.enum(['SMS', 'WhatsApp', 'Voice', 'Bulk Import', 'Night Replay', 'Manual']).default('Bulk Import'),
});

const IncidentPatchSchema = z.object({
  verificationStatus: z.enum(['verified', 'needs_verification', 'rejected']).optional(),
  location: z.string().max(160).nullable().optional(),
  peopleCount: z.number().int().min(0).max(10000).nullable().optional(),
  injuries: z.string().max(300).nullable().optional(),
  urgency: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  resourcesNeeded: z.array(z.string().max(120)).max(10).optional(),
  operatorNotes: z.string().max(600).optional(),
});

function cloneSeedIncidents(): Incident[] {
  return SEED_INCIDENTS.map((item) => structuredClone(item)).sort(compareIncidentsForQueue);
}

let incidentStore: Incident[] = cloneSeedIncidents();
let cachedBenchmark: BenchmarkSummary | null = null;

function applyTriageResultToStore(result: Awaited<ReturnType<typeof runMultiAgentTriage>>): Incident {
  if (result.mergedIntoExistingId) {
    const existing = incidentStore.find((inc) => inc.id === result.mergedIntoExistingId);
    if (existing) {
      existing.mergedReports.push({
        id: result.incident.id,
        maskedMessage: result.incident.maskedMessage,
        receivedAt: result.incident.createdAt,
        language: result.incident.language,
        locationEvidence: result.incident.locationEvidence ?? existing.locationEvidence ?? 'verified',
      });
      // Escalate urgency/headcount conservatively if corroborating report reports higher severity
      if (urgencyRank(result.incident.urgency) > urgencyRank(existing.urgency)) {
        existing.urgency = result.incident.urgency;
        existing.priorityScore = Math.max(existing.priorityScore, result.incident.priorityScore);
      }
      if (
        result.incident.peopleCount !== null &&
        (existing.peopleCount === null || result.incident.peopleCount > existing.peopleCount)
      ) {
        existing.peopleCount = result.incident.peopleCount;
      }
      if (result.incident.injuries && !existing.injuries) {
        existing.injuries = result.incident.injuries;
      }
      existing.resourcesNeeded = Array.from(new Set([...existing.resourcesNeeded, ...result.incident.resourcesNeeded]));
      existing.updatedAt = new Date().toISOString();
      incidentStore.sort(compareIncidentsForQueue);
      return existing;
    }
  }

  incidentStore = [result.incident, ...incidentStore].sort(compareIncidentsForQueue);
  return result.incident;
}

async function createServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Basic security headers compatible with iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({
      status: 'ok',
      geminiConfigured: hasKey,
      incidentCount: incidentStore.length,
    });
  });

  app.get('/api/incidents', (_req, res) => {
    res.json({
      incidents: [...incidentStore].sort(compareIncidentsForQueue),
    });
  });

  app.post('/api/triage', async (req, res) => {
    const parsed = SingleTriageRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid request payload',
      });
      return;
    }

    try {
      const result = await runMultiAgentTriage({
        rawMessage: parsed.data.message,
        sourceChannel: parsed.data.sourceChannel,
        existingIncidents: incidentStore,
      });
      const storedIncident = applyTriageResultToStore(result);
      res.status(201).json({
        incident: storedIncident,
        mergedIntoExistingId: result.mergedIntoExistingId,
        pipelineMode: result.pipelineMode,
        apiWarning: result.apiWarning,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected triage error';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/triage/bulk', async (req, res) => {
    const parsed = BulkTriageRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid bulk payload',
      });
      return;
    }

    try {
      const results = [];
      let mergedCount = 0;
      let flaggedCount = 0;
      let lastMode: 'gemini' | 'fallback' = 'gemini';
      let lastWarning: string | undefined;

      for (const rawMsg of parsed.data.messages) {
        const result = await runMultiAgentTriage({
          rawMessage: rawMsg,
          sourceChannel: parsed.data.sourceChannel,
          existingIncidents: incidentStore,
        });
        const storedIncident = applyTriageResultToStore(result);
        if (result.mergedIntoExistingId) mergedCount += 1;
        if (storedIncident.verificationStatus === 'needs_verification') flaggedCount += 1;
        lastMode = result.pipelineMode;
        if (result.apiWarning) lastWarning = result.apiWarning;
        results.push({
          incident: storedIncident,
          mergedIntoExistingId: result.mergedIntoExistingId,
          pipelineMode: result.pipelineMode,
          apiWarning: result.apiWarning,
        });
      }

      res.status(201).json({
        results,
        totalProcessed: results.length,
        mergedCount,
        flaggedCount,
        pipelineMode: lastMode,
        apiWarning: lastWarning,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected bulk triage error';
      res.status(500).json({ error: msg });
    }
  });

  app.patch('/api/incidents/:id', (req, res) => {
    const id = req.params.id;
    const existing = incidentStore.find((inc) => inc.id === id);
    if (!existing) {
      res.status(404).json({ error: `Incident ${id} not found` });
      return;
    }

    const parsed = IncidentPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid update payload' });
      return;
    }

    const updates = parsed.data;
    if (updates.location !== undefined) {
      const cleaned = updates.location ? sanitizeRawInput(updates.location) : null;
      existing.location = cleaned && cleaned.length > 0 ? cleaned : null;
      existing.locationEvidence = existing.location ? 'operator_verified' : null;
      existing.coordinates = lookupCoordinatesForLabel(existing.location);
    }
    if (updates.peopleCount !== undefined) {
      existing.peopleCount = updates.peopleCount;
    }
    if (updates.injuries !== undefined) {
      existing.injuries = updates.injuries ? sanitizeRawInput(updates.injuries) : null;
    }
    if (updates.urgency !== undefined) {
      existing.urgency = updates.urgency;
    }
    if (updates.resourcesNeeded !== undefined) {
      existing.resourcesNeeded = updates.resourcesNeeded.map((r) => sanitizeRawInput(r)).filter(Boolean);
    }
    if (updates.operatorNotes !== undefined) {
      existing.operatorNotes = sanitizeRawInput(updates.operatorNotes);
    }
    if (updates.verificationStatus !== undefined) {
      existing.verificationStatus = updates.verificationStatus;
      if (updates.verificationStatus === 'verified') {
        existing.verificationFlags = existing.location
          ? []
          : ['Operator confirmed report; location still absent (withheld from map)'];
        existing.confidence = Math.max(existing.confidence, 0.92);
      } else if (updates.verificationStatus === 'rejected') {
        existing.verificationFlags = ['Rejected by control-room operator'];
      }
    }

    existing.updatedAt = new Date().toISOString();
    incidentStore.sort(compareIncidentsForQueue);
    res.json({ incident: existing });
  });

  app.post('/api/incidents/reset', (_req, res) => {
    incidentStore = cloneSeedIncidents();
    res.json({ incidents: incidentStore });
  });

  app.get('/api/benchmark', async (_req, res) => {
    if (!cachedBenchmark) {
      cachedBenchmark = await runBenchmarkEvaluation(false);
    }
    res.json(cachedBenchmark);
  });

  app.post('/api/benchmark/run', async (req, res) => {
    const live = req.body?.mode === 'gemini';
    try {
      cachedBenchmark = await runBenchmarkEvaluation(live);
      res.json(cachedBenchmark);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Benchmark evaluation failed';
      res.status(500).json({ error: msg });
    }
  });

  // Mount Vite dev middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CrisisSense Command Center listening on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start CrisisSense server:', err);
  process.exit(1);
});
