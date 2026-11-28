use axum::middleware;
use axum::routing::get;
use axum::Router;

use crate::cors::cors_middleware;
use crate::handlers;
use crate::state::SharedState;

pub fn build_router(state: SharedState) -> Router {
    Router::new()
        .route("/server/info", get(handlers::info::server_info))
        .route("/server/authorize", get(handlers::authorize::authorize))
        .route("/server/entities", get(handlers::entities::fetch_entities))
        .route("/server/build", get(handlers::build::build_building))
        .route("/server/destroy", get(handlers::destroy::destroy_entity))
        .route("/server/catchEntity", get(handlers::catch_entity::catch_entity))
        .route("/server/setOrder", get(handlers::set_order::set_order))
        .route("/server/setBuildingName", get(handlers::set_building_name::set_building_name))
        .route("/server/pollPurchasedCoins", get(handlers::poll_purchased_coins::poll_purchased_coins))
        .layer(middleware::from_fn(cors_middleware))
        .with_state(state)
}
