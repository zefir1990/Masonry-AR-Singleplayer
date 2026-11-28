import { BuildingStatusControllerDelegate } from "./buildingStatusControllerDelegate.js";
import { debugPrint } from "./runtime.js";
import { EntitiesRequestResult } from "./entitiesRequestResult.js";
import { RequestResultCodes } from "./requestResultCodes.js";
import { Entity } from "./entity.js";

import { ApiClient } from "./apiClient.js";

export class BuildingStatusController {

    public delegate: BuildingStatusControllerDelegate

    constructor(
        delegate: BuildingStatusControllerDelegate
    ) {
        this.delegate = delegate
    }

    public async rename(entity: Entity, name: string) {

        debugPrint(`rename building: ${entity.uuid} to name: ${name}`)

        try {
            const jsonData = await ApiClient.renameBuilding(entity.uuid, name)

            const result = EntitiesRequestResult.fromJson(jsonData)

            if (result.code == RequestResultCodes.Success) {
                this.delegate.buildingStatusControllerDidRename(
                    this,
                    entity.uuid,
                    name
                )
            }
            else {
                this.delegate.buildingStatusControllerDidReceiveError(
                    this,
                    result.message
                )
            }

        } catch (error) {
            console.error("Error renaming building:", error);
        }

    }

}