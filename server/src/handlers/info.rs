use axum::Json;
use serde_json::Value;

use crate::envelope::SuccessEnvelope;
use crate::models::InfoVersionEntry;

pub async fn server_info() -> Json<Value> {
    let entries = vec![
        InfoVersionEntry { key: "minimal_client_version".to_string(), value: "5".to_string() },
        InfoVersionEntry { key: "scheme_version".to_string(), value: "5".to_string() },
    ];
    SuccessEnvelope::<InfoVersionEntry>::new("Success").with_entities(entries).into_json()
}
