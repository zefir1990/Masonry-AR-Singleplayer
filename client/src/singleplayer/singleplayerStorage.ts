export interface SingleplayerStorage {
    read(): string | null
    write(value: string): void
}

export class MemorySingleplayerStorage implements SingleplayerStorage {
    private value: string | null

    constructor(initialValue: string | null = null) {
        this.value = initialValue
    }

    public read(): string | null {
        return this.value
    }

    public write(value: string): void {
        this.value = value
    }
}

export class BrowserSingleplayerStorage implements SingleplayerStorage {
    private readonly key: string

    constructor(key: string) {
        this.key = key
    }

    public read(): string | null {
        try {
            return localStorage.getItem(this.key)
        } catch {
            return null
        }
    }

    public write(value: string): void {
        try {
            localStorage.setItem(this.key, value)
        } catch {
            return
        }
    }
}

export function createDefaultSingleplayerStorage(key: string): SingleplayerStorage {
    if (typeof localStorage === "undefined") {
        return new MemorySingleplayerStorage()
    }
    return new BrowserSingleplayerStorage(key)
}
