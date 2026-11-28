import { defaultSettingValue, entityUnitsToDegrees } from "./singleplayerRules.js";
import { distanceMetersBetween } from "./singleplayerGeo.js";
export class GameSettings {
    constructor(store, rules) {
        this.store = store;
        this.rules = rules;
    }
    numericOf(key) {
        const rawValue = this.store.current.settings[key];
        if (rawValue === undefined) {
            return defaultSettingValue(key, this.rules);
        }
        const parsedValue = Number(rawValue);
        if (rawValue.trim().length === 0 || !Number.isFinite(parsedValue)) {
            return defaultSettingValue(key, this.rules);
        }
        return parsedValue;
    }
}
export class HeroRepository {
    constructor(store, clock) {
        this.store = store;
        this.clock = clock;
    }
    create(privateUuid, publicUuid, balance) {
        this.store.current.heroes.push({
            privateUuid: privateUuid,
            publicUuid: publicUuid,
            creationDateMilliseconds: this.clock.nowMilliseconds(),
            balance: balance
        });
        this.store.commit();
    }
    findByPrivateUuid(privateUuid) {
        return this.store.current.heroes.find((hero) => hero.privateUuid === privateUuid) ?? null;
    }
    findByPublicUuid(publicUuid) {
        return this.store.current.heroes.find((hero) => hero.publicUuid === publicUuid) ?? null;
    }
    setBalance(publicUuid, balance) {
        const hero = this.findByPublicUuid(publicUuid);
        if (hero === null) {
            return;
        }
        hero.balance = balance;
        this.store.commit();
    }
}
export class BuildingRepository {
    constructor(store, clock, rules) {
        this.store = store;
        this.clock = clock;
        this.rules = rules;
    }
    create(blueprint) {
        const creationDateMilliseconds = this.clock.nowMilliseconds();
        this.store.current.buildings.push({
            uuid: blueprint.uuid,
            name: blueprint.name,
            ownerUuid: blueprint.ownerUuid,
            masonicOrder: blueprint.masonicOrder,
            entityType: "building",
            balance: blueprint.balance,
            latitude: blueprint.latitude,
            longitude: blueprint.longitude,
            creationDateMilliseconds: creationDateMilliseconds,
            updateDateMilliseconds: creationDateMilliseconds
        });
        this.store.commit();
    }
    findByUuid(uuid) {
        return this.store.current.buildings.find((building) => building.uuid === uuid) ?? null;
    }
    deleteByUuid(uuid) {
        const buildings = this.store.current.buildings;
        const index = buildings.findIndex((building) => building.uuid === uuid);
        if (index === -1) {
            return false;
        }
        buildings.splice(index, 1);
        this.store.commit();
        return true;
    }
    setName(uuid, name) {
        const building = this.findByUuid(uuid);
        if (building === null) {
            return;
        }
        building.name = name;
        building.updateDateMilliseconds = this.clock.nowMilliseconds();
        this.store.commit();
    }
    countWithinDistance(latitude, longitude, distanceUnits) {
        return this.findWithinDistance(latitude, longitude, distanceUnits).length;
    }
    findWithinDistance(latitude, longitude, distanceUnits) {
        const degreeOffset = entityUnitsToDegrees(distanceUnits, this.rules);
        return this.store.current.buildings.filter((building) => {
            return building.latitude >= latitude - degreeOffset &&
                building.latitude <= latitude + degreeOffset &&
                building.longitude >= longitude - degreeOffset &&
                building.longitude <= longitude + degreeOffset;
        });
    }
}
export class EntityStore {
    constructor(store, clock, rules) {
        this.store = store;
        this.clock = clock;
        this.rules = rules;
    }
    setEntity(uuid, fields) {
        const entities = this.store.current.entities;
        const existingRecord = entities[uuid];
        entities[uuid] = {
            fields: { ...(existingRecord?.fields ?? {}), ...fields },
            expiresAtMilliseconds: this.expirationMilliseconds()
        };
        this.store.commit();
    }
    getEntity(uuid) {
        const record = this.readRecord(uuid);
        return record === null ? null : record.fields;
    }
    entityTypeOf(uuid) {
        const fields = this.getEntity(uuid);
        return fields === null ? null : fields["type"] ?? null;
    }
    updatePosition(uuid, latitude, longitude) {
        const fields = this.store.current.entities[uuid]?.fields ?? {};
        fields["latitude"] = latitude.toString();
        fields["longitude"] = longitude.toString();
        fields["updateDate"] = new Date(this.clock.nowMilliseconds()).toISOString();
        this.setEntity(uuid, fields);
    }
    setMasonicOrder(uuid, order) {
        this.setEntity(uuid, { masonicOrder: order });
    }
    deleteEntity(uuid) {
        const entities = this.store.current.entities;
        if (entities[uuid] === undefined) {
            return;
        }
        delete entities[uuid];
        this.store.commit();
    }
    searchMembers(latitude, longitude, radiusMeters) {
        const entities = this.store.current.entities;
        const memberUuids = [];
        let expiredRecordsWereRemoved = false;
        for (const [uuid, record] of Object.entries(entities)) {
            if (this.isExpired(record)) {
                delete entities[uuid];
                expiredRecordsWereRemoved = true;
                continue;
            }
            const memberLatitude = Number(record.fields["latitude"]);
            const memberLongitude = Number(record.fields["longitude"]);
            if (!Number.isFinite(memberLatitude) || !Number.isFinite(memberLongitude)) {
                continue;
            }
            if (distanceMetersBetween(latitude, longitude, memberLatitude, memberLongitude) <= radiusMeters) {
                memberUuids.push(uuid);
            }
        }
        if (expiredRecordsWereRemoved) {
            this.store.commit();
        }
        return memberUuids;
    }
    readRecord(uuid) {
        const record = this.store.current.entities[uuid];
        if (record === undefined) {
            return null;
        }
        if (this.isExpired(record)) {
            delete this.store.current.entities[uuid];
            this.store.commit();
            return null;
        }
        return record;
    }
    isExpired(record) {
        return record.expiresAtMilliseconds <= this.clock.nowMilliseconds();
    }
    expirationMilliseconds() {
        return this.clock.nowMilliseconds() + this.rules.entityTimeToLiveMilliseconds;
    }
}
