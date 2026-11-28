import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { MemorySingleplayerStorage } from "../src/singleplayer/singleplayerStorage.js"
import { SingleplayerServer } from "../src/singleplayer/singleplayerServer.js"
import {
    createStorageWithState,
    createStoredState,
    createTestServer,
    SKIPPING_SPAWN_RANDOM_VALUES
} from "./support/testServer.js"
import { FakeClock, SequenceRandomSource, SequenceUuidSource } from "./support/testDoubles.js"

const HERO_PRIVATE_UUID = "00000000-0000-4000-8000-000000000001"
const HERO_PUBLIC_UUID = "00000000-0000-4000-8000-000000000002"

describe("singleplayer persistence", () => {
    test("keeps the hero session across server instances", () => {
        const storage = new MemorySingleplayerStorage()
        const firstServer = createTestServer({ storage: storage })
        const firstResponse = firstServer.server.authorize()

        const secondServer = createTestServer({ storage: storage })
        const secondResponse = secondServer.server.authorize()

        assert.equal(secondResponse.code, 0)
        assert.equal(secondResponse.message, "Authorized")
        assert.equal(secondResponse.heroUUID, firstResponse.heroUUID)
    })

    test("keeps buildings across server instances", () => {
        const storage = new MemorySingleplayerStorage()
        const firstServer = createTestServer({
            storage: storage,
            rules: { buildPrice: 50, heroInitialBalance: 1000 }
        })
        firstServer.server.authorize()
        firstServer.server.setOrder("KNIGHTS")
        const builtBuilding = firstServer.server.build().entities?.[0]
        assert.ok(builtBuilding)

        const secondServer = new SingleplayerServer({
            storage: storage,
            clock: new FakeClock(5000),
            randomSource: new SequenceRandomSource(SKIPPING_SPAWN_RANDOM_VALUES),
            uuidSource: new SequenceUuidSource()
        })
        secondServer.authorize()
        const entitiesResponse = secondServer.fetchEntities(0, 0)

        assert.ok(entitiesResponse.entities?.find((entity) => entity.uuid === builtBuilding.uuid))
    })
})

describe("singleplayer operations", () => {
    test("serves server info entries", () => {
        const { server } = createTestServer()

        const response = server.fetchInfo()

        assert.equal(response.code, 0)
        assert.equal(response.message, "Success")
        assert.deepEqual(response.entities, [
            { key: "minimal_client_version", value: "5" },
            { key: "scheme_version", value: "5" }
        ])
    })

    test("responds that no purchased coins are available", () => {
        const { server } = createTestServer()

        const response = server.pollPurchasedCoins()

        assert.equal(response.code, 0)
        assert.equal(response.message, "No coins")
    })

    test("applies entity settings stored in the singleplayer state", () => {
        const storage = createStorageWithState(createStoredState({
            sessionPrivateUuid: HERO_PRIVATE_UUID,
            heroes: [{
                privateUuid: HERO_PRIVATE_UUID,
                publicUuid: HERO_PUBLIC_UUID,
                creationDateMilliseconds: 0,
                balance: 100
            }],
            entities: {
                [HERO_PUBLIC_UUID]: {
                    fields: {
                        uuid: HERO_PUBLIC_UUID,
                        type: "hero",
                        latitude: "0",
                        longitude: "0",
                        name: "NONE",
                        ownerUuid: "NONE",
                        masonicOrder: "NONE",
                        model: "DEFAULT"
                    },
                    expiresAtMilliseconds: 600000
                }
            },
            settings: { ENTITIES_CHANCE: "1", MIN_ENTITIES_PER_SECTOR: "1" }
        }))
        const { server } = createTestServer({
            storage: storage,
            randomValues: SKIPPING_SPAWN_RANDOM_VALUES
        })

        server.authorize()
        const response = server.fetchEntities(0, 0)

        assert.equal(response.entities?.filter((entity) => entity.type === "eye").length, 1)
    })
})
