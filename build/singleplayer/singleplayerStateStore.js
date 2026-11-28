export function createEmptySingleplayerState() {
    return {
        sessionPrivateUuid: null,
        heroes: [],
        buildings: [],
        entities: {},
        settings: {}
    };
}
export class SingleplayerStateStore {
    constructor(storage) {
        this.storage = storage;
        this.state = this.restore();
    }
    get current() {
        return this.state;
    }
    commit() {
        this.storage.write(JSON.stringify(this.state));
    }
    reset() {
        this.state = createEmptySingleplayerState();
        this.commit();
    }
    restore() {
        const storedValue = this.storage.read();
        if (storedValue === null) {
            return createEmptySingleplayerState();
        }
        try {
            const parsedState = JSON.parse(storedValue);
            return {
                sessionPrivateUuid: typeof parsedState.sessionPrivateUuid === "string" ? parsedState.sessionPrivateUuid : null,
                heroes: Array.isArray(parsedState.heroes) ? parsedState.heroes : [],
                buildings: Array.isArray(parsedState.buildings) ? parsedState.buildings : [],
                entities: isObject(parsedState.entities) ? parsedState.entities : {},
                settings: isObject(parsedState.settings) ? parsedState.settings : {}
            };
        }
        catch {
            return createEmptySingleplayerState();
        }
    }
}
function isObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
