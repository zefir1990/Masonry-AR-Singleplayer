import { GameGeolocationPosition } from "./gameGeolocationPosition.js";
export class Entity {
    constructor(uuid, name, ownerName, order, type, model, balance, position) {
        this.uuid = uuid;
        this.name = name;
        this.ownerName = ownerName;
        this.order = order;
        this.type = type;
        this.model = model;
        this.balance = balance;
        this.position = position;
    }
    static fromJson(json) {
        const uuid = json.uuid;
        const name = json.name;
        const ownerName = json.ownerName;
        const order = json.order;
        const type = json.type;
        const model = json.model;
        const balance = json.balance;
        const position = new GameGeolocationPosition(json.latitude, json.longitude);
        return new Entity(uuid, name, ownerName, order, type, model, balance, position);
    }
}
