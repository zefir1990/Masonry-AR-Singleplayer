import { State } from "./state.js";
import { debugPrint, raiseCriticalError } from "./runtime.js";
import { GeolocationController } from "./geolocationController.js";
import { GameGeolocationPosition } from "./gameGeolocationPosition.js";
import { EntitiesController } from "./entitiesController.js";
import { Entity } from "./entity.js";
import { DecorControls } from "./decorControls.js";
import { SceneObjectCommandIdle } from "./sceneObjectCommandIdle.js";
import { Names } from "./names.js";
import { Utils } from "./utils.js";
import { GameData } from "./gameData.js";
import { HeroStatusController } from "./heroStatusController.js";
import { BuildingStatusController } from "./buildingStatusController.js";
import { InGameStateSceneController } from "./inGameStateSceneController.js";
import { YadMapScrollController } from "./yadMapScrollController.js";
import { GameplayGuiController } from "./gameplayGuiController.js";
import { MiniMapController } from "./miniMapController.js";
import { JoypadController } from "./joypadController.js";
import { NextPositionTubeController } from "./nextPositionTubeController.js";
import { Constants } from "./constants.js";
import { MockEntitiesController } from "./mockEntitiesController.js";
import { DataFetchType } from "./dataFetchType.js";
import { GameUtils } from "./gameUtils.js";
import { FailbackGeolocationController } from "./failbackGeolocationController.js";
export class InGameState extends State {
    constructor(args) {
        super(args.name, args.context);
        this.buildingStatusController = new BuildingStatusController(this);
        this.heroStatusController = new HeroStatusController(this);
        this.gameData = new GameData();
        this.cameraLockEnabled = false;
        this.buildingEnabled = true;
        this.orderChangeEnabled = true;
        this.entitiesTrackingStepTimeout = 3000;
        this.heroInserted = false;
        this.ownerNameEnabled = false;
        this.lastBuildingAnimationObjectUUID = "NONE";
        this.gameplayGuiController = new GameplayGuiController(this.gameData);
        this.joypadController = new JoypadController();
        this.joypadMovementSpeed = 0.0000015;
        this.autoPickupMaximumDistanceDegrees = 0.0002;
        this.autoPickupRetryDelayMilliseconds = 3000;
        this.joypadWasUsedForMovement = false;
        this.autoPickupAttemptInProgress = false;
        this.nextAutoPickupAttemptTime = 0;
        this.name = args.name;
        this.context = args.context;
        this.geolocationController = args.geolocationController;
        if (this.geolocationController instanceof GeolocationController ||
            this.geolocationController instanceof FailbackGeolocationController) {
            this.geolocationController.reassign({ delegate: this });
        }
        this.geolocationController = args.geolocationController;
        this.startingGeolocationPosition = args.geolocationPosition;
        this.heroEntityUUID = args.heroUUIDEntity;
        this.mapController = new MiniMapController(this.startingGeolocationPosition, "map");
        switch (args.dataFetchType) {
            case DataFetchType.DEFAULT:
                this.entitiesController = new EntitiesController(this);
                break;
            case DataFetchType.MOCK:
                this.entitiesController = new MockEntitiesController(this);
                break;
            case DataFetchType.MOCK_GEOLOCATION_ONLY:
                this.entitiesController = new EntitiesController(this);
                break;
        }
    }
    initialize() {
        debugPrint(this.gameplayGuiController);
        Utils.showHtmlElement({ name: "yandexCopyrightGUI" });
        const canvas = this.context.canvas;
        if (canvas == null) {
            return;
        }
        this.context.sceneController.delegate = this;
        this.nextPositionTubeController = new NextPositionTubeController(this.context.sceneController);
        this.context.sceneController.switchSkyboxIfNeeded({
            name: "com.demensdeum.white.box",
            environmentOnly: true
        });
        this.switchHeroModel(this.gameData.model);
        this.mapScrollController = new YadMapScrollController(this.context.sceneController);
        this.mapScrollController.initialize();
        this.context.sceneController.rotateObjectTo(Names.Camera, Utils.degreesToRadians(-55), 0, 0);
        this.context.sceneController.addText("name", this.gameData);
        this.context.sceneController.addText("balance", this.gameData);
        this.context.sceneController.addText("message", this.gameData);
        this.context.sceneController.addText("order", this.gameData);
        if (this.orderChangeEnabled) {
            let action = () => {
                this.switchOrder();
            };
            const button = {
                ["Order"]: action
            };
            this.context.sceneController.addButton("Order", button);
        }
        if (this.buildingEnabled) {
            let action = () => {
                this.build();
            };
            const button = {
                ["Build"]: action
            };
            this.context.sceneController.addButton("Build", button);
        }
        this.gameData.message = "Authorization";
        if (this.cameraLockEnabled) {
            this.context.sceneController.addText("cameraLock", this.gameData);
        }
        const cameraPosition = this.context.sceneController.sceneObjectPosition("hero").clone();
        cameraPosition.y += 1.7;
        cameraPosition.z += 1.2;
        this.context.sceneController.moveObjectTo(Names.Camera, cameraPosition.x, cameraPosition.y, cameraPosition.z);
        this.context.sceneController.setFog(0xFFFFFF, 4, 14);
        this.inGameStateSceneController = new InGameStateSceneController(this.heroEntityUUID, this.context.sceneController, this);
        this.context.sceneController.addLight();
        document.getElementsByClassName("gameplayGUI")[0].style.display = "block";
        this.context.sceneController.lockOrbitControls();
        this.mapController.initialize();
        this.entitiesTrackingStep();
        this.geolocationControllerDidGetPosition(this.geolocationController, this.startingGeolocationPosition);
    }
    inGameStateControllerDidMoveCamera(_, x, __, z) {
        this.mapScrollController.scroll(x * InGameStateSceneController.geolocationScale, -z * InGameStateSceneController.geolocationScale);
    }
    build() {
        if (this.gameData.isLocationResolvedOnce() == false) {
            this.context.sceneController.alert({
                text: this.context.translator.translatedStringForKey("CANT_BUILD_NO_CLIENT_COORDINATES"),
                okCallback: () => { }
            });
            return;
        }
        if (this.gameData.geolocationPositionIsInSync() == false) {
            this.context.sceneController.alert({
                text: this.context.translator.translatedStringForKey("TOO_FAST_ERROR"),
                okCallback: () => { }
            });
            return;
        }
        if (this.gameData.order == "NONE") {
            this.context.sceneController.alert({
                text: this.context.translator.translatedStringForKey("ADD_ORDER_NAME_ERROR"),
                okCallback: () => { }
            });
            return;
        }
        this.showBuildingAnimation();
        this.entitiesController.build();
    }
    switchOrder() {
        const orderValue = this.gameData.order == "NONE" ? "" : this.gameData.order;
        this.context.sceneController.prompt({
            text: this.context.translator.translatedStringForKey("ENTER_MASONRY_ORDER_NAME"),
            value: orderValue,
            okCallback: (order) => {
                if (order.length >= 4) {
                    this.heroStatusController.set(order);
                }
                else {
                    this.context.sceneController.alert({
                        text: "Название ордена должно быть не менее 4 символов",
                        okCallback: () => { }
                    });
                }
            },
            cancelCallback: () => { }
        });
    }
    mockEntitiesControllerDidRequestGeolocationPosition(_) {
        const position = this.gameData.playerClientGeolocationPosition;
        if (position) {
            return position;
        }
        else {
            raiseCriticalError("NO GEOPOSITION FOR MOCK!!!!!");
            return new GameGeolocationPosition(0.0, 0.0);
        }
    }
    showBuildingAnimation() {
        if (this.lastBuildingAnimationObjectUUID != "NONE") {
            debugPrint("Can't present another building animation! Already presenting one!");
            return;
        }
        const position = this.gameData.playerClientGeolocationPosition;
        if (position == null) {
            return;
        }
        const uuid = Utils.generateUUID();
        this.lastBuildingAnimationObjectUUID = uuid;
        const entity = new Entity(uuid, "BUILDING-ANIMATION", this.gameData.name, this.gameData.order, "building", "com.demensdeum.hitech.building", 0, position);
        this.inGameStateSceneController.temporaryAdd(entity);
    }
    step() {
        this.joypadMovementStep();
        this.autoPickupStep();
        this.inGameStateSceneController.step();
        this.gameplayGuiController.step();
    }
    autoPickupStep() {
        if (this.autoPickupAttemptInProgress) {
            return;
        }
        if (Date.now() < this.nextAutoPickupAttemptTime) {
            return;
        }
        const entity = this.inGameStateSceneController.entityUnderPlayer(this.autoPickupMaximumDistanceDegrees);
        if (entity == null) {
            return;
        }
        if (entity.type != "eye") {
            return;
        }
        this.autoPickupAttemptInProgress = true;
        this.entitiesController.catch(entity);
    }
    joypadMovementStep() {
        if (this.geolocationController.requiresUserMovementInput()) {
            this.joypadController.show();
        }
        else {
            this.joypadController.hide();
            this.nextPositionTubeController.hide();
            return;
        }
        this.joypadController.step();
        const position = this.gameData.playerClientGeolocationPosition;
        if (position == null) {
            this.nextPositionTubeController.hide();
            return;
        }
        if (this.joypadController.hasMovementBeyondDeadZone()) {
            const joystickNormalizedX = this.joypadController.normalizedX();
            const joystickNormalizedY = this.joypadController.normalizedY();
            const cameraForwardDirection = this.context.sceneController.cameraGroundForwardDirection();
            const cameraRightDirectionX = -cameraForwardDirection.z;
            const cameraRightDirectionZ = cameraForwardDirection.x;
            const worldMovementX = cameraForwardDirection.x * joystickNormalizedY + cameraRightDirectionX * joystickNormalizedX;
            const worldMovementZ = cameraForwardDirection.z * joystickNormalizedY + cameraRightDirectionZ * joystickNormalizedX;
            position.latitude -= worldMovementZ * this.joypadMovementSpeed;
            position.longitude += worldMovementX * this.joypadMovementSpeed;
            this.inGameStateSceneController.setCurrentPlayerGameGeolocation(position);
            if (this.mapController.setPlayerLocationAndCenter(position)) {
                this.inGameStateSceneController.updateEntitiesPositions();
            }
            this.joypadWasUsedForMovement = true;
            this.nextPositionTubeController.showAheadOfHero(worldMovementX, worldMovementZ);
        }
        else {
            if (this.joypadWasUsedForMovement) {
                this.joypadWasUsedForMovement = false;
                if (this.mapController.setPlayerLocationAndCenter(position)) {
                    this.inGameStateSceneController.updateEntitiesPositions();
                }
            }
            this.nextPositionTubeController.hide();
        }
    }
    geolocationControllerDidGetPosition(_, position) {
        this.gameData.playerClientGeolocationPosition = position.clone();
        debugPrint(`gps!: ${position.latitude} - ${position.longitude}`);
        this.inGameStateSceneController.setCurrentPlayerGameGeolocation(position);
        if (this.mapController.setPlayerLocationAndCenter(position)) {
            this.inGameStateSceneController.updateEntitiesPositions();
        }
    }
    geolocationControllerGeolocationDidReceiveGeolocationOnce(_, __) {
    }
    geolocationControllerGeolocationPermissionDenied(_) {
        this.context.sceneController.alert({
            text: this.context.translator.translatedStringForKey("GEOLOCATION_ACCESS_DENIED"),
            okCallback: () => { GameUtils.gotoWiki({ locale: this.context.translator.locale }); }
        });
    }
    geolocationControllerGeolocationWasNotFound(_) {
    }
    geolocationControllerGeolocationDidReceiveError(_, error) {
        this.context.sceneController.alert({
            text: error,
            okCallback: () => { }
        });
    }
    inGameStateControllerDidReceiveName(_, name) {
        this.gameData.name = name;
    }
    inGameStateControllerDidReceiveBalance(_, balance) {
        this.gameData.balance = balance;
    }
    inGameStateControllerDidReceiveOrder(_, order) {
        this.gameData.order = order;
    }
    inGameStateControllerDidReceiveHeroModel(_, model) {
        if (this.gameData.model == model) {
            return;
        }
        this.gameData.model = model;
        this.switchHeroModel(model);
    }
    switchHeroModel(model) {
        if (this.heroInserted == true) {
            this.context.sceneController.removeSceneObjectWithName("hero");
        }
        this.context.sceneController.addModelAt("hero", model == "DEFAULT" ? "com.demensdeum.hero" : model, 0, 0, 0, 0, 0, 0, true, new DecorControls("hero", new SceneObjectCommandIdle("idle", 0), this.context.sceneController, this.context.sceneController, this.context.sceneController));
        this.heroInserted = true;
    }
    entitiesControllerDidFetchEntities(_, entities) {
        debugPrint(`entities: ${entities}`);
        this.inGameStateSceneController.handle(entities);
        this.entitiesTrackingStep();
        this.lastBuildingAnimationObjectUUID = "NONE";
        this.mapController.showEntities(entities);
    }
    entitiesControllerDidCatchEntity(_, entity) {
        this.autoPickupAttemptInProgress = false;
        this.nextAutoPickupAttemptTime = 0;
        this.inGameStateSceneController.remove([entity]);
        // @ts-ignore
        this.gameData.balance = parseInt(this.gameData.balance) + parseInt(entity.balance);
    }
    entitiesControllerDidNotCatchEntity(_, __, message) {
        this.autoPickupAttemptInProgress = false;
        this.nextAutoPickupAttemptTime = Date.now() + this.autoPickupRetryDelayMilliseconds;
        debugPrint(message);
    }
    askIfWantToRemoveBuilding(entity) {
        const ownerName = this.ownerNameEnabled ? ` - построено ${entity.ownerName}` : "";
        if (this.gameData.order == entity.order) {
            this.context.sceneController.confirm({
                text: this.context.translator.translatedStringForKey("OWN_BUILDING_MESSAGE").replace("BUILDING_NAME", entity.name).replace("ORDER_NAME", entity.order),
                okCallback: () => {
                    this.renameBuilding(entity);
                },
                cancelCallback: () => { }
            });
            return;
        }
        else {
            this.context.sceneController.confirm({
                text: this.context.translator.translatedStringForKey("WANT_TO_DESTROY_BUILDING").replace("ORDER_NAME", entity.order).replace("OWNER_NAME", ownerName),
                okCallback: () => { this.entitiesController.destroy(entity); },
                cancelCallback: () => { }
            });
            return;
        }
    }
    renameBuilding(entity) {
        const name = prompt("Введите название здания:") || "NONE";
        entity.name = name;
        this.buildingStatusController.rename(entity, name);
    }
    entitiesControllerDidNotFetchEntities(_, message) {
        if (message == "TOO_EARLY_FOR_ENTITIES_TIMEOUT_REQUEST_ERROR") {
            this.context.sceneController.alert({
                text: this.context.translator.translatedStringForKey("TOO_EARLY_FOR_ENTITIES_TIMEOUT_REQUEST_ERROR"),
                okCallback: () => {
                    const url = this.context.translator.locale == "ru" ? "https://demensdeum.com/masonry-ar-wiki-ru/" : "https://translate.google.com/translate?sl=auto&tl=en&hl=en&u=https://demensdeum.com/masonry-ar-wiki-ru/&client=webapp";
                    window.location.assign(url);
                }
            });
        }
        else {
            this.context.sceneController.alert({
                text: this.context.translator.translatedStringForKey(message),
                okCallback: () => { }
            });
        }
    }
    entitiesControllerDidDestroyEntity(_, entity) {
        this.inGameStateSceneController.remove([entity]);
    }
    entitiesControllerDidNotDestroyEntityError(_, __, message) {
        this.context.sceneController.alert({
            text: message.replace("BALANCE_IS_NOT_ENOUGH_TO_DESTROY", this.context.translator.translatedStringForKey("BALANCE_IS_NOT_ENOUGH_TO_DESTROY")),
            okCallback: () => { }
        });
    }
    sceneControllerDidPickSceneObjectWithName(_, name) {
        const entity = this.inGameStateSceneController.sceneObjectNameToEntity(name);
        if (entity?.type == "eye") {
            this.entitiesController.catch(entity);
        }
        else if (entity?.type == "building") {
            const self = this;
            const confirmation = () => {
                self.askIfWantToRemoveBuilding(entity);
            };
            // anti-alert <-> OrbitControls stuck on Chrome
            setTimeout(confirmation, 300);
            return;
        }
        else {
            debugPrint(`Unknown entity type tap: ${entity?.type}`);
        }
    }
    entitiesTrackingStep() {
        this.gameData.message = `${this.gameData.playerClientGeolocationPosition?.latitude} - ${this.gameData.playerClientGeolocationPosition?.longitude}`;
        const position = this.gameData.playerClientGeolocationPosition;
        if (position != null) {
            const self = this;
            debugPrint("entitiesTrackingStep => no this.gameData.playerServerGeolocationPosition, waiting");
            setTimeout(() => {
                this.gameData.playerServerGeolocationPosition = position;
                self.entitiesController.getEntities(position);
            }, self.entitiesTrackingStepTimeout);
        }
        else {
            const self = this;
            setTimeout(() => {
                self.entitiesTrackingStep();
            }, self.entitiesTrackingStepTimeout);
        }
    }
    entitiesControllerDidBuildEntity(_, __) {
        debugPrint("Build success");
    }
    entitiesControllerDidNotBuildEntityError(_, message) {
        this.context.sceneController.alert({
            text: message
                .replace("BUILD_ERROR_NOT_ENOUGH_MONEY", this.context.translator.translatedStringForKey("BUILD_ERROR_NOT_ENOUGH_MONEY"))
                .replace("CANT_BUILD_THERE_IS_BUILDING_NEARBY", this.context.translator.translatedStringForKey("CANT_BUILD_THERE_IS_BUILDING_NEARBY")),
            okCallback: () => { }
        });
    }
    heroStatusControllerDidChange(_, order) {
        this.gameData.order = order;
    }
    heroStatusControllerDidReceiveError(_, error) {
        this.context.sceneController.alert({
            text: error,
            okCallback: () => { }
        });
    }
    buildingStatusControllerDidRename(_, __, ___) {
        debugPrint("Building rename success");
    }
    buildingStatusControllerDidReceiveError(_, string) {
        this.context.sceneController.alert({
            text: this.context.translator.translatedStringForKey(string),
            okCallback: () => { }
        });
    }
}
InGameState.versionDate = `28.11.26-12:50:43 (${Constants.currentClientVersion})`;
