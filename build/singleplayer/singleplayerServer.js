import { createDefaultSingleplayerStorage } from "./singleplayerStorage.js";
import { isUuid, SystemClock, SystemRandomSource, SystemUuidSource } from "./singleplayerEnvironment.js";
import { SingleplayerStateStore } from "./singleplayerStateStore.js";
import { BORDER_DISTANCE_KEY, BUILD_PRICE_KEY, defaultSingleplayerRules, ENTITIES_CHANCE_KEY, entityUnitsToDegrees, geoSearchRadiusMeters, MIN_ENTITIES_PER_SECTOR_KEY, NEW_BUILDING_BALANCE_KEY, SPAWN_DISTANCE_KEY, TREASURE_CHEST_CHANCE_KEY } from "./singleplayerRules.js";
import { BuildingRepository, EntityStore, GameSettings, HeroRepository } from "./singleplayerRepositories.js";
import { DEFAULT_MODEL, errorResponse, mapBuildingRecord, mapEntityFields, NONE, successResponse } from "./singleplayerMapping.js";
import { coordinateOf } from "./singleplayerGeo.js";
const STATE_STORAGE_KEY = "masonry-ar-singleplayer-state";
const ENTITY_TYPE_HERO = "hero";
const ENTITY_TYPE_EYE = "eye";
const BUILDING_ENTITY_TYPE = "building";
const TREASURE_CHEST_MODEL = "com.demensdeum.treasure.chest";
const NONE_MASONIC_ORDER = "NONE";
const MISSING_COORDINATES_MESSAGE = "Missing lat/lon";
const NOT_AUTHORIZED_MESSAGE = "Not authorized";
export class SingleplayerServer {
    constructor(options = {}) {
        this.rules = { ...defaultSingleplayerRules, ...(options.rules ?? {}) };
        const clock = options.clock ?? new SystemClock();
        this.randomSource = options.randomSource ?? new SystemRandomSource();
        this.uuidSource = options.uuidSource ?? new SystemUuidSource();
        this.store = new SingleplayerStateStore(options.storage ?? createDefaultSingleplayerStorage(STATE_STORAGE_KEY));
        this.heroes = new HeroRepository(this.store, clock);
        this.buildings = new BuildingRepository(this.store, clock, this.rules);
        this.entities = new EntityStore(this.store, clock, this.rules);
        this.settings = new GameSettings(this.store, this.rules);
    }
    static createDefault() {
        return new SingleplayerServer();
    }
    authorize() {
        const sessionPrivateUuid = this.store.current.sessionPrivateUuid;
        if (sessionPrivateUuid !== null) {
            return this.reauthorizeExistingHero(sessionPrivateUuid);
        }
        return this.createNewHero();
    }
    fetchEntities(latitude, longitude) {
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            return errorResponse(1, MISSING_COORDINATES_MESSAGE);
        }
        const hero = this.authenticatedHero();
        if (hero === null) {
            return errorResponse(3, NOT_AUTHORIZED_MESSAGE);
        }
        this.entities.updatePosition(hero.publicUuid, latitude, longitude);
        this.spawnMissingEyesIfLucky(latitude, longitude);
        const borderDistance = this.settings.numericOf(BORDER_DISTANCE_KEY);
        const borderRadiusMeters = geoSearchRadiusMeters(borderDistance, this.rules);
        const nearbyMembers = this.entities.searchMembers(latitude, longitude, borderRadiusMeters);
        const heroBalance = this.heroes.findByPublicUuid(hero.publicUuid)?.balance ?? 0.0;
        const entityItems = [];
        for (const member of nearbyMembers) {
            const fields = this.entities.getEntity(member);
            if (fields === null) {
                continue;
            }
            const isCurrentHero = fields["uuid"] === hero.publicUuid;
            const item = mapEntityFields(fields, isCurrentHero, heroBalance);
            if (item !== null) {
                entityItems.push(item);
            }
        }
        for (const building of this.buildings.findWithinDistance(latitude, longitude, borderDistance)) {
            entityItems.push(mapBuildingRecord(building));
        }
        return successResponse("Got entities", entityItems);
    }
    build() {
        const hero = this.authenticatedHero();
        if (hero === null) {
            return errorResponse(3, NOT_AUTHORIZED_MESSAGE);
        }
        const buildPrice = this.settings.numericOf(BUILD_PRICE_KEY);
        const newBuildingBalance = this.settings.numericOf(NEW_BUILDING_BALANCE_KEY);
        const heroEntity = this.entities.getEntity(hero.publicUuid);
        const heroDocument = this.heroes.findByPublicUuid(hero.publicUuid);
        if (heroEntity === null || heroDocument === null) {
            return errorResponse(5, "Hero error");
        }
        if (heroDocument.balance < buildPrice) {
            return errorResponse(7, "Not enough money");
        }
        if (heroEntity["masonicOrder"] === NONE_MASONIC_ORDER) {
            return errorResponse(8, "Select order first");
        }
        const heroLatitude = coordinateOf(heroEntity, "latitude");
        const heroLongitude = coordinateOf(heroEntity, "longitude");
        const nearbyBuildingCount = this.buildings.countWithinDistance(heroLatitude, heroLongitude, this.rules.buildingProximityUnits);
        if (nearbyBuildingCount > 0) {
            return errorResponse(10, "Building nearby");
        }
        const uuid = this.uuidSource.nextUuid();
        this.buildings.create({
            uuid: uuid,
            name: NONE,
            ownerUuid: heroDocument.publicUuid,
            masonicOrder: heroEntity["masonicOrder"] ?? NONE_MASONIC_ORDER,
            balance: newBuildingBalance,
            latitude: heroLatitude,
            longitude: heroLongitude
        });
        this.heroes.setBalance(hero.publicUuid, heroDocument.balance - buildPrice);
        return successResponse("Build success", [{
                uuid: uuid,
                type: BUILDING_ENTITY_TYPE,
                balance: newBuildingBalance,
                latitude: heroLatitude,
                longitude: heroLongitude
            }]);
    }
    destroyEntity(uuid) {
        if (this.authenticatedHero() === null) {
            return errorResponse(3, NOT_AUTHORIZED_MESSAGE);
        }
        if (uuid.length === 0) {
            return errorResponse(1, "Missing UUID");
        }
        if (this.buildings.deleteByUuid(uuid)) {
            return successResponse("Destroyed building");
        }
        if (this.entities.getEntity(uuid) !== null) {
            this.entities.deleteEntity(uuid);
            return successResponse("Destroyed entity");
        }
        return errorResponse(4, "Not found");
    }
    catchEntity(uuid) {
        const hero = this.authenticatedHero();
        if (hero === null) {
            return errorResponse(3, NOT_AUTHORIZED_MESSAGE);
        }
        if (uuid === null) {
            return errorResponse(4, "Not found");
        }
        const heroEntity = this.entities.getEntity(hero.publicUuid);
        const heroDocument = this.heroes.findByPublicUuid(hero.publicUuid);
        const targetEntity = this.entities.getEntity(uuid);
        if (heroEntity === null || heroDocument === null || targetEntity === null) {
            return errorResponse(4, "Not found");
        }
        const latitudeDelta = coordinateOf(heroEntity, "latitude") - coordinateOf(targetEntity, "latitude");
        const longitudeDelta = coordinateOf(heroEntity, "longitude") - coordinateOf(targetEntity, "longitude");
        if (Math.sqrt(latitudeDelta ** 2 + longitudeDelta ** 2) > this.rules.catchDistanceLimit) {
            return errorResponse(6, "Too far");
        }
        const targetBalance = Number(targetEntity["balance"]);
        const collectedBalance = Number.isFinite(targetBalance) ? targetBalance : 0.0;
        this.heroes.setBalance(hero.publicUuid, heroDocument.balance + collectedBalance);
        this.entities.deleteEntity(uuid);
        return successResponse("Caught");
    }
    setOrder(order) {
        const hero = this.authenticatedHero();
        if (hero === null) {
            return errorResponse(3, NOT_AUTHORIZED_MESSAGE);
        }
        if (order === null || order.length === 0) {
            return errorResponse(1, "Missing order");
        }
        this.entities.setMasonicOrder(hero.publicUuid, order);
        return successResponse("Order set");
    }
    setBuildingName(uuid, name) {
        const hero = this.authenticatedHero();
        if (hero === null) {
            return errorResponse(3, NOT_AUTHORIZED_MESSAGE);
        }
        if (uuid === null || name === null) {
            return errorResponse(7, "Cannot rename");
        }
        const heroEntity = this.entities.getEntity(hero.publicUuid);
        const building = this.buildings.findByUuid(uuid);
        if (heroEntity === null || building === null) {
            return errorResponse(7, "Cannot rename");
        }
        if (building.ownerUuid !== (heroEntity["uuid"] ?? "")) {
            return errorResponse(7, "Cannot rename");
        }
        this.buildings.setName(uuid, name);
        return successResponse("Renamed");
    }
    fetchInfo() {
        return successResponse("Success", [
            { key: "minimal_client_version", value: "5" },
            { key: "scheme_version", value: "5" }
        ]);
    }
    reauthorizeExistingHero(privateUuid) {
        if (!isUuid(privateUuid)) {
            return errorResponse(2, "Invalid UUID");
        }
        const hero = this.heroes.findByPrivateUuid(privateUuid);
        if (hero === null) {
            return errorResponse(4, "Hero not found");
        }
        return successResponse("Authorized", undefined, hero.publicUuid);
    }
    createNewHero() {
        const privateUuid = this.uuidSource.nextUuid();
        const publicUuid = this.uuidSource.nextUuid();
        this.heroes.create(privateUuid, publicUuid, this.rules.heroInitialBalance);
        this.entities.setEntity(publicUuid, heroEntityFields(publicUuid));
        this.store.current.sessionPrivateUuid = privateUuid;
        this.store.commit();
        return successResponse("Authorized new user", undefined, publicUuid);
    }
    authenticatedHero() {
        const sessionPrivateUuid = this.store.current.sessionPrivateUuid;
        if (sessionPrivateUuid === null || !isUuid(sessionPrivateUuid)) {
            return null;
        }
        return this.heroes.findByPrivateUuid(sessionPrivateUuid);
    }
    spawnMissingEyesIfLucky(latitude, longitude) {
        const minEntitiesPerSector = this.settings.numericOf(MIN_ENTITIES_PER_SECTOR_KEY);
        const entitiesChance = this.settings.numericOf(ENTITIES_CHANCE_KEY);
        const treasureChestChance = this.settings.numericOf(TREASURE_CHEST_CHANCE_KEY);
        const spawnDistance = this.settings.numericOf(SPAWN_DISTANCE_KEY);
        const spawnRadiusMeters = geoSearchRadiusMeters(spawnDistance, this.rules);
        const spawnMembers = this.entities.searchMembers(latitude, longitude, spawnRadiusMeters);
        let eyeCount = 0;
        for (const member of spawnMembers) {
            if (this.entities.entityTypeOf(member) === ENTITY_TYPE_EYE) {
                eyeCount += 1;
            }
        }
        if (eyeCount >= minEntitiesPerSector) {
            return;
        }
        const chanceBoundary = Math.trunc(entitiesChance);
        if (chanceBoundary <= 0 || this.randomInteger(0, chanceBoundary - 1) !== 0) {
            return;
        }
        const spawnCount = this.randomInteger(1, Math.max(1, Math.trunc(minEntitiesPerSector)));
        const degreeOffset = entityUnitsToDegrees(spawnDistance, this.rules);
        const chestBoundary = Math.trunc(treasureChestChance);
        for (let index = 0; index < spawnCount; index++) {
            const balance = this.randomInteger(1, 3) * 100;
            const entityLatitude = latitude - degreeOffset + this.randomNumber(0.0, degreeOffset * 2.0);
            const entityLongitude = longitude - degreeOffset + this.randomNumber(0.0, degreeOffset * 2.0);
            const model = chestBoundary > 0 && this.randomInteger(0, chestBoundary - 1) === 0
                ? TREASURE_CHEST_MODEL
                : DEFAULT_MODEL;
            const entityUuid = this.uuidSource.nextUuid();
            this.entities.setEntity(entityUuid, {
                uuid: entityUuid,
                type: ENTITY_TYPE_EYE,
                name: NONE,
                ownerUuid: NONE,
                masonicOrder: NONE,
                model: model,
                balance: balance.toString(),
                latitude: entityLatitude.toString(),
                longitude: entityLongitude.toString()
            });
        }
    }
    randomInteger(minimumInclusive, maximumInclusive) {
        return minimumInclusive + Math.floor(this.randomSource.next() * (maximumInclusive - minimumInclusive + 1));
    }
    randomNumber(minimum, maximum) {
        return minimum + this.randomSource.next() * (maximum - minimum);
    }
}
function heroEntityFields(publicUuid) {
    return {
        uuid: publicUuid,
        type: ENTITY_TYPE_HERO,
        latitude: "0",
        longitude: "0",
        name: NONE,
        ownerUuid: NONE,
        masonicOrder: NONE,
        model: DEFAULT_MODEL
    };
}
