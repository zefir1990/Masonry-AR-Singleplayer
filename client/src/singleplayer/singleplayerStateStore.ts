import { SingleplayerState } from "./singleplayerTypes.js"
import { SingleplayerStorage } from "./singleplayerStorage.js"

export function createEmptySingleplayerState(): SingleplayerState {
    return {
        sessionPrivateUuid: null,
        heroes: [],
        buildings: [],
        entities: {},
        settings: {}
    }
}

export class SingleplayerStateStore {
    private readonly storage: SingleplayerStorage
    private state: SingleplayerState

    constructor(storage: SingleplayerStorage) {
        this.storage = storage
        this.state = this.restore()
    }

    public get current(): SingleplayerState {
        return this.state
    }

    public commit(): void {
        this.storage.write(JSON.stringify(this.state))
    }

    public reset(): void {
        this.state = createEmptySingleplayerState()
        this.commit()
    }

    private restore(): SingleplayerState {
        const storedValue = this.storage.read()
        if (storedValue === null) {
            return createEmptySingleplayerState()
        }
        try {
            const parsedState = JSON.parse(storedValue) as Partial<SingleplayerState>
            return {
                sessionPrivateUuid: typeof parsedState.sessionPrivateUuid === "string" ? parsedState.sessionPrivateUuid : null,
                heroes: Array.isArray(parsedState.heroes) ? parsedState.heroes : [],
                buildings: Array.isArray(parsedState.buildings) ? parsedState.buildings : [],
                entities: isObject(parsedState.entities) ? parsedState.entities as SingleplayerState["entities"] : {},
                settings: isObject(parsedState.settings) ? parsedState.settings as SingleplayerState["settings"] : {}
            }
        } catch {
            return createEmptySingleplayerState()
        }
    }
}

function isObject(value: unknown): boolean {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}
