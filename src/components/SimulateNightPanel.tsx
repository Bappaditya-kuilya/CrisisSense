import React from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import { SIMULATE_NIGHT_MESSAGES } from '../shared/datasets';

interface SimulateNightPanelProps {
  t: TranslationStrings;
  currentIndex: number;
  isPlaying: boolean;
  isProcessingStep: boolean;
  speed: 1 | 2 | 4;
  lastEventSummary: string | null;
  onTogglePlay: () => void;
  onStepNext: () => Promise<void>;
  onChangeSpeed: (speed: 1 | 2 | 4) => void;
  onResetReplay: () => Promise<void>;
}

export const SimulateNightPanel: React.FC<SimulateNightPanelProps> = ({
  t,
  currentIndex,
  isPlaying,
  isProcessingStep,
  speed,
  lastEventSummary,
  onTogglePlay,
  onStepNext,
  onChangeSpeed,
  onResetReplay,
}) => {
  const total = SIMULATE_NIGHT_MESSAGES.length;
  const completed = currentIndex >= total;
  const pct = Math.round((Math.min(currentIndex, total) / total) * 100);

  return (
    <section aria-label={t.replayTitle} className="space-y-4">
      <div className="bg-white border border-[#D8DCE2] rounded-md p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-[#21252A]">{t.replayTitle}</h2>
            <p className="text-sm text-[#525860] mt-1">{t.replaySubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={completed}
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#FFC334] text-[#1A1A1A] rounded hover:bg-[#E3AC24] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? t.btnPause : t.btnPlay}
            </button>

            <button
              type="button"
              disabled={completed || isProcessingStep}
              onClick={onStepNext}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#21252A] text-white rounded hover:bg-[#373E46] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              {isProcessingStep ? 'Triaging...' : t.btnStep}
            </button>

            <div className="flex items-center gap-1 p-1 bg-[#F3F4F6] border border-[#D8DCE2] rounded">
              {([1, 2, 4] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSpeed(s)}
                  className={`px-2 py-1 text-xs font-mono font-bold rounded cursor-pointer ${
                    speed === s ? 'bg-[#21252A] text-white' : 'text-[#40444A] hover:text-[#1A1A1A]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onResetReplay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-white text-[#21252A] border border-[#C7CAD1] rounded hover:bg-[#F3F4F6] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.btnReset}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-[#525860] mb-1.5">
            <span className="font-mono tabular-nums font-bold text-[#21252A]">
              Replayed {Math.min(currentIndex, total)} / {total} storm reports ({pct}%)
            </span>
            {lastEventSummary && (
              <span className="font-semibold text-[#2274B4]">{lastEventSummary}</span>
            )}
          </div>
          <div className="w-full h-2 bg-[#E5E7EB] rounded overflow-hidden">
            <div
              className="h-full bg-[#FFC334] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Replay Timeline Feed */}
      <div className="bg-white border border-[#D8DCE2] rounded-md overflow-hidden">
        <div className="px-5 py-3 bg-[#FAFAFA] border-b border-[#E5E7EB] text-xs font-black text-[#21252A]">
          Nocturnal Storm Feed (Cyclone Surge · 23:05 – 00:29 IST)
        </div>
        <ol className="divide-y divide-[#E5E7EB]">
          {SIMULATE_NIGHT_MESSAGES.map((msg, idx) => {
            const state =
              idx < currentIndex ? 'processed' : idx === currentIndex ? 'next' : 'queued';
            return (
              <li
                key={msg.id}
                className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                  state === 'next' ? 'bg-[#FFFBEB]' : state === 'processed' ? 'bg-[#FAFAFA]' : 'bg-white'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#525860]">
                    <span className="font-mono tabular-nums font-bold text-[#21252A]">{msg.simTime}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{msg.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.channel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#40444A]">{msg.note}</span>
                  </div>
                  <p className="text-sm text-[#1A1A1A] mt-1">{msg.rawText}</p>
                </div>

                <div className="shrink-0 text-xs font-bold whitespace-nowrap">
                  {state === 'processed' && <span className="text-[#166534]">Ingested</span>}
                  {state === 'next' && <span className="text-[#8A6500]">Up next</span>}
                  {state === 'queued' && <span className="text-[#60646B]">Queued</span>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};
