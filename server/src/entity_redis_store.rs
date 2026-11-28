use chrono::{SecondsFormat, Utc};
use redis::aio::ConnectionManager;
use redis::cmd;
use std::collections::HashMap;

use crate::models::EntityFields;

const ENTITY_KEY_PREFIX: &str = "entity:";
const GEO_INDEX_KEY: &str = "entities:geo";
const ENTITY_TTL_SECONDS: u64 = 300;

#[derive(Debug, Clone)]
pub struct EntityRedisStore {
    connection_manager: ConnectionManager,
}

impl EntityRedisStore {
    pub fn new(connection_manager: ConnectionManager) -> Self {
        Self { connection_manager }
    }

    pub async fn set_entity(&self, uuid: &str, fields: &EntityFields) -> Result<(), redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        let key = format!("{ENTITY_KEY_PREFIX}{uuid}");
        let mut hash_command = cmd("HSET");
        hash_command.arg(&key);
        for (field_name, field_value) in fields {
            hash_command.arg(field_name);
            hash_command.arg(field_value);
        }
        hash_command.query_async::<i64>(&mut connection).await?;
        cmd("EXPIRE").arg(&key).arg(ENTITY_TTL_SECONDS).query_async::<i64>(&mut connection).await?;
        if fields.contains_key("latitude") && fields.contains_key("longitude") {
            self.add_to_geo_index(uuid, fields).await?;
        }
        Ok(())
    }

    pub async fn get_entity(&self, uuid: &str) -> Result<Option<EntityFields>, redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        let key = format!("{ENTITY_KEY_PREFIX}{uuid}");
        let fields = cmd("HGETALL").arg(&key).query_async::<HashMap<String, String>>(&mut connection).await?;
        if fields.is_empty() {
            Ok(None)
        } else {
            Ok(Some(fields))
        }
    }

    pub async fn entity_type_of(&self, uuid: &str) -> Result<Option<String>, redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        let key = format!("{ENTITY_KEY_PREFIX}{uuid}");
        cmd("HGET").arg(&key).arg("type").query_async::<Option<String>>(&mut connection).await
    }

    pub async fn update_position(&self, uuid: &str, latitude: f64, longitude: f64) -> Result<(), redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        let key = format!("{ENTITY_KEY_PREFIX}{uuid}");
        let update_timestamp = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);
        cmd("HSET")
            .arg(&key)
            .arg("latitude")
            .arg(latitude)
            .arg("longitude")
            .arg(longitude)
            .arg("updateDate")
            .arg(update_timestamp)
            .query_async::<i64>(&mut connection)
            .await?;
        cmd("EXPIRE").arg(&key).arg(ENTITY_TTL_SECONDS).query_async::<i64>(&mut connection).await?;
        self.add_geo_member(uuid, latitude, longitude).await
    }

    pub async fn set_masonic_order(&self, uuid: &str, order: &str) -> Result<(), redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        let key = format!("{ENTITY_KEY_PREFIX}{uuid}");
        cmd("HSET").arg(&key).arg("masonicOrder").arg(order).query_async::<i64>(&mut connection).await?;
        cmd("EXPIRE").arg(&key).arg(ENTITY_TTL_SECONDS).query_async::<i64>(&mut connection).await?;
        Ok(())
    }

    pub async fn delete_entity(&self, uuid: &str) -> Result<(), redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        let key = format!("{ENTITY_KEY_PREFIX}{uuid}");
        cmd("DEL").arg(&key).query_async::<i64>(&mut connection).await?;
        cmd("ZREM").arg(GEO_INDEX_KEY).arg(uuid).query_async::<i64>(&mut connection).await?;
        Ok(())
    }

    pub async fn search_members(&self, latitude: f64, longitude: f64, radius_meters: f64) -> Result<Vec<String>, redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        cmd("GEOSEARCH")
            .arg(GEO_INDEX_KEY)
            .arg("FROMLONLAT")
            .arg(longitude)
            .arg(latitude)
            .arg("BYRADIUS")
            .arg(radius_meters)
            .arg("m")
            .query_async::<Vec<String>>(&mut connection)
            .await
    }

    async fn add_to_geo_index(&self, uuid: &str, fields: &EntityFields) -> Result<(), redis::RedisError> {
        let latitude = fields.get("latitude").and_then(|value| value.parse::<f64>().ok());
        let longitude = fields.get("longitude").and_then(|value| value.parse::<f64>().ok());
        if let (Some(latitude), Some(longitude)) = (latitude, longitude) {
            self.add_geo_member(uuid, latitude, longitude).await?;
        }
        Ok(())
    }

    async fn add_geo_member(&self, uuid: &str, latitude: f64, longitude: f64) -> Result<(), redis::RedisError> {
        let mut connection = self.connection_manager.clone();
        cmd("GEOADD").arg(GEO_INDEX_KEY).arg(longitude).arg(latitude).arg(uuid).query_async::<i64>(&mut connection).await?;
        Ok(())
    }
}
