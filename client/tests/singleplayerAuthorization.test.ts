import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { createStoredState, createStorageWithState, createTestServer } from "./support/testServer.js"

describe("singleplayer authorization", () => {
    test("creates a new hero on the first authorization", () => {
        const { server } = createTestServer()

        const response = server.authorize()

        assert.equal(response.code, 0)
        assert.equal(response.message, "Authorized new user")
        assert.equal(response.heroUUID, "00000000-0000-4000-8000-000000000001")
    })

    test("reauthorizes the existing hero on repeated authorization", () => {
        const { server } = createTestServer()

        const firstResponse = server.authorize()
        const secondResponse = server.authorize()

        assert.equal(secondResponse.code, 0)
        assert.equal(secondResponse.message, "Authorized")
        assert.equal(secondResponse.heroUUID, firstResponse.heroUUID)
    })

    test("rejects an invalid stored session uuid", () => {
        const storage = createStorageWithState(createStoredState({ sessionPrivateUuid: "not-a-uuid" }))
        const { server } = createTestServer({ storage: storage })

        const response = server.authorize()

        assert.equal(response.code, 2)
        assert.equal(response.message, "Invalid UUID")
    })

    test("reports a missing hero for an unknown stored session", () => {
        const storage = createStorageWithState(createStoredState({
            sessionPrivateUuid: "00000000-0000-4000-8000-000000000005"
        }))
        const { server } = createTestServer({ storage: storage })

        const response = server.authorize()

        assert.equal(response.code, 4)
        assert.equal(response.message, "Hero not found")
    })

    test("starts a fresh session when the stored state is corrupted", () => {
        const { server } = createTestServer({ storage: createStorageWithState(createStoredState()) })

        const response = server.authorize()

        assert.equal(response.code, 0)
    })

    test("rejects unauthorized operations", () => {
        const { server } = createTestServer()

        assert.equal(server.fetchEntities(0, 0).code, 3)
        assert.equal(server.build().code, 3)
        assert.equal(server.destroyEntity("00000000-0000-4000-8000-000000000010").code, 3)
        assert.equal(server.catchEntity("00000000-0000-4000-8000-000000000010").code, 3)
        assert.equal(server.setOrder("ORDER").code, 3)
        assert.equal(server.setBuildingName("00000000-0000-4000-8000-000000000010", "Name").code, 3)
    })

    test("rejects non finite coordinates before authorization", () => {
        const { server } = createTestServer()

        const response = server.fetchEntities(Number.NaN, 0)

        assert.equal(response.code, 1)
        assert.equal(response.message, "Missing lat/lon")
    })
})
