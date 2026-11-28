import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { SingleplayerState } from "../src/singleplayer/singleplayerTypes.js"
import { createStorageWithState, createStoredState, createTestServer } from "./support/testServer.js"

const HERO_PRIVATE_UUID = "00000000-0000-4000-8000-000000000001"
const HERO_PUBLIC_UUID = "00000000-0000-4000-8000-000000000002"
const NEARBY_EYE_UUID = "00000000-0000-4000-8000-000000000011"
const FAR_AWAY_EYE_UUID = "00000000-0000-4000-8000-000000000012"

describe("singleplayer catching and destroying", () => {
    test("collects the balance of a nearby eye", () => {
        const storage = createStorageWithState(createStateWithEye(10.001, 20.0, NEARBY_EYE_UUID))
        const { server } = createTestServer({ storage: storage })

        server.authorize()
        const catchResponse = server.catchEntity(NEARBY_EYE_UUID)

        assert.equal(catchResponse.code, 0)
        assert.equal(catchResponse.message, "Caught")
        const entitiesResponse = server.fetchEntities(10, 20)
        const heroEntity = entitiesResponse.entities?.find((entity) => entity.uuid === HERO_PUBLIC_UUID)
        assert.ok(heroEntity)
        assert.equal(heroEntity.balance, 350)
        assert.equal(entitiesResponse.entities?.find((entity) => entity.uuid === NEARBY_EYE_UUID), undefined)
    })

    test("rejects catching an eye that is too far away", () => {
        const storage = createStorageWithState(createStateWithEye(10.01, 20.0, FAR_AWAY_EYE_UUID))
        const { server } = createTestServer({ storage: storage })

        server.authorize()
        const response = server.catchEntity(FAR_AWAY_EYE_UUID)

        assert.equal(response.code, 6)
        assert.equal(response.message, "Too far")
    })

    test("rejects catching an unknown entity", () => {
        const storage = createStorageWithState(createStateWithEye(10.001, 20.0, NEARBY_EYE_UUID))
        const { server } = createTestServer({ storage: storage })

        server.authorize()
        const response = server.catchEntity("00000000-0000-4000-8000-000000000099")

        assert.equal(response.code, 4)
        assert.equal(response.message, "Not found")
    })

    test("destroys an eye entity", () => {
        const storage = createStorageWithState(createStateWithEye(10.001, 20.0, NEARBY_EYE_UUID))
        const { server } = createTestServer({ storage: storage })

        server.authorize()
        const response = server.destroyEntity(NEARBY_EYE_UUID)

        assert.equal(response.code, 0)
        assert.equal(response.message, "Destroyed entity")
    })

    test("destroys a building before looking for an entity", () => {
        const { server } = createTestServer({ rules: { buildPrice: 50, heroInitialBalance: 1000 } })

        server.authorize()
        server.setOrder("KNIGHTS")
        const builtBuilding = server.build().entities?.[0]
        assert.ok(builtBuilding)

        const response = server.destroyEntity(builtBuilding.uuid)

        assert.equal(response.code, 0)
        assert.equal(response.message, "Destroyed building")
        const entitiesResponse = server.fetchEntities(0, 0)
        assert.equal(entitiesResponse.entities?.find((entity) => entity.uuid === builtBuilding.uuid), undefined)
    })

    test("reports a missing entity on destroy", () => {
        const { server } = createTestServer()

        server.authorize()
        const response = server.destroyEntity("00000000-0000-4000-8000-000000000098")

        assert.equal(response.code, 4)
        assert.equal(response.message, "Not found")
    })

    test("requires an uuid on destroy", () => {
        const { server } = createTestServer()

        server.authorize()
        const response = server.destroyEntity("")

        assert.equal(response.code, 1)
        assert.equal(response.message, "Missing UUID")
    })
})

function createStateWithEye(eyeLatitude: number, eyeLongitude: number, eyeUuid: string): SingleplayerState {
    return createStoredState({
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
                    latitude: "10",
                    longitude: "20",
                    name: "NONE",
                    ownerUuid: "NONE",
                    masonicOrder: "NONE",
                    model: "DEFAULT"
                },
                expiresAtMilliseconds: 600000
            },
            [eyeUuid]: {
                fields: {
                    uuid: eyeUuid,
                    type: "eye",
                    latitude: eyeLatitude.toString(),
                    longitude: eyeLongitude.toString(),
                    name: "NONE",
                    ownerUuid: "NONE",
                    masonicOrder: "NONE",
                    model: "DEFAULT",
                    balance: "250"
                },
                expiresAtMilliseconds: 600000
            }
        }
    })
}
