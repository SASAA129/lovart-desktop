use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatRequest {
    pub prompt: String,
    pub project_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attachments: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub prefer_models: Option<std::collections::HashMap<String, Vec<String>>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub include_tools: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub exclude_tools: Option<Vec<String>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ChatResponse {
    pub thread_id: String,
    #[serde(default)]
    pub status: Option<String>,
    #[serde(default)]
    pub items: Option<Vec<ResponseItem>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ResponseItem {
    #[serde(rename = "type")]
    pub item_type: String,
    #[serde(default)]
    pub text: Option<String>,
    #[serde(default)]
    pub artifacts: Option<Vec<Artifact>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Artifact {
    #[serde(rename = "type")]
    pub artifact_type: String,
    pub content: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct StatusResponse {
    pub thread_id: String,
    pub status: String,
    #[serde(default)]
    pub pending_confirmation: Option<serde_json::Value>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ResultResponse {
    pub thread_id: String,
    #[serde(default)]
    pub status: Option<String>,
    #[serde(default)]
    pub items: Option<Vec<ResponseItem>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModeResponse {
    #[serde(default)]
    pub mode: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Credentials {
    pub access_key: String,
    pub secret_key: String,
    #[serde(default)]
    pub project_id: String,
}
