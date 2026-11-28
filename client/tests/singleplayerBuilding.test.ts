import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { SingleplayerState } from "../src/singleplayer/singleplayerTypes.js"
import { createStorageWithState, createStoredState, createTestServer } from "./support/testServer.js"

const HERO_PRIVATE_UUID = "00000000-0000-4000-8000-000000000001"
const HERO_PUBLIC_UUID = "00000000-0000-4000-8000-000000000002"
const FOREIGN_BUILDING_UUID = "00000000-0000-4000-8000-000000000009"

describe("singleplayer building", () => {
    test("rejects building without enough money", () => {
        const { server } = createTestServer()

        server.authorize()
        server.setOrder("KNIGHTS")
        const response = server.build()

        assert.equal(response.code, 7)
        assert.equal(response.message, "Not enough money")
    })

    test("rejects building without a selected order", () => {
        const { server } = createTestServer({ rules: { buildPrice: 50 } })

        server.authorize()
        const response = server.build()

        assert.equal(response.code, 8)
        assert.equal(response.message, "Select order first")
    })

    test("builds a building and withdraws the price from the hero balance", () => {
        const { server } = createTestServer({
            rules: { buildPrice: 50, newBuildingBalance: 1000, heroInitialBalance: 1000 }
        })

        const authorization = server.authorize()
        server.setOrder("KNIGHTS")
        const buildResponse = server.build()

        assert.equal(buildResponse.code, 0)
        assert.equal(buildResponse.message, "Build success")
        const builtBuilding = buildResponse.entities?.[0]
        assert.ok(builtBuilding)
        assert.equal(builtBuilding.type, "building")
        assert.equal(builtBuilding.balance, 1000)
        assert.equal(builtBuilding.latitude, 0)
        assert.equal(builtBuilding.longitude, 0)

        const entitiesResponse = server.fetchEntities(0, 0)
        const heroEntity = entitiesResponse.entities?.find((entity) => entity.uuid === authorization.heroUUID)
        assert.ok(heroEntity)
        assert.equal(heroEntity.balance, 950)
        const buildingEntity = entitiesResponse.entities?.find((entity) => entity.uuid === builtBuilding.uuid)
        assert.ok(buildingEntity)
        assert.equal(buildingEntity.order, "KNIGHTS")
        assert.equal(buildingEntity.name, "NONE")
    })

    test("rejects building when another building is nearby", () => {
        const { server } = createTestServer({ rules: { buildPrice: 50, heroInitialBalance: 1000 } })

        server.authorize()
        server.setOrder("KNIGHTS")
        assert.equal(server.build().code, 0)

        const secondResponse = server.build()

        assert.equal(secondResponse.code, 10)
        assert.equal(secondResponse.message, "Building nearby")
    })

    test("renames a building owned by the current hero", () => {
        const { server } = createTestServer({ rules: { buildPrice: 50, heroInitialBalance: 1000 } })

        server.authorize()
        server.setOrder("KNIGHTS")
        const builtBuilding = server.build().entities?.[0]
        assert.ok(builtBuilding)

        const renameResponse = server.setBuildingName(builtBuilding.uuid, "Grand Lodge")
        assert.equal(renameResponse.code, 0)

        const entitiesResponse = server.fetchEntities(0, 0)
        const buildingEntity = entitiesResponse.entities?.find((entity) => entity.uuid === builtBuilding.uuid)
        assert.ok(buildingEntity)
        assert.equal(buildingEntity.name, "Grand Lodge")
    })

    test("rejects renaming a building owned by another hero", () => {
        const storage = createStorageWithState(createStateWithForeignBuilding())
        const { server } = createTestServer({ storage: storage })

        const authorization = server.authorize()
        const response = server.setBuildingName(FOREIGN_BUILDING_UUID, "Grand Lodge")

        assert.equal(authorization.code, 0)
        assert.equal(response.code, 7)
        assert.equal(response.message, "Cannot rename")
    })
})

function createStateWithForeignBuilding(): SingleplayerState {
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
                    latitude: "0",
                    longitude: "0",
                    name: "NONE",
                    ownerUuid: "NONE",
                    masonicOrder: "KNIGHTS",
                    model: "DEFAULT"
                },
                expiresAtMilliseconds: 600000
            }
        },
        buildings: [{
            uuid: FOREIGN_BUILDING_UUID,
            name: "NONE",
            ownerUuid: "00000000-0000-4000-8000-000000000003",
            masonicOrder: "KNIGHTS",
            entityType: "building",
            balance: 1000,
            latitude: 0,
            longitude: 0,
            creationDateMilliseconds: 0,
            updateDateMilliseconds: 0
        }]
    })
}
