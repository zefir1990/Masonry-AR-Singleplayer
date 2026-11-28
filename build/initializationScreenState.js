import { AuthorizeController } from "./authorizeController.js";
import { ServerInfoController } from "./serverInfoController.js";
import { DecorControls } from "./decorControls.js";
import { SceneObjectCommandIdle } from "./sceneObjectCommandIdle.js";
import { FailbackGeolocationController } from "./failbackGeolocationController.js";
import { InGameState } from "./inGameState.js";
import { Constants } from "./constants.js";
import { MockGeolocationController } from "./mockGeolocationController.js";
import { debugPrint, raiseCriticalError } from "./runtime.js";
import { DataFetchType } from "./dataFetchType.js";
import { GameVector3 } from "./gameVector3.js";
import { GameUtils } from "./gameUtils.js";
import { CountryCapitalSelectorState } from "./countryCapitalSelectorState.js";
export class InitializationScreenState {
    constructor(name, context) {
        this.authorizeController = new AuthorizeController(this);
        this.serverInfoController = new ServerInfoController(this);
        this.dataFetchType = DataFetchType.DEFAULT;
        this.trackCheckStarted = false;
        this.outputHeroUUID = "NONE";
        this.confirmationWindowShowed = false;
        this.geolocationTrackingStartedAt = 0;
        this.capitalSelectorStarted = false;
        this.geolocationWaitTimeoutMilliseconds = 10000;
        this.name = name;
        this.context = context;
        switch (this.dataFetchType) {
            case DataFetchType.DEFAULT:
                this.geolocationController = new FailbackGeolocationController(this);
                break;
            case DataFetchType.MOCK:
                this.geolocationController = new MockGeolocationController(this);
                break;
            case DataFetchType.MOCK_GEOLOCATION_ONLY:
                this.geolocationController = new MockGeolocationController(this);
                break;
        }
    }
    initialize() {
        this.context.sceneController.switchSkyboxIfNeeded({
            name: "com.demensdeum.white.box",
            environmentOnly: true
        });
        this.context.sceneController.addModelAt("kokeshi", "com.demensdeum.kokeshi", 0, -1, -4, 0, 0, 0, true, new DecorControls("hero", new SceneObjectCommandIdle("idle", 0), this.context.sceneController, this.context.sceneController, this.context.sceneController));
        this.context.sceneController.objectPlayAnimation("kokeshi", "Плоскость.004|Scene");
    }
    hideGeolocationPreloader() {
        this.context.sceneController.removeCssObjectWithName("geolocationLoadingDiv");
    }
    showGeolocationPreloader() {
        const geolocationLoadingDiv = document.createElement('div');
        geolocationLoadingDiv.textContent = this.context.translator.translatedStringForKey("GET_GEOLOCATION");
        geolocationLoadingDiv.style.color = "white";
        geolocationLoadingDiv.style.backgroundColor = 'rgba(128, 128, 128, 0.5)';
        geolocationLoadingDiv.style.fontSize = "30px";
        geolocationLoadingDiv.style.padding = "22px";
        this.context.sceneController.addCssPlaneObject({
            name: "geolocationLoadingDiv",
            div: geolocationLoadingDiv,
            planeSize: {
                width: 2,
                height: 2
            },
            position: new GameVector3(0, 0, -5),
            rotation: GameVector3.zero(),
            scale: new GameVector3(0.01, 0.01, 0.01),
            shadows: {
                receiveShadow: false,
                castShadow: false
            },
            display: {
                isTop: true,
                stickToCamera: true
            }
        });
    }
    step() {
        if (window.localStorage.getItem("gameRulesAccepted") != "YES" &&
            this.confirmationWindowShowed != true) {
            this.confirmationWindowShowed = true;
            this.context.sceneController.confirm({
                text: this.context.translator.translatedStringForKey("WELCOME"),
                okCallback: () => {
                    window.localStorage.setItem("gameRulesAccepted", "YES");
                },
                cancelCallback: () => {
                    GameUtils.gotoWiki({ locale: this.context.translator.locale });
                }
            });
        }
        else if (window.localStorage.getItem("gameRulesAccepted") == "YES" &&
            this.trackCheckStarted != true) {
            this.trackCheckStarted = true;
            this.serverInfoController.fetch();
            return;
        }
        if (this.geolocationTrackingStartedAt != 0 &&
            this.outputPositon == null &&
            this.capitalSelectorStarted == false &&
            Date.now() - this.geolocationTrackingStartedAt > this.geolocationWaitTimeoutMilliseconds) {
            this.startCountryCapitalSelector();
        }
    }
    startCountryCapitalSelector() {
        this.capitalSelectorStarted = true;
        const countryCapitalSelectorState = new CountryCapitalSelectorState({
            name: "countryCapitalSelectorState",
            context: this.context,
            dataFetchType: this.dataFetchType,
            geolocationController: this.geolocationController
        });
        this.context.transitionTo(countryCapitalSelectorState);
    }
    geolocationControllerDidGetPosition(_, position) {
        this.outputPositon = position;
        this.authorizeController.authorizeIfNeeded();
    }
    geolocationControllerGeolocationDidReceiveError(_, error) {
        this.context.sceneController.alert({ text: error, okCallback: () => { } });
    }
    geolocationControllerGeolocationDidReceiveGeolocationOnce(_, __) {
    }
    geolocationControllerGeolocationPermissionDenied(_) {
        this.hideGeolocationPreloader();
        this.context.sceneController.alert({
            text: this.context.translator.translatedStringForKey("GEOLOCATION_ACCESS_DENIED"),
            okCallback: () => {
                GameUtils.gotoWiki({ locale: this.context.translator.locale });
            }
        });
    }
    geolocationControllerGeolocationWasNotFound(_) {
        if (this.outputPositon != null) {
            return;
        }
        if (this.capitalSelectorStarted) {
            return;
        }
        this.hideGeolocationPreloader();
        this.startCountryCapitalSelector();
    }
    serverInfoControllerDidFetchInfo(_, entries) {
        const minimalClientVersion = entries.filter((a) => { return a.key == "minimal_client_version"; })[0]?.value;
        if (!minimalClientVersion) {
            this.context.sceneController.alert({
                text: "Server info get error, minimal_client_version is null",
                okCallback: () => { GameUtils.gotoWiki({ locale: this.context.translator.locale }); }
            });
            return;
        }
        if (parseInt(minimalClientVersion) > Constants.currentClientVersion) {
            this.context.sceneController.alert({
                text: `${this.context.translator.translatedStringForKey("CLIENT_IS_TOO_OLD")}: ${Constants.currentClientVersion} / ${minimalClientVersion}`,
                okCallback: () => { GameUtils.gotoWiki({ locale: this.context.translator.locale }); }
            });
            return;
        }
        this.showGeolocationPreloader();
        this.geolocationTrackingStartedAt = Date.now();
        this.geolocationController.trackPosition();
    }
    authorizeControllerDidAuthorize(_, heroUUID) {
        if (heroUUID) {
            this.outputHeroUUID = heroUUID;
            debugPrint(this.outputHeroUUID);
            if (this.outputPositon) {
                const position = this.outputPositon;
                const gotoInGameState = () => {
                    this.context.sceneController.removeAllSceneObjectsExceptCamera();
                    const inGameState = new InGameState({
                        name: "InGameState",
                        context: this.context,
                        dataFetchType: this.dataFetchType,
                        heroUUIDEntity: heroUUID,
                        geolocationController: this.geolocationController,
                        geolocationPosition: position
                    });
                    // @ts-ignore
                    document.global_gameplay_inGameState = inGameState;
                    this.context.transitionTo(inGameState);
                    return;
                };
                if (window.localStorage.getItem("gameplayStartInfo") != "YES") {
                    window.localStorage.setItem("gameplayStartInfo", "YES");
                    this.hideGeolocationPreloader();
                    const geolocationRequiresUserMovementInput = this.geolocationController.requiresUserMovementInput();
                    const welcomeMessageKey = geolocationRequiresUserMovementInput
                        ? "GPS_NOT_DETECTED_WELCOME_MESSAGE"
                        : "LOCATION_GOT_WELCOME_MESSAGE";
                    this.context.sceneController.alert({
                        text: this.context.translator.translatedStringForKey(welcomeMessageKey),
                        okCallback: gotoInGameState
                    });
                }
                else {
                    gotoInGameState();
                }
            }
            else {
                raiseCriticalError("No output position!");
                debugger;
                return;
            }
        }
        else {
            this.context.sceneController.alert({
                text: "No heroUUID in cookie!",
                okCallback: () => { GameUtils.gotoWiki({ locale: this.context.translator.locale }); }
            });
            return;
        }
    }
    authorizeControllerDidReceiveError(_, message) {
        this.context.sceneController.alert({
            text: `AuthorizeController error: ${message}`,
            okCallback: () => { GameUtils.gotoWiki({ locale: this.context.translator.locale }); }
        });
    }
}
