export type EntityFields = { [fieldName: string]: string }

export interface EntityRecord {
    fields: EntityFields
    expiresAtMilliseconds: number
}

export interface HeroRecord {
    privateUuid: string
    publicUuid: string
    creationDateMilliseconds: number
    balance: number
}

export interface BuildingRecord {
    uuid: string
    name: string
    ownerUuid: string
    masonicOrder: string
    entityType: string
    balance: number
    latitude: number
    longitude: number
    creationDateMilliseconds: number
    updateDateMilliseconds: number
}

export interface SingleplayerState {
    sessionPrivateUuid: string | null
    heroes: HeroRecord[]
    buildings: BuildingRecord[]
    entities: { [uuid: string]: EntityRecord }
    settings: { [key: string]: string }
}

export interface MapEntityItem {
    uuid: string
    name: string
    ownerName: string
    order: string
    type: string
    model: string
    balance: number
    latitude: number
    longitude: number
}

export interface BuiltBuildingItem {
    uuid: string
    type: string
    balance: number
    latitude: number
    longitude: number
}

export interface InfoEntry {
    key: string
    value: string
}

export interface SingleplayerResponse<TEntity> {
    code: number
    message: string
    heroUUID?: string
    entities?: TEntity[]
}
