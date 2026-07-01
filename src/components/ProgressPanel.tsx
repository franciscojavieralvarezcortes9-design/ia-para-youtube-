import React from "react";
import { Loader2, XOctagon, Sparkles } from "lucide-react";

interface ProgressPanelProps {
  phase: string;
  percentage: number;
  timeElapsed: number;
  timeRemaining: number;
  onCancel: () => void;
  currentOriginalFrame: string | null; // Base64 or object URL
  currentStyledFrame: string | null; // Base64 or object URL
}

export default function ProgressPanel({
  phase,
  percentage,
  timeElapsed,
  timeRemaining,
  onCancel,
  currentOriginalFrame,
  currentStyledFrame,
}: ProgressPanelProps) {

  const formatTime = (secs: number) => {
    if (secs < 0 || isNaN(secs)) return "--:--";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div id="progress-panel" className="bg-slate-900/80 backdrop-blur-md border border-purple-500/40 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
      {/* Subtle top ambient glow */}
      <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 animate-pulse" />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
          <h2 className="text-sm font-semibold tracking-wider uppercase text-purple-300">
            Pipeline de Procesamiento MorphAI
          </h2>
        </div>
        <span className="text-xs font-mono font-bold text-purple-400 bg-purple-500/10 px-2 py-1 rounded-md border border-purple-500/20">
          {percentage}% completado
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden mb-5 border border-slate-900">
        <div
          className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Meta/Time Specs */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900/80 text-center">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Fase Actual</span>
          <span className="text-xs font-medium text-purple-300 mt-1 block truncate">
            {phase}
          </span>
        </div>
        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900/80 text-center">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Tiempo Transcurrido</span>
          <span className="text-xs font-mono font-semibold text-slate-200 mt-1 block">
            {formatTime(timeElapsed)}
          </span>
        </div>
        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900/80 text-center">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Tiempo Restante</span>
          <span className="text-xs font-mono font-semibold text-slate-200 mt-1 block">
            {timeRemaining > 0 ? formatTime(timeRemaining) : "Calculando..."}
          </span>
        </div>
      </div>

      {/* Real-time side-by-side comparison */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Original Frame */}
        <div className="space-y-2">
          <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 text-center">
            Original del Video
          </div>
          <div className="aspect-video w-full rounded-xl border border-slate-850 bg-black overflow-hidden flex items-center justify-center relative">
            {currentOriginalFrame ? (
              <img
                src={currentOriginalFrame}
                alt="Original Frame"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-xs text-slate-600 flex flex-col items-center gap-1.5 p-4 text-center">
                <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                <span>Extrayendo frame clave...</span>
              </div>
            )}
          </div>
        </div>

        {/* Styled Frame */}
        <div className="space-y-2">
          <div className="text-[10px] uppercase font-bold tracking-wider text-purple-400 text-center flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Salida de Gemini IA
          </div>
          <div className="aspect-video w-full rounded-xl border border-purple-500/20 bg-black overflow-hidden flex items-center justify-center relative">
            <div className="absolute inset-0 bg-purple-500/[0.01] animate-pulse pointer-events-none" />
            {currentStyledFrame ? (
              <img
                src={currentStyledFrame}
                alt="Styled Frame"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-xs text-slate-600 flex flex-col items-center gap-1.5 p-4 text-center">
                <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                <span>Esperando respuesta de IA...</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cancel button */}
      <div className="flex justify-end pt-2 border-t border-slate-850/60">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 hover:border-red-500/40 text-red-400 font-semibold text-xs px-4 py-2.5 rounded-xl transition-all"
        >
          <XOctagon className="w-4 h-4" />
          Cancelar Transformación
        </button>
      </div>
    </div>
  );
}
