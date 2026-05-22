use hmac::{Hmac, Mac};
use sha2::Sha256;

type HmacSha256 = Hmac<Sha256>;

pub fn sign(method: &str, path: &str, access_key: &str, secret_key: &str) -> reqwest::header::HeaderMap {
    let timestamp = chrono::Utc::now().timestamp().to_string();
    let message = format!("{method}\n{path}\n{timestamp}");

    let mut mac = HmacSha256::new_from_slice(secret_key.as_bytes())
        .expect("HMAC can take key of any size");
    mac.update(message.as_bytes());
    let signature = hex::encode(mac.finalize().into_bytes());

    let mut headers = reqwest::header::HeaderMap::new();
    headers.insert("X-Access-Key", access_key.parse().unwrap());
    headers.insert("X-Timestamp", timestamp.parse().unwrap());
    headers.insert("X-Signature", signature.parse().unwrap());
    headers.insert("X-Signed-Method", method.parse().unwrap());
    headers.insert("X-Signed-Path", path.parse().unwrap());
    headers.insert("Content-Type", "application/json".parse().unwrap());

    headers
}
