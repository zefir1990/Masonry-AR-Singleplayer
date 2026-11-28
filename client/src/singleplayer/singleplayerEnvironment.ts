export interface Clock {
    nowMilliseconds(): number
}

export interface RandomSource {
    next(): number
}

export interface UuidSource {
    nextUuid(): string
}

export class SystemClock implements Clock {
    public nowMilliseconds(): number {
        return Date.now()
    }
}

export class SystemRandomSource implements RandomSource {
    public next(): number {
        return Math.random()
    }
}

export class SystemUuidSource implements UuidSource {
    public nextUuid(): string {
        if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
            return crypto.randomUUID()
        }
        return fallbackRandomUuid()
    }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
    return UUID_PATTERN.test(value)
}

function fallbackRandomUuid(): string {
    const hexadecimalDigits = "0123456789abcdef"
    let uuid = ""
    for (let index = 0; index < 36; index++) {
        if (index === 8 || index === 13 || index === 18 || index === 23) {
            uuid += "-"
            continue
        }
        if (index === 14) {
            uuid += "4"
            continue
        }
        if (index === 19) {
            uuid += hexadecimalDigits[8 + Math.floor(Math.random() * 4)]
            continue
        }
        uuid += hexadecimalDigits[Math.floor(Math.random() * 16)]
    }
    return uuid
}
