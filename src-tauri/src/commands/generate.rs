use tauri::{AppHandle, Emitter, State};
use tauri_plugin_store::StoreExt;
use crate::lovart::client::LovartClient;
use crate::lovart::error::LovartError;
use crate::lovart::models::*;
use crate::state::AppState;

fn get_client(app: &AppHandle) -> Result<LovartClient, LovartError> {
    let store = app.store("credentials.json").map_err(|e| LovartError::Auth(e.to_string()))?;
    let ak = store.get("access_key").and_then(|v| v.as_str().map(String::from)).unwrap_or_default();
    let sk = store.get("secret_key").and_then(|v| v.as_str().map(String::from)).unwrap_or_default();
    if ak.is_empty() || sk.is_empty() {
        return Err(LovartError::Auth("AK/SK not configured".into()));
    }
    Ok(LovartClient::new(&ak, &sk))
}

#[derive(serde::Serialize, Clone)]
struct GenStatusEvent {
    thread_id: String,
    status: String,
    elapsed: u64,
}

#[derive(serde::Serialize, Clone)]
struct GenCompleteEvent {
    thread_id: String,
    artifacts: Vec<Artifact>,
    text: Option<String>,
}

#[derive(serde::Serialize, Clone)]
struct GenErrorEvent {
    thread_id: String,
    error: String,
}

#[tauri::command]
pub async fn start_generation(
    app: AppHandle,
    state: State<'_, AppState>,
    prompt: String,
    model: String,
    attachments: Option<Vec<String>>,
) -> Result<String, LovartError> {
    let client = get_client(&app)?;

    // Read project_id from store
    let store = app.store("credentials.json").map_err(|e| LovartError::Auth(e.to_string()))?;
    let project_id = store.get("project_id").and_then(|v| v.as_str().map(String::from)).unwrap_or_default();
    if project_id.is_empty() {
        return Err(LovartError::Auth("Project ID not configured. Please set it in Settings.".into()));
    }

    let prefer = if model.is_empty() {
        None
    } else {
        let mut m: std::collections::HashMap<String, Vec<String>> = std::collections::HashMap::new();
        if model.starts_with("generate_video") {
            m.insert("VIDEO".into(), vec![model.clone()]);
        } else {
            m.insert("IMAGE".into(), vec![model.clone()]);
        }
        Some(m)
    };

    let req = ChatRequest {
        prompt: prompt.clone(),
        project_id,
        attachments,
        prefer_models: prefer,
        include_tools: None,
        exclude_tools: None,
    };

    let resp = client.chat(&req).await?;
    let thread_id = resp.thread_id.clone();
    let started = chrono::Utc::now().timestamp();

    {
        let mut threads = state.active_threads.lock().unwrap();
        threads.insert(thread_id.clone(), crate::state::GenerationState {
            thread_id: thread_id.clone(),
            prompt: prompt.clone(),
            model: model.clone(),
            started_at: started,
            status: "running".into(),
        });
    }

    // Read credentials for spawned task
    let store = app.store("credentials.json").map_err(|e| LovartError::Auth(e.to_string()))?;
    let ak = store.get("access_key").and_then(|v| v.as_str().map(String::from)).unwrap_or_default();
    let sk = store.get("secret_key").and_then(|v| v.as_str().map(String::from)).unwrap_or_default();

    let app_clone = app.clone();
    let tid = thread_id.clone();

    tokio::spawn(async move {
        let poll_client = LovartClient::new(&ak, &sk);
        let timeout: u64 = 600;
        let interval = 3u64;

        loop {
            tokio::time::sleep(std::time::Duration::from_secs(interval)).await;
            let elapsed = (chrono::Utc::now().timestamp() - started) as u64;

            if elapsed > timeout {
                let _ = app_clone.emit("generation-error", GenErrorEvent {
                    thread_id: tid.clone(),
                    error: format!("Timed out after {timeout}s"),
                });
                break;
            }

            match poll_client.check_status(&tid).await {
                Ok(s) => {
                    let _ = app_clone.emit("generation-status", GenStatusEvent {
                        thread_id: tid.clone(),
                        status: s.status.clone(),
                        elapsed,
                    });

                    match s.status.as_str() {
                        "done" => {
                            match poll_client.get_result(&tid).await {
                                Ok(r) => {
                                    let mut artifacts = Vec::new();
                                    let mut text_parts: Vec<String> = Vec::new();
                                    if let Some(items) = r.items {
                                        for item in items {
                                            if let Some(arts) = item.artifacts {
                                                artifacts.extend(arts);
                                            }
                                            if let Some(t) = item.text {
                                                if !t.is_empty() {
                                                    text_parts.push(t);
                                                }
                                            }
                                        }
                                    }
                                    let text = if text_parts.is_empty() { None } else { Some(text_parts.join("\n")) };
                                    let _ = app_clone.emit("generation-complete", GenCompleteEvent {
                                        thread_id: tid.clone(),
                                        artifacts,
                                        text,
                                    });
                                }
                                Err(e) => {
                                    let _ = app_clone.emit("generation-error", GenErrorEvent {
                                        thread_id: tid.clone(),
                                        error: e.to_string(),
                                    });
                                }
                            }
                            break;
                        }
                        "abort" => {
                            let _ = app_clone.emit("generation-error", GenErrorEvent {
                                thread_id: tid.clone(),
                                error: "Generation aborted".into(),
                            });
                            break;
                        }
                        "pending_confirmation" => {
                            let _ = app_clone.emit("generation-confirm", serde_json::json!({
                                "thread_id": tid,
                            }));
                        }
                        _ => {}
                    }
                }
                Err(e) => {
                    let _ = app_clone.emit("generation-error", GenErrorEvent {
                        thread_id: tid.clone(),
                        error: e.to_string(),
                    });
                    break;
                }
            }
        }
    });

    Ok(thread_id)
}

#[tauri::command]
pub async fn confirm_generation(app: AppHandle, thread_id: String) -> Result<(), LovartError> {
    let client = get_client(&app)?;
    client.confirm(&thread_id).await?;
    Ok(())
}

#[tauri::command]
pub async fn set_billing_mode(app: AppHandle, mode: String) -> Result<(), LovartError> {
    let client = get_client(&app)?;
    let unlimited = mode == "unlimited";
    client.set_mode(unlimited).await?;
    Ok(())
}

#[tauri::command]
pub async fn get_billing_mode(app: AppHandle) -> Result<String, LovartError> {
    let client = get_client(&app)?;
    match client.query_mode().await {
        Ok(resp) => Ok(resp.mode.unwrap_or_else(|| "fast".into())),
        Err(_) => Ok("fast".into()),
    }
}
