import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Info, Search } from 'lucide-react';
import { CrisisMap } from './components/CrisisMap';
import { EditIncidentModal } from './components/EditIncidentModal';
import { Header, type ActiveTab } from './components/Header';
import { IncidentCard } from './components/IncidentCard';
import { IntakeComposer } from './components/IntakeComposer';
import { SimulateNightPanel } from './components/SimulateNightPanel';
import { TrustPanel } from './components/TrustPanel';
import { TRANSLATIONS } from './i18n/translations';
import { SIMULATE_NIGHT_MESSAGES } from './shared/datasets';
import { compareIncidentsForQueue } from './shared/guardrails';
import type {
  BenchmarkSummary,
  BulkTriageApiResponse,
  Incident,
  TriageApiResponse,
  UiLocale,
  UrgencyLevel,
  VerificationStatus,
} from './shared/types';

type StatusFilter = 'all' | 'needs_verification' | 'verified' | 'rejected';
type UrgencyFilter = 'all' | UrgencyLevel;

export default function App() {
  const [locale, setLocale] = useState<UiLocale>('en');
  const [activeTab, setActiveTab] = useState<ActiveTab>('queue');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiBanner, setApiBanner] = useState<{ type: 'info' | 'warning' | 'error'; message: string } | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Edit modal & Map selection
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [selectedMapIncidentId, setSelectedMapIncidentId] = useState<string | null>(null);

  // Benchmark state
  const [benchmark, setBenchmark] = useState<BenchmarkSummary | null>(null);
  const [isRunningBenchmark, setIsRunningBenchmark] = useState(false);

  // Simulate Night replay state
  const [replayIndex, setReplayIndex] = useState(0);
  const [isReplayPlaying, setIsReplayPlaying] = useState(false);
  const [isReplayStepping, setIsReplayStepping] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2 | 4>(1);
  const [lastReplaySummary, setLastReplaySummary] = useState<string | null>(null);

  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const t = TRANSLATIONS[locale];

  const fetchIncidents = useCallback(async () => {
    setIsLoadingQueue(true);
    try {
      const res = await fetch('/api/incidents');
      if (!res.ok) throw new Error('Failed to load incidents');
      const data = (await res.json()) as { incidents: Incident[] };
      setIncidents(data.incidents);
    } catch (err) {
      setApiBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to reach triage server',
      });
    } finally {
      setIsLoadingQueue(false);
    }
  }, []);

  const fetchBenchmark = useCallback(async () => {
    try {
      const res = await fetch('/api/benchmark');
      if (res.ok) {
        const data = (await res.json()) as BenchmarkSummary;
        setBenchmark(data);
      }
    } catch {
      // Non-blocking on initial load
    }
  }, []);

  useEffect(() => {
    void fetchIncidents();
    void fetchBenchmark();
  }, [fetchIncidents, fetchBenchmark]);

  const upsertIncident = useCallback((updated: Incident) => {
    setIncidents((prev) => {
      const exists = prev.some((i) => i.id === updated.id);
      const next = exists ? prev.map((i) => (i.id === updated.id ? updated : i)) : [updated, ...prev];
      return [...next].sort(compareIncidentsForQueue);
    });
  }, []);

  const handleSubmitSingle = async (message: string, sourceChannel: Incident['sourceChannel']) => {
    setIsSubmitting(true);
    setApiBanner(null);
    try {
      const res = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, sourceChannel }),
      });
      const data = (await res.json()) as TriageApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? 'Triage request failed');
      }
      upsertIncident(data.incident);
      if (data.apiWarning) {
        setApiBanner({ type: 'warning', message: data.apiWarning });
      } else if (data.mergedIntoExistingId) {
        setApiBanner({
          type: 'info',
          message: `Deduper merged corroborating report into ${data.mergedIntoExistingId} (verified location match).`,
        });
      } else {
        setApiBanner({
          type: 'info',
          message: `Triaged ${data.incident.id} (${data.incident.urgency}) via ${
            data.pipelineMode === 'gemini' ? 'Gemini 5-agent pipeline' : 'deterministic safety fallback'
          }.`,
        });
      }
    } catch (err) {
      setApiBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to triage message',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitBulk = async (messages: string[]) => {
    setIsSubmitting(true);
    setApiBanner(null);
    try {
      const res = await fetch('/api/triage/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, sourceChannel: 'Bulk Import' }),
      });
      const data = (await res.json()) as BulkTriageApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? 'Bulk triage failed');
      }
      await fetchIncidents();
      if (data.apiWarning) {
        setApiBanner({
          type: 'warning',
          message: `Processed ${data.totalProcessed} messages (${data.mergedCount} merged, ${data.flaggedCount} flagged). ${data.apiWarning}`,
        });
      } else {
        setApiBanner({
          type: 'info',
          message: `Batch complete: ${data.totalProcessed} messages triaged, ${data.mergedCount} duplicate(s) merged, ${data.flaggedCount} flagged for human verification.`,
        });
      }
    } catch (err) {
      setApiBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to triage batch',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePatchIncident = async (
    id: string,
    payload: {
      location?: string | null;
      peopleCount?: number | null;
      injuries?: string | null;
      urgency?: UrgencyLevel;
      resourcesNeeded?: string[];
      operatorNotes?: string;
      verificationStatus?: VerificationStatus;
    }
  ) => {
    const res = await fetch(`/api/incidents/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { incident?: Incident; error?: string };
    if (!res.ok || !data.incident) {
      setApiBanner({ type: 'error', message: data.error ?? 'Failed to update incident' });
      return;
    }
    upsertIncident(data.incident);
  };

  const handleConfirm = async (id: string) => {
    await handlePatchIncident(id, { verificationStatus: 'verified' });
    setApiBanner({ type: 'info', message: `Operator confirmed incident ${id}.` });
  };

  const handleReject = async (id: string) => {
    await handlePatchIncident(id, { verificationStatus: 'rejected' });
    setApiBanner({ type: 'info', message: `Operator rejected incident ${id}; excluded from map and active dispatch.` });
  };

  const handleStepReplay = useCallback(async () => {
    if (isReplayStepping || replayIndex >= SIMULATE_NIGHT_MESSAGES.length) {
      setIsReplayPlaying(false);
      return;
    }
    const nextMsg = SIMULATE_NIGHT_MESSAGES[replayIndex];
    setIsReplayStepping(true);
    try {
      const res = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: nextMsg.rawText,
          sourceChannel: 'Night Replay',
        }),
      });
      const data = (await res.json()) as TriageApiResponse;
      if (res.ok && data.incident) {
        upsertIncident(data.incident);
        setLastReplaySummary(
          data.mergedIntoExistingId
            ? `${nextMsg.simTime}: Merged into ${data.mergedIntoExistingId} (${data.incident.location ?? 'verified'})`
            : `${nextMsg.simTime}: Created ${data.incident.id} — ${data.incident.urgency} (${
                data.incident.verificationStatus === 'needs_verification' ? 'Needs verification' : 'Verified'
              })`
        );
        setReplayIndex((idx) => idx + 1);
      }
    } catch {
      setIsReplayPlaying(false);
    } finally {
      setIsReplayStepping(false);
    }
  }, [isReplayStepping, replayIndex, upsertIncident]);

  useEffect(() => {
    if (!isReplayPlaying) return;
    if (replayIndex >= SIMULATE_NIGHT_MESSAGES.length) {
      setIsReplayPlaying(false);
      return;
    }
    const intervalMs = replaySpeed === 4 ? 900 : replaySpeed === 2 ? 1800 : 3200;
    const timer = window.setTimeout(() => {
      void handleStepReplay();
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isReplayPlaying, replayIndex, replaySpeed, handleStepReplay]);

  const handleResetReplay = async () => {
    setIsReplayPlaying(false);
    setReplayIndex(0);
    setLastReplaySummary('Demo queue reset to initial baseline.');
    const res = await fetch('/api/incidents/reset', { method: 'POST' });
    if (res.ok) {
      const data = (await res.json()) as { incidents: Incident[] };
      setIncidents(data.incidents);
    }
  };

  const handleRunBenchmark = async (mode: 'fallback' | 'gemini') => {
    setIsRunningBenchmark(true);
    try {
      const res = await fetch('/api/benchmark/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      if (res.ok) {
        const data = (await res.json()) as BenchmarkSummary;
        setBenchmark(data);
      }
    } finally {
      setIsRunningBenchmark(false);
    }
  };

  // Derived KPI counts
  const stats = useMemo(() => {
    const active = incidents.filter((i) => i.verificationStatus !== 'rejected');
    const critical = active.filter((i) => i.urgency === 'Critical').length;
    const needsReview = active.filter((i) => i.verificationStatus === 'needs_verification').length;
    const verifiedMapped = active.filter(
      (i) => i.verificationStatus === 'verified' && i.coordinates !== null
    ).length;
    return {
      active: active.length,
      critical,
      needsReview,
      verifiedMapped,
    };
  }, [incidents]);

  // Filtered queue
  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (statusFilter !== 'all' && inc.verificationStatus !== statusFilter) return false;
      if (urgencyFilter !== 'all' && inc.urgency !== urgencyFilter) return false;
      if (q) {
        const haystack = [
          inc.id,
          inc.incidentType,
          inc.location ?? '',
          inc.maskedMessage,
          inc.reason,
          inc.language,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [incidents, statusFilter, urgencyFilter, searchQuery]);

  const handleFocusNewReport = () => {
    setActiveTab('queue');
    window.setTimeout(() => {
      composerTextareaRef.current?.focus();
      composerTextareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F4F6] text-[#1A1A1A]">
      {/* Ushahidi 3-zone dark charcoal header */}
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewReport={handleFocusNewReport}
        t={t}
      />

      {/* Visible Decision-Support Prototype Notice (non-sticky, high contrast) */}
      <div
        role="note"
        aria-label="Emergency disclaimer"
        className="bg-[#FFFBEB] border-b border-[#E3AC24] text-[#1A1A1A]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-2.5 flex items-start gap-2.5 text-xs leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-[#8A6500] shrink-0 mt-0.5" />
          <p>
            <strong className="font-black">{t.disclaimerTitle}</strong> {t.disclaimerBody}
          </p>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Hero Command Title Strip + Multilingual UI Selector */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-4xl">
            <h1 className="text-2xl sm:text-3xl font-black text-[#21252A] tracking-tight text-balance">
              {t.heroTitle}
            </h1>
            <p className="text-sm text-[#525860] mt-1 leading-relaxed text-pretty">{t.heroSubtitle}</p>
          </div>

          {/* Multilingual UI Toggle: English / हिन्दी / বাংলা */}
          <div
            role="group"
            aria-label="Interface language"
            className="flex items-center gap-1 p-1 bg-white border border-[#D8DCE2] rounded shrink-0"
          >
            {(
              [
                { code: 'en', label: 'English' },
                { code: 'hi', label: 'हिन्दी' },
                { code: 'bn', label: 'বাংলা' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                aria-pressed={locale === opt.code}
                onClick={() => setLocale(opt.code)}
                className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  locale === opt.code
                    ? 'bg-[#21252A] text-[#FFC334]'
                    : 'text-[#40444A] hover:bg-[#F3F4F6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* 4-Column Tabular KPI Strip (Ushahidi crisp flat surfaces) */}
        <section aria-label="Control room summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#D8DCE2] rounded-md px-5 py-4">
            <div className="text-xs font-bold text-[#525860]">{t.kpiActive}</div>
            <div className="text-3xl font-black font-mono tabular-nums text-[#21252A] mt-1">
              {stats.active}
            </div>
          </div>

          <div className="bg-white border border-[#D8DCE2] rounded-md px-5 py-4">
            <div className="text-xs font-bold text-[#DE0000]">{t.kpiCritical}</div>
            <div className="text-3xl font-black font-mono tabular-nums text-[#DE0000] mt-1">
              {stats.critical}
            </div>
          </div>

          <div className="bg-white border border-[#D8DCE2] rounded-md px-5 py-4">
            <div className="text-xs font-bold text-[#8A6500]">{t.kpiNeedsReview}</div>
            <div className="text-3xl font-black font-mono tabular-nums text-[#8A6500] mt-1">
              {stats.needsReview}
            </div>
          </div>

          <div className="bg-white border border-[#D8DCE2] rounded-md px-5 py-4">
            <div className="text-xs font-bold text-[#166534]">{t.kpiVerifiedMap}</div>
            <div className="text-3xl font-black font-mono tabular-nums text-[#166534] mt-1">
              {stats.verifiedMapped}
            </div>
          </div>
        </section>

        {/* Live API / Fallback / Action Status Banner */}
        {apiBanner && (
          <div
            role="status"
            className={`rounded-md border px-4 py-3 text-xs font-semibold flex items-start justify-between gap-3 ${
              apiBanner.type === 'error'
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : apiBanner.type === 'warning'
                ? 'bg-[#FFFBEB] border-[#FCD34D] text-[#8A6500]'
                : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]'
            }`}
          >
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{apiBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setApiBanner(null)}
              className="font-bold underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* VIEW 1: ACTION QUEUE */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            <IntakeComposer
              t={t}
              isSubmitting={isSubmitting}
              onSubmitSingle={handleSubmitSingle}
              onSubmitBulk={handleSubmitBulk}
              textareaRef={composerTextareaRef}
            />

            {/* Queue Filter & Search Toolbar */}
            <section aria-label="Filter priority queue" className="bg-white border border-[#D8DCE2] rounded-md p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Verification Status Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F4F6] border border-[#D8DCE2] rounded">
                  {(
                    [
                      { id: 'all', label: t.filterAll },
                      { id: 'needs_verification', label: `${t.filterNeedsVerification} (${stats.needsReview})` },
                      { id: 'verified', label: t.filterVerified },
                      { id: 'rejected', label: t.filterRejected },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStatusFilter(item.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === item.id
                          ? 'bg-[#21252A] text-white'
                          : 'text-[#40444A] hover:text-[#1A1A1A]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Urgency Filter + Search */}
                <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
                  <label htmlFor="urgency-filter" className="sr-only">
                    Filter by urgency
                  </label>
                  <select
                    id="urgency-filter"
                    value={urgencyFilter}
                    onChange={(e) => setUrgencyFilter(e.target.value as UrgencyFilter)}
                    className="text-xs font-bold bg-[#FAFAFA] border border-[#C7CAD1] rounded px-3 py-2 text-[#1A1A1A] focus:outline-2 focus:outline-[#FFC334]"
                  >
                    <option value="all">{t.urgencyAll}</option>
                    <option value="Critical">{t.urgencyCritical}</option>
                    <option value="High">{t.urgencyHigh}</option>
                    <option value="Medium">{t.urgencyMedium}</option>
                    <option value="Low">{t.urgencyLow}</option>
                  </select>

                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-[#60646B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <label htmlFor="queue-search" className="sr-only">
                      Search incidents
                    </label>
                    <input
                      id="queue-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAFAFA] border border-[#C7CAD1] rounded text-[#1A1A1A] placeholder:text-[#6B7280] focus:bg-white focus:border-[#21252A] focus:outline-2 focus:outline-[#FFC334]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Ranked Incident Cards */}
            <section aria-label="Ranked emergency action queue" className="space-y-4">
              {isLoadingQueue ? (
                <div className="bg-white border border-[#D8DCE2] rounded-md p-8 text-center text-sm text-[#525860]">
                  Loading ranked action queue...
                </div>
              ) : filteredIncidents.length === 0 ? (
                <div className="bg-white border border-[#D8DCE2] rounded-md p-8 text-center">
                  <p className="text-sm font-bold text-[#21252A]">No incidents match the current filter.</p>
                  <p className="text-xs text-[#525860] mt-1">
                    Reset filters or ingest a new citizen message above.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setUrgencyFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-3 px-4 py-2 text-xs font-bold bg-[#21252A] text-white rounded hover:bg-[#373E46] cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                filteredIncidents.map((incident) => (
                  <IncidentCard
                    key={incident.id}
                    incident={incident}
                    t={t}
                    onConfirm={handleConfirm}
                    onEdit={setEditingIncident}
                    onReject={handleReject}
                    onViewOnMap={(id) => {
                      setSelectedMapIncidentId(id);
                      setActiveTab('map');
                    }}
                  />
                ))
              )}
            </section>
          </div>
        )}

        {/* VIEW 2: VERIFIED CRISIS MAP */}
        {activeTab === 'map' && (
          <CrisisMap
            incidents={incidents}
            selectedIncidentId={selectedMapIncidentId}
            onSelectIncident={setSelectedMapIncidentId}
            onEditIncident={setEditingIncident}
            t={t}
          />
        )}

        {/* VIEW 3: TRUST & AUDIT BENCHMARK */}
        {activeTab === 'trust' && (
          <TrustPanel
            t={t}
            benchmark={benchmark}
            isLoading={isRunningBenchmark}
            onRunBenchmark={handleRunBenchmark}
          />
        )}

        {/* VIEW 4: SIMULATE NIGHT REPLAY */}
        {activeTab === 'replay' && (
          <div className="space-y-6">
            <SimulateNightPanel
              t={t}
              currentIndex={replayIndex}
              isPlaying={isReplayPlaying}
              isProcessingStep={isReplayStepping}
              speed={replaySpeed}
              lastEventSummary={lastReplaySummary}
              onTogglePlay={() => setIsReplayPlaying((v) => !v)}
              onStepNext={handleStepReplay}
              onChangeSpeed={setReplaySpeed}
              onResetReplay={handleResetReplay}
            />

            {/* Show latest top 3 live queue items right below replay feed */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#21252A]">
                  Live Priority Queue Preview (Top 3 Active)
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('queue')}
                  className="text-xs font-bold text-[#2274B4] hover:underline cursor-pointer"
                >
                  Open Full Action Queue ({incidents.length})
                </button>
              </div>
              {incidents.slice(0, 3).map((incident) => (
                <IncidentCard
                  key={incident.id}
                  incident={incident}
                  t={t}
                  onConfirm={handleConfirm}
                  onEdit={setEditingIncident}
                  onReject={handleReject}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Ushahidi Charcoal Footer */}
      <footer className="bg-[#21252A] text-[#C7CAD1] border-t border-[#373E46] mt-10">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            <span className="font-black text-white">CrisisSense</span>
            <span className="mx-2 text-[#60646B]">·</span>
            <span>Decision-Support Emergency Triage Prototype — Not a live emergency dispatch service (dial 112 in India).</span>
          </div>
          <div className="flex items-center gap-4 text-[#C7CAD1]">
            <span>Zero-Hallucination Audit Gate</span>
            <span aria-hidden="true">·</span>
            <span>Server-Side Gemini Pipeline</span>
            <span aria-hidden="true">·</span>
            <span>Human-in-the-Loop Verification</span>
          </div>
        </div>
      </footer>

      {/* Human Verification & Edit Modal */}
      <EditIncidentModal
        incident={editingIncident}
        onClose={() => setEditingIncident(null)}
        onSave={handlePatchIncident}
      />
    </div>
  );
}
