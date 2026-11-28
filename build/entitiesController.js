import { RequestResultCodes } from "./requestResultCodes.js";
import { EntitiesRequestResult } from "./entitiesRequestResult.js";
import { debugPrint } from "./runtime.js";
import { ApiClient } from "./apiClient.js";
export class EntitiesController {
    constructor(delegate) {
        this.delegate = delegate;
    }
    async getEntities(position) {
        try {
            const jsonData = await ApiClient.fetchEntities(position.latitude, position.longitude);
            const result = EntitiesRequestResult.fromJson(jsonData);
            const entities = result.entities;
            if (result.code == RequestResultCodes.Success) {
                this.delegate.entitiesControllerDidFetchEntities(this, entities);
            }
            else {
                this.delegate.entitiesControllerDidNotFetchEntities(this, result.message);
            }
        }
        catch (error) {
            console.error("Error fetching entities:", error);
        }
    }
    async build() {
        try {
            const jsonData = await ApiClient.build();
            const result = EntitiesRequestResult.fromJson(jsonData);
            const entity = result.entities[0];
            if (result.code == RequestResultCodes.Success) {
                this.delegate.entitiesControllerDidBuildEntity(this, entity);
            }
            else {
                this.delegate.entitiesControllerDidNotBuildEntityError(this, result.message);
            }
        }
        catch (error) {
            console.error("Error fetching entities:", error);
        }
    }
    async destroy(entity) {
        debugPrint(`destroy: ${entity.uuid}`);
        try {
            const jsonData = await ApiClient.destroyEntity(entity.uuid);
            const result = EntitiesRequestResult.fromJson(jsonData);
            if (result.code == RequestResultCodes.Success) {
                this.delegate.entitiesControllerDidDestroyEntity(this, entity);
            }
            else {
                this.delegate.entitiesControllerDidNotDestroyEntityError(this, entity, result.message);
            }
        }
        catch (error) {
            console.error("Error fetching entities:", error);
        }
    }
    async catch(entity) {
        debugPrint(`catch: ${entity.uuid}`);
        try {
            const jsonData = await ApiClient.catchEntity(entity.uuid);
            const result = EntitiesRequestResult.fromJson(jsonData);
            if (result.code == RequestResultCodes.Success) {
                this.delegate.entitiesControllerDidCatchEntity(this, entity);
            }
            else {
                this.delegate.entitiesControllerDidNotCatchEntity(this, entity, result.message);
            }
        }
        catch (error) {
            console.error("Error catching entity:", error);
            this.delegate.entitiesControllerDidNotCatchEntity(this, entity, `${error}`);
        }
    }
}
