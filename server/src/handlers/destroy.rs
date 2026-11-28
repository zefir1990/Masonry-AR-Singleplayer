use std::error::Error;

use axum::extract::{Query, State};
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde::Deserialize;
use serde_json::Value;

use crate::envelope::{error_payload, error_payload_value, SuccessEnvelope};
use crate::session_auth::AuthenticatedHero;
use crate::state::SharedState;

#[derive(Debug, Deserialize)]
pub struct DestroyQuery {
    pub uuid: Option<String>,
}

pub async fn destroy_entity(
    State(state): State<SharedState>,
    Query(query): Query<DestroyQuery>,
    _hero: AuthenticatedHero,
) -> Response {
    let Some(uuid) = query.uuid else {
        return error_payload(1, "Missing UUID").into_response();
    };

    let operation_result: Result<Value, Box<dyn Error + Send + Sync>> = async {
        let building_was_deleted = state.building_repository.delete_by_uuid(&uuid).await?;
        if building_was_deleted {
            return Ok(SuccessEnvelope::<Value>::new("Destroyed building").into_payload());
        }
        let entity_exists = state.entity_store.get_entity(&uuid).await?.is_some();
        if entity_exists {
            state.entity_store.delete_entity(&uuid).await?;
            return Ok(SuccessEnvelope::<Value>::new("Destroyed entity").into_payload());
        }
        Ok(error_payload_value(4, "Not found"))
    }
    .await;

    match operation_result {
        Ok(payload) => Json(payload).into_response(),
        Err(_) => error_payload(5, "DB Error").into_response(),
    }
}
