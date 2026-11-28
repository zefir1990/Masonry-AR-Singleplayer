const EARTH_RADIUS_METERS = 6371000.0
const DEGREES_TO_RADIANS = Math.PI / 180.0

export function distanceMetersBetween(
    firstLatitude: number,
    firstLongitude: number,
    secondLatitude: number,
    secondLongitude: number
): number {
    const latitudeDelta = (secondLatitude - firstLatitude) * DEGREES_TO_RADIANS
    const longitudeDelta = (secondLongitude - firstLongitude) * DEGREES_TO_RADIANS
    const firstLatitudeRadians = firstLatitude * DEGREES_TO_RADIANS
    const secondLatitudeRadians = secondLatitude * DEGREES_TO_RADIANS
    const haversine =
        Math.sin(latitudeDelta * 0.5) ** 2 +
        Math.cos(firstLatitudeRadians) * Math.cos(secondLatitudeRadians) * Math.sin(longitudeDelta * 0.5) ** 2
    return 2.0 * EARTH_RADIUS_METERS * Math.asin(Math.min(1.0, Math.sqrt(haversine)))
}

export function coordinateOf(fields: { [fieldName: string]: string }, fieldName: string): number {
    const rawValue = fields[fieldName]
    if (rawValue === undefined) {
        return 0.0
    }
    const parsedValue = Number(rawValue)
    return Number.isFinite(parsedValue) ? parsedValue : 0.0
}
