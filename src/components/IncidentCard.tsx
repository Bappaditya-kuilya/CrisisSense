import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  GitMerge,
  MapPin,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { Incident, UrgencyLevel } from '../shared/types';

interface IncidentCardProps {
  incident: Incident;
  t: TranslationStrings;
  onConfirm: (id: string) => Promise<void>;
  onEdit: (incident: Incident) => void;
  onReject: (id: string) => Promise<void>;
  onViewOnMap?: (id: string) => void;
}

const URGENCY_TEXT_STYLE: Record<UrgencyLevel, string> = {
  Critical: 'text-[#DE0000] font-black',
  High: 'text-[#B45309] font-black',
  Medium: 'text-[#2274B4] font-bold',
  Low: 'text-[#525860] font-bold',
};

const URGENCY_SURFACE_STYLE: Record<UrgencyLevel, string> = {
  Critical: 'bg-[#FEF2F2] border-[#FECACA]',
  High: 'bg-[#FFFBEB] border-[#FDE68A]',
  Medium: 'bg-[#EFF6FF] border-[#BFDBFE]',
  Low: 'bg-[#F9FAFB] border-[#E5E7EB]',
};

export const IncidentCard: React.FC<IncidentCardProps> = ({
  incident,
  t,
  onConfirm,
  onEdit,
  onReject,
  onViewOnMap,
}) => {
  const [showTrace, setShowTrace] = useState(false);
  const [showMerged, setShowMerged] = useState(false);
  const [busyAction, setBusyAction] = useState<'confirm' | 'reject' | null>(null);

  const urgencyLabel: Record<UrgencyLevel, string> = {
    Critical: t.urgencyCritical,
    High: t.urgencyHigh,
    Medium: t.urgencyMedium,
    Low: t.urgencyLow,
  };

  const isRejected = incident.verificationStatus === 'rejected';
  const isVerified = incident.verificationStatus === 'verified';
  const needsReview = incident.verificationStatus === 'needs_verification';
  const canPlotOnMap = isVerified && incident.coordinates !== null;

  const formattedTime = new Date(incident.updatedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleConfirm = async () => {
    setBusyAction('confirm');
    try {
      await onConfirm(incident.id);
    } finally {
      setBusyAction(null);
    }
  };

  const handleReject = async () => {
    setBusyAction('reject');
    try {
      await onReject(incident.id);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <article
      aria-label={`Incident ${incident.id} ${incident.incidentType}`}
      className={`bg-white border rounded-md p-5 transition-colors ${
        isRejected
          ? 'border-[#E5E7EB] opacity-70'
          : needsReview
          ? 'border-[#C59305]'
          : 'border-[#D8DCE2]'
      }`}
    >
      {/* Top Row: Clean unboxed metadata + urgency & verification state (zero pill clutter) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#525860]">
            <span className={`text-xs uppercase tracking-wider ${URGENCY_TEXT_STYLE[incident.urgency]}`}>
              {urgencyLabel[incident.urgency]}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-semibold text-[#21252A]">{incident.id}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Score {incident.priorityScore}/100</span>
            <span aria-hidden="true">·</span>
            <span>{incident.language}</span>
            <span aria-hidden="true">·</span>
            <span>{incident.sourceChannel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {Math.round(incident.confidence * 100)}% confidence
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formattedTime}</span>
            {incident.piiRedactions.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#21252A]">
                  PII masked ({incident.piiRedactions.join(', ')})
                </span>
              </>
            )}
            {incident.pipelineMode === 'fallback' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#B45309]">Fallback triage</span>
              </>
            )}
          </div>

          <h3 className="text-base font-black text-[#1A1A1A] mt-1.5 leading-snug">
            {incident.incidentType}
          </h3>
        </div>

        {/* Explicit Verification Status indicator (text + icon, never color-only) */}
        <div className="shrink-0 text-right">
          {needsReview && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8A6500] bg-[#FFFBEB] border border-[#FCD34D] rounded px-2.5 py-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.statusNeedsVerification}</span>
            </div>
          )}
          {isVerified && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] rounded px-2.5 py-1">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{t.statusVerified}</span>
            </div>
          )}
          {isRejected && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#60646B] bg-[#F3F4F6] border border-[#D8DCE2] rounded px-2.5 py-1">
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>{t.statusRejected}</span>
            </div>
          )}
        </div>
      </div>

      {/* Masked Raw Citizen Message */}
      <blockquote className="mt-3 text-sm text-[#1A1A1A] bg-[#FAFAFA] border border-[#E5E7EB] rounded px-3.5 py-2.5 leading-relaxed">
        “{incident.maskedMessage}”
      </blockquote>

      {/* Explainable Triage Rationale (required on every card) */}
      <div className={`mt-3 rounded border px-3.5 py-2.5 ${URGENCY_SURFACE_STYLE[incident.urgency]}`}>
        <div className="text-xs font-bold text-[#21252A]">{t.fieldReason}</div>
        <p className="text-sm text-[#1A1A1A] mt-0.5 leading-relaxed">{incident.reason}</p>
      </div>

      {/* Verification / Security Flags */}
      {incident.verificationFlags.length > 0 && !isRejected && (
        <div className="mt-3 flex items-start gap-2 text-xs text-[#8A6500] bg-[#FFFBEB] border border-[#FDE68A] rounded px-3.5 py-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
          <div>
            <span className="font-bold">Audit flags: </span>
            <span>{incident.verificationFlags.join(' · ')}</span>
          </div>
        </div>
      )}

      {/* Grounded Structured Extraction Grid */}
      <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#E5E7EB] text-sm">
        <div>
          <dt className="text-xs font-bold text-[#525860]">{t.fieldLocation}</dt>
          <dd className="mt-0.5 font-bold text-[#1A1A1A]">
            {incident.location ? (
              <span>{incident.location}</span>
            ) : (
              <span className="text-[#8A6500] font-semibold">{t.unknownNotStated}</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-bold text-[#525860]">{t.fieldPeople}</dt>
          <dd className="mt-0.5 font-mono tabular-nums font-bold text-[#1A1A1A]">
            {incident.peopleCount !== null ? (
              incident.peopleCount
            ) : (
              <span className="font-sans font-normal text-[#60646B]">{t.unknownNotStated}</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-bold text-[#525860]">{t.fieldInjuries}</dt>
          <dd className="mt-0.5 text-[#1A1A1A]">
            {incident.injuries ? (
              <span className="font-semibold text-[#991B1B]">{incident.injuries}</span>
            ) : (
              <span className="text-[#60646B]">{t.noneStated}</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-bold text-[#525860]">{t.fieldResources}</dt>
          <dd className="mt-0.5 text-[#1A1A1A]">
            {incident.resourcesNeeded.length > 0 ? (
              <span>{incident.resourcesNeeded.join(' · ')}</span>
            ) : (
              <span className="text-[#60646B]">{t.noneStated}</span>
            )}
          </dd>
        </div>
      </dl>

      {/* Advisory Team & Resource Suggestions (Suggestions only, never auto-dispatch) */}
      {incident.suggestedTeams.length > 0 && !isRejected && (
        <div className="mt-4 pt-3 border-t border-[#E5E7EB]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-xs font-black text-[#21252A]">{t.suggestionsHeading}</h4>
            <span className="text-xs text-[#60646B]">{t.suggestionsNote}</span>
          </div>
          <ol className="mt-2 space-y-1.5">
            {incident.suggestedTeams.map((item) => (
              <li
                key={`${incident.id}-team-${item.order}`}
                className="text-xs text-[#1A1A1A] flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
              >
                <span className="font-mono tabular-nums font-bold text-[#21252A]">
                  {item.order}.
                </span>
                <span className="font-bold">{item.team}</span>
                <span aria-hidden="true" className="text-[#8E9297]">—</span>
                <span className="text-[#40444A]">{item.resource}</span>
                <span aria-hidden="true" className="text-[#8E9297]">·</span>
                <span className="text-[#525860]">{item.rationale}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Operator Notes */}
      {incident.operatorNotes && (
        <div className="mt-3 text-xs text-[#40444A] pt-2 border-t border-[#F3F4F6]">
          <span className="font-bold text-[#21252A]">Operator note: </span>
          <span>{incident.operatorNotes}</span>
        </div>
      )}

      {/* Merged Reports & Pipeline Trace Expanders */}
      <div className="mt-4 pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => setShowTrace((v) => !v)}
            aria-expanded={showTrace}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#21252A] hover:text-[#2274B4] cursor-pointer"
          >
            {showTrace ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{t.pipelineTraceToggle}</span>
          </button>

          {incident.mergedReports.length > 0 && (
            <button
              type="button"
              onClick={() => setShowMerged((v) => !v)}
              aria-expanded={showMerged}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2274B4] hover:text-[#164E7A] cursor-pointer"
            >
              <GitMerge className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                +{incident.mergedReports.length} {t.mergedReportsLabel}
              </span>
            </button>
          )}

          {canPlotOnMap && onViewOnMap && (
            <button
              type="button"
              onClick={() => onViewOnMap(incident.id)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2F8520] hover:underline cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>View verified pin on map</span>
            </button>
          )}
        </div>

        {/* Human-in-the-Loop Verification Controls: Confirm / Edit / Reject */}
        <div className="flex flex-wrap items-center gap-2">
          {!isVerified && (
            <button
              type="button"
              disabled={busyAction !== null}
              aria-label={`Confirm incident ${incident.id}`}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#2F8520] text-white rounded hover:bg-[#256C19] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {t.btnConfirm}
            </button>
          )}
          <button
            type="button"
            aria-label={`Edit incident ${incident.id}`}
            onClick={() => onEdit(incident)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white text-[#21252A] border border-[#C7CAD1] rounded hover:bg-[#F3F4F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {t.btnEdit}
          </button>
          {!isRejected && (
            <button
              type="button"
              disabled={busyAction !== null}
              aria-label={`Reject incident ${incident.id}`}
              onClick={handleReject}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white text-[#DE0000] border border-[#FECACA] rounded hover:bg-[#FEF2F2] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {t.btnReject}
            </button>
          )}
        </div>
      </div>

      {/* Expanded Corroborating Merged Reports */}
      {showMerged && incident.mergedReports.length > 0 && (
        <div className="mt-3 pt-3 border-t border-[#E5E7EB] space-y-2">
          <div className="text-xs font-bold text-[#21252A]">
            Merged duplicate reports (only merged when verified location evidence matched):
          </div>
          {incident.mergedReports.map((m) => (
            <div
              key={m.id}
              className="text-xs bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 text-[#40444A]"
            >
              <div className="font-mono text-[11px] text-[#60646B]">
                {m.id} · {m.language} · matched location evidence: “{m.locationEvidence}”
              </div>
              <p className="mt-1 text-[#1A1A1A]">“{m.maskedMessage}”</p>
            </div>
          ))}
        </div>
      )}

      {/* Expanded 5-Agent Pipeline Trace */}
      {showTrace && (
        <div className="mt-3 pt-3 border-t border-[#E5E7EB] overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[#525860]">
                <th className="py-1.5 pr-3 font-bold">Agent</th>
                <th className="py-1.5 pr-3 font-bold">Prompt Version</th>
                <th className="py-1.5 pr-3 font-bold">Gate</th>
                <th className="py-1.5 pr-3 font-bold">Summary</th>
                <th className="py-1.5 text-right font-bold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {incident.pipelineTrace.map((step) => (
                <tr key={`${incident.id}-${step.agent}`}>
                  <td className="py-1.5 pr-3 font-bold text-[#21252A] whitespace-nowrap">{step.agent}</td>
                  <td className="py-1.5 pr-3 font-mono text-[11px] text-[#525860] whitespace-nowrap">
                    {step.promptVersion}
                  </td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">
                    <span
                      className={
                        step.status === 'passed'
                          ? 'text-[#166534] font-bold'
                          : step.status === 'flagged'
                          ? 'text-[#B45309] font-bold'
                          : 'text-[#2274B4] font-bold'
                      }
                    >
                      {step.status}
                    </span>
                  </td>
                  <td className="py-1.5 pr-3 text-[#40444A]">{step.summary}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-[#60646B] whitespace-nowrap">
                    {step.durationMs}ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
};
