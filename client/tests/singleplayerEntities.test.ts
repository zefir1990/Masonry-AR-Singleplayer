import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { SingleplayerState } from "../src/singleplayer/singleplayerTypes.js"
import {
    ALWAYS_SPAWNING_RANDOM_VALUES,
    createStorageWithState,
    createStoredState,
    createTestServer,
    SKIPPING_SPAWN_RANDOM_VALUES
} from "./support/testServer.js"

const HERO_PRIVATE_UUID = "00000000-0000-4000-8000-000000000001"
const HERO_PUBLIC_UUID = "00000000-0000-4000-8000-000000000002"

describe("singleplayer entities", () => {
    test("reports the current hero with its stored position and balance", () => {
        const { server } = createTestServer({ randomValues: SKIPPING_SPAWN_RANDOM_VALUES })

        const authorization = server.authorize()
        const response = server.fetchEntities(10, 20)

        assert.equal(response.code, 0)
        assert.equal(response.message, "Got entities")
        const heroEntity = response.entities?.find((entity) => entity.uuid === authorization.heroUUID)
        assert.ok(heroEntity)
        assert.equal(heroEntity.type, "hero")
        assert.equal(heroEntity.balance, 100)
        assert.equal(heroEntity.latitude, 10)
        assert.equal(heroEntity.longitude, 20)
    })

    test("spawns eyes inside the spawn distance when the random source allows it", () => {
        const { server } = createTestServer({ randomValues: ALWAYS_SPAWNING_RANDOM_VALUES })

        const authorization = server.authorize()
        const response = server.fetchEntities(10, 20)

        assert.equal(response.code, 0)
        assert.equal(response.entities?.length, 2)
        const eyeEntity = response.entities?.find((entity) => entity.type === "eye")
        assert.ok(eyeEntity)
        assert.equal(eyeEntity.uuid, "00000000-0000-4000-8000-000000000002")
        assert.equal(eyeEntity.model, "com.demensdeum.treasure.chest")
        assert.equal(eyeEntity.balance, 100)
        assert.ok(Math.abs(eyeEntity.latitude - 9.9993) < 1e-9)
        assert.ok(Math.abs(eyeEntity.longitude - 19.9993) < 1e-9)
        assert.notEqual(eyeEntity.uuid, authorization.heroUUID)
    })

    test("does not spawn additional eyes when enough eyes are already nearby", () => {
        const storage = createStorageWithState(createStateWithNearbyEyes(3))
        const { server } = createTestServer({
            storage: storage,
            randomValues: ALWAYS_SPAWNING_RANDOM_VALUES
        })

        const authorization = server.authorize()
        const response = server.fetchEntities(10, 20)

        assert.equal(authorization.code, 0)
        assert.equal(response.entities?.length, 4)
        assert.equal(response.entities?.filter((entity) => entity.type === "eye").length, 3)
    })

    test("removes entities after their time to live expires", () => {
        const { server, clock } = createTestServer({ randomValues: [0, 0, 0, 0, 0, 0, 0.99] })

        server.authorize()
        const spawnedResponse = server.fetchEntities(10, 20)
        assert.equal(spawnedResponse.entities?.length, 2)

        clock.advance(300000)
        const expiredResponse = server.fetchEntities(10, 20)

        assert.equal(expiredResponse.entities?.length, 1)
        assert.equal(expiredResponse.entities?.[0].type, "hero")
    })
})

function createStateWithNearbyEyes(eyeCount: number): SingleplayerState {
    const entities: SingleplayerState["entities"] = {
        [HERO_PUBLIC_UUID]: {
            fields: {
                uuid: HERO_PUBLIC_UUID,
                type: "hero",
                latitude: "10",
                longitude: "20",
                name: "NONE",
                ownerUuid: "NONE",
                masonicOrder: "NONE",
                model: "DEFAULT"
            },
            expiresAtMilliseconds: 600000
        }
    }
    for (let index = 0; index < eyeCount; index++) {
        const eyeUuid = `00000000-0000-4000-8000-00000000010${index}`
        entities[eyeUuid] = {
            fields: {
                uuid: eyeUuid,
                type: "eye",
                latitude: "10",
                longitude: "20",
                name: "NONE",
                ownerUuid: "NONE",
                masonicOrder: "NONE",
                model: "DEFAULT",
                balance: "100"
            },
            expiresAtMilliseconds: 600000
        }
    }
    return createStoredState({
        sessionPrivateUuid: HERO_PRIVATE_UUID,
        heroes: [{
            privateUuid: HERO_PRIVATE_UUID,
            publicUuid: HERO_PUBLIC_UUID,
            creationDateMilliseconds: 0,
            balance: 100
        }],
        entities: entities
    })
}
