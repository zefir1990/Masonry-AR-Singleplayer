use std::env;
use std::path::PathBuf;

pub struct RuntimeConfig {
    pub ssl_enabled: bool,
    pub mongo_url: String,
    pub redis_url: String,
    pub cert_path: PathBuf,
    pub key_path: PathBuf,
}

impl RuntimeConfig {
    pub fn from_environment() -> Result<Self, Box<dyn std::error::Error>> {
        let working_directory = env::current_dir()?;
        Ok(Self {
            ssl_enabled: env::var("USE_LOCALHOST_SSL").map_or(true, |value| value != "false"),
            mongo_url: env::var("MONGO_URL")
                .unwrap_or_else(|_| "mongodb://127.0.0.1:27017/demens_masonry_ar".to_string()),
            redis_url: env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string()),
            cert_path: working_directory.join("certs").join("server.cert"),
            key_path: working_directory.join("certs").join("server.key"),
        })
    }
}
