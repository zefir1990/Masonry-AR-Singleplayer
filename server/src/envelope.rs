use axum::Json;
use serde::Serialize;
use serde_json::{json, Value};

#[derive(Debug, Serialize)]
pub struct SuccessEnvelope<T: Serialize> {
    code: i64,
    message: String,
    #[serde(rename = "heroUUID", skip_serializing_if = "Option::is_none")]
    hero_uuid: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    entities: Option<Vec<T>>,
}

impl<T: Serialize> SuccessEnvelope<T> {
    pub fn new(message: impl Into<String>) -> Self {
        Self {
            code: 0,
            message: message.into(),
            hero_uuid: None,
            entities: None,
        }
    }

    pub fn with_hero_uuid(mut self, hero_uuid: String) -> Self {
        self.hero_uuid = Some(hero_uuid);
        self
    }

    pub fn with_entities(mut self, entities: Vec<T>) -> Self {
        self.entities = Some(entities);
        self
    }

    pub fn into_json(self) -> Json<Value> {
        Json(self.into_payload())
    }

    pub fn into_payload(self) -> Value {
        serde_json::to_value(self).unwrap_or_else(|_| error_payload_value(5, "Envelope serialization failure"))
    }
}

pub fn error_payload(code: i64, message: impl Into<String>) -> Json<Value> {
    Json(error_payload_value(code, message))
}

pub fn error_payload_value(code: i64, message: impl Into<String>) -> Value {
    json!({
        "code": code,
        "message": message.into(),
        "entities": []
    })
}
