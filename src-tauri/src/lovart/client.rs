use crate::lovart::auth;
use crate::lovart::error::LovartError;
use crate::lovart::models::*;
use reqwest::Client;
use std::time::Duration;

const BASE_URL: &str = "https://lgw.lovart.ai";
const API_PREFIX: &str = "/v1/openapi";

pub struct LovartClient {
    http: Client,
    access_key: String,
    secret_key: String,
}

impl LovartClient {
    pub fn new(access_key: &str, secret_key: &str) -> Self {
        let http = Client::builder()
            .timeout(Duration::from_secs(30))
            .build()
            .expect("Failed to create HTTP client");
        Self {
            http,
            access_key: access_key.to_string(),
            secret_key: secret_key.to_string(),
        }
    }

    /// Extract the `data` field from the API response envelope.
    fn extract_data(val: &serde_json::Value) -> serde_json::Value {
        val.get("data").cloned().unwrap_or_else(|| val.clone())
    }

    async fn request(
        &self,
        method: &str,
        path: &str,
        body: Option<impl serde::Serialize>,
    ) -> Result<serde_json::Value, LovartError> {
        let full_path = format!("{API_PREFIX}{path}");
        let url = format!("{BASE_URL}{full_path}");
        let headers = auth::sign(method, &full_path, &self.access_key, &self.secret_key);

        let req = match method {
            "POST" => self.http.post(&url).headers(headers),
            "GET" => self.http.get(&url).headers(headers),
            _ => return Err(LovartError::Api { code: 0, message: format!("Unsupported method: {method}") }),
        };

        let req = if let Some(b) = &body {
            let json = serde_json::to_string(&b).unwrap_or_else(|e| format!("{{\"serialize_error\": \"{e}\"}}"));
            req.body(json).header("Content-Type", "application/json")
        } else {
            req
        };

        let resp = req.send().await?;

        let status = resp.status();
        let text = resp.text().await.map_err(LovartError::Request)?;

        if status.as_u16() == 401 || status.as_u16() == 403 {
            return Err(LovartError::Auth(text));
        }
        if status.as_u16() == 429 {
            let retry = text.parse::<u64>().unwrap_or(60);
            return Err(LovartError::RateLimit(retry));
        }
        if !status.is_success() {
            let val: serde_json::Value = serde_json::from_str(&text).unwrap_or_default();
            let code = val.get("status").and_then(|v| v.as_str())
                .or_else(|| val.get("status_code").and_then(|v| v.as_i64()).map(|_| "error"))
                .unwrap_or("error");
            let msg = val.get("error").and_then(|v| v.as_str()).unwrap_or(&text);
            return Err(LovartError::Api { code: status.as_u16() as i64, message: msg.to_string() });
        }

        let val: serde_json::Value = serde_json::from_str(&text)
            .map_err(|e| LovartError::Api { code: 0, message: e.to_string() })?;
        Ok(val)
    }

    pub async fn chat(&self, req: &ChatRequest) -> Result<ChatResponse, LovartError> {
        let val = self.request("POST", "/chat", Some(req)).await?;
        let data = Self::extract_data(&val);
        let thread_id = data.get("thread_id")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        Ok(ChatResponse {
            thread_id,
            status: data.get("status").and_then(|v| v.as_str()).map(String::from),
            items: data.get("items").cloned().and_then(|v| serde_json::from_value(v).ok()),
        })
    }

    pub async fn check_status(&self, thread_id: &str) -> Result<StatusResponse, LovartError> {
        let path = format!("/chat/status?thread_id={thread_id}");
        let val = self.request("GET", &path, None::<()>).await?;
        let data = Self::extract_data(&val);
        let tid = data.get("thread_id").and_then(|v| v.as_str()).unwrap_or(thread_id).to_string();
        let status = data.get("status").and_then(|v| v.as_str()).unwrap_or("unknown").to_string();
        let pending = data.get("pending_confirmation").cloned();
        Ok(StatusResponse { thread_id: tid, status, pending_confirmation: pending })
    }

    pub async fn get_result(&self, thread_id: &str) -> Result<ResultResponse, LovartError> {
        let path = format!("/chat/result?thread_id={thread_id}");
        let val = self.request("GET", &path, None::<()>).await?;
        let data = Self::extract_data(&val);
        let tid = data.get("thread_id").and_then(|v| v.as_str()).unwrap_or(thread_id).to_string();
        let status = data.get("status").and_then(|v| v.as_str()).map(String::from);
        let items = data.get("items").cloned().and_then(|v| serde_json::from_value(v).ok());
        Ok(ResultResponse { thread_id: tid, status, items })
    }

    pub async fn confirm(&self, thread_id: &str) -> Result<serde_json::Value, LovartError> {
        let path = format!("/chat/confirm?thread_id={thread_id}");
        let val = self.request("POST", &path, None::<()>).await?;
        Ok(Self::extract_data(&val))
    }

    pub async fn set_mode(&self, unlimited: bool) -> Result<serde_json::Value, LovartError> {
        let body = serde_json::json!({ "unlimited": unlimited });
        let val = self.request("POST", "/mode/set", Some(&body)).await?;
        Ok(Self::extract_data(&val))
    }

    pub async fn query_mode(&self) -> Result<ModeResponse, LovartError> {
        let val = self.request("GET", "/mode/query", None::<()>).await?;
        let data = Self::extract_data(&val);
        let mode = data.get("mode").and_then(|v| v.as_str()).map(String::from);
        Ok(ModeResponse { mode })
    }
}
