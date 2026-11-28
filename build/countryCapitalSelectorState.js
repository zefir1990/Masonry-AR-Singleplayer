import { AuthorizeController } from "./authorizeController.js";
import { countryCapitals } from "./countryCapitals.js";
import { GameGeolocationPosition } from "./gameGeolocationPosition.js";
import { InGameState } from "./inGameState.js";
import { GameUtils } from "./gameUtils.js";
import { GameVector3 } from "./gameVector3.js";
import { Paths } from "./paths.js";
export class CountryCapitalSelectorState {
    constructor(args) {
        this.authorizeController = new AuthorizeController(this);
        this.selectedCapital = null;
        this.heroUUID = "NONE";
        this.transitionStarted = false;
        this.windowResizeHandler = null;
        this.glideAnimationFrameId = null;
        this.name = args.name;
        this.context = args.context;
        this.dataFetchType = args.dataFetchType;
        this.geolocationController = args.geolocationController;
    }
    initialize() {
        this.context.sceneController.removeAllSceneObjectsExceptCamera();
        this.context.sceneController.setBackgroundColor(0, 0, 0);
        const selectorPanelDiv = this.createSelectorPanelDiv();
        this.context.sceneController.addCssPlaneObject({
            name: CountryCapitalSelectorState.selectorPlaneName,
            div: selectorPanelDiv,
            planeSize: {
                width: 2,
                height: 2
            },
            position: new GameVector3(0, 0, -8),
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
        this.authorizeController.authorizeIfNeeded();
    }
    step() {
    }
    createSelectorPanelDiv() {
        const selectorPanelDiv = document.createElement("div");
        this.applyViewportCoverageSize(selectorPanelDiv);
        const windowResizeHandler = () => {
            this.applyViewportCoverageSize(selectorPanelDiv);
        };
        this.windowResizeHandler = windowResizeHandler;
        window.addEventListener("resize", windowResizeHandler);
        const selectorLayoutDiv = document.createElement("div");
        selectorLayoutDiv.style.width = "100%";
        selectorLayoutDiv.style.height = "100%";
        selectorLayoutDiv.style.display = "flex";
        selectorLayoutDiv.style.flexDirection = "column";
        selectorLayoutDiv.style.overflow = "hidden";
        selectorPanelDiv.appendChild(selectorLayoutDiv);
        const titleDiv = this.createTitleDiv();
        selectorLayoutDiv.appendChild(titleDiv);
        const capitalCardsScrollDiv = this.createCapitalCardsScrollDiv();
        selectorLayoutDiv.appendChild(capitalCardsScrollDiv);
        return selectorPanelDiv;
    }
    applyViewportCoverageSize(selectorPanelDiv) {
        const viewportAspectRatio = window.innerWidth / window.innerHeight;
        const coverageWidthCssPx = Math.round(CountryCapitalSelectorState.viewportCoverageCssHeight * viewportAspectRatio);
        selectorPanelDiv.style.width = `${coverageWidthCssPx}px`;
        selectorPanelDiv.style.height = `${CountryCapitalSelectorState.viewportCoverageCssHeight}px`;
    }
    createTitleDiv() {
        const titleDiv = document.createElement("div");
        titleDiv.textContent = this.context.translator.translatedStringForKey("CAPITAL_SELECTOR_TITLE");
        titleDiv.style.color = "white";
        titleDiv.style.fontSize = `${CountryCapitalSelectorState.titleFontSizeCssPx}px`;
        titleDiv.style.fontWeight = "bold";
        titleDiv.style.textAlign = "center";
        titleDiv.style.whiteSpace = "pre-line";
        titleDiv.style.padding = `${CountryCapitalSelectorState.titlePaddingCssPx}px`;
        titleDiv.style.flexShrink = "0";
        return titleDiv;
    }
    createCapitalCardsScrollDiv() {
        const scrollDiv = document.createElement("div");
        scrollDiv.className = CountryCapitalSelectorState.capitalCardsScrollClassName;
        this.installScrollIndicatorHidingStyle();
        scrollDiv.style.display = "flex";
        scrollDiv.style.alignItems = "center";
        scrollDiv.style.overflowX = "auto";
        scrollDiv.style.overflowY = "hidden";
        scrollDiv.style.flex = "1 1 0";
        scrollDiv.style.minHeight = "0";
        scrollDiv.style.touchAction = "pan-x";
        scrollDiv.style.userSelect = "none";
        scrollDiv.style.webkitUserSelect = "none";
        const contentEdgeInsetCssPx = Math.round(CountryCapitalSelectorState.contentEdgeInsetScreenPx * this.planeCssPixelsPerViewportCssPixel());
        scrollDiv.style.paddingLeft = `${contentEdgeInsetCssPx}px`;
        scrollDiv.style.paddingRight = `${contentEdgeInsetCssPx}px`;
        let pointerDragIsActive = false;
        let pointerDragStartClientX = 0;
        let pointerDragStartScrollLeft = 0;
        let cardTapShouldBeSuppressed = false;
        const pointerDragVelocitySamples = [];
        const shouldSuppressCardTap = () => {
            return cardTapShouldBeSuppressed;
        };
        countryCapitals.forEach((capital) => {
            const capitalCardDiv = this.createCapitalCardDiv(capital, shouldSuppressCardTap);
            scrollDiv.appendChild(capitalCardDiv);
        });
        const continuePointerDrag = (event) => {
            if (!pointerDragIsActive) {
                return;
            }
            if ((event.buttons & 1) == 0) {
                stopDragTracking();
                startCapitalCardsGlideIfApplicable();
                return;
            }
            const clientXDelta = event.clientX - pointerDragStartClientX;
            const movementExceedsTapTolerance = Math.abs(clientXDelta) > CountryCapitalSelectorState.cardTapMovementToleranceScreenPx;
            if (movementExceedsTapTolerance) {
                cardTapShouldBeSuppressed = true;
            }
            if (cardTapShouldBeSuppressed) {
                const scrollLeftDeltaCssPx = clientXDelta * this.planeCssPixelsPerViewportCssPixel();
                scrollDiv.scrollLeft = pointerDragStartScrollLeft - scrollLeftDeltaCssPx;
                const currentTimestamp = performance.now();
                pointerDragVelocitySamples.push({ clientX: event.clientX, timestamp: currentTimestamp });
                while (pointerDragVelocitySamples.length > 1 &&
                    currentTimestamp - pointerDragVelocitySamples[0].timestamp > CountryCapitalSelectorState.dragVelocitySampleWindowMs) {
                    pointerDragVelocitySamples.shift();
                }
            }
        };
        const stopDragTracking = () => {
            if (!pointerDragIsActive) {
                return;
            }
            pointerDragIsActive = false;
            window.removeEventListener("pointermove", continuePointerDrag);
            window.removeEventListener("pointerup", finishPointerDragWithGlide);
            window.removeEventListener("pointercancel", cancelPointerDrag);
        };
        const startCapitalCardsGlideIfApplicable = () => {
            if (pointerDragVelocitySamples.length < 2) {
                return;
            }
            const oldestSample = pointerDragVelocitySamples[0];
            const latestSample = pointerDragVelocitySamples[pointerDragVelocitySamples.length - 1];
            const sampleTimeSpanMs = latestSample.timestamp - oldestSample.timestamp;
            if (sampleTimeSpanMs <= 0) {
                return;
            }
            const releaseVelocityCssPxPerMs = -(latestSample.clientX - oldestSample.clientX) /
                sampleTimeSpanMs *
                this.planeCssPixelsPerViewportCssPixel();
            if (Math.abs(releaseVelocityCssPxPerMs) < CountryCapitalSelectorState.glideStopVelocityCssPxPerMs) {
                return;
            }
            let glideVelocityCssPxPerMs = releaseVelocityCssPxPerMs;
            let previousTickTimestamp = performance.now();
            const continueCapitalCardsGlide = (currentTickTimestamp) => {
                this.glideAnimationFrameId = null;
                const elapsedMs = Math.min(currentTickTimestamp - previousTickTimestamp, CountryCapitalSelectorState.glideMaximumElapsedMsPerTick);
                previousTickTimestamp = currentTickTimestamp;
                glideVelocityCssPxPerMs *= Math.exp(-elapsedMs / CountryCapitalSelectorState.glideFrictionTimeConstantMs);
                const maximumScrollLeft = scrollDiv.scrollWidth - scrollDiv.clientWidth;
                const targetScrollLeft = scrollDiv.scrollLeft + glideVelocityCssPxPerMs * elapsedMs;
                if (targetScrollLeft <= 0) {
                    scrollDiv.scrollLeft = 0;
                    return;
                }
                if (targetScrollLeft >= maximumScrollLeft) {
                    scrollDiv.scrollLeft = maximumScrollLeft;
                    return;
                }
                scrollDiv.scrollLeft = targetScrollLeft;
                if (Math.abs(glideVelocityCssPxPerMs) < CountryCapitalSelectorState.glideStopVelocityCssPxPerMs) {
                    return;
                }
                this.glideAnimationFrameId = requestAnimationFrame(continueCapitalCardsGlide);
            };
            this.glideAnimationFrameId = requestAnimationFrame(continueCapitalCardsGlide);
        };
        const finishPointerDragWithGlide = () => {
            stopDragTracking();
            startCapitalCardsGlideIfApplicable();
        };
        const cancelPointerDrag = () => {
            stopDragTracking();
        };
        const beginPointerDrag = (event) => {
            this.stopCapitalCardsGlide();
            if (event.pointerType != "mouse" || event.button != 0) {
                return;
            }
            if (!pointerDragIsActive) {
                window.addEventListener("pointermove", continuePointerDrag);
                window.addEventListener("pointerup", finishPointerDragWithGlide);
                window.addEventListener("pointercancel", cancelPointerDrag);
            }
            pointerDragIsActive = true;
            pointerDragStartClientX = event.clientX;
            pointerDragStartScrollLeft = scrollDiv.scrollLeft;
            cardTapShouldBeSuppressed = false;
            pointerDragVelocitySamples.length = 0;
        };
        scrollDiv.addEventListener("pointerdown", beginPointerDrag);
        scrollDiv.addEventListener("wheel", (event) => {
            this.stopCapitalCardsGlide();
            const horizontalScrollIntentIsDominant = Math.abs(event.deltaX) >= Math.abs(event.deltaY);
            if (horizontalScrollIntentIsDominant) {
                return;
            }
            event.preventDefault();
            const scrollLeftDeltaCssPx = event.deltaY * this.planeCssPixelsPerViewportCssPixel();
            scrollDiv.scrollLeft += scrollLeftDeltaCssPx;
        }, { passive: false });
        return scrollDiv;
    }
    createCapitalCardDiv(capital, shouldSuppressCardTap) {
        const capitalCardDiv = document.createElement("div");
        capitalCardDiv.style.backgroundColor = "gray";
        capitalCardDiv.style.backgroundImage = `url("${Paths.texturePath(this.imageAssetNameForCapital(capital))}")`;
        capitalCardDiv.style.backgroundSize = "cover";
        capitalCardDiv.style.backgroundPosition = "center";
        capitalCardDiv.style.backgroundRepeat = "no-repeat";
        capitalCardDiv.style.width = `${CountryCapitalSelectorState.cardWidthCssPx}px`;
        capitalCardDiv.style.height = `${CountryCapitalSelectorState.cardHeightCssPx}px`;
        capitalCardDiv.style.borderRadius = `${CountryCapitalSelectorState.cardCornerRadiusCssPx}px`;
        capitalCardDiv.style.margin = `0 ${CountryCapitalSelectorState.cardGapCssPx / 2}px`;
        capitalCardDiv.style.flexShrink = "0";
        capitalCardDiv.style.display = "flex";
        capitalCardDiv.style.alignItems = "center";
        capitalCardDiv.style.justifyContent = "center";
        capitalCardDiv.style.cursor = "pointer";
        const capitalNameLabelDiv = document.createElement("div");
        capitalNameLabelDiv.textContent = this.localizedNameForCapital(capital);
        capitalNameLabelDiv.style.color = "white";
        capitalNameLabelDiv.style.backgroundColor = "rgba(0, 0, 0, 0.45)";
        capitalNameLabelDiv.style.fontSize = `${CountryCapitalSelectorState.cardFontSizeCssPx}px`;
        capitalNameLabelDiv.style.fontWeight = "bold";
        capitalNameLabelDiv.style.textAlign = "center";
        capitalNameLabelDiv.style.borderRadius = `${CountryCapitalSelectorState.cardNameLabelCornerRadiusCssPx}px`;
        capitalNameLabelDiv.style.padding = `${CountryCapitalSelectorState.cardNameLabelPaddingVerticalCssPx}px ${CountryCapitalSelectorState.cardNameLabelPaddingHorizontalCssPx}px`;
        capitalCardDiv.appendChild(capitalNameLabelDiv);
        const self = this;
        let touchTapIsActive = false;
        let touchTapStartClientX = 0;
        let touchTapStartClientY = 0;
        const beginTouchTap = (event) => {
            if (event.pointerType == "mouse") {
                return;
            }
            touchTapIsActive = true;
            touchTapStartClientX = event.clientX;
            touchTapStartClientY = event.clientY;
        };
        const continueTouchTap = (event) => {
            if (!touchTapIsActive) {
                return;
            }
            const horizontalMovement = Math.abs(event.clientX - touchTapStartClientX);
            const verticalMovement = Math.abs(event.clientY - touchTapStartClientY);
            if (Math.max(horizontalMovement, verticalMovement) > CountryCapitalSelectorState.cardTapMovementToleranceScreenPx) {
                touchTapIsActive = false;
            }
        };
        const finishTouchTap = () => {
            if (!touchTapIsActive) {
                return;
            }
            touchTapIsActive = false;
            self.capitalDidSelect(capital);
        };
        const cancelTouchTap = () => {
            touchTapIsActive = false;
        };
        capitalCardDiv.addEventListener("pointerdown", beginTouchTap);
        capitalCardDiv.addEventListener("pointermove", continueTouchTap);
        capitalCardDiv.addEventListener("pointerup", finishTouchTap);
        capitalCardDiv.addEventListener("pointercancel", cancelTouchTap);
        capitalCardDiv.onclick = () => {
            if (shouldSuppressCardTap()) {
                return;
            }
            self.capitalDidSelect(capital);
        };
        return capitalCardDiv;
    }
    imageAssetNameForCapital(capital) {
        const slug = capital.englishName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ".")
            .replace(/^\.+|\.+$/g, "");
        return `com.demensdeum.capital.${slug}`;
    }
    installScrollIndicatorHidingStyle() {
        if (document.getElementById(CountryCapitalSelectorState.scrollIndicatorHidingStyleId) != null) {
            return;
        }
        const styleElement = document.createElement("style");
        styleElement.id = CountryCapitalSelectorState.scrollIndicatorHidingStyleId;
        styleElement.textContent =
            `.${CountryCapitalSelectorState.capitalCardsScrollClassName}::-webkit-scrollbar { display: none } ` +
                `.${CountryCapitalSelectorState.capitalCardsScrollClassName} { scrollbar-width: none }`;
        document.head.appendChild(styleElement);
    }
    planeCssPixelsPerViewportCssPixel() {
        return CountryCapitalSelectorState.viewportCoverageCssHeight / window.innerHeight;
    }
    localizedNameForCapital(capital) {
        if (this.context.translator.locale == "ru") {
            return capital.russianName;
        }
        return capital.englishName;
    }
    capitalDidSelect(capital) {
        this.selectedCapital = capital;
        this.gotoInGameStateIfPossible();
    }
    gotoInGameStateIfPossible() {
        if (this.transitionStarted) {
            return;
        }
        if (this.selectedCapital == null) {
            return;
        }
        if (this.heroUUID == "NONE") {
            return;
        }
        this.transitionStarted = true;
        const capital = this.selectedCapital;
        const position = new GameGeolocationPosition(capital.position.latitude, capital.position.longitude);
        const gotoInGameState = () => {
            this.destroySelectorPanel();
            this.context.sceneController.removeAllSceneObjectsExceptCamera();
            const inGameState = new InGameState({
                name: "InGameState",
                context: this.context,
                dataFetchType: this.dataFetchType,
                heroUUIDEntity: this.heroUUID,
                geolocationController: this.geolocationController,
                geolocationPosition: position
            });
            this.context.transitionTo(inGameState);
        };
        if (window.localStorage.getItem("gameplayStartInfo") != "YES") {
            window.localStorage.setItem("gameplayStartInfo", "YES");
            this.context.sceneController.alert({
                text: this.context.translator.translatedStringForKey("GPS_NOT_DETECTED_WELCOME_MESSAGE"),
                okCallback: gotoInGameState
            });
        }
        else {
            gotoInGameState();
        }
    }
    destroySelectorPanel() {
        this.stopCapitalCardsGlide();
        if (this.windowResizeHandler != null) {
            window.removeEventListener("resize", this.windowResizeHandler);
            this.windowResizeHandler = null;
        }
        this.context.sceneController.removeCssObjectWithName(CountryCapitalSelectorState.selectorPlaneName);
    }
    stopCapitalCardsGlide() {
        if (this.glideAnimationFrameId != null) {
            cancelAnimationFrame(this.glideAnimationFrameId);
            this.glideAnimationFrameId = null;
        }
    }
    authorizeControllerDidAuthorize(_, heroUUID) {
        this.heroUUID = heroUUID;
        this.gotoInGameStateIfPossible();
    }
    authorizeControllerDidReceiveError(_, message) {
        this.context.sceneController.alert({
            text: `AuthorizeController error: ${message}`,
            okCallback: () => {
                GameUtils.gotoWiki({ locale: this.context.translator.locale });
            }
        });
    }
}
CountryCapitalSelectorState.selectorPlaneName = "countryCapitalSelectorPanel";
CountryCapitalSelectorState.viewportCoverageCssHeight = 1382;
CountryCapitalSelectorState.cardWidthCssPx = 462;
CountryCapitalSelectorState.cardHeightCssPx = 676;
CountryCapitalSelectorState.cardFontSizeCssPx = 43;
CountryCapitalSelectorState.cardCornerRadiusCssPx = 32;
CountryCapitalSelectorState.cardGapCssPx = 12;
CountryCapitalSelectorState.cardNameLabelCornerRadiusCssPx = 24;
CountryCapitalSelectorState.cardNameLabelPaddingVerticalCssPx = 26;
CountryCapitalSelectorState.cardNameLabelPaddingHorizontalCssPx = 44;
CountryCapitalSelectorState.titleFontSizeCssPx = 46;
CountryCapitalSelectorState.titlePaddingCssPx = 43;
CountryCapitalSelectorState.cardTapMovementToleranceScreenPx = 10;
CountryCapitalSelectorState.contentEdgeInsetScreenPx = 24;
CountryCapitalSelectorState.glideFrictionTimeConstantMs = 250;
CountryCapitalSelectorState.glideStopVelocityCssPxPerMs = 0.04;
CountryCapitalSelectorState.glideMaximumElapsedMsPerTick = 100;
CountryCapitalSelectorState.dragVelocitySampleWindowMs = 150;
CountryCapitalSelectorState.capitalCardsScrollClassName = "country-capital-selector-cards-scroll";
CountryCapitalSelectorState.scrollIndicatorHidingStyleId = "countryCapitalSelectorScrollIndicatorHidingStyle";
