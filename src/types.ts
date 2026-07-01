export interface StyleItem {
  id: string;
  emoji: string;
  name: string;
  prompt: string;
}

export interface VideoFrame {
  timestamp: number;
  data: string; // Base64 JPEG
}

export interface StylizedFrame {
  timestamp: number;
  data: string; // Base64 JPEG of the styled output
}

export interface HistoryItem {
  id: string;
  date: string;
  originalName: string;
  styleName: string;
  prompt: string;
  videoUrl: string; // Object URL or Base64 of transformed video
  duration: number;
  frameCount: number;
}
