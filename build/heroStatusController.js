import { debugPrint } from "./runtime.js";
import { EntitiesRequestResult } from "./entitiesRequestResult.js";
import { RequestResultCodes } from "./requestResultCodes.js";
import { ApiClient } from "./apiClient.js";
export class HeroStatusController {
    constructor(delegate) {
        this.delegate = delegate;
    }
    async set(order) {
        debugPrint(`set order: ${order}`);
        try {
            const jsonData = await ApiClient.setOrder(order);
            const result = EntitiesRequestResult.fromJson(jsonData);
            if (result.code == RequestResultCodes.Success) {
                this.delegate.heroStatusControllerDidChange(this, order);
            }
            else {
                this.delegate.heroStatusControllerDidReceiveError(this, result.message);
            }
        }
        catch (error) {
            console.error("Error switching order:", error);
        }
    }
}
