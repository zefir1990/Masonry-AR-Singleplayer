use axum::extract::FromRequestParts;
use axum::http::header::COOKIE;
use axum::http::request::Parts;
use axum::Json;
use serde_json::Value;
use uuid::Uuid;

use crate::envelope::error_payload;
use crate::state::SharedState;

pub const HERO_COOKIE_NAME: &str = "privateHeroUUID";

pub struct AuthenticatedHero {
    pub public_uuid: String,
}

impl FromRequestParts<SharedState> for AuthenticatedHero {
    type Rejection = Json<Value>;

    async fn from_request_parts(parts: &mut Parts, state: &SharedState) -> Result<Self, Self::Rejection> {
        let cookie_value = hero_cookie_value(&parts.headers).ok_or_else(|| error_payload(3, "Not authorized"))?;
        if Uuid::parse_str(&cookie_value).is_err() {
            return Err(error_payload(3, "Not authorized"));
        }
        match state.hero_repository.find_by_private_uuid(&cookie_value).await {
            Ok(Some(hero)) => Ok(Self { public_uuid: hero.public_uuid }),
            Ok(None) => Err(error_payload(3, "Not authorized")),
            Err(_) => Err(error_payload(5, "Auth Error")),
        }
    }
}

pub fn hero_cookie_value(headers: &axum::http::HeaderMap) -> Option<String> {
    let prefix = format!("{HERO_COOKIE_NAME}=");
    for cookie_header in headers.get_all(COOKIE) {
        let cookie_text = cookie_header.to_str().ok()?;
        for segment in cookie_text.split(';') {
            let segment = segment.trim();
            if let Some(value) = segment.strip_prefix(&prefix) {
                return Some(value.to_string());
            }
        }
    }
    None
}
