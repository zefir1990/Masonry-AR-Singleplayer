use std::error::Error;

use axum::extract::{Query, State};
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde::Deserialize;
use serde_json::Value;

use crate::envelope::{error_payload, error_payload_value, SuccessEnvelope};
use crate::session_auth::AuthenticatedHero;
use crate::state::SharedState;

const CATCH_DISTANCE_LIMIT: f64 = 0.002;

#[derive(Debug, Deserialize)]
pub struct CatchEntityQuery {
    pub uuid: Option<String>,
}

pub async fn catch_entity(
    State(state): State<SharedState>,
    Query(query): Query<CatchEntityQuery>,
    hero: AuthenticatedHero,
) -> Response {
    let operation_result: Result<Value, Box<dyn Error + Send + Sync>> = async {
        let hero_entity = state.entity_store.get_entity(&hero.public_uuid).await?;
        let hero_document = state.hero_repository.find_by_public_uuid(&hero.public_uuid).await?;
        let target_entity = match &query.uuid {
            Some(uuid) => state.entity_store.get_entity(uuid).await?,
            None => None,
        };

        let (Some(hero_entity), Some(hero_document), Some(target_entity)) = (hero_entity, hero_document, target_entity) else {
            return Ok(error_payload_value(4, "Not found"));
        };

        let hero_latitude = coordinate_of(&hero_entity, "latitude");
        let hero_longitude = coordinate_of(&hero_entity, "longitude");
        let target_latitude = coordinate_of(&target_entity, "latitude");
        let target_longitude = coordinate_of(&target_entity, "longitude");

        let squared_latitude_delta = (hero_latitude - target_latitude).powi(2);
        let squared_longitude_delta = (hero_longitude - target_longitude).powi(2);
        if (squared_latitude_delta + squared_longitude_delta).sqrt() > CATCH_DISTANCE_LIMIT {
            return Ok(error_payload_value(6, "Too far"));
        }

        let target_balance = target_entity.get("balance").and_then(|value| value.parse::<f64>().ok()).unwrap_or(0.0);
        let updated_balance = hero_document.balance + target_balance;
        state.hero_repository.set_balance(&hero.public_uuid, updated_balance).await?;

        if let Some(target_uuid) = &query.uuid {
            state.entity_store.delete_entity(target_uuid).await?;
        }

        Ok(SuccessEnvelope::<Value>::new("Caught").into_payload())
    }
    .await;

    match operation_result {
        Ok(payload) => Json(payload).into_response(),
        Err(_) => error_payload(5, "DB Error").into_response(),
    }
}

fn coordinate_of(entity_fields: &crate::models::EntityFields, field_name: &str) -> f64 {
    entity_fields
        .get(field_name)
        .and_then(|value| value.parse::<f64>().ok())
        .unwrap_or(0.0)
}
