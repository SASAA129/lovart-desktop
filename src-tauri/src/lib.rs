mod lovart;
mod commands;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            commands::settings::save_credentials,
            commands::settings::load_credentials,
            commands::generate::start_generation,
            commands::generate::confirm_generation,
            commands::generate::set_billing_mode,
            commands::generate::get_billing_mode,
            commands::download::download_artifact,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
