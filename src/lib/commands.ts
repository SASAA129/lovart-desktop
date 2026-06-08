import { invoke } from "@tauri-apps/api/core";
import type { Credentials } from "./types";

export function saveCredentials(ak: string, sk: string, projectId: string): Promise<void> {
  return invoke("save_credentials", { accessKey: ak, secretKey: sk, projectId });
}

export function loadCredentials(): Promise<Credentials> {
  return invoke("load_credentials");
}

export function startGeneration(prompt: string, model: string, attachments?: string[] | null): Promise<string> {
  return invoke("start_generation", { prompt, model, attachments: attachments ?? null });
}

export function confirmGeneration(threadId: string): Promise<void> {
  return invoke("confirm_generation", { threadId });
}

export function setBillingMode(mode: string): Promise<void> {
  return invoke("set_billing_mode", { mode });
}

export function getBillingMode(): Promise<string> {
  return invoke("get_billing_mode");
}

export function downloadArtifact(url: string, filename: string): Promise<string> {
  return invoke("download_artifact", { url, filename });
}
