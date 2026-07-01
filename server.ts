import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
// Hardcoded to 3000 for Google AI Studio sandbox container reverse-proxy enrouting
const PORT = 3000;

// Set up large payload parsing since we are transmitting base64 images
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// API Endpoint to transform a single frame
app.post("/api/transform-frame", async (req, res) => {
  try {
    const { frame, prompt, style, model, customApiKey } = req.body;

    if (!frame) {
      res.status(400).json({ error: "Missing frame data" });
      return;
    }

    // Determine API Key: prefer custom user key if supplied, otherwise fall back to environment key
    const apiKey = (customApiKey && customApiKey.trim()) || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      res.status(400).json({
        error: "Falta la API Key. Por favor introduce tu API Key en la interfaz de usuario o configúrala en el panel de secretos del servidor.",
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const selectedModel = model || "gemini-2.5-flash-image";

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: [
        { text: prompt },
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: frame,
          },
        },
      ],
      config: {
        responseModalities: ["IMAGE"],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts || [];
    let transformedImageBase64: string | null = null;

    for (const part of parts) {
      if (part.inlineData?.data) {
        transformedImageBase64 = part.inlineData.data;
        break;
      }
    }

    if (!transformedImageBase64) {
      // If we didn't get an image back, let's check if there is a text explanation (e.g., safety filters)
      const textResponse = response.text || "No se pudo transformar la imagen. El modelo no devolvió ningún frame estilizado.";
      res.status(500).json({
        error: "La IA no devolvió un frame de imagen. Respuesta del modelo: " + textResponse,
      });
      return;
    }

    res.json({
      success: true,
      frame: transformedImageBase64,
    });
  } catch (error: any) {
    console.error("Frame transformation error:", error);
    res.status(500).json({
      error: error.message || "Error interno al procesar el frame con Gemini.",
    });
  }
});

// Configure Vite middleware or serve static files
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[MorphAI] Server running on http://0.0.0.0:${PORT}`);
  });
}

setupVite();
