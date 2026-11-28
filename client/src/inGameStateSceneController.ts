import { Entity } from "./entity.js"
import { GameGeolocationPosition } from "./gameGeolocationPosition.js"
import { GameVector3 } from "./gameVector3.js"
import { debugPrint, raiseCriticalError } from "./runtime.js"
import { float } from "./types.js"
import { DecorControls } from "./decorControls.js"
import { SceneController } from "./sceneController.js"
import { SceneObjectCommandIdle } from "./sceneObjectCommandIdle.js"
import { Utils } from "./utils.js";
import { InGameStateSceneControllerStateItem } from "./InGameStateSceneControllerStateItem.js"
import { InGameStateSceneControllerDelegate } from "./inGameStateSceneControllerDelegate.js"

export class InGameStateSceneController {

    static geolocationScale = 5000
    private sceneController: SceneController
    private currentPlayerGameGeolocation?: GameGeolocationPosition
    private previousPlayerGameGeolocation?: GameGeolocationPosition
    private uuidToPair: { [key: string]: InGameStateSceneControllerStateItem } = {}
    private delegate: InGameStateSceneControllerDelegate

    public heroEntityUUID
    private lastMovementTime = 0
    private readonly movementEpsilon = 0.00000001
    private readonly walkAnimationStopTimeout = 300

    constructor(
        heroEntityUUID: string,
        sceneController: SceneController,
        delegate: InGameStateSceneControllerDelegate
    ) {
        this.heroEntityUUID = heroEntityUUID
        this.sceneController = sceneController
        this.delegate = delegate
    }

    public setCurrentPlayerGameGeolocation(geolocation: GameGeolocationPosition) {
        this.updatePlayerLocation(geolocation)
    }

    public temporaryAdd(entity: Entity) {
        this.add([entity])
    }

    public handle(entities: Entity[]) {
        debugPrint(`handle entity: ${entities}`)

        const heroEntity = entities.find(e => { return e.uuid == this.heroEntityUUID })

        if (heroEntity != null) {
            this.delegate.inGameStateControllerDidReceiveName(
                this,
                heroEntity.name
            )
            this.delegate.inGameStateControllerDidReceiveBalance(
                this,
                heroEntity.balance
            )
            this.delegate.inGameStateControllerDidReceiveOrder(
                this,
                heroEntity.order
            )
            this.delegate.inGameStateControllerDidReceiveHeroModel(
                this,
                heroEntity.model
            )
        }

        const addedEntities = entities.filter((e) => { return (e.uuid in this.uuidToPair) == false })
        const movedEntities = entities.filter((e) => { return e.uuid in this.uuidToPair })
        var removedEntities: Entity[] = []

        const entityServerUuids = new Set<string>(entities.map((e) => { return e.uuid }))
        Object.keys(this.uuidToPair).forEach((uuid) => {
            if (!entityServerUuids.has(uuid)) {
                const entity = this.uuidToPair[uuid].entity
                if (entity == null) {
                    debugPrint(`Can't remove - no entity with UUID: ${uuid}`)
                    return
                }
                removedEntities.push(entity)
            }
        })

        this.add(addedEntities)
        this.move(movedEntities)
        this.remove(removedEntities)
    }

    private updatePlayerLocation(geolocation: GameGeolocationPosition) {
        if (this.currentPlayerGameGeolocation == null) {
            debugPrint("First geolocation set")
            this.currentPlayerGameGeolocation = geolocation
            this.previousPlayerGameGeolocation = geolocation.clone()
            return
        }
        const previousPosition = this.previousPlayerGameGeolocation!
        const diff = previousPosition.diff(geolocation)
        this.currentPlayerGameGeolocation = geolocation
        this.previousPlayerGameGeolocation = geolocation.clone()
        this.updateHeroMovement(diff)
        this.delegate.inGameStateControllerDidMoveCamera(
            this,
            diff.longitude,
            0,
            diff.latitude
        )
    }

    private updateHeroMovement(diff: GameGeolocationPosition) {
        if (
            Math.abs(diff.latitude) > this.movementEpsilon
            ||
            Math.abs(diff.longitude) > this.movementEpsilon
        ) {
            const rotationY = Math.atan2(
                diff.latitude,
                diff.longitude
            )
            this.sceneController.rotateObjectTo(
                "hero",
                0,
                Utils.degreesToRadians(90) + rotationY,
                0
            )
            this.sceneController.objectPlayAnimation(
                "hero",
                "walk"
            )
            this.lastMovementTime = Date.now()
        }
        else {
            this.sceneController.objectStopAnimation(
                "hero",
                "walk"
            )
        }
    }

    public updateEntitiesPositions() {
        Object.keys(this.uuidToPair).forEach((uuid) => {
            const pair = this.uuidToPair[uuid]
            const currentVector = this.geolocationToSceneVector(
                pair.entity.position
            )
            this.sceneController.moveObjectTo(
                pair.sceneObjectUUID,
                currentVector.x,
                currentVector.y,
                currentVector.z
            )
        })
    }

