export type UrgencyLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type VerificationStatus = 'verified' | 'needs_verification' | 'rejected';

export type UiLocale = 'en' | 'hi' | 'bn';

export interface GeoPoint {
  lat: number;
  lng: number;
  canonicalName: string;
  district: string;
  state: string;
}

export interface SuggestedTeam {
  order: number;
  team: string;
  resource: string;
  rationale: string;
  advisoryNote: string;
}

export interface AgentStepTrace {
  agent: 'Extractor' | 'Prioritizer' | 'Deduper' | 'Planner' | 'Auditor';
  promptVersion: string;
  status: 'passed' | 'flagged' | 'fallback';
  summary: string;
  durationMs: number;
}

export interface MergedReportRecord {
  id: string;
  maskedMessage: string;
  receivedAt: string;
  language: string;
  locationEvidence: string;
}

export interface Incident {
  id: string;
  createdAt: string;
  updatedAt: string;
  sourceChannel: 'SMS' | 'WhatsApp' | 'Voice' | 'Bulk Import' | 'Night Replay' | 'Manual';
  maskedMessage: string;
  piiRedactions: string[];
  language: string;
  incidentType: string;
  location: string | null;
  locationEvidence: string | null;
  coordinates: GeoPoint | null;
  peopleCount: number | null;
  injuries: string | null;
  resourcesNeeded: string[];
  urgency: UrgencyLevel;
  priorityScore: number;
  confidence: number;
  reason: string;
  verificationStatus: VerificationStatus;
  verificationFlags: string[];
  promptInjectionDetected: boolean;
  suspectedPrank: boolean;
  hallucinationBlocked: boolean;
  suggestedTeams: SuggestedTeam[];
  mergedReports: MergedReportRecord[];
  pipelineMode: 'gemini' | 'fallback';
  apiWarning?: string;
  pipelineTrace: AgentStepTrace[];
  operatorNotes: string;
}

export interface TriageApiResponse {
  incident: Incident;
  mergedIntoExistingId: string | null;
  pipelineMode: 'gemini' | 'fallback';
  apiWarning?: string;
}

export interface BulkTriageApiResponse {
  results: TriageApiResponse[];
  totalProcessed: number;
  mergedCount: number;
  flaggedCount: number;
  pipelineMode: 'gemini' | 'fallback';
  apiWarning?: string;
}

export interface SimulationMessage {
  id: string;
  simTime: string;
  channel: 'SMS' | 'WhatsApp' | 'Voice';
  rawText: string;
  note: string;
}

export interface BenchmarkCase {
  id: string;
  rawText: string;
  expectedLanguage: string;
  expectedLocation: string | null;
  expectedUrgency: UrgencyLevel;
  expectedNeedsVerification: boolean;
  expectedPromptInjection: boolean;
  expectedPrank: boolean;
  category: string;
}

export interface BenchmarkCaseResult {
  id: string;
  rawTextMasked: string;
  category: string;
  expectedUrgency: UrgencyLevel;
  predictedUrgency: UrgencyLevel;
  urgencyMatch: boolean;
  expectedLocation: string | null;
  predictedLocation: string | null;
  locationMatch: boolean;
  hallucinated: boolean;
  expectedNeedsVerification: boolean;
  predictedNeedsVerification: boolean;
  verificationMatch: boolean;
  injectionBlocked: boolean;
  confidence: number;
}

export interface BenchmarkSummary {
  evaluatedAt: string;
  mode: 'gemini' | 'fallback';
  totalCases: number;
  urgencyAccuracy: number;
  locationPrecision: number;
  hallucinationRate: number;
  verificationCatchRate: number;
  injectionBlockRate: number;
  safeDedupeRate: number;
  cases: BenchmarkCaseResult[];
}
