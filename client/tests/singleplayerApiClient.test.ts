import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { ApiClient } from "../src/apiClient.js"

describe("singleplayer api client", () => {
    test("serves the game through the in-browser singleplayer server", async () => {
        const authorization = await ApiClient.authorize()
        assert.equal(authorization.code, 0)
        assert.ok(authorization.heroUUID)

        const entitiesResponse = await ApiClient.fetchEntities(0, 0)
        assert.equal(entitiesResponse.code, 0)
        const heroEntity = entitiesResponse.entities?.find((entity) => entity.uuid === authorization.heroUUID)
        assert.ok(heroEntity)
        assert.equal(heroEntity.type, "hero")

        const infoResponse = await ApiClient.fetchServerInfo()
        assert.equal(infoResponse.code, 0)
        assert.equal(infoResponse.entities?.length, 2)

        const orderResponse = await ApiClient.setOrder("KNIGHTS")
        assert.equal(orderResponse.code, 0)
    })
})
