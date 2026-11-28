use crate::building_repository::BuildingRepository;
use crate::entity_redis_store::EntityRedisStore;
use crate::hero_repository::HeroRepository;
use crate::settings::GameSettings;

#[derive(Debug, Clone)]
pub struct SharedState {
    pub hero_repository: HeroRepository,
    pub building_repository: BuildingRepository,
    pub entity_store: EntityRedisStore,
    pub settings: GameSettings,
}
