use axum::extract::State;
use axum::http::header::{HeaderMap, HeaderValue, SET_COOKIE};
use axum::response::{IntoResponse, Response};
use serde_json::Value;
use uuid::Uuid;

use crate::envelope::{error_payload, SuccessEnvelope};
use crate::models::EntityFields;
use crate::session_auth::{hero_cookie_value, HERO_COOKIE_NAME};
use crate::state::SharedState;

const HERO_INITIAL_BALANCE: f64 = 100.0;
const COOKIE_MAX_AGE_SECONDS: u64 = 900;

pub async fn authorize(State(state): State<SharedState>, headers: HeaderMap) -> Response {
    match hero_cookie_value(&headers) {
        Some(cookie_value) => reauthorize_existing_hero(&state, &cookie_value).await,
        None => create_new_hero(&state).await,
    }
}

async fn create_new_hero(state: &SharedState) -> Response {
    let private_uuid = Uuid::new_v4().to_string();
    let public_uuid = Uuid::new_v4().to_string();

    let creation_result = async {
        state.hero_repository.create(&private_uuid, &public_uuid, HERO_INITIAL_BALANCE).await?;
        let fields = hero_entity_fields(&public_uuid);
        state.entity_store.set_entity(&public_uuid, &fields).await?;
        Ok::<(), Box<dyn std::error::Error + Send + Sync>>(())
    }
    .await;

    if creation_result.is_err() {
        return error_payload(5, "DB error creating hero").into_response();
    }

    let stored_entity = match state.entity_store.get_entity(&public_uuid).await {
        Ok(stored_entity) => stored_entity,
        Err(_) => return error_payload(5, "DB Error").into_response(),
    };
    let entity_was_saved = stored_entity.is_some_and(|fields| fields.contains_key("uuid"));
    if !entity_was_saved {
        return error_payload(5, "DB Error").into_response();
    }

    let cookie_header = HeaderValue::from_str(&format!(
        "{HERO_COOKIE_NAME}={private_uuid}; Max-Age={COOKIE_MAX_AGE_SECONDS}; Path=/; HttpOnly"
    ))
    .unwrap_or_else(|_| HeaderValue::from_static(""));
    let mut response_headers = HeaderMap::new();
    response_headers.insert(SET_COOKIE, cookie_header);

    let envelope = SuccessEnvelope::<Value>::new("Authorized new user").with_hero_uuid(public_uuid);
    (response_headers, envelope.into_json()).into_response()
}

async fn reauthorize_existing_hero(state: &SharedState, cookie_value: &str) -> Response {
    if Uuid::parse_str(cookie_value).is_err() {
        return error_payload(2, "Invalid UUID").into_response();
    }
    match state.hero_repository.find_by_private_uuid(cookie_value).await {
        Ok(Some(hero)) => SuccessEnvelope::<Value>::new("Authorized")
            .with_hero_uuid(hero.public_uuid)
            .into_json()
            .into_response(),
        Ok(None) => error_payload(4, "Hero not found").into_response(),
        Err(_) => error_payload(5, "DB error").into_response(),
    }
}

fn hero_entity_fields(public_uuid: &str) -> EntityFields {
    let mut fields = EntityFields::new();
    fields.insert("uuid".to_string(), public_uuid.to_string());
    fields.insert("type".to_string(), "hero".to_string());
    fields.insert("latitude".to_string(), "0".to_string());
    fields.insert("longitude".to_string(), "0".to_string());
    fields.insert("name".to_string(), "NONE".to_string());
    fields.insert("ownerUuid".to_string(), "NONE".to_string());
    fields.insert("masonicOrder".to_string(), "NONE".to_string());
    fields.insert("model".to_string(), "DEFAULT".to_string());
    fields
}
