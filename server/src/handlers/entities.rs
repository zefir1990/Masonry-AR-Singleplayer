use std::error::Error;

use axum::extract::{Query, State};
use axum::response::{IntoResponse, Response};
use axum::Json;
use rand::rngs::StdRng;
use rand::{Rng, SeedableRng};
use serde::Deserialize;
use serde_json::Value;
use uuid::Uuid;

use crate::entity_mapping::{
    map_building_document, map_entity_fields, FIELD_BALANCE, FIELD_LATITUDE, FIELD_LONGITUDE,
    FIELD_MASONIC_ORDER, FIELD_MODEL, FIELD_NAME,
};
use crate::envelope::{error_payload, SuccessEnvelope};
use crate::models::{EntityFields, MapEntityItem};
use crate::session_auth::AuthenticatedHero;
use crate::settings::{
    entity_units_to_degrees, geo_search_radius_meters, KEY_BORDER_DISTANCE, KEY_ENTITIES_CHANCE,
    KEY_MIN_ENTITIES_PER_SECTOR, KEY_SPAWN_DISTANCE, KEY_TREASURE_CHEST_CHANCE,
};
use crate::state::SharedState;

const ENTITY_TYPE_EYE: &str = "eye";
const TREASURE_CHEST_MODEL: &str = "com.demensdeum.treasure.chest";
const NONE: &str = "NONE";

#[derive(Debug, Deserialize)]
pub struct EntitiesQuery {
    pub latitude: Option<String>,
    pub longitude: Option<String>,
}

pub async fn fetch_entities(
    State(state): State<SharedState>,
    Query(query): Query<EntitiesQuery>,
    hero: AuthenticatedHero,
) -> Response {
    let Some(latitude) = parse_coordinate(query.latitude.as_deref()) else {
        return error_payload(1, "Missing lat/lon").into_response();
    };
    let Some(longitude) = parse_coordinate(query.longitude.as_deref()) else {
        return error_payload(1, "Missing lat/lon").into_response();
    };

    match collect_entities(&state, &hero.public_uuid, latitude, longitude).await {
        Ok(payload) => Json(payload).into_response(),
        Err(_) => error_payload(5, "Server Error").into_response(),
    }
}

fn parse_coordinate(raw_value: Option<&str>) -> Option<f64> {
    raw_value.map(|raw_value| raw_value.parse::<f64>().unwrap_or(f64::NAN))
}

async fn collect_entities(
    state: &SharedState,
    public_uuid: &str,
    latitude: f64,
    longitude: f64,
) -> Result<Value, Box<dyn Error + Send + Sync>> {
    let settings = &state.settings;
    let (min_entities, entities_chance, treasure_chest_chance, border_distance, spawn_distance) = tokio::join!(
        settings.numeric_of(KEY_MIN_ENTITIES_PER_SECTOR),
        settings.numeric_of(KEY_ENTITIES_CHANCE),
        settings.numeric_of(KEY_TREASURE_CHEST_CHANCE),
        settings.numeric_of(KEY_BORDER_DISTANCE),
        settings.numeric_of(KEY_SPAWN_DISTANCE),
    );

    state.entity_store.update_position(public_uuid, latitude, longitude).await?;
    spawn_missing_eyes_if_lucky(state, latitude, longitude, min_entities, entities_chance, treasure_chest_chance, spawn_distance).await?;

    let border_radius_meters = geo_search_radius_meters(border_distance);
    let nearby_members = state.entity_store.search_members(latitude, longitude, border_radius_meters).await?;
    let mut nearby_entities = Vec::new();
    for member in nearby_members {
        if let Some(entity_fields) = state.entity_store.get_entity(&member).await? {
            nearby_entities.push(entity_fields);
        }
    }

    let buildings = state.building_repository.find_within_distance(latitude, longitude, border_distance).await?;
    let hero_balance = state
        .hero_repository
        .find_by_public_uuid(public_uuid)
        .await?
        .map(|hero| hero.balance)
        .unwrap_or(0.0);

    let mut entity_items = Vec::with_capacity(nearby_entities.len() + buildings.len());
    for entity_fields in &nearby_entities {
        let is_current_hero = entity_fields.get("uuid").is_some_and(|uuid| uuid == public_uuid);
        if let Some(item) = map_entity_fields(entity_fields, is_current_hero, hero_balance) {
            entity_items.push(item);
        }
    }
    for building in &buildings {
        entity_items.push(map_building_document(building));
    }

    Ok(SuccessEnvelope::<MapEntityItem>::new("Got entities").with_entities(entity_items).into_payload())
}

async fn spawn_missing_eyes_if_lucky(
    state: &SharedState,
    latitude: f64,
    longitude: f64,
    min_entities_per_sector: f64,
    entities_chance: f64,
    treasure_chest_chance: f64,
    spawn_distance: f64,
) -> Result<(), Box<dyn Error + Send + Sync>> {
    let spawn_radius_meters = geo_search_radius_meters(spawn_distance);
    let spawn_members = state.entity_store.search_members(latitude, longitude, spawn_radius_meters).await?;
    let mut eye_count = 0;
    for member in &spawn_members {
        let entity_type = state.entity_store.entity_type_of(member).await?;
        if entity_type.as_deref() == Some(ENTITY_TYPE_EYE) {
            eye_count += 1;
        }
    }

    if eye_count as f64 >= min_entities_per_sector {
        return Ok(());
    }

    let mut random = StdRng::from_entropy();
    if random.gen_range(0..entities_chance as u64) != 0 {
        return Ok(());
    }

    let spawn_count = random.gen_range(1..=min_entities_per_sector as u64);
    let degree_offset = entity_units_to_degrees(spawn_distance);
    for _ in 0..spawn_count {
        let balance = random.gen_range(1..=3) * 100;
        let entity_latitude = latitude - degree_offset + random.gen_range(0.0..(degree_offset * 2.0));
        let entity_longitude = longitude - degree_offset + random.gen_range(0.0..(degree_offset * 2.0));
        let model = if random.gen_range(0..treasure_chest_chance as u64) == 0 {
            TREASURE_CHEST_MODEL.to_string()
        } else {
            crate::entity_mapping::DEFAULT_MODEL.to_string()
        };
        let uuid = Uuid::new_v4().to_string();
        let mut fields = EntityFields::new();
        fields.insert("uuid".to_string(), uuid.clone());
        fields.insert("type".to_string(), ENTITY_TYPE_EYE.to_string());
        fields.insert(FIELD_NAME.to_string(), NONE.to_string());
        fields.insert("ownerUuid".to_string(), NONE.to_string());
        fields.insert(FIELD_MASONIC_ORDER.to_string(), NONE.to_string());
        fields.insert(FIELD_MODEL.to_string(), model);
        fields.insert(FIELD_BALANCE.to_string(), balance.to_string());
        fields.insert(FIELD_LATITUDE.to_string(), entity_latitude.to_string());
        fields.insert(FIELD_LONGITUDE.to_string(), entity_longitude.to_string());
        state.entity_store.set_entity(&uuid, &fields).await?;
    }
    Ok(())
}
