import { HeroStatusControllerDelegate } from "./heroStatusControllerDelegate.js";
import { debugPrint } from "./runtime.js";
import { EntitiesRequestResult } from "./entitiesRequestResult.js";
import { RequestResultCodes } from "./requestResultCodes.js";

import { ApiClient } from "./apiClient.js";

export class HeroStatusController {

    public delegate: HeroStatusControllerDelegate

    constructor(
        delegate: HeroStatusControllerDelegate
    ) {
        this.delegate = delegate
    }

    public async set(order: string) {

        debugPrint(`set order: ${order}`)

        try {
            const jsonData = await ApiClient.setOrder(order)

            const result = EntitiesRequestResult.fromJson(jsonData)

            if (result.code == RequestResultCodes.Success) {
                this.delegate.heroStatusControllerDidChange(
                    this,
                    order
                )
            }
            else {
                this.delegate.heroStatusControllerDidReceiveError(
                    this,
                    result.message
                )
            }

        } catch (error) {
            console.error("Error switching order:", error);
        }

    }

}