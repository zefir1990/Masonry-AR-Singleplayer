import { GameVector3 } from "./gameVector3.js";
import { debugPrint, raiseCriticalError } from "./runtime.js";
import { DecorControls } from "./decorControls.js";
import { SceneObjectCommandIdle } from "./sceneObjectCommandIdle.js";
import { Utils } from "./utils.js";
import { InGameStateSceneControllerStateItem } from "./InGameStateSceneControllerStateItem.js";
export class InGameStateSceneController {
    constructor(heroEntityUUID, sceneController, delegate) {
        this.uuidToPair = {};
        this.lastMovementTime = 0;
        this.movementEpsilon = 0.00000001;
        this.walkAnimationStopTimeout = 300;
        this.heroEntityUUID = heroEntityUUID;
        this.sceneController = sceneController;
        this.delegate = delegate;
    }
    setCurrentPlayerGameGeolocation(geolocation) {
        this.updatePlayerLocation(geolocation);
    }
    temporaryAdd(entity) {
        this.add([entity]);
    }
    handle(entities) {
        debugPrint(`handle entity: ${entities}`);
        const heroEntity = entities.find(e => { return e.uuid == this.heroEntityUUID; });
        if (heroEntity != null) {
            this.delegate.inGameStateControllerDidReceiveName(this, heroEntity.name);
            this.delegate.inGameStateControllerDidReceiveBalance(this, heroEntity.balance);
            this.delegate.inGameStateControllerDidReceiveOrder(this, heroEntity.order);
            this.delegate.inGameStateControllerDidReceiveHeroModel(this, heroEntity.model);
        }
        const addedEntities = entities.filter((e) => { return (e.uuid in this.uuidToPair) == false; });
        const movedEntities = entities.filter((e) => { return e.uuid in this.uuidToPair; });
        var removedEntities = [];
        const entityServerUuids = new Set(entities.map((e) => { return e.uuid; }));
        Object.keys(this.uuidToPair).forEach((uuid) => {
            if (!entityServerUuids.has(uuid)) {
                const entity = this.uuidToPair[uuid].entity;
                if (entity == null) {
                    debugPrint(`Can't remove - no entity with UUID: ${uuid}`);
                    return;
                }
                removedEntities.push(entity);
            }
        });
        this.add(addedEntities);
        this.move(movedEntities);
        this.remove(removedEntities);
    }
    updatePlayerLocation(geolocation) {
        if (this.currentPlayerGameGeolocation == null) {
            debugPrint("First geolocation set");
            this.currentPlayerGameGeolocation = geolocation;
            this.previousPlayerGameGeolocation = geolocation.clone();
            return;
        }
        const previousPosition = this.previousPlayerGameGeolocation;
        const diff = previousPosition.diff(geolocation);
        this.currentPlayerGameGeolocation = geolocation;
        this.previousPlayerGameGeolocation = geolocation.clone();
        this.updateHeroMovement(diff);
        this.delegate.inGameStateControllerDidMoveCamera(this, diff.longitude, 0, diff.latitude);
    }
    updateHeroMovement(diff) {
        if (Math.abs(diff.latitude) > this.movementEpsilon
            ||
                Math.abs(diff.longitude) > this.movementEpsilon) {
            const rotationY = Math.atan2(diff.latitude, diff.longitude);
            this.sceneController.rotateObjectTo("hero", 0, Utils.degreesToRadians(90) + rotationY, 0);
            this.sceneController.objectPlayAnimation("hero", "walk");
            this.lastMovementTime = Date.now();
        }
        else {
            this.sceneController.objectStopAnimation("hero", "walk");
        }
    }
    updateEntitiesPositions() {
        Object.keys(this.uuidToPair).forEach((uuid) => {
            const pair = this.uuidToPair[uuid];
            const currentVector = this.geolocationToSceneVector(pair.entity.position);
            this.sceneController.moveObjectTo(pair.sceneObjectUUID, currentVector.x, currentVector.y, currentVector.z);
        });
    }
    geolocationToSceneVector(geolocation, y = 0) {
        if (this.currentPlayerGameGeolocation) {
            const position = this.currentPlayerGameGeolocation;
            const diffX = geolocation.longitude - position.longitude;
            const diffY = geolocation.latitude - position.latitude;
            const adaptedX = diffX * InGameStateSceneController.geolocationScale;
            const adaptedZ = -(diffY * InGameStateSceneController.geolocationScale);
            return new GameVector3(adaptedX, y, adaptedZ);
        }
        raiseCriticalError("currentPlayerGameGeolocation is null!!!!");
        debugger;
        return new GameVector3(0, 0, 0);
    }
    modelNameFromEntity(entity) {
        if (entity.model == "DEFAULT") {
            const type = entity.type;
            if (type == "hero") {
                return "com.demensdeum.hero";
            }
            else if (type == "building") {
                return "com.demensdeum.hitech.building";
            }
            else if (type == "eye") {
                return "com.demensdeum.eye";
            }
            else {
                return "com.demensdeum.hero";
            }
        }
        else {
            return entity.model;
        }
    }
    add(entities) {
        debugPrint(`add entity: ${entities.length}`);
        const self = this;
        entities.forEach((e) => {
            if (this.heroEntityUUID == e.uuid) {
                return;
            }
            const sceneObjectUUID = Utils.generateUUID();
            const modelName = this.modelNameFromEntity(e);
            const sceneVector = this.geolocationToSceneVector(e.position);
            const controls = new DecorControls(sceneObjectUUID, new SceneObjectCommandIdle("idle", 0), self.sceneController, self.sceneController, self.sceneController);
            const isTransparent = e.name == "BUILDING-ANIMATION";
            const transparency = isTransparent ? 0.4 : 1.0;
            self.sceneController.addModelAt(sceneObjectUUID, modelName, sceneVector.x, sceneVector.y, sceneVector.z, 0, 0, 0, false, controls, 1.0, () => { }, 0xFFFFFF, isTransparent, transparency);
            self.uuidToPair[e.uuid] = new InGameStateSceneControllerStateItem(e, sceneObjectUUID);
            if (e.type == "building") {
                this.sceneController.objectPlayAnimation(sceneObjectUUID, "Take 001");
            }
        });
    }
    move(entities) {
        debugPrint(`move entities: ${entities.length}`);
        entities.forEach((e) => {
            this.uuidToPair[e.uuid].entity = e;
        });
    }
    entityUnderPlayer(maximumLatitudeLongitudeDistance) {
        const playerPosition = this.currentPlayerGameGeolocation;
        if (playerPosition == null) {
            return null;
        }
        const maximumSquaredDistance = maximumLatitudeLongitudeDistance * maximumLatitudeLongitudeDistance;
        var resultEntity = null;
        Object.keys(this.uuidToPair).forEach((uuid) => {
            const entity = this.uuidToPair[uuid].entity;
            const latitudeDelta = entity.position.latitude - playerPosition.latitude;
            const longitudeDelta = entity.position.longitude - playerPosition.longitude;
            const squaredDistance = latitudeDelta * latitudeDelta + longitudeDelta * longitudeDelta;
            if (squaredDistance <= maximumSquaredDistance) {
                resultEntity = entity;
            }
        });
        return resultEntity;
    }
    sceneObjectNameToEntity(name) {
        var outputEntity = null;
        Object.keys(this.uuidToPair).forEach((uuid) => {
            const pair = this.uuidToPair[uuid];
            const entity = pair.entity;
            const sceneObjectUUID = pair.sceneObjectUUID;
            if (name == sceneObjectUUID) {
                outputEntity = entity;
            }
        });
        return outputEntity;
    }
    remove(entities) {
        debugPrint(`remove entities: ${entities.length}`);
        const self = this;
        entities.forEach((e) => {
            const uuid = self.uuidToPair[e.uuid].sceneObjectUUID;
            self.sceneController.removeSceneObjectWithName(uuid);
            delete self.uuidToPair[e.uuid];
        });
    }
    step() {
        if (this.lastMovementTime == 0) {
            return;
        }
        if (Date.now() - this.lastMovementTime > this.walkAnimationStopTimeout) {
            this.sceneController.objectStopAnimation("hero", "walk");
        }
    }
}
InGameStateSceneController.geolocationScale = 5000;
