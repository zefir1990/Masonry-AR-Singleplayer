use mongodb::bson::DateTime;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeroDocument {
    pub private_uuid: String,
    pub public_uuid: String,
    pub creation_date: DateTime,
    pub balance: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BuildingDocument {
    pub uuid: String,
    pub name: String,
    pub owner_uuid: String,
    pub masonic_order: String,
    #[serde(rename = "type")]
    pub entity_type: String,
    pub balance: f64,
    pub latitude: f64,
    pub longitude: f64,
    pub creation_date: DateTime,
    pub update_date: DateTime,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InfoDocument {
    pub key: String,
    pub value: String,
}

pub type EntityFields = HashMap<String, String>;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MapEntityItem {
    pub uuid: String,
    pub name: String,
    pub owner_name: String,
    pub order: String,
    #[serde(rename = "type")]
    pub entity_type: String,
    pub model: String,
    pub balance: f64,
    pub latitude: f64,
    pub longitude: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BuiltBuildingItem {
    pub uuid: String,
    pub entity_type: String,
    pub balance: f64,
    pub latitude: f64,
    pub longitude: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct InfoVersionEntry {
    pub key: String,
    pub value: String,
}