    private geolocationToSceneVector(
        geolocation: GameGeolocationPosition,
        y: float = 0
    ): GameVector3 {
        if (this.currentPlayerGameGeolocation) {
            const position = this.currentPlayerGameGeolocation
            const diffX = geolocation.longitude - position.longitude
            const diffY = geolocation.latitude - position.latitude
            const adaptedX = diffX * InGameStateSceneController.geolocationScale
            const adaptedZ = -(diffY * InGameStateSceneController.geolocationScale)
            return new GameVector3(
                adaptedX,
                y,
                adaptedZ
            )
        }
        raiseCriticalError("currentPlayerGameGeolocation is null!!!!")
        debugger
        return new GameVector3(
            0,
            0,
            0
        )
    }

    private modelNameFromEntity(entity: Entity) {
        if (entity.model == "DEFAULT") {
            const type = entity.type
            if (type == "hero") {
                return "com.demensdeum.hero"
            }
            else if (type == "building") {
                return "com.demensdeum.hitech.building"
            }
            else if (type == "eye") {
                return "com.demensdeum.eye"
            }

            else {
                return "com.demensdeum.hero"
            }
        }
        else {
            return entity.model
        }
    }

    private add(entities: Entity[]) {
        debugPrint(`add entity: ${entities.length}`)

        const self = this
        entities.forEach((e) => {
            if (this.heroEntityUUID == e.uuid) {
                return
            }
            const sceneObjectUUID = Utils.generateUUID()
            const modelName = this.modelNameFromEntity(e)
            const sceneVector = this.geolocationToSceneVector(
                e.position
            )

            const controls = new DecorControls(
                sceneObjectUUID,
                new SceneObjectCommandIdle(
                    "idle",
                    0
                ),
                self.sceneController,
                self.sceneController,
                self.sceneController
            )
            const isTransparent = e.name == "BUILDING-ANIMATION"
            const transparency = isTransparent ? 0.4 : 1.0
            self.sceneController.addModelAt(
                sceneObjectUUID,
                modelName,
                sceneVector.x,
                sceneVector.y,
                sceneVector.z,
                0,
                0,
                0,
                false,
                controls,
                1.0,
                () => { },
                0xFFFFFF,
                isTransparent,
                transparency
            )
            self.uuidToPair[e.uuid] = new InGameStateSceneControllerStateItem(
                e,
                sceneObjectUUID
            )

            if (e.type == "building") {
                this.sceneController.objectPlayAnimation(
                    sceneObjectUUID,
                    "Take 001"
                )
            }
        })
    }

    private move(entities: Entity[]) {
        debugPrint(`move entities: ${entities.length}`)

        entities.forEach((e) => {
            this.uuidToPair[e.uuid].entity = e
        })
    }

    public entityUnderPlayer(maximumLatitudeLongitudeDistance: number): Entity | null {
        const playerPosition = this.currentPlayerGameGeolocation
        if (playerPosition == null) {
            return null
        }
        const maximumSquaredDistance = maximumLatitudeLongitudeDistance * maximumLatitudeLongitudeDistance
        var resultEntity: Entity | null = null
        Object.keys(this.uuidToPair).forEach((uuid) => {
            const entity = this.uuidToPair[uuid].entity
            const latitudeDelta = entity.position.latitude - playerPosition.latitude
            const longitudeDelta = entity.position.longitude - playerPosition.longitude
            const squaredDistance = latitudeDelta * latitudeDelta + longitudeDelta * longitudeDelta
            if (squaredDistance <= maximumSquaredDistance) {
                resultEntity = entity
            }
        })
        return resultEntity
    }

    public sceneObjectNameToEntity(name: string): Entity | null {
        var outputEntity: Entity | null = null
        Object.keys(this.uuidToPair).forEach((uuid) => {
            const pair = this.uuidToPair[uuid]
            const entity = pair.entity
            const sceneObjectUUID = pair.sceneObjectUUID
            if (name == sceneObjectUUID) {
                outputEntity = entity
            }
        })
        return outputEntity
    }

    public remove(entities: Entity[]) {
        debugPrint(`remove entities: ${entities.length}`)

        const self = this
        entities.forEach((e) => {
            const uuid = self.uuidToPair[e.uuid].sceneObjectUUID
            self.sceneController.removeSceneObjectWithName(uuid);
            delete self.uuidToPair[e.uuid]
        })
    }

    public step() {
        if (this.lastMovementTime == 0) {
            return
        }
        if (Date.now() - this.lastMovementTime > this.walkAnimationStopTimeout) {
            this.sceneController.objectStopAnimation(
                "hero",
                "walk"
            )
        }
    }
}
