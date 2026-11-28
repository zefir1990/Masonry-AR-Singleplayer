use axum::Json;
use serde_json::Value;

use crate::envelope::SuccessEnvelope;

pub async fn poll_purchased_coins() -> Json<Value> {
    SuccessEnvelope::<Value>::new("No coins").into_json()
}
