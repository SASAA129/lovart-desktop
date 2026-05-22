import { useState } from "react";
import type { Artifact } from "../lib/types";
import { downloadArtifact } from "../lib/commands";

const IMAGE_MODELS = [
  { id: "", label: "Auto" },
  { id: "generate_image_flux_2_max", label: "Flux 2 Max" },
  { id: "generate_image_gpt_image_2", label: "GPT Image 2" },
  { id: "generate_image_midjourney", label: "Midjourney" },
  { id: "generate_image_nano_banana_pro", label: "Nano Banana Pro" },
  { id: "generate_image_imagen_v4", label: "Gemini Imagen 4" },
];

const VIDEO_MODELS = [
  { id: "generate_video_seedance_v2_0", label: "Seedance 2.0" },
  { id: "generate_video_seedance_v2_0_fast", label: "Seedance 2.0 Fast" },
  { id: "generate_video_kling_v3", label: "Kling 3.0" },
  { id: "generate_video_veo3_1", label: "Veo 3.1" },
  { id: "generate_video_sora_v2", label: "Sora 2" },
  { id: "generate_video_hailuo_v2_3", label: "Hailuo 2.3" },
  { id: "generate_video_wan_v2_6", label: "Wan 2.6" },
];

type Category = "IMAGE" | "VIDEO";

export default function GeneratePage({
  state,
  elapsed,
  statusText,
  artifacts,
  resultText,
  error,
  onGenerate,
  onConfirm,
}: {
  state: string;
  elapsed: number;
  statusText: string;
  artifacts: Artifact[];
  resultText: string;
  error: string;
  onGenerate: (prompt: string, model: string) => void;
  onConfirm: () => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState<Category>("IMAGE");
  const [model, setModel] = useState("");

  const models = category === "IMAGE" ? IMAGE_MODELS : VIDEO_MODELS;

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    onGenerate(prompt.trim(), model);
  };

  const handleDownload = async (art: Artifact) => {
    const ext = art.type === "video" ? "mp4" : art.type === "audio" ? "mp3" : "png";
    const filename = `lovart_${Date.now()}.${ext}`;
    try {
      await downloadArtifact(art.content, filename);
    } catch (e) {
      console.error("Download failed:", e);
    }
  };

  const isGenerating = state === "generating" || state === "confirming";

  return (
    <div className="generate-page">
      <div className="prompt-area">
        <textarea
          className="prompt-input"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe what you want to create..."
          disabled={isGenerating}
        />
      </div>

      <div className="model-selector">
        <div className="category-tabs">
          <button
            className={`category-tab ${category === "IMAGE" ? "active" : ""}`}
            onClick={() => { setCategory("IMAGE"); setModel(""); }}
          >Image</button>
          <button
            className={`category-tab ${category === "VIDEO" ? "active" : ""}`}
            onClick={() => { setCategory("VIDEO"); setModel(""); }}
          >Video</button>
        </div>
        <select className="model-select" value={model} onChange={(e) => setModel(e.target.value)} disabled={isGenerating}>
          {models.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
      </div>

      <button className="generate-btn" onClick={handleGenerate} disabled={isGenerating || !prompt.trim()}>
        {isGenerating ? "Generating..." : "Generate"}
      </button>

      {isGenerating && (
        <div className="progress">
          <p className="progress-text">
            <strong>{statusText || "Running"}</strong> &mdash; Elapsed: {elapsed}s
          </p>
        </div>
      )}

      {state === "confirming" && (
        <div className="dialog-overlay">
          <div className="dialog">
            <h4>Confirm Generation</h4>
            <p>This generation may consume additional credits. Proceed?</p>
            <div className="dialog-actions">
              <button className="btn btn-secondary" onClick={() => window.location.reload()}>Cancel</button>
              <button className="btn btn-primary" onClick={onConfirm}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {error && <p className="error-msg">{error}</p>}

      {state === "done" && resultText && artifacts.length === 0 && (
        <div className="result-text">
          <p>{resultText}</p>
        </div>
      )}

      {artifacts.length > 0 && (
        <div className="results">
          {artifacts.map((art, i) => (
            <div key={i} className="artifact-card">
              {art.type === "video" ? (
                <video className="artifact-preview-video" src={art.content} controls />
              ) : (
                <img className="artifact-preview" src={art.content} alt="" />
              )}
              <div className="artifact-footer">
                <span className="artifact-type">{art.type}</span>
                <button className="artifact-download" onClick={() => handleDownload(art)}>Download</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
