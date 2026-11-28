import { ServerInfoRequestResult } from "./serverInfoRequestResult.js"
import { ServerInfoControllerDelegate } from "./serverInfoControllerDelegate.js"

import { ApiClient } from "./apiClient.js"

export class ServerInfoController {

    public delegate: ServerInfoControllerDelegate

    constructor(
        delegate: ServerInfoControllerDelegate
    ) {
        this.delegate = delegate
    }

    public async fetch() {
        try {
            const jsonData = await ApiClient.fetchServerInfo()

            const result = ServerInfoRequestResult.fromJson(jsonData)

            const entries = result.entities

            this.delegate.serverInfoControllerDidFetchInfo(
                this,
                entries
            )

        } catch (error) {
            console.error("Error fetching entries:", error);
        }
    }

}