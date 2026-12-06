# CrisisSense — AI Emergency Triage Command Center

> **Decision-Support Prototype Notice:** CrisisSense is an AI decision-support prototype and **not** an official emergency dispatch service. In any real emergency, dial **112** (India) or your local emergency response number immediately. All team and resource suggestions are advisory only and require human operator confirmation.

CrisisSense transforms noisy, multilingual disaster messages—written in **Hindi (Devanagari & Hinglish)**, **Bengali (Romanized & Bengali script)**, and **English**, often mixed in a single sentence with typos, emojis, missing locations, duplicates, pranks, and adversarial inputs—into a **ranked, explainable, human-verifiable action queue** inspired by the visual clarity and humanitarian craft of [Ushahidi](https://www.ushahidi.com).

---

## Architecture Overview

```
Raw Citizen Message (SMS / WhatsApp / Voice / Bulk Import / Night Replay)
        │
        ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Ingress Security Layer (src/shared/guardrails.ts)                   │
│  • HTML/XSS Sanitization      • PII Masking (Phone/Aadhaar/Email/UPI)│
│  • Prompt Injection Detection • Untrusted XML Envelope Isolation     │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Server-Side 5-Agent Gemini Pipeline (src/server/pipeline.ts)        │
│                                                                      │
│  1. Extractor   (extractor-v2.1)   -> Schema-validated JSON extract  │
│  2. Prioritizer (prioritizer-v2.0) -> Urgency tier + explainable why │
│  3. Deduper     (deduper-v1.8)     -> Merge ONLY with location proof │
│  4. Planner     (planner-v1.9)     -> Advisory team suggestions only │
│  5. Auditor     (auditor-v2.2)     -> Zero-hallucination gate + flags│
│                                                                      │
│  Graceful Degradation: Exponential backoff retry -> deterministic    │
│  multilingual safety fallback (always flagged for human review).     │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Control Room UI (React + Tailwind CSS + Leaflet OpenStreetMap)      │
│  • Ranked Action Queue (Confirm / Edit / Reject on every card)       │
│  • Verified-Only Crisis Map (withheld panel for unverified/null loc) │
│  • Simulate Night Replay (Cyclone surge stream 23:05–00:29 IST)      │
│  • Trust & Audit Panel (15-case labelled multilingual benchmark)     │
│  • Multilingual Interface (English / हिन्दी / বাংলা) + Voice Input    │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Modular, Versioned Prompt Structure (`src/server/prompts.ts`)

Every agent prompt is versioned and recorded inside each incident's expandable **5-Agent Pipeline Trace**:

| Agent | Prompt Version | Responsibility & Guardrails |
| :--- | :--- | :--- |
| **1. Extractor** | `extractor-v2.1` | Extracts `language`, `incidentType`, `location` (`null` if absent), `peopleCount` (`null` if absent), `injuries` (`null` if absent), `resourcesNeeded`, `suspectedPrank`, `promptInjectionDetected`. Enforces strict JSON via Gemini `responseSchema` + Zod validation. |
| **2. Prioritizer** | `prioritizer-v2.0` | Classifies into `Critical` / `High` / `Medium` / `Low` with a 0–100 priority score and plain-language rationale citing grounded facts. |
| **3. Deduper** | `deduper-v1.8` | Detects duplicate reports of the same physical incident. **Hard invariant:** never merges reports when either report has `location === null` or lacks verified location evidence. |
| **4. Planner** | `planner-v1.9` | Suggests up to 3 response teams & resources in priority order. Strictly advisory (`"Suggestion only — human confirmation required"`), never auto-dispatches. |
| **5. Auditor** | `auditor-v2.2` | Deterministic + model verification gate. Verifies extracted locations/counts appear verbatim or via alias in source text, strips hallucinated values back to `null`, neutralizes prompt injections, and flags `Needs human verification` when confidence `< 0.72` or evidence is missing. |

---

## Safety & Non-Negotiables

- **Zero Hallucination:** `auditGroundedExtraction()` cross-checks AI-extracted locations against source text and a curated disaster-corridor gazetteer (`src/shared/gazetteer.ts`). Unknown values remain `null` ("Unknown (not stated)").
- **Verified-Only Mapping:** The interactive Leaflet map strictly plots incidents where `verificationStatus === 'verified'` **and** `coordinates !== null`. Missing-location, unverified, or rejected reports are explicitly listed in the **Withheld from Map** panel.
- **No Client-Side API Keys:** `@google/genai` is imported exclusively on the Express backend (`src/server/pipeline.ts`), reading `process.env.GEMINI_API_KEY`.
- **Prompt Injection & XSS Defense:** All untrusted citizen messages are stripped of HTML/script tags, wrapped in `<untrusted_citizen_message>` boundaries, scanned for override directives, and rendered strictly as safe React text nodes (no `dangerouslySetInnerHTML`).
- **PII Masking:** Indian phone numbers, 12-digit Aadhaar IDs, emails, and UPI handles are redacted (`[PHONE REDACTED]`, `[ID REDACTED]`, etc.) before outbound AI calls and UI rendering.

---

## API Endpoints (`server.ts`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health status and queue count |
| `GET` | `/api/incidents` | Returns ranked priority queue |
| `POST` | `/api/triage` | Runs 5-agent triage pipeline on a single message |
| `POST` | `/api/triage/bulk` | Batch triages up to 25 messages with safe deduplication |
| `PATCH` | `/api/incidents/:id` | Human-in-the-loop Confirm / Edit / Reject updates |
| `POST` | `/api/incidents/reset` | Resets demo queue to initial baseline |
| `GET` | `/api/benchmark` | Returns latest 15-case labelled Trust benchmark metrics |
| `POST` | `/api/benchmark/run` | Re-runs Trust benchmark (`fallback` or live `gemini` mode) |

---

## Running & Testing Locally

```bash
# Install dependencies
npm install

# Run automated unit tests (PII masking, XSS, zero-hallucination, safe-dedupe, benchmark)
npm test

# Type-check & build
npm run lint
npm run build

# Start development server (Express + Vite on port 3000)
npm run dev
```

---

## Tools & Stack

- **AI & Schema Validation:** `@google/genai` (`gemini-4-hydrogen` with structured JSON `responseSchema`), `zod`
- **Backend:** Express + TypeScript (`tsx`), server-side API routes
- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide icons, Web Speech API voice dictation
- **Mapping:** Leaflet + OpenStreetMap tiles (Ushahidi-inspired verified crisis mapping)
- **Testing:** Node built-in test runner (`node:test`, `node:assert/strict`)
