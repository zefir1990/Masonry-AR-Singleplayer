use crate::info_repository::InfoRepository;

pub const KEY_MIN_ENTITIES_PER_SECTOR: &str = "MIN_ENTITIES_PER_SECTOR";
pub const KEY_ENTITIES_CHANCE: &str = "ENTITIES_CHANCE";
pub const KEY_TREASURE_CHEST_CHANCE: &str = "TREASURE_CHEST_CHANCE";
pub const KEY_BORDER_DISTANCE: &str = "BORDER_DISTANCE";
pub const KEY_SPAWN_DISTANCE: &str = "SPAWN_DISTANCE";
pub const KEY_BUILD_PRICE: &str = "BUILD_PRICE";
pub const KEY_NEW_BUILDING_BALANCE: &str = "NEW_BUILDING_BALANCE";

pub const DEFAULT_MIN_ENTITIES_PER_SECTOR: f64 = 3.0;
pub const DEFAULT_ENTITIES_CHANCE: f64 = 12.0;
pub const DEFAULT_TREASURE_CHEST_CHANCE: f64 = 4.0;
pub const DEFAULT_BORDER_DISTANCE: f64 = 40.0;
pub const DEFAULT_SPAWN_DISTANCE: f64 = 7.0;
pub const DEFAULT_BUILD_PRICE: f64 = 50_000.0;
pub const DEFAULT_NEW_BUILDING_BALANCE: f64 = 1_000.0;

pub const BUILDING_PROXIMITY_UNITS: f64 = 10.0;
pub const ENTITY_UNITS_PER_DEGREE_DIVISOR: f64 = 10_000.0;
pub const METERS_PER_DEGREE_APPROXIMATION: f64 = 111_000.0;

#[derive(Debug, Clone)]
pub struct GameSettings {
    info_repository: InfoRepository,
}

impl GameSettings {
    pub fn new(info_repository: InfoRepository) -> Self {
        Self { info_repository }
    }

    pub async fn numeric_of(&self, key: &str) -> f64 {
        let stored_value = self.info_repository.find_value(key).await;
        match stored_value {
            Ok(Some(raw_value)) => raw_value.parse::<f64>().unwrap_or_else(|_| fallback_value_of(key)),
            _ => fallback_value_of(key),
        }
    }
}

fn fallback_value_of(key: &str) -> f64 {
    match key {
        KEY_MIN_ENTITIES_PER_SECTOR => DEFAULT_MIN_ENTITIES_PER_SECTOR,
        KEY_ENTITIES_CHANCE => DEFAULT_ENTITIES_CHANCE,
        KEY_TREASURE_CHEST_CHANCE => DEFAULT_TREASURE_CHEST_CHANCE,
        KEY_BORDER_DISTANCE => DEFAULT_BORDER_DISTANCE,
        KEY_SPAWN_DISTANCE => DEFAULT_SPAWN_DISTANCE,
        KEY_BUILD_PRICE => DEFAULT_BUILD_PRICE,
        KEY_NEW_BUILDING_BALANCE => DEFAULT_NEW_BUILDING_BALANCE,
        _ => 0.0,
    }
}

pub fn entity_units_to_degrees(units: f64) -> f64 {
    units / ENTITY_UNITS_PER_DEGREE_DIVISOR
}

pub fn geo_search_radius_meters(units: f64) -> f64 {
    entity_units_to_degrees(units) * METERS_PER_DEGREE_APPROXIMATION
}
