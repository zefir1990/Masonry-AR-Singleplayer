use crate::models::{BuildingDocument, EntityFields, MapEntityItem};

pub const DEFAULT_MODEL: &str = "DEFAULT";
pub const UNKNOWN_OWNER_NAME: &str = "Unknown";
pub const FIELD_NAME: &str = "name";
pub const FIELD_MASONIC_ORDER: &str = "masonicOrder";
pub const FIELD_MODEL: &str = "model";
pub const FIELD_BALANCE: &str = "balance";
pub const FIELD_LATITUDE: &str = "latitude";
pub const FIELD_LONGITUDE: &str = "longitude";

pub fn map_entity_fields(fields: &EntityFields, is_current_hero: bool, hero_balance: f64) -> Option<MapEntityItem> {
    let uuid = fields.get("uuid")?;
    let latitude = fields.get(FIELD_LATITUDE)?.parse().unwrap_or(0.0);
    let longitude = fields.get(FIELD_LONGITUDE)?.parse().unwrap_or(0.0);
    let balance = if is_current_hero {
        hero_balance
    } else {
        fields.get(FIELD_BALANCE).and_then(|value| value.parse().ok()).unwrap_or(0.0)
    };
    Some(MapEntityItem {
        uuid: uuid.clone(),
        name: fields.get(FIELD_NAME).cloned().unwrap_or_else(|| "NONE".to_string()),
        owner_name: UNKNOWN_OWNER_NAME.to_string(),
        order: fields.get(FIELD_MASONIC_ORDER).cloned().unwrap_or_else(|| "NONE".to_string()),
        entity_type: fields.get("type").cloned().unwrap_or_else(|| "NONE".to_string()),
        model: fields.get(FIELD_MODEL).cloned().unwrap_or_else(|| DEFAULT_MODEL.to_string()),
        balance,
        latitude,
        longitude,
    })
}

pub fn map_building_document(building: &BuildingDocument) -> MapEntityItem {
    MapEntityItem {
        uuid: building.uuid.clone(),
        name: building.name.clone(),
        owner_name: UNKNOWN_OWNER_NAME.to_string(),
        order: building.masonic_order.clone(),
        entity_type: building.entity_type.clone(),
        model: DEFAULT_MODEL.to_string(),
        balance: building.balance,
        latitude: building.latitude,
        longitude: building.longitude,
    }
}
