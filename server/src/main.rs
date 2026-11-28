mod building_repository;
mod config;
mod cors;
mod entity_mapping;
mod entity_redis_store;
mod envelope;
mod handlers;
mod hero_repository;
mod info_repository;
mod models;
mod router;
mod session_auth;
mod settings;
mod state;

use std::error::Error;
use std::net::SocketAddr;

use mongodb::options::ClientOptions;
use mongodb::{Client, Database};
use redis::aio::ConnectionManager;

use crate::building_repository::BuildingRepository;
use crate::config::RuntimeConfig;
use crate::entity_redis_store::EntityRedisStore;
use crate::hero_repository::HeroRepository;
use crate::info_repository::InfoRepository;
use crate::settings::GameSettings;
use crate::state::SharedState;

const SERVER_PORT: u16 = 3000;
const DEFAULT_DATABASE_NAME: &str = "demens_masonry_ar";

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let _ = rustls::crypto::ring::default_provider().install_default();

    let runtime_config = RuntimeConfig::from_environment()?;
    let mongo_database = connect_mongo(&runtime_config).await?;
    let entity_store = EntityRedisStore::new(connect_redis(&runtime_config).await?);

    let shared_state = SharedState {
        hero_repository: HeroRepository::new(&mongo_database),
        building_repository: BuildingRepository::new(&mongo_database),
        entity_store,
        settings: GameSettings::new(InfoRepository::new(&mongo_database)),
    };

    let app = router::build_router(shared_state);
    let address = SocketAddr::from(([0, 0, 0, 0], SERVER_PORT));

    if runtime_config.ssl_enabled {
        let tls_config = axum_server::tls_rustls::RustlsConfig::from_pem_file(
            &runtime_config.cert_path,
            &runtime_config.key_path,
        )
        .await
        .map_err(|error| format!("Failed to load TLS certificates: {error}"))?;
        println!("Server running at https://localhost:{SERVER_PORT}");
        axum_server::bind_rustls(address, tls_config).serve(app.into_make_service()).await?;
    } else {
        println!("Server running at http://localhost:{SERVER_PORT}");
        axum_server::bind(address).serve(app.into_make_service()).await?;
    }
    Ok(())
}

async fn connect_mongo(runtime_config: &RuntimeConfig) -> Result<Database, Box<dyn Error>> {
    let client_options = ClientOptions::parse(&runtime_config.mongo_url).await?;
    let database_name = client_options
        .default_database
        .clone()
        .unwrap_or_else(|| DEFAULT_DATABASE_NAME.to_string());
    let client = Client::with_options(client_options)?;
    let database = client.database(&database_name);
    println!("Connected to MongoDB");
    Ok(database)
}

async fn connect_redis(runtime_config: &RuntimeConfig) -> Result<ConnectionManager, Box<dyn Error>> {
    let redis_client = redis::Client::open(runtime_config.redis_url.as_str())?;
    match ConnectionManager::new(redis_client).await {
        Ok(connection_manager) => {
            println!("Connected to Redis");
            Ok(connection_manager)
        }
        Err(error) => {
            println!("Redis Client Error: {error}");
            std::process::exit(1);
        }
    }
}
