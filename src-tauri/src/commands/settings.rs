use tauri::AppHandle;
use tauri_plugin_store::StoreExt;
use crate::lovart::models::Credentials;

#[tauri::command]
pub async fn save_credentials(app: AppHandle, access_key: String, secret_key: String, project_id: String) -> Result<(), String> {
    let store = app.store("credentials.json").map_err(|e| e.to_string())?;
    store.set("access_key", access_key);
    store.set("secret_key", secret_key);
    store.set("project_id", project_id);
    store.save().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn load_credentials(app: AppHandle) -> Result<Credentials, String> {
    let store = app.store("credentials.json").map_err(|e| e.to_string())?;
    let access_key = store
        .get("access_key")
        .and_then(|v| v.as_str().map(String::from))
        .unwrap_or_default();
    let secret_key = store
        .get("secret_key")
        .and_then(|v| v.as_str().map(String::from))
        .unwrap_or_default();
    let project_id = store
        .get("project_id")
        .and_then(|v| v.as_str().map(String::from))
        .unwrap_or_default();
    Ok(Credentials { access_key, secret_key, project_id })
}
