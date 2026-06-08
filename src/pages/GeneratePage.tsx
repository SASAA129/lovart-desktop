import { useState, useRef, useCallback } from "react";
import type { Artifact } from "../lib/types";
import { downloadArtifact } from "../lib/commands";

// ─── 三个核心功能 ────────────────────────────────────────────────
type Mode = "edit" | "motion" | "img2vid";

const MODES: { key: Mode; label: string; model: string }[] = [
  { key: "edit", label: "图片编辑", model: "generate_image_gpt_image_2" },
  { key: "motion", label: "动作控制", model: "generate_video_kling_v3" },
  { key: "img2vid", label: "首帧图生视频", model: "generate_video_kling_o1" },
];

const PRESETS: Record<Mode, string[]> = {
  edit: [
    "将参考图中的衣服换到目标人物身上",
    "消除图片中的指定物体",
    "将参考图的风格应用到目标图片上",
  ],
  motion: [
    "保持参考图中人物的姿态和动作",
    "参考图中的人物向前走动",
    "参考图中的人物转身回眸",
    "镜头环绕人物缓慢旋转",
  ],
  img2vid: [
    "人物向前走动",
    "人物转身微笑",
    "镜头缓慢推进",
    "人物挥手打招呼",
  ],
};

// 各模式接受的文件类型
const ACCEPT: Record<Mode, string> = {
  edit: "image/*",
  motion: "image/*,video/*",
  img2vid: "image/*",
};

const MAX_FILES: Record<Mode, number> = {
  edit: 2,
  motion: 3,
  img2vid: 1,
};

const HINT: Record<Mode, string> = {
  edit: "拖拽或点击上传参考图（最多 2 张）",
  motion: "拖拽或点击上传参考图或视频",
  img2vid: "拖拽或点击上传首帧图",
};

// ─── 上传组件（支持图片 + 视频）─────────────────────────────────
function FileUpload({
  files,
  onChange,
  mode,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  mode: Mode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const maxFiles = MAX_FILES[mode];
  const accept = ACCEPT[mode];
  const hint = HINT[mode];

  const handleAdd = useCallback(
    (newFiles: FileList | null) => {
      if (!newFiles) return;
      const arr = Array.from(newFiles).filter(
        (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
      );
      const merged = [...files, ...arr].slice(0, maxFiles);
      onChange(merged);
    },
    [files, maxFiles, onChange]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      handleAdd(e.dataTransfer.files);
    },
    [handleAdd]
  );

  const handleRemove = useCallback(
    (idx: number) => {
      onChange(files.filter((_, i) => i !== idx));
    },
    [files, onChange]
  );

  const isVideo = (f: File) => f.type.startsWith("video/");

  return (
    <div className="upload-section">
      <div
        className="upload-zone"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          style={{ display: "none" }}
          onChange={(e) => handleAdd(e.target.files)}
        />
        <span className="upload-hint">
          {files.length === 0
            ? hint
            : `已上传 ${files.length}/${maxFiles}，点击继续添加`}
        </span>
      </div>

      {files.length > 0 && (
        <div className="upload-thumbnails">
          {files.map((f, i) => (
            <div key={i} className="upload-thumb">
              {isVideo(f) ? (
                <video
                  src={URL.createObjectURL(f)}
                  className="upload-thumb-video"
                  muted
                  playsInline
                />
              ) : (
                <img src={URL.createObjectURL(f)} alt={`ref-${i}`} />
              )}
              <button
                className="upload-thumb-remove"
                onClick={(e) => { e.stopPropagation(); handleRemove(i); }}
              >
                &times;
              </button>
              <span className="upload-thumb-label">
                {isVideo(f) ? "视频" : `图${i + 1}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── 预设模板 ────────────────────────────────────────────────────
function PresetChips({
  presets,
  onSelect,
}: {
  presets: string[];
  onSelect: (text: string) => void;
}) {
  return (
    <div className="preset-chips">
      {presets.map((p) => (
        <button key={p} className="preset-chip" onClick={() => onSelect(p)}>
          {p}
        </button>
      ))}
    </div>
  );
}

// ─── 主组件 ──────────────────────────────────────────────────────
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
  onGenerate: (prompt: string, model: string, attachments?: string[]) => void;
  onConfirm: () => void;
}) {
  const [mode, setMode] = useState<Mode>("edit");
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  const isGenerating = state === "generating" || state === "confirming";
  const currentMode = MODES.find((m) => m.key === mode)!;

  // 文件转 base64
  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.includes(",") ? result.split(",")[1] : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    let attachments: string[] | undefined;
    if (files.length > 0) {
      attachments = await Promise.all(files.map(fileToBase64));
    }
    onGenerate(prompt.trim(), currentMode.model, attachments);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setFiles([]);
    setPrompt("");
  };

  return (
    <div className="generate-page">
      {/* 三模式切换 */}
      <div className="gen-tabs">
        {MODES.map((m) => (
          <button
            key={m.key}
            className={`gen-tab ${mode === m.key ? "active" : ""}`}
            onClick={() => switchMode(m.key)}
            disabled={isGenerating}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* 固定模型显示 */}
      <div className="fixed-model-badge">{currentMode.label} · {currentMode.model.split("_").pop()}</div>

      {/* 文件上传 */}
      <FileUpload files={files} onChange={setFiles} mode={mode} />

      {/* 预设模板 */}
      <PresetChips presets={PRESETS[mode]} onSelect={setPrompt} />

      {/* Prompt */}
      <div className="prompt-area">
        <textarea
          className="prompt-input"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            mode === "edit"
              ? "描述编辑需求，如：将图一的衣服换到图二上..."
              : mode === "motion"
              ? "描述参考图/视频中人物的动作或镜头运动..."
              : "描述视频中人物的动作或镜头运动..."
          }
          disabled={isGenerating}
        />
      </div>

      {/* 生成按钮 */}
      <button
        className="generate-btn"
        onClick={handleGenerate}
        disabled={isGenerating || !prompt.trim() || files.length === 0}
      >
        {isGenerating ? "生成中..." : "开始生成"}
      </button>

      {/* 进度 */}
      {isGenerating && (
        <div className="progress">
          <p className="progress-text">
            <strong>{statusText || "运行中"}</strong> &mdash; 已用时: {elapsed}s
          </p>
        </div>
      )}

      {/* 确认 */}
      {state === "confirming" && (
        <div className="dialog-overlay">
          <div className="dialog">
            <h4>确认生成</h4>
            <p>此操作可能消耗额外额度，是否继续？</p>
            <div className="dialog-actions">
              <button className="btn btn-secondary" onClick={() => window.location.reload()}>取消</button>
              <button className="btn btn-primary" onClick={onConfirm}>确认</button>
            </div>
          </div>
        </div>
      )}

      {error && <p className="error-msg">{error}</p>}

      {state === "done" && resultText && artifacts.length === 0 && (
        <div className="result-text"><p>{resultText}</p></div>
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
                <button className="artifact-download" onClick={() => handleDownload(art)}>下载</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

async function handleDownload(art: Artifact) {
  const ext = art.type === "video" ? "mp4" : art.type === "audio" ? "mp3" : "png";
  const filename = `lovart_${Date.now()}.${ext}`;
  try {
    await downloadArtifact(art.content, filename);
  } catch (e) {
    console.error("Download failed:", e);
  }
}
