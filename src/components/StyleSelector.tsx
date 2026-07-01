import React from "react";
import { Sparkles, Edit3 } from "lucide-react";
import { StyleItem } from "../types";
import { STYLES } from "../stylesData";

interface StyleSelectorProps {
  selectedStyleId: string | null;
  onStyleSelect: (id: string | null) => void;
  customStylePrompt: string;
  setCustomStylePrompt: (prompt: string) => void;
}

export default function StyleSelector({
  selectedStyleId,
  onStyleSelect,
  customStylePrompt,
  setCustomStylePrompt,
}: StyleSelectorProps) {

  const handleCustomPromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setCustomStylePrompt(text);
    if (text.trim()) {
      onStyleSelect("__custom__");
    } else if (selectedStyleId === "__custom__") {
      onStyleSelect(null);
    }
  };

  return (
    <div id="style-selector" className="bg-slate-900/60 backdrop-blur-md border border-purple-500/20 rounded-2xl p-6 shadow-xl transition-all duration-300 hover:border-purple-500/30">
      <div className="flex items-center gap-3 mb-5">
        <div className="bg-purple-500/15 p-2.5 rounded-xl border border-purple-500/30 text-purple-400">
          <Sparkles className="w-5 h-5 animate-spin-slow" />
        </div>
        <div>
          <h2 className="text-sm font-semibold tracking-wider uppercase text-purple-300">
            03. Estilos de Transformación
          </h2>
          <p className="text-xs text-slate-400">
            Elige una plantilla o redacta tu propia indicación detallada
          </p>
        </div>
      </div>

      {/* Grid of Styles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 mb-5 max-h-[290px] overflow-y-auto pr-1 custom-scrollbar">
        {STYLES.map((style) => {
          const isSelected = selectedStyleId === style.id;
          return (
            <button
              key={style.id}
              onClick={() => {
                onStyleSelect(style.id);
                setCustomStylePrompt(""); // Clear custom prompt to use selection
              }}
              type="button"
              className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-center group relative cursor-pointer ${
                isSelected
                  ? "bg-purple-500/15 border-purple-500 text-purple-200 ring-1 ring-purple-500/30"
                  : "bg-slate-950/40 border-slate-850 text-slate-400 hover:border-purple-500/30 hover:bg-slate-950/80 hover:text-slate-200"
              }`}
            >
              <span className="text-3xl mb-1.5 transform transition-transform group-hover:scale-110 group-active:scale-95 duration-200">
                {style.emoji}
              </span>
              <span className="text-[11px] font-medium leading-tight tracking-wide line-clamp-1">
                {style.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Custom Prompt Box */}
      <div className="space-y-2 pt-2 border-t border-slate-800/60">
        <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
          <Edit3 className="w-3.5 h-3.5 text-purple-400" />
          O escribe tu propio estilo personalizado:
        </label>
        <textarea
          value={customStylePrompt}
          onChange={handleCustomPromptChange}
          placeholder="Ej. Conviértelo todo en un dibujo animado de los años 30 al estilo hule-manguera (rubber hose), blanco y negro, con grano y rayones de celuloide antiguo..."
          className="w-full bg-slate-950/80 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 rounded-xl px-4 py-3 text-xs text-slate-200 placeholder:text-slate-600 outline-none transition-all resize-none min-h-[75px]"
        />
      </div>
    </div>
  );
}
