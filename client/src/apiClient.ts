import { Constants } from "./constants.js"


export class ApiClient {

    private static async fetchJson(url: string, errorMessage: string = "API Error"): Promise<any> {
        try {
            const response = await fetch(url, {
                credentials: 'include'
            })
            if (!response.ok) {
                throw new Error(`${errorMessage}: ${response.status} - ${response.statusText}`)
            }
            return await response.json()
        } catch (error) {
            console.error(errorMessage, error)
            throw error
        }
    }

    public static async pollPurchasedCoins(): Promise<void> {
        const url = `${Constants.apiPath}/server/pollPurchasedCoins`
        await this.fetchJson(url, "Coin Poll Error")
    }

    public static async fetchServerInfo(): Promise<any> {
        const url = `${Constants.apiPath}/server/info`
        return await this.fetchJson(url, "Error fetching server info")
    }

    public static async renameBuilding(uuid: string, name: string): Promise<any> {
        const url = `${Constants.apiPath}/server/setBuildingName?uuid=${uuid}&name=${name}`
        return await this.fetchJson(url, "Error renaming building")
    }

    public static async authorize(): Promise<any> {
        const url = `${Constants.apiPath}/server/authorize`
        return await this.fetchJson(url, "Error authorizing")
    }

    public static async fetchEntities(latitude: number, longitude: number): Promise<any> {
        const url = `${Constants.apiPath}/server/entities?latitude=${latitude}&longitude=${longitude}`
        return await this.fetchJson(url, "Error fetching entities")
    }

    public static async build(): Promise<any> {
        const url = `${Constants.apiPath}/server/build`
        return await this.fetchJson(url, "Error building entity")
    }

    public static async destroyEntity(uuid: string): Promise<any> {
        const url = `${Constants.apiPath}/server/destroy?uuid=${uuid}`
        return await this.fetchJson(url, "Error destroying entity")
    }

    public static async catchEntity(uuid: string): Promise<any> {
        const url = `${Constants.apiPath}/server/catchEntity?uuid=${uuid}`
        return await this.fetchJson(url, "Error catching entity")
    }

    public static async setOrder(order: string): Promise<any> {
        const url = `${Constants.apiPath}/server/setOrder?order=${order}`
        return await this.fetchJson(url, "Error setting order")
    }
}
