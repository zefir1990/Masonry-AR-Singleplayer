import { SingleplayerServer } from "./singleplayer/singleplayerServer.js";
export class ApiClient {
    static get server() {
        if (this.serverInstance === undefined) {
            this.serverInstance = SingleplayerServer.createDefault();
        }
        return this.serverInstance;
    }
    static async fetchServerInfo() {
        return this.server.fetchInfo();
    }
    static async renameBuilding(uuid, name) {
        return this.server.setBuildingName(uuid, name);
    }
    static async authorize() {
        return this.server.authorize();
    }
    static async fetchEntities(latitude, longitude) {
        return this.server.fetchEntities(latitude, longitude);
    }
    static async build() {
        return this.server.build();
    }
    static async destroyEntity(uuid) {
        return this.server.destroyEntity(uuid);
    }
    static async catchEntity(uuid) {
        return this.server.catchEntity(uuid);
    }
    static async setOrder(order) {
        return this.server.setOrder(order);
    }
}
