import { Entity } from "./entity.js";
export class EntitiesRequestResult {
    constructor(code, message, entities) {
        this.code = code;
        this.message = message;
        this.entities = entities;
    }
    static fromJson(json) {
        const code = json.code;
        const message = json.message;
        const entities = (json.entities ?? []).map((data) => Entity.fromJson(data));
        return new EntitiesRequestResult(code, message, entities);
    }
}
