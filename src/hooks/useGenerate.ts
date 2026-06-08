import { useState, useCallback } from "react";
import { listen } from "@tauri-apps/api/event";
import type { Artifact, GenStatusEvent, GenCompleteEvent, GenErrorEvent } from "../lib/types";
import { startGeneration, confirmGeneration } from "../lib/commands";

type GenState = "idle" | "generating" | "confirming" | "done" | "error";

export function useGenerate() {
  const [state, setState] = useState<GenState>("idle");
  const [threadId, setThreadId] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [resultText, setResultText] = useState("");
  const [error, setError] = useState("");

  const generate = useCallback(async (prompt: string, model: string, attachments?: string[]) => {
    setState("generating");
    setArtifacts([]);
    setResultText("");
    setError("");
    setElapsed(0);

    // Listen for events
    const unlistenStatus = await listen<GenStatusEvent>("generation-status", (e) => {
      setElapsed(e.payload.elapsed);
      setStatusText(e.payload.status);
    });
    const unlistenComplete = await listen<GenCompleteEvent>("generation-complete", (e) => {
      setArtifacts(e.payload.artifacts);
      setResultText(e.payload.text ?? "");
      setState("done");
      unlistenStatus();
      unlistenComplete();
      unlistenError();
      unlistenConfirm();
    });
    const unlistenError = await listen<GenErrorEvent>("generation-error", (e) => {
      setError(e.payload.error);
      setState("error");
      unlistenStatus();
      unlistenComplete();
      unlistenError();
      unlistenConfirm();
    });
    const unlistenConfirm = await listen("generation-confirm", (_e: any) => {
      setState("confirming");
      setStatusText("pending confirmation");
    });

    try {
      const tid = await startGeneration(prompt, model, attachments);
      setThreadId(tid);
    } catch (e: any) {
      setError(e.toString());
      setState("error");
      unlistenStatus();
      unlistenComplete();
      unlistenError();
      unlistenConfirm();
    }
  }, []);

  const confirm = useCallback(async () => {
    try {
      await confirmGeneration(threadId);
      setState("generating");
      setStatusText("confirmed, generating...");
    } catch (e: any) {
      setError(e.toString());
      setState("error");
    }
  }, [threadId]);

  return { state, elapsed, statusText, artifacts, resultText, error, generate, confirm, threadId };
}
