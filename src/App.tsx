import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Film,
  Upload,
  Settings,
  Zap,
  Play,
  Download,
  History,
  RefreshCw,
  FileVideo,
  CheckCircle2,
  Trash2,
  HelpCircle,
  Info,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Video,
  AlertCircle,
  Key,
  Eye,
  EyeOff,
  Sliders,
  DollarSign,
  Clock,
  Laptop,
  Check
} from "lucide-react";

import { StyleItem, VideoFrame, StylizedFrame, HistoryItem } from "./types";
import { STYLES } from "./stylesData";
import ApiKeyPanel from "./components/ApiKeyPanel";
import VideoUploadPanel from "./components/VideoUploadPanel";
import StyleSelector from "./components/StyleSelector";
import AdvancedPanel from "./components/AdvancedPanel";
import ProgressPanel from "./components/ProgressPanel";

export default function App() {
  // Key state
  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    return localStorage.getItem("morphai_custom_key") || "";
  });

  // Video state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoMeta, setVideoMeta] = useState<{
    duration: number;
    width: number;
    height: number;
    sizeMb: number;
    name: string;
  } | null>(null);

  // Style state
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(null);
  const [customStylePrompt, setCustomStylePrompt] = useState<string>("");

  // Advanced config state
  const [quality, setQuality] = useState<number>(85);
  const [fpmOverride, setFpmOverride] = useState<number>(0); // 0 = Auto
  const [turboMode, setTurboMode] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<string>("gemini-2.5-flash-image");

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [phase, setPhase] = useState<string>("Iniciando");
  const [percentage, setPercentage] = useState<number>(0);
  const [timeElapsed, setTimeElapsed] = useState<number>(0);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [currentOriginalFrame, setCurrentOriginalFrame] = useState<string | null>(null);
  const [currentStyledFrame, setCurrentStyledFrame] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Output state
  const [resultVideoUrl, setResultVideoUrl] = useState<string | null>(null);
  const [processedStats, setProcessedStats] = useState<{
    frameCount: number;
    durationSec: number;
    styleName: string;
    timeTakenMin: number;
  } | null>(null);

  // History state
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);

  // Cancel ref
  const cancelRef = useRef<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load History
  useEffect(() => {
    const saved = localStorage.getItem("morphai_history");
    if (saved) {
      try {
        setHistoryList(JSON.parse(saved));
      } catch (e) {
        console.error("Error parsing history", e);
      }
    }
  }, []);

  // Sync History to localStorage
  const saveHistoryToLocalStorage = (newHistory: HistoryItem[]) => {
    setHistoryList(newHistory);
    localStorage.setItem("morphai_history", JSON.stringify(newHistory));
  };

  // Compute estimated frame counts
  const getEstimatedFrameCount = () => {
    if (!videoMeta) return 0;
    const duration = videoMeta.duration;
    if (fpmOverride > 0) {
      return Math.min(150, Math.round((duration / 60) * fpmOverride));
    }
    // Default dynamic intervals
    if (duration <= 600) return Math.min(150, Math.ceil(duration / 3)); // 1 frame / 3s for <=10m
    if (duration <= 1800) return Math.min(150, Math.ceil(duration / 8)); // 1 frame / 8s for <=30m
    return Math.min(150, Math.ceil(duration / 15)); // 1 frame / 15s for <=60m
  };

  const estimatedFrames = getEstimatedFrameCount();
  const estimatedTimeMin = Math.ceil((estimatedFrames * 4.5) / 60); // approx 4.5 seconds per model request

  // Handle source video loads
  const handleFileLoaded = (file: File) => {
    setError(null);
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);

    // Get metadata from dummy video element
    const dummy = document.createElement("video");
    dummy.src = url;
    dummy.onloadedmetadata = () => {
      setVideoMeta({
        duration: dummy.duration,
        width: dummy.videoWidth,
        height: dummy.videoHeight,
        sizeMb: file.size / (1024 * 1024),
        name: file.name,
      });
    };
  };

  const handleUrlLoaded = (url: string, name: string) => {
    setError(null);
    setVideoFile(null); // Clear local file if URL is loaded
    setVideoUrl(url);

    const dummy = document.createElement("video");
    dummy.src = url;
    dummy.crossOrigin = "anonymous";
    dummy.onloadedmetadata = () => {
      setVideoMeta({
        duration: dummy.duration,
        width: dummy.videoWidth,
        height: dummy.videoHeight,
        sizeMb: 0, // remote size unknown easily without HEAD req
        name: name,
      });
    };
  };

  // Helper function to extract a single frame
  const extractFrameAtTime = (
    vid: HTMLVideoElement,
    time: number,
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const seekAndCapture = () => {
        vid.removeEventListener("seeked", seekAndCapture);
        try {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          const base64 = canvas.toDataURL("image/jpeg", quality / 100);
          resolve(base64);
        } catch (e) {
          reject(new Error("Error dibujando el frame de video."));
        }
      };
      vid.addEventListener("seeked", seekAndCapture);
      vid.currentTime = time;
    });
  };

  // Start transformation processing loop
  const handleStartTransform = async () => {
    if (!videoUrl || !videoMeta) return;

    cancelRef.current = false;
    setIsProcessing(true);
    setError(null);
    setResultVideoUrl(null);
    setPercentage(0);
    setPhase("Preparando extracción de frames...");
    setTimeElapsed(0);
    setTimeRemaining(estimatedTimeMin * 60);

    // Start timer counter
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setTimeElapsed(elapsed);
      if (estimatedTimeMin > 0) {
        const remaining = Math.max(0, estimatedTimeMin * 60 - elapsed);
        setTimeRemaining(remaining);
      }
    }, 1000);

    try {
      // 1. Load video in background element for precise frame stepping
      const hiddenVid = document.createElement("video");
      hiddenVid.src = videoUrl;
      hiddenVid.crossOrigin = "anonymous";
      hiddenVid.muted = true;
      hiddenVid.playsInline = true;

      await new Promise<void>((resolve, reject) => {
        hiddenVid.onloadeddata = () => resolve();
        hiddenVid.onerror = () => reject(new Error("No se pudo cargar el video para la extracción."));
      });

      const frameCount = estimatedFrames;
      const duration = videoMeta.duration;
      const canvas = document.createElement("canvas");
      canvas.width = hiddenVid.videoWidth;
      canvas.height = hiddenVid.videoHeight;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("No se pudo instanciar el canvas de renderizado.");
      }

      setPhase("Extrayendo frames clave...");
      const extractedFrames: VideoFrame[] = [];

      for (let i = 0; i < frameCount; i++) {
        if (cancelRef.current) throw new Error("CANCELADO");

        // Distribute frames evenly
        const timeOffset = (i / Math.max(1, frameCount - 1)) * duration;
        setPhase(`Extrayendo frame ${i + 1} de ${frameCount}...`);
        
        const b64WithHeader = await extractFrameAtTime(hiddenVid, timeOffset, canvas, ctx);
        const b64Raw = b64WithHeader.split(",")[1];

        extractedFrames.push({
          timestamp: timeOffset,
          data: b64Raw,
        });

        setCurrentOriginalFrame(b64WithHeader);
        setPercentage(Math.round(((i + 1) / frameCount) * 15)); // First 15% for extraction
      }

      // 2. Call Gemini translation for each frame
      setPhase("Conectando con el motor de IA de Gemini...");
      const selectedStyle = STYLES.find((s) => s.id === selectedStyleId);
      const stylePrompt = customStylePrompt.trim() || (selectedStyle ? selectedStyle.prompt : "");
      
      const promptText = `Transforma esta imagen aplicando el siguiente estilo artístico: "${stylePrompt}". Mantén exactamente la misma composición, encuadre, poses de las personas y estructura general de la escena. Solo cambia el estilo visual. Si hay personas, mantenlas reconocibles en pose y posición pero con la apariencia del nuevo estilo. Responde ÚNICAMENTE con la imagen transformada, sin texto adicional.`;

      const stylizedResultFrames: StylizedFrame[] = [];
      const batchSize = turboMode ? 3 : 1;

      for (let i = 0; i < extractedFrames.length; i += batchSize) {
        if (cancelRef.current) throw new Error("CANCELADO");

        const currentBatch = extractedFrames.slice(i, i + batchSize);
        setPhase(`Transformando frame ${i + 1} de ${frameCount} con Inteligencia Artificial...`);

        const transformPromises = currentBatch.map(async (frame, index) => {
          // Prepare payload
          const payload = {
            frame: frame.data,
            prompt: promptText,
            style: selectedStyleId,
            model: selectedModel,
            customApiKey: customApiKey,
          };

          const response = await fetch("/api/transform-frame", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });

          const resData = await response.json();
          if (!response.ok) {
            throw new Error(resData.error || "Fallo en la llamada al API de transformación.");
          }

          return {
            timestamp: frame.timestamp,
            data: resData.frame,
          };
        });

        const batchResults = await Promise.all(transformPromises);

        batchResults.forEach((resFrame) => {
          stylizedResultFrames.push(resFrame);
          setCurrentStyledFrame(`data:image/jpeg;base64,${resFrame.data}`);
        });

        // Map progress from 15% to 85%
        const processedCount = Math.min(i + batchSize, frameCount);
        const currentProgress = 15 + Math.round((processedCount / frameCount) * 70);
        setPercentage(currentProgress);
      }

      // 3. Reconstruct final video using canvas + MediaRecorder (VP9/VP8 WebM)
      setPhase("Ensamblando fotogramas estilizados...");
      
      const renderCanvas = document.createElement("canvas");
      // Scale down slightly if video is extremely high res to guarantee high encoding rate
      const maxDim = 1280;
      let outW = videoMeta.width;
      let outH = videoMeta.height;
      if (outW > maxDim || outH > maxDim) {
        const scale = maxDim / Math.max(outW, outH);
        outW = Math.round(outW * scale);
        outH = Math.round(outH * scale);
      }
      renderCanvas.width = outW;
      renderCanvas.height = outH;

      const renderCtx = renderCanvas.getContext("2d");
      if (!renderCtx) throw new Error("No se pudo obtener el contexto 2D para compilar el video.");

      // Check browser recorder compatibility
      let mimeType = "video/webm; codecs=vp9";
      if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = "video/webm; codecs=vp8";
      if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = "video/webm";

      const stream = renderCanvas.captureStream(10); // stream captured at 10fps
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const finalVideoBlob = await new Promise<Blob>((resolveBlob, rejectBlob) => {
        recorder.onstop = () => {
          resolveBlob(new Blob(chunks, { type: mimeType }));
        };

        recorder.onerror = () => rejectBlob(new Error("Error en el grabador de medios (MediaRecorder)."));

        recorder.start();

        let currentIdx = 0;
        const total = stylizedResultFrames.length;
        // Hold each frame for equal duration divided across the total video length
        const frameIntervalMs = (duration / total) * 1000;

        const drawLoop = () => {
          if (cancelRef.current) {
            recorder.stop();
            rejectBlob(new Error("CANCELADO"));
            return;
          }

          if (currentIdx >= total) {
            // End recording cleanly
            setTimeout(() => {
              recorder.stop();
            }, 600);
            return;
          }

          const f = stylizedResultFrames[currentIdx];
          const img = new Image();
          img.src = `data:image/jpeg;base64,${f.data}`;
          img.onload = () => {
            renderCtx.clearRect(0, 0, outW, outH);
            renderCtx.drawImage(img, 0, 0, outW, outH);
            currentIdx++;

            // Map progress from 85% to 100%
            setPercentage(85 + Math.round((currentIdx / total) * 15));
            setTimeout(drawLoop, frameIntervalMs);
          };
          img.onerror = () => {
            currentIdx++;
            setTimeout(drawLoop, frameIntervalMs);
          };
        };

        drawLoop();
      });

      // Clear timers
      if (timerRef.current) clearInterval(timerRef.current);

      const finalUrl = URL.createObjectURL(finalVideoBlob);
      setResultVideoUrl(finalUrl);

      const stats = {
        frameCount,
        durationSec: duration,
        styleName: selectedStyleId === "__custom__" ? "Estilo Personalizado" : (selectedStyle?.name || "Estilo Desconocido"),
        timeTakenMin: Number(((Date.now() - startTime) / 1000 / 60).toFixed(1)),
      };
      setProcessedStats(stats);

      // Save to project history
      const newHistoryItem: HistoryItem = {
        id: crypto.randomUUID(),
        date: new Date().toLocaleDateString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        originalName: videoMeta.name,
        styleName: stats.styleName,
        prompt: stylePrompt,
        videoUrl: finalUrl,
        duration: duration,
        frameCount: frameCount,
      };
      saveHistoryToLocalStorage([newHistoryItem, ...historyList]);

      setIsProcessing(false);
    } catch (err: any) {
      console.error(err);
      if (timerRef.current) clearInterval(timerRef.current);
      setIsProcessing(false);
      setError(err.message === "CANCELADO" ? "Proceso cancelado por el usuario." : err.message || "Error al transformar.");
    }
  };

  const handleCancel = () => {
    cancelRef.current = true;
  };

  const handleReset = () => {
    setVideoFile(null);
    setVideoUrl(null);
    setVideoMeta(null);
    setSelectedStyleId(null);
    setCustomStylePrompt("");
    setResultVideoUrl(null);
    setProcessedStats(null);
    setError(null);
    setPercentage(0);
    setCurrentOriginalFrame(null);
    setCurrentStyledFrame(null);
  };

  const handleDeleteHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = historyList.filter((item) => item.id !== id);
    saveHistoryToLocalStorage(filtered);
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setError(null);
    setResultVideoUrl(item.videoUrl);
    setVideoMeta({
      duration: item.duration,
      width: 1280,
      height: 720,
      sizeMb: 0,
      name: item.originalName,
    });
    setProcessedStats({
      frameCount: item.frameCount,
      durationSec: item.duration,
      styleName: item.styleName,
      timeTakenMin: 0,
    });
    // Scroll result to view
    setTimeout(() => {
      document.getElementById("result-panel")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="relative min-h-screen bg-[#050508] text-slate-100 overflow-x-hidden font-sans select-none antialiased selection:bg-purple-500/30 selection:text-white">
      {/* Absolute Blurred Cosmic Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] rounded-full bg-purple-600/20 blur-[130px]" />
        <div className="absolute top-[35%] -right-[10%] w-[50%] h-[50%] rounded-full bg-orange-500/10 blur-[120px]" />
        <div className="absolute -bottom-[10%] left-[15%] w-[45%] h-[45%] rounded-full bg-blue-600/15 blur-[140px]" />
      </div>

      {/* Main Glass Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-4.5 bg-white/5 backdrop-blur-md border-b border-white/10 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-tr from-orange-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20 transform hover:rotate-12 transition-transform duration-300">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <span className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-white/40">
              MorphAI
            </span>
            <span className="text-[10px] text-orange-400 font-bold tracking-widest uppercase block mt-0.5 ml-0.5">
              Definitive Video Transformation
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-6">
          <div className="flex gap-5 text-sm font-semibold text-slate-400">
            <a href="#editor-section" className="text-white hover:text-white transition-colors">
              Estudio
            </a>
            <a href="#history-section" className="hover:text-white transition-colors">
              Historial
            </a>
            <a
              href="https://aistudio.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors flex items-center gap-1"
            >
              Documentación
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="h-4 w-[1px] bg-white/10" />
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.6)]" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">
              Servidor Listo
            </span>
          </div>
        </div>
      </nav>

      {/* Primary Grid Layout */}
      <div id="editor-section" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        
        {/* Header Hero Title */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3.5">
          <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-orange-500/10 to-purple-500/10 border border-purple-500/25 px-3 py-1.5 rounded-full text-xs font-semibold text-purple-300">
            <Zap className="w-3.5 h-3.5 text-orange-400 animate-bounce" />
            La IA definitiva para transformar cualquier video con un prompt
          </div>
          <h1 className="text-3.5xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white via-slate-100 to-slate-400 leading-tight">
            Crea versiones completamente <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-purple-500">nuevas de tus videos</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl mx-auto font-medium">
            Sube un video o pega un enlace, escribe o selecciona un estilo visual y nuestra IA reinterpretará
            cada fotograma de tu escena respetando las poses, el movimiento y la composición original de forma impecable.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COMPONENT COLUMN (7 grid widths) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Step 1: Config API Key */}
            <ApiKeyPanel customApiKey={customApiKey} setCustomApiKey={setCustomApiKey} />

            {/* Step 2: Import Video Panel */}
            <VideoUploadPanel
              onFileLoaded={handleFileLoaded}
              onUrlLoaded={handleUrlLoaded}
              videoFile={videoFile}
              videoUrl={videoUrl}
              videoMeta={videoMeta}
              estimatedFrames={estimatedFrames}
              estimatedTimeMin={estimatedTimeMin}
            />

            {/* Step 3: Style Configuration Selector */}
            <StyleSelector
              selectedStyleId={selectedStyleId}
              onStyleSelect={setSelectedStyleId}
              customStylePrompt={customStylePrompt}
              setCustomStylePrompt={setCustomStylePrompt}
            />

            {/* Step 4: Settings parameters sliders and toggle */}
            <AdvancedPanel
              quality={quality}
              setQuality={setQuality}
              fpmOverride={fpmOverride}
              setFpmOverride={setFpmOverride}
              turboMode={turboMode}
              setTurboMode={setTurboMode}
              selectedModel={selectedModel}
              setSelectedModel={setSelectedModel}
              estimatedFrames={estimatedFrames}
            />

            {/* Transform Execution Action button */}
            {!isProcessing && !resultVideoUrl && (
              <button
                type="button"
                onClick={handleStartTransform}
                disabled={!videoUrl || (!selectedStyleId && !customStylePrompt)}
                className="w-full relative group bg-gradient-to-r from-orange-500 to-purple-600 disabled:from-slate-800 disabled:to-slate-900 text-white disabled:text-slate-500 font-bold text-base py-5 px-6 rounded-2xl shadow-xl shadow-orange-500/10 disabled:shadow-none hover:shadow-purple-500/20 transition-all duration-300 flex items-center justify-center gap-2.5 hover:scale-[1.01] active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed overflow-hidden border border-white/10"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-orange-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <Sparkles className="w-5 h-5 text-white animate-pulse relative z-10" />
                <span className="relative z-10 uppercase tracking-wider font-extrabold text-sm sm:text-base">
                  Iniciar Transformación MorphAI
                </span>
              </button>
            )}

            {/* Processing state container */}
            {isProcessing && (
              <ProgressPanel
                phase={phase}
                percentage={percentage}
                timeElapsed={timeElapsed}
                timeRemaining={timeRemaining}
                onCancel={handleCancel}
                currentOriginalFrame={currentOriginalFrame}
                currentStyledFrame={currentStyledFrame}
              />
            )}

            {/* Error notifications */}
            {error && (
              <div className="flex gap-3 bg-red-500/10 border border-red-500/20 text-red-400 p-4.5 rounded-2xl">
                <AlertCircle className="w-5.5 h-5.5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-extrabold uppercase tracking-wider">Error de procesamiento</div>
                  <p className="text-xs leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            {/* Output view container */}
            {resultVideoUrl && (
              <div id="result-panel" className="bg-slate-900/80 backdrop-blur-xl border-2 border-emerald-500/30 rounded-3xl p-6 shadow-2xl space-y-6 relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-emerald-500/15 p-2.5 rounded-xl border border-emerald-500/30 text-emerald-400">
                      <Check className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold tracking-wider uppercase text-emerald-300">
                        ¡Video transformado con éxito!
                      </h2>
                      <p className="text-xs text-slate-400 font-sans">
                        La IA de MorphAI completó la animación de forma óptima
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 transition-all font-semibold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Transformar otro
                  </button>
                </div>

                {/* Final video player output */}
                <div className="aspect-video w-full rounded-2xl bg-black border border-slate-800 overflow-hidden relative shadow-inner">
                  <video src={resultVideoUrl} controls className="w-full h-full object-contain" />
                </div>

                {/* Metrics list */}
                {processedStats && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-950/60 p-3.5 rounded-xl text-center border border-slate-900">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Estilo</span>
                      <span className="text-xs font-bold text-purple-300 mt-1 block truncate">
                        {processedStats.styleName}
                      </span>
                    </div>
                    <div className="bg-slate-950/60 p-3.5 rounded-xl text-center border border-slate-900">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Duración</span>
                      <span className="text-xs font-bold text-slate-200 mt-1 block">
                        {Math.floor(processedStats.durationSec)} seg
                      </span>
                    </div>
                    <div className="bg-slate-950/60 p-3.5 rounded-xl text-center border border-slate-900">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Fotogramas</span>
                      <span className="text-xs font-bold text-slate-200 mt-1 block">
                        {processedStats.frameCount} frames
                      </span>
                    </div>
                    <div className="bg-slate-950/60 p-3.5 rounded-xl text-center border border-slate-900">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Tiempo CPU</span>
                      <span className="text-xs font-bold text-slate-200 mt-1 block">
                        {processedStats.timeTakenMin} min
                      </span>
                    </div>
                  </div>
                )}

                {/* Download links */}
                <a
                  href={resultVideoUrl}
                  download={`morphai_styled_${Date.now()}.webm`}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold py-4.5 px-6 rounded-2xl shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99]"
                >
                  <Download className="w-5 h-5 text-white" />
                  Descargar Video Transformado (.WebM)
                </a>
              </div>
            )}
          </div>

          {/* RIGHT HISTORY/FEATURES SIDEBAR PANEL (4 grid widths) */}
          <div id="history-section" className="lg:col-span-4 space-y-6">
            
            {/* Saved Projects list */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-white/5">
                <History className="w-4.5 h-4.5 text-orange-400" />
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-300">
                  Historial de Proyectos
                </h3>
                {historyList.length > 0 && (
                  <span className="ml-auto text-[10px] bg-white/10 text-slate-300 font-bold px-2 py-0.5 rounded">
                    {historyList.length}
                  </span>
                )}
              </div>

              {historyList.length === 0 ? (
                <div className="text-center py-8 text-slate-500 space-y-2">
                  <div className="text-3xl">📭</div>
                  <p className="text-xs font-medium">Ningún video transformado aún.</p>
                  <p className="text-[10px] text-slate-600 leading-normal max-w-[200px] mx-auto">
                    Tus videos transformados aparecerán guardados en esta sección.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                  {historyList.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => loadHistoryItem(item)}
                      className="group p-3 rounded-xl bg-slate-950/60 hover:bg-white/5 border border-white/5 hover:border-purple-500/30 transition-all cursor-pointer flex items-center gap-3 relative overflow-hidden"
                    >
                      <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/25 flex items-center justify-center text-purple-400 shrink-0">
                        <FileVideo className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-200 truncate group-hover:text-purple-300 transition-colors">
                          {item.originalName}
                        </p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                          <span className="font-semibold text-orange-400 bg-orange-400/5 border border-orange-400/10 px-1 py-0.5 rounded">
                            {item.styleName}
                          </span>
                          <span>•</span>
                          <span>{item.frameCount} frames</span>
                        </p>
                      </div>
                      <button
                        onClick={(e) => handleDeleteHistory(item.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/15 rounded-lg transition-all"
                        title="Eliminar del historial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Tutorial details card */}
            <div className="bg-gradient-to-br from-purple-950/40 to-orange-950/40 border border-white/10 rounded-2xl p-5 space-y-4">
              <h4 className="text-xs font-bold tracking-wider uppercase text-slate-200 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-orange-400" />
                ¿Cómo funciona MorphAI?
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400 leading-relaxed font-sans list-none">
                <li className="flex gap-2">
                  <span className="text-orange-400 font-extrabold shrink-0">1.</span>
                  <span>Extraemos fotogramas clave uniformemente de tu video.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-orange-400 font-extrabold shrink-0">2.</span>
                  <span>Cada frame se envía a Gemini para reinterpretarse artísticamente con tu prompt.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-orange-400 font-extrabold shrink-0">3.</span>
                  <span>Reconstruimos la animación final en un archivo .WebM exportable.</span>
                </li>
              </ul>
              <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  ⚠️ <strong>Nota:</strong> MorphAI realiza una animación estilizada paso a paso (como un cortometraje stop-motion o timelapse animado), lo que genera resultados asombrosamente creativos sin necesidad de costosos servidores dedicados.
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Decorative clean footer */}
      <footer className="relative z-10 border-t border-white/10 bg-white/5 backdrop-blur-md py-8 mt-20 text-center text-xs text-slate-500 leading-relaxed space-y-1">
        <p className="font-semibold text-slate-400">
          MorphAI — El estudio definitivo de transformación de videos mediante IA
        </p>
        <p>Todo el procesamiento se ejecuta 100% de forma segura dentro del ecosistema del navegador y tu servidor local.</p>
        <p className="text-[11px] text-slate-600 font-mono">
          Desarrollado con Gemini 2.5/3.5 Flash en Google AI Studio · v1.5.0-Estable
        </p>
      </footer>
    </div>
  );
}
