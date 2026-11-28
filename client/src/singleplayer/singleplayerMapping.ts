import { BuildingRecord, EntityFields, MapEntityItem } from "./singleplayerTypes.js"
import { SingleplayerResponse } from "./singleplayerTypes.js"

export const DEFAULT_MODEL = "DEFAULT"
export const UNKNOWN_OWNER_NAME = "Unknown"
export const NONE = "NONE"

const FIELD_NAME = "name"
const FIELD_MASONIC_ORDER = "masonicOrder"
const FIELD_MODEL = "model"
const FIELD_BALANCE = "balance"
const FIELD_LATITUDE = "latitude"
const FIELD_LONGITUDE = "longitude"
const FIELD_TYPE = "type"

export function mapEntityFields(
    fields: EntityFields,
    isCurrentHero: boolean,
    heroBalance: number
): MapEntityItem | null {
    const uuid = fields["uuid"]
    if (uuid === undefined) {
        return null
    }
    const latitudeValue = fields[FIELD_LATITUDE]
    const longitudeValue = fields[FIELD_LONGITUDE]
    if (latitudeValue === undefined || longitudeValue === undefined) {
        return null
    }
    const latitude = parseNumberOrDefault(latitudeValue, 0.0)
    const longitude = parseNumberOrDefault(longitudeValue, 0.0)
    const balance = isCurrentHero ? heroBalance : parseNumberOrDefault(fields[FIELD_BALANCE], 0.0)
    return {
        uuid: uuid,
        name: fields[FIELD_NAME] ?? NONE,
        ownerName: UNKNOWN_OWNER_NAME,
        order: fields[FIELD_MASONIC_ORDER] ?? NONE,
        type: fields[FIELD_TYPE] ?? NONE,
        model: fields[FIELD_MODEL] ?? DEFAULT_MODEL,
        balance: balance,
        latitude: latitude,
        longitude: longitude
    }
}

export function mapBuildingRecord(building: BuildingRecord): MapEntityItem {
    return {
        uuid: building.uuid,
        name: building.name,
        ownerName: UNKNOWN_OWNER_NAME,
        order: building.masonicOrder,
        type: building.entityType,
        model: DEFAULT_MODEL,
        balance: building.balance,
        latitude: building.latitude,
        longitude: building.longitude
    }
}

export function successResponse<TEntity>(
    message: string,
    entities?: TEntity[],
    heroUuid?: string
): SingleplayerResponse<TEntity> {
    const response: SingleplayerResponse<TEntity> = {
        code: 0,
        message: message
    }
    if (entities !== undefined) {
        response.entities = entities
    }
    if (heroUuid !== undefined) {
        response.heroUUID = heroUuid
    }
    return response
}

export function errorResponse<TEntity>(code: number, message: string): SingleplayerResponse<TEntity> {
    return {
        code: code,
        message: message,
        entities: []
    }
}

function parseNumberOrDefault(rawValue: string | undefined, defaultValue: number): number {
    if (rawValue === undefined) {
        return defaultValue
    }
    const parsedValue = Number(rawValue)
    return Number.isFinite(parsedValue) ? parsedValue : defaultValue
}
