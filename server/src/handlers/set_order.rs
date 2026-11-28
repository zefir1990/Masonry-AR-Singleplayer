use axum::extract::{Query, State};
use axum::response::{IntoResponse, Response};
use serde::Deserialize;
use serde_json::Value;

use crate::envelope::{error_payload, SuccessEnvelope};
use crate::session_auth::AuthenticatedHero;
use crate::state::SharedState;

#[derive(Debug, Deserialize)]
pub struct SetOrderQuery {
    pub order: Option<String>,
}

pub async fn set_order(
    State(state): State<SharedState>,
    Query(query): Query<SetOrderQuery>,
    hero: AuthenticatedHero,
) -> Response {
    let Some(order) = query.order else {
        return error_payload(1, "Missing order").into_response();
    };

    match state.entity_store.set_masonic_order(&hero.public_uuid, &order).await {
        Ok(()) => SuccessEnvelope::<Value>::new("Order set").into_json().into_response(),
        Err(_) => error_payload(5, "DB Error").into_response(),
    }
}
