export class MemorySingleplayerStorage {
    constructor(initialValue = null) {
        this.value = initialValue;
    }
    read() {
        return this.value;
    }
    write(value) {
        this.value = value;
    }
}
export class BrowserSingleplayerStorage {
    constructor(key) {
        this.key = key;
    }
    read() {
        try {
            return localStorage.getItem(this.key);
        }
        catch {
            return null;
        }
    }
    write(value) {
        try {
            localStorage.setItem(this.key, value);
        }
        catch {
            return;
        }
    }
}
export function createDefaultSingleplayerStorage(key) {
    if (typeof localStorage === "undefined") {
        return new MemorySingleplayerStorage();
    }
    return new BrowserSingleplayerStorage(key);
}
