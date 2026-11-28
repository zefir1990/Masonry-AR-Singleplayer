import { SingleplayerServer } from "./singleplayer/singleplayerServer.js"
import {
    BuiltBuildingItem,
    InfoEntry,
    MapEntityItem,
    SingleplayerResponse
} from "./singleplayer/singleplayerTypes.js"

export class ApiClient {

    private static serverInstance?: SingleplayerServer

    private static get server(): SingleplayerServer {
        if (this.serverInstance === undefined) {
            this.serverInstance = SingleplayerServer.createDefault()
        }
        return this.serverInstance
    }

    public static async pollPurchasedCoins(): Promise<SingleplayerResponse<never>> {
        return this.server.pollPurchasedCoins()
    }

    public static async fetchServerInfo(): Promise<SingleplayerResponse<InfoEntry>> {
        return this.server.fetchInfo()
    }

    public static async renameBuilding(uuid: string, name: string): Promise<SingleplayerResponse<never>> {
        return this.server.setBuildingName(uuid, name)
    }

    public static async authorize(): Promise<SingleplayerResponse<never>> {
        return this.server.authorize()
    }

    public static async fetchEntities(latitude: number, longitude: number): Promise<SingleplayerResponse<MapEntityItem>> {
        return this.server.fetchEntities(latitude, longitude)
    }

    public static async build(): Promise<SingleplayerResponse<BuiltBuildingItem>> {
        return this.server.build()
    }

    public static async destroyEntity(uuid: string): Promise<SingleplayerResponse<never>> {
        return this.server.destroyEntity(uuid)
    }

    public static async catchEntity(uuid: string): Promise<SingleplayerResponse<never>> {
        return this.server.catchEntity(uuid)
    }

    public static async setOrder(order: string): Promise<SingleplayerResponse<never>> {
        return this.server.setOrder(order)
    }
}
