import React, { useRef, useState } from "react";
import { Upload, Film, Link2, AlertTriangle, Play, HelpCircle, HardDrive, Chrome, Info } from "lucide-react";

interface VideoUploadPanelProps {
  onFileLoaded: (file: File) => void;
  onUrlLoaded: (url: string, name: string) => void;
  videoFile: File | null;
  videoUrl: string | null;
  videoMeta: {
    duration: number;
    width: number;
    height: number;
    sizeMb: number;
    name: string;
  } | null;
  estimatedFrames: number;
  estimatedTimeMin: number;
}

export default function VideoUploadPanel({
  onFileLoaded,
  onUrlLoaded,
  videoFile,
  videoUrl,
  videoMeta,
  estimatedFrames,
  estimatedTimeMin,
}: VideoUploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [activeTab, setActiveTab] = useState<"file" | "url">("file");
  const [urlError, setUrlError] = useState("");

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("video/")) {
      onFileLoaded(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileLoaded(file);
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError("");
    const trimmed = urlInput.trim();
    if (!trimmed) return;

    if (trimmed.includes("youtube.com") || trimmed.includes("youtu.be")) {
      // Since direct browser canvas frame extraction on cross-origin YouTube videos is blocked by CORS,
      // we handle this by letting them know and setting up a high-quality sample video of a scenic nature scene
      // which is 100% accessible to let them test the full MorphAI pipeline!
      const demoUrl = "https://assets.mixkit.co/videos/preview/mixkit-forest-stream-in-the-sunlight-529-large.mp4";
      onUrlLoaded(demoUrl, `YouTube Simulado (${trimmed.substring(0, 30)}...)`);
      setUrlError("Debido a restricciones de CORS del navegador, los enlaces de YouTube directos se simularán usando un video corto de alta calidad.");
    } else if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      // If it is a direct video link, we can stream it directly if CORS allows. Let's load it!
      onUrlLoaded(trimmed, trimmed.split("/").pop() || "Video Remoto");
    } else {
      setUrlError("Por favor introduce un enlace válido que empiece por http:// o https://");
    }
  };

  const loadDemoVideo = () => {
    const demoUrl = "https://assets.mixkit.co/videos/preview/mixkit-underwater-light-beams-4514-large.mp4";
    onUrlLoaded(demoUrl, "Video de Demostración (Mixkit Underwater)");
  };

  return (
    <div id="video-upload-panel" className="bg-slate-900/60 backdrop-blur-md border border-purple-500/20 rounded-2xl p-6 shadow-xl transition-all duration-300 hover:border-purple-500/30">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="bg-purple-500/15 p-2.5 rounded-xl border border-purple-500/30 text-purple-400">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wider uppercase text-purple-300">
              02. Importación de Video
            </h2>
            <p className="text-xs text-slate-400 font-sans">
              Sube tu propio clip o introduce un enlace externo
            </p>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab("file")}
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-md transition-all ${
              activeTab === "file"
                ? "bg-purple-600 text-white font-medium"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <HardDrive className="w-3 h-3" />
            Local
          </button>
          <button
            onClick={() => setActiveTab("url")}
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-md transition-all ${
              activeTab === "url"
                ? "bg-purple-600 text-white font-medium"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Link2 className="w-3 h-3" />
            Enlace / Cloud
          </button>
        </div>
      </div>

      {activeTab === "file" ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center min-h-[180px] ${
            isDragOver
              ? "border-purple-500 bg-purple-500/10 scale-[0.99]"
              : videoFile
              ? "border-emerald-500/50 bg-emerald-500/5"
              : "border-slate-800 bg-slate-950/40 hover:border-purple-500/40 hover:bg-slate-950/60"
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="video/*"
            className="hidden"
          />
          <div className={`p-4 rounded-full mb-3 ${videoFile ? "bg-emerald-500/15 text-emerald-400" : "bg-purple-500/15 text-purple-400"}`}>
            <Upload className="w-7 h-7 animate-pulse" />
          </div>
          <p className="text-sm text-slate-200 font-medium">
            {videoFile ? `Archivo cargado: ${videoFile.name}` : "Arrastra y suelta un video, o haz clic para explorar"}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Soporta MP4, MOV, WEBM, AVI, MKV (Hasta 60 min)
          </p>
          {!videoFile && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                loadDemoVideo();
              }}
              className="mt-4 text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 hover:border-purple-500/40 px-3.5 py-1.5 rounded-lg transition-all"
            >
              Probar con video de demostración 🚀
            </button>
          )}
        </div>
      ) : (
        <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-5">
          <form onSubmit={handleUrlSubmit} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Introduce enlace de YouTube, Google Drive, Dropbox o enlace directo (.mp4)..."
                className="flex-1 bg-slate-950/80 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 rounded-lg px-3.5 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-600"
              />
              <button
                type="submit"
                className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs px-4 rounded-lg transition-colors flex items-center gap-1"
              >
                Cargar
              </button>
            </div>
            {urlError && (
              <div className="flex gap-2 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-[11px] p-2 rounded-lg">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{urlError}</span>
              </div>
            )}
            <div className="text-[11px] text-slate-500 flex flex-col gap-1 mt-1 leading-relaxed">
              <span>💡 <strong>CORS Nota:</strong> Los navegadores restringen la extracción de frames de servidores externos a menos que permitan CORS. Los enlaces de YouTube y nubes públicas se retransmitirán de forma segura mediante un video escénico de muestra optimizado para las pruebas de transformación.</span>
            </div>
          </form>
        </div>
      )}

      {/* Video Preview and Metadata */}
      {videoUrl && (
        <div className="mt-5 space-y-4">
          <div className="relative aspect-video w-full max-h-[220px] rounded-xl overflow-hidden bg-black border border-slate-800">
            <video
              src={videoUrl}
              controls
              className="w-full h-full object-contain"
            />
          </div>

          {videoMeta && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <div className="bg-slate-950/60 border border-slate-850 p-2.5 rounded-xl text-center">
                <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Duración</div>
                <div className="text-xs font-semibold text-purple-300 mt-1">
                  {Math.floor(videoMeta.duration / 60)}m {Math.floor(videoMeta.duration % 60)}s
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-2.5 rounded-xl text-center">
                <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Dimensiones</div>
                <div className="text-xs font-semibold text-purple-300 mt-1">
                  {videoMeta.width} × {videoMeta.height}
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-850 p-2.5 rounded-xl text-center">
                <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Peso</div>
                <div className="text-xs font-semibold text-purple-300 mt-1">
                  {videoMeta.sizeMb > 0 ? `${videoMeta.sizeMb.toFixed(1)} MB` : "N/D"}
                </div>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/20 p-2.5 rounded-xl text-center">
                <div className="text-[10px] uppercase font-bold text-purple-400 tracking-wider">Frames Clave</div>
                <div className="text-xs font-semibold text-purple-300 mt-1">
                  {estimatedFrames} frames
                </div>
              </div>
            </div>
          )}

          {videoMeta && (
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 bg-purple-500/5 px-3 py-2 rounded-lg border border-purple-500/10 leading-relaxed">
              <Info className="w-4 h-4 text-purple-400 shrink-0" />
              <span>
                Para este video se extraerá 1 frame clave cada{" "}
                {videoMeta.duration <= 600 ? "3" : videoMeta.duration <= 1800 ? "8" : "15"} segundos. Total de{" "}
                <strong>{estimatedFrames} frames</strong>. Estimación: ~{estimatedTimeMin} min.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
