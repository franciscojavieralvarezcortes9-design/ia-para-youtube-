import React, { useState } from "react";
import { Settings, Sliders, Zap, HelpCircle, ChevronDown, ChevronUp, DollarSign } from "lucide-react";

interface AdvancedPanelProps {
  quality: number;
  setQuality: (quality: number) => void;
  fpmOverride: number; // 0 for Auto, or 1-20
  setFpmOverride: (fpm: number) => void;
  turboMode: boolean;
  setTurboMode: (turbo: boolean) => void;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
  estimatedFrames: number;
}

export default function AdvancedPanel({
  quality,
  setQuality,
  fpmOverride,
  setFpmOverride,
  turboMode,
  setTurboMode,
  selectedModel,
  setSelectedModel,
  estimatedFrames,
}: AdvancedPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Cost estimates based on model and frame count
  // Gemini 2.5 Flash / 3.5 Flash free tiers are robust. Let's calculate based on standard pricing.
  const calculateCost = () => {
    const isImageModel = selectedModel.includes("image");
    if (isImageModel) {
      // Free limit of 50 per day approx. Let's show a clear and honest pricing calculation
      const freeCount = Math.min(estimatedFrames, 50);
      const paidCount = Math.max(0, estimatedFrames - 50);
      const cost = paidCount * 0.039;
      return { cost: cost.toFixed(3), text: `${freeCount} gratis + ${paidCount} de pago (~$0.039/imagen)` };
    } else {
      // standard text models have ultra-cheap input/output token costs. Let's approximate it
      return { cost: "0.000", text: "Totalmente gratis dentro de la cuota de Google AI Studio" };
    }
  };

  const { cost, text } = calculateCost();

  return (
    <div id="advanced-panel" className="bg-slate-900/60 backdrop-blur-md border border-purple-500/20 rounded-2xl p-5 shadow-xl transition-all duration-300 hover:border-purple-500/30">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-slate-300 hover:text-white transition-colors cursor-pointer outline-none"
      >
        <div className="flex items-center gap-3">
          <div className="bg-purple-500/15 p-2 rounded-xl border border-purple-500/30 text-purple-400">
            <Settings className="w-4.5 h-4.5" />
          </div>
          <div>
            <span className="text-xs font-semibold tracking-wider uppercase text-purple-300">
              04. Ajustes Avanzados
            </span>
            <p className="text-[10px] text-slate-500">
              Personaliza el modelo de IA, compresión y velocidad de procesamiento
            </p>
          </div>
        </div>
        {isOpen ? <ChevronUp className="w-4.5 h-4.5" /> : <ChevronDown className="w-4.5 h-4.5" />}
      </button>

      {isOpen && (
        <div className="mt-5 space-y-4 pt-4 border-t border-slate-850/60 transition-all duration-300">
          {/* Slider 1: Quality */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-purple-400" />
                Calidad de compresión de frames
              </span>
              <span className="font-semibold text-purple-300 font-mono">{quality}%</span>
            </div>
            <input
              type="range"
              min="40"
              max="100"
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Menor peso (rápido)</span>
              <span>Mayor definición (lento)</span>
            </div>
          </div>

          {/* Slider 2: FPM override */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs text-slate-400">
              <span>Frecuencia de extracción de frames</span>
              <span className="font-semibold text-purple-300 font-mono">
                {fpmOverride === 0 ? "Automático (Recomendado)" : `${fpmOverride} frames / min`}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="20"
              value={fpmOverride}
              onChange={(e) => setFpmOverride(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Automático</span>
              <span>20/min (Máxima fluidez)</span>
            </div>
          </div>

          {/* Toggle 3: Turbo Mode */}
          <div className="flex items-center justify-between p-3 bg-slate-950/40 border border-slate-850 rounded-xl">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-purple-400" />
                Modo Turbo (Paralelización)
              </span>
              <p className="text-[10px] text-slate-500">
                Procesa hasta 3 frames de forma simultánea. Mayor velocidad de procesamiento.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={turboMode}
                onChange={(e) => setTurboMode(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:height-4 after:w-4 after:transition-all peer-checked:bg-purple-600 peer-checked:after:bg-white"></div>
            </label>
          </div>

          {/* Model Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Modelo de Inteligencia Artificial</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none transition-colors"
            >
              <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recomendado - Gratuito y Rápido)</option>
              <option value="gemini-3.5-flash">Gemini 3.5 Flash (Última generación - Gratis)</option>
              <option value="gemini-3.1-flash-lite-image">Gemini 3.1 Flash Lite Image (Estilos Ultra Realistas)</option>
              <option value="gemini-3.1-flash-image">Gemini 3.1 Flash Image (Calidad de Imagen Extrema)</option>
            </select>
          </div>

          {/* Estimación de Costo */}
          <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-xl p-3 flex items-start gap-2.5 text-yellow-500/90">
            <DollarSign className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold uppercase tracking-wider">Costo Estimado de API</div>
              <p className="text-[11px] leading-relaxed">
                Costo estimado para {estimatedFrames} frames: <strong className="text-yellow-400">${cost} USD</strong>.
              </p>
              <p className="text-[10px] text-slate-500 leading-normal">
                {text}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
