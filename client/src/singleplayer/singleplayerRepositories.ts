import { BuildingRecord, EntityFields, EntityRecord, HeroRecord } from "./singleplayerTypes.js"
import { Clock } from "./singleplayerEnvironment.js"
import { SingleplayerStateStore } from "./singleplayerStateStore.js"
import { defaultSettingValue, entityUnitsToDegrees, SingleplayerRules } from "./singleplayerRules.js"
import { distanceMetersBetween } from "./singleplayerGeo.js"

export class GameSettings {
    private readonly store: SingleplayerStateStore
    private readonly rules: SingleplayerRules

    constructor(store: SingleplayerStateStore, rules: SingleplayerRules) {
        this.store = store
        this.rules = rules
    }

    public numericOf(key: string): number {
        const rawValue = this.store.current.settings[key]
        if (rawValue === undefined) {
            return defaultSettingValue(key, this.rules)
        }
        const parsedValue = Number(rawValue)
        if (rawValue.trim().length === 0 || !Number.isFinite(parsedValue)) {
            return defaultSettingValue(key, this.rules)
        }
        return parsedValue
    }
}

export class HeroRepository {
    private readonly store: SingleplayerStateStore
    private readonly clock: Clock

    constructor(store: SingleplayerStateStore, clock: Clock) {
        this.store = store
        this.clock = clock
    }

    public create(privateUuid: string, publicUuid: string, balance: number): void {
        this.store.current.heroes.push({
            privateUuid: privateUuid,
            publicUuid: publicUuid,
            creationDateMilliseconds: this.clock.nowMilliseconds(),
            balance: balance
        })
        this.store.commit()
    }

    public findByPrivateUuid(privateUuid: string): HeroRecord | null {
        return this.store.current.heroes.find((hero) => hero.privateUuid === privateUuid) ?? null
    }

    public findByPublicUuid(publicUuid: string): HeroRecord | null {
        return this.store.current.heroes.find((hero) => hero.publicUuid === publicUuid) ?? null
    }

    public setBalance(publicUuid: string, balance: number): void {
        const hero = this.findByPublicUuid(publicUuid)
        if (hero === null) {
            return
        }
        hero.balance = balance
        this.store.commit()
    }
}

export interface BuildingBlueprint {
    uuid: string
    name: string
    ownerUuid: string
    masonicOrder: string
    balance: number
    latitude: number
    longitude: number
}

export class BuildingRepository {
    private readonly store: SingleplayerStateStore
    private readonly clock: Clock
    private readonly rules: SingleplayerRules

    constructor(store: SingleplayerStateStore, clock: Clock, rules: SingleplayerRules) {
        this.store = store
        this.clock = clock
        this.rules = rules
    }

    public create(blueprint: BuildingBlueprint): void {
        const creationDateMilliseconds = this.clock.nowMilliseconds()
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
        })
        this.store.commit()
    }

    public findByUuid(uuid: string): BuildingRecord | null {
        return this.store.current.buildings.find((building) => building.uuid === uuid) ?? null
    }

    public deleteByUuid(uuid: string): boolean {
        const buildings = this.store.current.buildings
        const index = buildings.findIndex((building) => building.uuid === uuid)
        if (index === -1) {
            return false
        }
        buildings.splice(index, 1)
        this.store.commit()
        return true
    }

    public setName(uuid: string, name: string): void {
        const building = this.findByUuid(uuid)
        if (building === null) {
            return
        }
        building.name = name
        building.updateDateMilliseconds = this.clock.nowMilliseconds()
        this.store.commit()
    }

    public countWithinDistance(latitude: number, longitude: number, distanceUnits: number): number {
        return this.findWithinDistance(latitude, longitude, distanceUnits).length
    }

    public findWithinDistance(latitude: number, longitude: number, distanceUnits: number): BuildingRecord[] {
        const degreeOffset = entityUnitsToDegrees(distanceUnits, this.rules)
        return this.store.current.buildings.filter((building) => {
            return building.latitude >= latitude - degreeOffset &&
                building.latitude <= latitude + degreeOffset &&
                building.longitude >= longitude - degreeOffset &&
                building.longitude <= longitude + degreeOffset
        })
    }
}

export class EntityStore {
    private readonly store: SingleplayerStateStore
    private readonly clock: Clock
    private readonly rules: SingleplayerRules

    constructor(store: SingleplayerStateStore, clock: Clock, rules: SingleplayerRules) {
        this.store = store
        this.clock = clock
        this.rules = rules
    }

    public setEntity(uuid: string, fields: EntityFields): void {
        const entities = this.store.current.entities
        const existingRecord = entities[uuid]
        entities[uuid] = {
            fields: { ...(existingRecord?.fields ?? {}), ...fields },
            expiresAtMilliseconds: this.expirationMilliseconds()
        }
        this.store.commit()
    }

    public getEntity(uuid: string): EntityFields | null {
        const record = this.readRecord(uuid)
        return record === null ? null : record.fields
    }

    public entityTypeOf(uuid: string): string | null {
        const fields = this.getEntity(uuid)
        return fields === null ? null : fields["type"] ?? null
    }

    public updatePosition(uuid: string, latitude: number, longitude: number): void {
        const fields = this.store.current.entities[uuid]?.fields ?? {}
        fields["latitude"] = latitude.toString()
        fields["longitude"] = longitude.toString()
        fields["updateDate"] = new Date(this.clock.nowMilliseconds()).toISOString()
        this.setEntity(uuid, fields)
    }

    public setMasonicOrder(uuid: string, order: string): void {
        this.setEntity(uuid, { masonicOrder: order })
    }

    public deleteEntity(uuid: string): void {
        const entities = this.store.current.entities
        if (entities[uuid] === undefined) {
            return
        }
        delete entities[uuid]
        this.store.commit()
    }

    public searchMembers(latitude: number, longitude: number, radiusMeters: number): string[] {
        const entities = this.store.current.entities
        const memberUuids: string[] = []
        let expiredRecordsWereRemoved = false
        for (const [uuid, record] of Object.entries(entities)) {
            if (this.isExpired(record)) {
                delete entities[uuid]
                expiredRecordsWereRemoved = true
                continue
            }
            const memberLatitude = Number(record.fields["latitude"])
            const memberLongitude = Number(record.fields["longitude"])
            if (!Number.isFinite(memberLatitude) || !Number.isFinite(memberLongitude)) {
                continue
            }
            if (distanceMetersBetween(latitude, longitude, memberLatitude, memberLongitude) <= radiusMeters) {
                memberUuids.push(uuid)
            }
        }
        if (expiredRecordsWereRemoved) {
            this.store.commit()
        }
        return memberUuids
    }

    private readRecord(uuid: string): EntityRecord | null {
        const record = this.store.current.entities[uuid]
        if (record === undefined) {
            return null
        }
        if (this.isExpired(record)) {
            delete this.store.current.entities[uuid]
            this.store.commit()
            return null
        }
        return record
    }

    private isExpired(record: EntityRecord): boolean {
        return record.expiresAtMilliseconds <= this.clock.nowMilliseconds()
    }

    private expirationMilliseconds(): number {
        return this.clock.nowMilliseconds() + this.rules.entityTimeToLiveMilliseconds
    }
}
