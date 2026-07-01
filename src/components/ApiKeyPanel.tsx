import React, { useState } from "react";
import { Key, Eye, EyeOff, Info, ExternalLink } from "lucide-react";

interface ApiKeyPanelProps {
  customApiKey: string;
  setCustomApiKey: (key: string) => void;
}

export default function ApiKeyPanel({ customApiKey, setCustomApiKey }: ApiKeyPanelProps) {
  const [showKey, setShowKey] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.trim();
    setCustomApiKey(val);
    if (val) {
      localStorage.setItem("morphai_custom_key", val);
    } else {
      localStorage.removeItem("morphai_custom_key");
    }
  };

  return (
    <div id="api-key-panel" className="bg-slate-900/60 backdrop-blur-md border border-purple-500/20 rounded-2xl p-6 shadow-xl transition-all duration-300 hover:border-purple-500/30">
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-purple-500/15 p-2.5 rounded-xl border border-purple-500/30 text-purple-400">
          <Key className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold tracking-wider uppercase text-purple-300">
            01. API Key de Google AI Studio
          </h2>
          <p className="text-xs text-slate-400">
            Configura el motor de inteligencia artificial de MorphAI
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type={showKey ? "text" : "password"}
              value={customApiKey}
              onChange={handleInputChange}
              placeholder="API Key configurada en el servidor (Dejar vacío para usar por defecto)"
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition-all font-mono"
            />
            {customApiKey && (
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                title={showKey ? "Ocultar clave" : "Mostrar clave"}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs">
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="text-purple-400 hover:text-purple-300 inline-flex items-center gap-1 transition-colors hover:underline"
          >
            Obtén tu API key gratis aquí
            <ExternalLink className="w-3 h-3" />
          </a>

          <div className="flex items-start gap-1.5 text-slate-400 bg-purple-500/5 px-2.5 py-1.5 rounded-lg border border-purple-500/10">
            <Info className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
            <span>
              {customApiKey
                ? "Usando tu API Key personalizada de localStorage."
                : "Se usará la API Key del servidor de forma segura (sin exponerse)."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
