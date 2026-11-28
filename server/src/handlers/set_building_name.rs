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
pub struct SetBuildingNameQuery {
    pub uuid: Option<String>,
    pub name: Option<String>,
}

pub async fn set_building_name(
    State(state): State<SharedState>,
    Query(query): Query<SetBuildingNameQuery>,
    hero: AuthenticatedHero,
) -> Response {
    let operation_result: Result<Value, Box<dyn Error + Send + Sync>> = async {
        let hero_entity = state.entity_store.get_entity(&hero.public_uuid).await?;
        let building = match &query.uuid {
            Some(uuid) => state.building_repository.find_by_uuid(uuid).await?,
            None => None,
        };

        let can_rename = hero_entity
            .as_ref()
            .zip(building.as_ref())
            .zip(query.name.as_ref())
            .is_some_and(|((hero_entity, building), _)| {
                building.owner_uuid == hero_entity.get("uuid").map(String::as_str).unwrap_or_default()
            });

        if !can_rename {
            return Ok(error_payload_value(7, "Cannot rename"));
        }

        state
            .building_repository
            .set_name(query.uuid.as_deref().unwrap_or_default(), query.name.as_deref().unwrap_or_default())
            .await?;
        Ok(SuccessEnvelope::<Value>::new("Renamed").into_payload())
    }
    .await;

    match operation_result {
        Ok(payload) => Json(payload).into_response(),
        Err(_) => error_payload(5, "DB Error").into_response(),
    }
}
