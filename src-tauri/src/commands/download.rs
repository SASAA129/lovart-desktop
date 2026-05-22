use crate::lovart::error::LovartError;
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
pub async fn download_artifact(
    app: tauri::AppHandle,
    url: String,
    filename: String,
) -> Result<String, LovartError> {
    let path = app.dialog().file()
        .set_file_name(&filename)
        .blocking_save_file();

    let path = match path {
        Some(p) => p,
        None => return Err(LovartError::Api { code: 0, message: "Cancelled".into() }),
    };

    let resp = reqwest::get(&url).await?;
    let bytes = resp.bytes().await?;

    let path_str = path.as_path().unwrap().to_string_lossy().into_owned();
    std::fs::write(&path_str, &bytes)
        .map_err(|e| LovartError::Api { code: 0, message: e.to_string() })?;

    Ok(path_str)
}
