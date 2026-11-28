export const MIN_ENTITIES_PER_SECTOR_KEY = "MIN_ENTITIES_PER_SECTOR"
export const ENTITIES_CHANCE_KEY = "ENTITIES_CHANCE"
export const TREASURE_CHEST_CHANCE_KEY = "TREASURE_CHEST_CHANCE"
export const BORDER_DISTANCE_KEY = "BORDER_DISTANCE"
export const SPAWN_DISTANCE_KEY = "SPAWN_DISTANCE"
export const BUILD_PRICE_KEY = "BUILD_PRICE"
export const NEW_BUILDING_BALANCE_KEY = "NEW_BUILDING_BALANCE"

export interface SingleplayerRules {
    heroInitialBalance: number
    minEntitiesPerSector: number
    entitiesChance: number
    treasureChestChance: number
    borderDistance: number
    spawnDistance: number
    buildPrice: number
    newBuildingBalance: number
    buildingProximityUnits: number
    catchDistanceLimit: number
    entityTimeToLiveMilliseconds: number
    entityUnitsPerDegreeDivisor: number
    metersPerDegreeApproximation: number
}

export const defaultSingleplayerRules: SingleplayerRules = {
    heroInitialBalance: 100.0,
    minEntitiesPerSector: 3.0,
    entitiesChance: 12.0,
    treasureChestChance: 4.0,
    borderDistance: 40.0,
    spawnDistance: 7.0,
    buildPrice: 50000.0,
    newBuildingBalance: 1000.0,
    buildingProximityUnits: 10.0,
    catchDistanceLimit: 0.002,
    entityTimeToLiveMilliseconds: 300000,
    entityUnitsPerDegreeDivisor: 10000.0,
    metersPerDegreeApproximation: 111000.0
}

export function defaultSettingValue(key: string, rules: SingleplayerRules): number {
    switch (key) {
        case MIN_ENTITIES_PER_SECTOR_KEY:
            return rules.minEntitiesPerSector
        case ENTITIES_CHANCE_KEY:
            return rules.entitiesChance
        case TREASURE_CHEST_CHANCE_KEY:
            return rules.treasureChestChance
        case BORDER_DISTANCE_KEY:
            return rules.borderDistance
        case SPAWN_DISTANCE_KEY:
            return rules.spawnDistance
        case BUILD_PRICE_KEY:
            return rules.buildPrice
        case NEW_BUILDING_BALANCE_KEY:
            return rules.newBuildingBalance
        default:
            return 0.0
    }
}

export function entityUnitsToDegrees(units: number, rules: SingleplayerRules): number {
    return units / rules.entityUnitsPerDegreeDivisor
}

export function geoSearchRadiusMeters(units: number, rules: SingleplayerRules): number {
    return entityUnitsToDegrees(units, rules) * rules.metersPerDegreeApproximation
}
