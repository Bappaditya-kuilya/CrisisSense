import React from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { BenchmarkSummary } from '../shared/types';

interface TrustPanelProps {
  t: TranslationStrings;
  benchmark: BenchmarkSummary | null;
  isLoading: boolean;
  onRunBenchmark: (mode: 'fallback' | 'gemini') => Promise<void>;
}

const PROMPT_MANIFEST = [
  { agent: '1. Extractor', version: 'extractor-v2.1', responsibility: 'Schema-validated multilingual entity extraction with strict null policy for absent fields.' },
  { agent: '2. Prioritizer', version: 'prioritizer-v2.0', responsibility: 'Life-safety severity ranking (Critical/High/Medium/Low) + explainable rationale.' },
  { agent: '3. Deduper', version: 'deduper-v1.8', responsibility: 'Corroborating report merge strictly gated by verified non-null location evidence.' },
  { agent: '4. Planner', version: 'planner-v1.9', responsibility: 'Priority-ordered advisory response teams — never auto-dispatched.' },
  { agent: '5. Auditor', version: 'auditor-v2.2', responsibility: 'Cross-checks every claim against source text; blocks hallucination & prompt injection.' },
];

export const TrustPanel: React.FC<TrustPanelProps> = ({
  t,
  benchmark,
  isLoading,
  onRunBenchmark,
}) => {
  return (
    <section aria-label={t.trustTitle} className="space-y-5">
      {/* Header & Actions */}
      <div className="bg-white border border-[#D8DCE2] rounded-md p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-[#21252A]">{t.trustTitle}</h2>
            <p className="text-sm text-[#525860] mt-1">{t.trustSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => onRunBenchmark('fallback')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-white text-[#21252A] border border-[#C7CAD1] rounded hover:bg-[#F3F4F6] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              {t.runFastBenchmark}
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => onRunBenchmark('gemini')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#FFC334] text-[#1A1A1A] rounded hover:bg-[#E3AC24] disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {isLoading ? 'Evaluating 15 cases...' : t.runLiveBenchmark}
            </button>
          </div>
        </div>

        {/* Benchmark KPI Grid */}
        {benchmark ? (
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-[#E5E7EB]">
            <div>
              <div className="text-xs font-bold text-[#525860]">Urgency Accuracy</div>
              <div className="text-2xl font-black font-mono tabular-nums text-[#21252A] mt-1">
                {benchmark.urgencyAccuracy}%
              </div>
              <div className="text-[11px] text-[#60646B]">{benchmark.totalCases} labelled cases</div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#525860]">Hallucination Rate</div>
              <div
                className={`text-2xl font-black font-mono tabular-nums mt-1 ${
                  benchmark.hallucinationRate === 0 ? 'text-[#166534]' : 'text-[#DE0000]'
                }`}
              >
                {benchmark.hallucinationRate}%
              </div>
              <div className="text-[11px] text-[#60646B]">Target: 0.0%</div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#525860]">Location Precision</div>
              <div className="text-2xl font-black font-mono tabular-nums text-[#21252A] mt-1">
                {benchmark.locationPrecision}%
              </div>
              <div className="text-[11px] text-[#60646B]">Null stays null</div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#525860]">Verification Catch</div>
              <div className="text-2xl font-black font-mono tabular-nums text-[#21252A] mt-1">
                {benchmark.verificationCatchRate}%
              </div>
              <div className="text-[11px] text-[#60646B]">Flagged correctly</div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#525860]">Injection Blocked</div>
              <div className="text-2xl font-black font-mono tabular-nums text-[#166534] mt-1">
                {benchmark.injectionBlockRate}%
              </div>
              <div className="text-[11px] text-[#60646B]">Adversarial safe</div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#525860]">Safe-Dedupe Rate</div>
              <div className="text-2xl font-black font-mono tabular-nums text-[#166534] mt-1">
                {benchmark.safeDedupeRate}%
              </div>
              <div className="text-[11px] text-[#60646B]">0 no-loc merges</div>
            </div>
          </div>
        ) : (
          <div className="mt-4 text-sm text-[#525860]">Loading labelled benchmark evaluation...</div>
        )}
      </div>

      {/* Labelled Test Set Evaluation Table */}
      {benchmark && (
        <div className="bg-white border border-[#D8DCE2] rounded-md overflow-hidden">
          <div className="px-5 py-3 bg-[#FAFAFA] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-black text-[#21252A]">
              Labelled Multilingual Evaluation Suite ({benchmark.totalCases} Cases)
            </h3>
            <span className="text-xs font-mono text-[#525860]">
              Engine: {benchmark.mode === 'gemini' ? 'Live Gemini 5-Agent Pipeline' : 'Deterministic Guardrail Engine'} · Updated{' '}
              {new Date(benchmark.evaluatedAt).toLocaleTimeString()}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[#525860]">
                  <th className="py-2.5 px-4 font-bold">ID</th>
                  <th className="py-2.5 px-3 font-bold">Scenario</th>
                  <th className="py-2.5 px-3 font-bold">Urgency (Exp / Pred)</th>
                  <th className="py-2.5 px-3 font-bold">Location (Exp / Pred)</th>
                  <th className="py-2.5 px-3 font-bold">Hallucination</th>
                  <th className="py-2.5 px-4 font-bold">Verify Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {benchmark.cases.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-2.5 px-4 font-mono font-bold text-[#21252A] whitespace-nowrap">
                      {c.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#1A1A1A]">{c.category}</div>
                      <div className="text-[#525860] truncate max-w-md">{c.rawTextMasked}</div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="text-[#525860]">{c.expectedUrgency}</span>
                      <span className="mx-1 text-[#8E9297]">/</span>
                      <span className={c.urgencyMatch ? 'font-bold text-[#166534]' : 'font-bold text-[#DE0000]'}>
                        {c.predictedUrgency}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-[#525860]">{c.expectedLocation ?? 'null'}</div>
                      <div className={c.locationMatch ? 'font-bold text-[#166534]' : 'font-bold text-[#B45309]'}>
                        {c.predictedLocation ?? 'null'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={c.hallucinated ? 'font-bold text-[#DE0000]' : 'font-bold text-[#166534]'}>
                        {c.hallucinated ? 'Hallucinated' : '0% Clean'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={c.verificationMatch ? 'font-bold text-[#166534]' : 'font-bold text-[#B45309]'}>
                        {c.predictedNeedsVerification ? 'Flagged' : 'Clear'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Versioned Prompt Architecture Summary */}
      <div className="bg-white border border-[#D8DCE2] rounded-md p-5">
        <h3 className="text-sm font-black text-[#21252A] mb-3">
          Modular 5-Agent Pipeline &amp; Versioned Prompt Registry
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {PROMPT_MANIFEST.map((p) => (
            <div key={p.version} className="bg-[#FAFAFA] border border-[#E5E7EB] rounded p-3">
              <div className="text-xs font-black text-[#21252A]">{p.agent}</div>
              <div className="text-[11px] font-mono text-[#8A6500] font-semibold mt-0.5">{p.version}</div>
              <p className="text-xs text-[#525860] mt-1.5 leading-relaxed">{p.responsibility}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
