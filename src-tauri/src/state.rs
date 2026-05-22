use std::sync::Mutex;
use std::collections::HashMap;

pub struct AppState {
    pub active_threads: Mutex<HashMap<String, GenerationState>>,
}

pub struct GenerationState {
    pub thread_id: String,
    pub prompt: String,
    pub model: String,
    pub started_at: i64,
    pub status: String,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            active_threads: Mutex::new(HashMap::new()),
        }
    }
}
