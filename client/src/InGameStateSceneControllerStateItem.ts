import { Entity } from "./entity.js"
import { UUID } from "./types.js"

export class InGameStateSceneControllerStateItem {
    entity: Entity
    readonly sceneObjectUUID: UUID

    constructor(
        entity: Entity,
        sceneObjectUUID: UUID
    )
    {
        this.entity = entity
        this.sceneObjectUUID = sceneObjectUUID
    }
}
