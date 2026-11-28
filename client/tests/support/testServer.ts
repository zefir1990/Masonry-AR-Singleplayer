import { SingleplayerServer, SingleplayerServerOptions } from "../../src/singleplayer/singleplayerServer.js"
import { MemorySingleplayerStorage } from "../../src/singleplayer/singleplayerStorage.js"
import { SingleplayerRules } from "../../src/singleplayer/singleplayerRules.js"
import { SingleplayerState } from "../../src/singleplayer/singleplayerTypes.js"
import { FakeClock, SequenceRandomSource, SequenceUuidSource } from "./testDoubles.js"

export interface TestServer {
    server: SingleplayerServer
    storage: MemorySingleplayerStorage
    clock: FakeClock
    uuidSource: SequenceUuidSource
}

export interface TestServerParameters {
    rules?: Partial<SingleplayerRules>
    randomValues?: number[]
    storage?: MemorySingleplayerStorage
    clock?: FakeClock
    uuidSource?: SequenceUuidSource
}

export function createTestServer(parameters: TestServerParameters = {}): TestServer {
    const storage = parameters.storage ?? new MemorySingleplayerStorage()
    const clock = parameters.clock ?? new FakeClock()
    const uuidSource = parameters.uuidSource ?? new SequenceUuidSource()
    const options: SingleplayerServerOptions = {
        storage: storage,
        clock: clock,
        randomSource: new SequenceRandomSource(parameters.randomValues ?? [0.99]),
        uuidSource: uuidSource,
        rules: parameters.rules
    }
    return {
        server: new SingleplayerServer(options),
        storage: storage,
        clock: clock,
        uuidSource: uuidSource
    }
}

export const SKIPPING_SPAWN_RANDOM_VALUES: number[] = [0.99]

export const ALWAYS_SPAWNING_RANDOM_VALUES: number[] = [0.0]

export function createStoredState(overrides: Partial<SingleplayerState> = {}): SingleplayerState {
    return {
        sessionPrivateUuid: null,
        heroes: [],
        buildings: [],
        entities: {},
        settings: {},
        ...overrides
    }
}

export function createStorageWithState(state: SingleplayerState): MemorySingleplayerStorage {
    return new MemorySingleplayerStorage(JSON.stringify(state))
}
