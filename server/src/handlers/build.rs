use axum::extract::State;
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde_json::Value;
use uuid::Uuid;

use crate::building_repository::BuildingBlueprint;
use crate::entity_mapping::FIELD_MASONIC_ORDER;
use crate::envelope::{error_payload, SuccessEnvelope};
use crate::models::BuiltBuildingItem;
use crate::session_auth::AuthenticatedHero;
use crate::settings::{BUILDING_PROXIMITY_UNITS, KEY_BUILD_PRICE, KEY_NEW_BUILDING_BALANCE};
use crate::state::SharedState;

const DEFAULT_NAME: &str = "NONE";
const NONE_MASONIC_ORDER: &str = "NONE";
const BUILDING_ENTITY_TYPE: &str = "building";

enum BuildFailure {
    Business { code: i64, message: &'static str },
    Infrastructure,
}

pub async fn build_building(State(state): State<SharedState>, hero: AuthenticatedHero) -> Response {
    match attempt_build(&state, &hero.public_uuid).await {
        Ok(payload) => Json(payload).into_response(),
        Err(BuildFailure::Business { code, message }) => error_payload(code, message).into_response(),
        Err(BuildFailure::Infrastructure) => error_payload(5, "DB Error").into_response(),
    }
}

async fn attempt_build(state: &SharedState, public_uuid: &str) -> Result<Value, BuildFailure> {
    let settings = &state.settings;
    let (build_price, new_building_balance) =
        tokio::join!(settings.numeric_of(KEY_BUILD_PRICE), settings.numeric_of(KEY_NEW_BUILDING_BALANCE));

    let hero_entity = state.entity_store.get_entity(public_uuid).await.map_err(into_infrastructure_failure)?;
    let hero_document = state
        .hero_repository
        .find_by_public_uuid(public_uuid)
        .await
        .map_err(into_infrastructure_failure)?;

    let (Some(hero_entity), Some(hero_document)) = (hero_entity, hero_document) else {
        return Err(BuildFailure::Business { code: 5, message: "Hero error" });
    };

    if hero_document.balance < build_price {
        return Err(BuildFailure::Business { code: 7, message: "Not enough money" });
    }
    if hero_entity.get(FIELD_MASONIC_ORDER).is_some_and(|order| order == NONE_MASONIC_ORDER) {
        return Err(BuildFailure::Business { code: 8, message: "Select order first" });
    }

    let hero_latitude = hero_entity.get("latitude").and_then(|value| value.parse::<f64>().ok()).unwrap_or(0.0);
    let hero_longitude = hero_entity.get("longitude").and_then(|value| value.parse::<f64>().ok()).unwrap_or(0.0);

    let nearby_building_count = state
        .building_repository
        .count_within_distance(hero_latitude, hero_longitude, BUILDING_PROXIMITY_UNITS)
        .await
        .map_err(into_infrastructure_failure)?;
    if nearby_building_count > 0 {
        return Err(BuildFailure::Business { code: 10, message: "Building nearby" });
    }

    let uuid = Uuid::new_v4().to_string();
    let masonic_order = hero_entity.get(FIELD_MASONIC_ORDER).cloned().unwrap_or_else(|| NONE_MASONIC_ORDER.to_string());
    let blueprint = BuildingBlueprint {
        uuid: uuid.clone(),
        name: DEFAULT_NAME.to_string(),
        owner_uuid: hero_document.public_uuid.clone(),
        masonic_order,
        balance: new_building_balance,
        latitude: hero_latitude,
        longitude: hero_longitude,
    };
    state
        .building_repository
        .create(blueprint)
        .await
        .map_err(into_infrastructure_failure)?;

    let updated_balance = hero_document.balance - build_price;
    state
        .hero_repository
        .set_balance(public_uuid, updated_balance)
        .await
        .map_err(into_infrastructure_failure)?;

    let built_item = BuiltBuildingItem {
        uuid,
        entity_type: BUILDING_ENTITY_TYPE.to_string(),
        balance: new_building_balance,
        latitude: hero_latitude,
        longitude: hero_longitude,
    };
    Ok(SuccessEnvelope::<BuiltBuildingItem>::new("Build success").with_entities(vec![built_item]).into_payload())
}

fn into_infrastructure_failure(error: impl std::error::Error) -> BuildFailure {
    eprintln!("Build error: {error}");
    BuildFailure::Infrastructure
}
