use serde::Serialize;

#[derive(Debug, thiserror::Error)]
pub enum LovartError {
    #[error("Authentication failed: {0}")]
    Auth(String),

    #[error("Rate limited, retry after {0}s")]
    RateLimit(u64),

    #[error("API error ({code}): {message}")]
    Api { code: i64, message: String },

    #[error("Request failed: {0}")]
    Request(#[from] reqwest::Error),

    #[error("Generation timed out after {0}s")]
    Timeout(u64),

    #[error("Confirmation required for thread {0}")]
    ConfirmRequired(String),
}

impl Serialize for LovartError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}
