import { ServerInfoRequestResult } from "./serverInfoRequestResult.js";
import { ApiClient } from "./apiClient.js";
export class ServerInfoController {
    constructor(delegate) {
        this.delegate = delegate;
    }
    async fetch() {
        try {
            const jsonData = await ApiClient.fetchServerInfo();
            const result = ServerInfoRequestResult.fromJson(jsonData);
            const entries = result.entities;
            this.delegate.serverInfoControllerDidFetchInfo(this, entries);
        }
        catch (error) {
            console.error("Error fetching entries:", error);
        }
    }
}
