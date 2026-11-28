import { State } from "./state.js"
import { Context } from "./context.js"
import { AuthorizeController } from "./authorizeController.js"
import { AuthorizeControllerDelegate } from "./authorizeControllerDelegte.js"
import { GeolocationControllerInterface } from "./geolocationControllerInterface.js"
import { CountryCapital, countryCapitals } from "./countryCapitals.js"
import { GameGeolocationPosition } from "./gameGeolocationPosition.js"
import { DataFetchType } from "./dataFetchType.js"
import { InGameState } from "./inGameState.js"
import { GameUtils } from "./gameUtils.js"
import { GameVector3 } from "./gameVector3.js"
import { Paths } from "./paths.js"
declare function _t(key: string): string
declare function _alert(args: { text: string, okCallback: () => void }): void

export class CountryCapitalSelectorState implements State, AuthorizeControllerDelegate {

    public name: string
    context: Context

    private static readonly selectorPlaneName = "countryCapitalSelectorPanel"
    private static readonly viewportCoverageCssHeight = 1382
    private static readonly cardWidthCssPx = 462
    private static readonly cardHeightCssPx = 676
    private static readonly cardFontSizeCssPx = 43
    private static readonly cardCornerRadiusCssPx = 32
    private static readonly cardGapCssPx = 12
    private static readonly cardNameLabelCornerRadiusCssPx = 24
    private static readonly cardNameLabelPaddingVerticalCssPx = 26
    private static readonly cardNameLabelPaddingHorizontalCssPx = 44
    private static readonly titleFontSizeCssPx = 46
    private static readonly titlePaddingCssPx = 43
    private static readonly cardTapMovementToleranceScreenPx = 10
    private static readonly contentEdgeInsetScreenPx = 24
    private static readonly glideFrictionTimeConstantMs = 250
    private static readonly glideStopVelocityCssPxPerMs = 0.04
    private static readonly glideMaximumElapsedMsPerTick = 100
    private static readonly dragVelocitySampleWindowMs = 150
    private static readonly capitalCardsScrollClassName = "country-capital-selector-cards-scroll"
    private static readonly scrollIndicatorHidingStyleId = "countryCapitalSelectorScrollIndicatorHidingStyle"

    private readonly authorizeController = new AuthorizeController(this)
    private readonly dataFetchType: DataFetchType
    private readonly geolocationController: GeolocationControllerInterface
    private selectedCapital: CountryCapital | null = null
    private heroUUID = "NONE"
    private transitionStarted = false
    private windowResizeHandler: (() => void) | null = null
    private glideAnimationFrameId: number | null = null

    constructor(
        args: {
            name: string,
            context: Context,
            dataFetchType: DataFetchType,
            geolocationController: GeolocationControllerInterface
        }
    ) {
        this.name = args.name
        this.context = args.context
        this.dataFetchType = args.dataFetchType
        this.geolocationController = args.geolocationController
    }

    initialize(): void {
        this.context.sceneController.removeAllSceneObjectsExceptCamera()
        this.context.sceneController.setBackgroundColor(0, 0, 0)

        const selectorPanelDiv = this.createSelectorPanelDiv()

        this.context.sceneController.addCssPlaneObject(
            {
                name: CountryCapitalSelectorState.selectorPlaneName,
                div: selectorPanelDiv,
                planeSize: {
                    width: 2,
                    height: 2
                },
                position: new GameVector3(
                    0,
                    0,
                    -8
                ),
                rotation: GameVector3.zero(),
                scale: new GameVector3(
                    0.01,
                    0.01,
                    0.01
                ),
                shadows: {
                    receiveShadow: false,
                    castShadow: false
                },
                display: {
                    isTop: true,
                    stickToCamera: true
                }
            },
        )

        this.authorizeController.authorizeIfNeeded()
    }

    step() {
    }

    private createSelectorPanelDiv(): HTMLDivElement {
        const selectorPanelDiv = document.createElement("div")
        this.applyViewportCoverageSize(selectorPanelDiv)

        const windowResizeHandler = () => {
            this.applyViewportCoverageSize(selectorPanelDiv)
        }
        this.windowResizeHandler = windowResizeHandler
        window.addEventListener("resize", windowResizeHandler)

        const selectorLayoutDiv = document.createElement("div")
        selectorLayoutDiv.style.width = "100%"
        selectorLayoutDiv.style.height = "100%"
        selectorLayoutDiv.style.display = "flex"
        selectorLayoutDiv.style.flexDirection = "column"
        selectorLayoutDiv.style.overflow = "hidden"
        selectorPanelDiv.appendChild(selectorLayoutDiv)

        const titleDiv = this.createTitleDiv()
        selectorLayoutDiv.appendChild(titleDiv)

        const capitalCardsScrollDiv = this.createCapitalCardsScrollDiv()
        selectorLayoutDiv.appendChild(capitalCardsScrollDiv)

        return selectorPanelDiv
    }

    private applyViewportCoverageSize(selectorPanelDiv: HTMLDivElement) {
        const viewportAspectRatio = window.innerWidth / window.innerHeight
        const coverageWidthCssPx = Math.round(
            CountryCapitalSelectorState.viewportCoverageCssHeight * viewportAspectRatio
        )
        selectorPanelDiv.style.width = `${coverageWidthCssPx}px`
        selectorPanelDiv.style.height = `${CountryCapitalSelectorState.viewportCoverageCssHeight}px`
    }

    private createTitleDiv(): HTMLDivElement {
        const titleDiv = document.createElement("div")
        titleDiv.textContent = _t("CAPITAL_SELECTOR_TITLE")
        titleDiv.style.color = "white"
        titleDiv.style.fontSize = `${CountryCapitalSelectorState.titleFontSizeCssPx}px`
        titleDiv.style.fontWeight = "bold"
        titleDiv.style.textAlign = "center"
        titleDiv.style.whiteSpace = "pre-line"
        titleDiv.style.padding = `${CountryCapitalSelectorState.titlePaddingCssPx}px`
        titleDiv.style.flexShrink = "0"
        return titleDiv
    }

    private createCapitalCardsScrollDiv(): HTMLDivElement {
        const scrollDiv = document.createElement("div")
        scrollDiv.className = CountryCapitalSelectorState.capitalCardsScrollClassName
        this.installScrollIndicatorHidingStyle()
        scrollDiv.style.display = "flex"
        scrollDiv.style.alignItems = "center"
        scrollDiv.style.overflowX = "auto"
        scrollDiv.style.overflowY = "hidden"
        scrollDiv.style.flex = "1 1 0"
        scrollDiv.style.minHeight = "0"
        scrollDiv.style.touchAction = "pan-x"
        scrollDiv.style.userSelect = "none"
        scrollDiv.style.webkitUserSelect = "none"

        const contentEdgeInsetCssPx = Math.round(
            CountryCapitalSelectorState.contentEdgeInsetScreenPx * this.planeCssPixelsPerViewportCssPixel()
        )
        scrollDiv.style.paddingLeft = `${contentEdgeInsetCssPx}px`
        scrollDiv.style.paddingRight = `${contentEdgeInsetCssPx}px`

        let pointerDragIsActive = false
        let pointerDragStartClientX = 0
        let pointerDragStartScrollLeft = 0
        let cardTapShouldBeSuppressed = false
        const pointerDragVelocitySamples: Array<{ clientX: number, timestamp: number }> = []

        const shouldSuppressCardTap = () => {
            return cardTapShouldBeSuppressed
        }

        countryCapitals.forEach((capital) => {
            const capitalCardDiv = this.createCapitalCardDiv(capital, shouldSuppressCardTap)
            scrollDiv.appendChild(capitalCardDiv)
        })

        const continuePointerDrag = (event: PointerEvent) => {
            if (!pointerDragIsActive) {
                return
            }
            if ((event.buttons & 1) == 0) {
                stopDragTracking()
                startCapitalCardsGlideIfApplicable()
                return
            }
            const clientXDelta = event.clientX - pointerDragStartClientX
            const movementExceedsTapTolerance = Math.abs(clientXDelta) > CountryCapitalSelectorState.cardTapMovementToleranceScreenPx
            if (movementExceedsTapTolerance) {
                cardTapShouldBeSuppressed = true
            }
            if (cardTapShouldBeSuppressed) {
                const scrollLeftDeltaCssPx = clientXDelta * this.planeCssPixelsPerViewportCssPixel()
                scrollDiv.scrollLeft = pointerDragStartScrollLeft - scrollLeftDeltaCssPx
                const currentTimestamp = performance.now()
                pointerDragVelocitySamples.push({ clientX: event.clientX, timestamp: currentTimestamp })
                while (
                    pointerDragVelocitySamples.length > 1 &&
                    currentTimestamp - pointerDragVelocitySamples[0].timestamp > CountryCapitalSelectorState.dragVelocitySampleWindowMs
                ) {
                    pointerDragVelocitySamples.shift()
                }
            }
        }

        const stopDragTracking = () => {
            if (!pointerDragIsActive) {
                return
            }
            pointerDragIsActive = false
            window.removeEventListener("pointermove", continuePointerDrag)
            window.removeEventListener("pointerup", finishPointerDragWithGlide)
            window.removeEventListener("pointercancel", cancelPointerDrag)
        }

        const startCapitalCardsGlideIfApplicable = () => {
            if (pointerDragVelocitySamples.length < 2) {
                return
            }
            const oldestSample = pointerDragVelocitySamples[0]
            const latestSample = pointerDragVelocitySamples[pointerDragVelocitySamples.length - 1]
            const sampleTimeSpanMs = latestSample.timestamp - oldestSample.timestamp
            if (sampleTimeSpanMs <= 0) {
                return
            }
            const releaseVelocityCssPxPerMs =
                -(latestSample.clientX - oldestSample.clientX) /
                sampleTimeSpanMs *
                this.planeCssPixelsPerViewportCssPixel()
            if (Math.abs(releaseVelocityCssPxPerMs) < CountryCapitalSelectorState.glideStopVelocityCssPxPerMs) {
                return
            }
            let glideVelocityCssPxPerMs = releaseVelocityCssPxPerMs
            let previousTickTimestamp = performance.now()
            const continueCapitalCardsGlide = (currentTickTimestamp: number) => {
                this.glideAnimationFrameId = null
                const elapsedMs = Math.min(
                    currentTickTimestamp - previousTickTimestamp,
                    CountryCapitalSelectorState.glideMaximumElapsedMsPerTick
                )
                previousTickTimestamp = currentTickTimestamp
                glideVelocityCssPxPerMs *= Math.exp(-elapsedMs / CountryCapitalSelectorState.glideFrictionTimeConstantMs)
                const maximumScrollLeft = scrollDiv.scrollWidth - scrollDiv.clientWidth
                const targetScrollLeft = scrollDiv.scrollLeft + glideVelocityCssPxPerMs * elapsedMs
                if (targetScrollLeft <= 0) {
                    scrollDiv.scrollLeft = 0
                    return
                }
                if (targetScrollLeft >= maximumScrollLeft) {
                    scrollDiv.scrollLeft = maximumScrollLeft
                    return
                }
                scrollDiv.scrollLeft = targetScrollLeft
                if (Math.abs(glideVelocityCssPxPerMs) < CountryCapitalSelectorState.glideStopVelocityCssPxPerMs) {
                    return
                }
                this.glideAnimationFrameId = requestAnimationFrame(continueCapitalCardsGlide)
            }
            this.glideAnimationFrameId = requestAnimationFrame(continueCapitalCardsGlide)
        }

        const finishPointerDragWithGlide = () => {
            stopDragTracking()
            startCapitalCardsGlideIfApplicable()
        }

        const cancelPointerDrag = () => {
            stopDragTracking()
        }

        const beginPointerDrag = (event: PointerEvent) => {
            this.stopCapitalCardsGlide()
            if (event.pointerType != "mouse" || event.button != 0) {
                return
            }
            if (!pointerDragIsActive) {
                window.addEventListener("pointermove", continuePointerDrag)
                window.addEventListener("pointerup", finishPointerDragWithGlide)
                window.addEventListener("pointercancel", cancelPointerDrag)
            }
            pointerDragIsActive = true
            pointerDragStartClientX = event.clientX
            pointerDragStartScrollLeft = scrollDiv.scrollLeft
            cardTapShouldBeSuppressed = false
            pointerDragVelocitySamples.length = 0
        }

        scrollDiv.addEventListener("pointerdown", beginPointerDrag)

        scrollDiv.addEventListener(
            "wheel",
            (event) => {
                this.stopCapitalCardsGlide()
                const horizontalScrollIntentIsDominant = Math.abs(event.deltaX) >= Math.abs(event.deltaY)
                if (horizontalScrollIntentIsDominant) {
                    return
                }
                event.preventDefault()
                const scrollLeftDeltaCssPx = event.deltaY * this.planeCssPixelsPerViewportCssPixel()
                scrollDiv.scrollLeft += scrollLeftDeltaCssPx
            },
            { passive: false }
        )

        return scrollDiv
    }

    private createCapitalCardDiv(
        capital: CountryCapital,
        shouldSuppressCardTap: () => boolean
    ): HTMLDivElement {
        const capitalCardDiv = document.createElement("div")
        capitalCardDiv.style.backgroundColor = "gray"
        capitalCardDiv.style.backgroundImage = `url("${Paths.texturePath(this.imageAssetNameForCapital(capital))}")`
        capitalCardDiv.style.backgroundSize = "cover"
        capitalCardDiv.style.backgroundPosition = "center"
        capitalCardDiv.style.backgroundRepeat = "no-repeat"
        capitalCardDiv.style.width = `${CountryCapitalSelectorState.cardWidthCssPx}px`
        capitalCardDiv.style.height = `${CountryCapitalSelectorState.cardHeightCssPx}px`
        capitalCardDiv.style.borderRadius = `${CountryCapitalSelectorState.cardCornerRadiusCssPx}px`
        capitalCardDiv.style.margin = `0 ${CountryCapitalSelectorState.cardGapCssPx / 2}px`
        capitalCardDiv.style.flexShrink = "0"
        capitalCardDiv.style.display = "flex"
        capitalCardDiv.style.alignItems = "center"
        capitalCardDiv.style.justifyContent = "center"
        capitalCardDiv.style.cursor = "pointer"

        const capitalNameLabelDiv = document.createElement("div")
        capitalNameLabelDiv.textContent = this.localizedNameForCapital(capital)
        capitalNameLabelDiv.style.color = "white"
        capitalNameLabelDiv.style.backgroundColor = "rgba(0, 0, 0, 0.45)"
        capitalNameLabelDiv.style.fontSize = `${CountryCapitalSelectorState.cardFontSizeCssPx}px`
        capitalNameLabelDiv.style.fontWeight = "bold"
        capitalNameLabelDiv.style.textAlign = "center"
        capitalNameLabelDiv.style.borderRadius = `${CountryCapitalSelectorState.cardNameLabelCornerRadiusCssPx}px`
        capitalNameLabelDiv.style.padding = `${CountryCapitalSelectorState.cardNameLabelPaddingVerticalCssPx}px ${CountryCapitalSelectorState.cardNameLabelPaddingHorizontalCssPx}px`
        capitalCardDiv.appendChild(capitalNameLabelDiv)

        const self = this
        let touchTapIsActive = false
        let touchTapStartClientX = 0
        let touchTapStartClientY = 0

        const beginTouchTap = (event: PointerEvent) => {
            if (event.pointerType == "mouse") {
                return
            }
            touchTapIsActive = true
            touchTapStartClientX = event.clientX
            touchTapStartClientY = event.clientY
        }

        const continueTouchTap = (event: PointerEvent) => {
            if (!touchTapIsActive) {
                return
            }
            const horizontalMovement = Math.abs(event.clientX - touchTapStartClientX)
            const verticalMovement = Math.abs(event.clientY - touchTapStartClientY)
            if (Math.max(horizontalMovement, verticalMovement) > CountryCapitalSelectorState.cardTapMovementToleranceScreenPx) {
                touchTapIsActive = false
            }
        }

        const finishTouchTap = () => {
            if (!touchTapIsActive) {
                return
            }
            touchTapIsActive = false
            self.capitalDidSelect(capital)
        }

        const cancelTouchTap = () => {
            touchTapIsActive = false
        }

        capitalCardDiv.addEventListener("pointerdown", beginTouchTap)
        capitalCardDiv.addEventListener("pointermove", continueTouchTap)
        capitalCardDiv.addEventListener("pointerup", finishTouchTap)
        capitalCardDiv.addEventListener("pointercancel", cancelTouchTap)
        capitalCardDiv.onclick = () => {
            if (shouldSuppressCardTap()) {
                return
            }
            self.capitalDidSelect(capital)
        }

        return capitalCardDiv
    }

    private imageAssetNameForCapital(capital: CountryCapital): string {
        const slug = capital.englishName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ".")
            .replace(/^\.+|\.+$/g, "")
        return `com.demensdeum.capital.${slug}`
    }

    private installScrollIndicatorHidingStyle() {
        if (document.getElementById(CountryCapitalSelectorState.scrollIndicatorHidingStyleId) != null) {
            return
        }
        const styleElement = document.createElement("style")
        styleElement.id = CountryCapitalSelectorState.scrollIndicatorHidingStyleId
        styleElement.textContent =
            `.${CountryCapitalSelectorState.capitalCardsScrollClassName}::-webkit-scrollbar { display: none } ` +
            `.${CountryCapitalSelectorState.capitalCardsScrollClassName} { scrollbar-width: none }`
        document.head.appendChild(styleElement)
    }

    private planeCssPixelsPerViewportCssPixel(): number {
        return CountryCapitalSelectorState.viewportCoverageCssHeight / window.innerHeight
    }

    private localizedNameForCapital(capital: CountryCapital): string {
        if (this.context.translator.locale == "ru") {
            return capital.russianName
        }
        return capital.englishName
    }

    private capitalDidSelect(capital: CountryCapital) {
        this.selectedCapital = capital
        this.gotoInGameStateIfPossible()
    }

    private gotoInGameStateIfPossible() {
        if (this.transitionStarted) {
            return
        }
        if (this.selectedCapital == null) {
            return
        }
        if (this.heroUUID == "NONE") {
            return
        }
        this.transitionStarted = true
        const capital = this.selectedCapital
        const position = new GameGeolocationPosition(
            capital.position.latitude,
            capital.position.longitude
        )
        const gotoInGameState = () => {
            this.destroySelectorPanel()
            this.context.sceneController.removeAllSceneObjectsExceptCamera()
            const inGameState = new InGameState(
                {
                    name: "InGameState",
                    context: this.context,
                    dataFetchType: this.dataFetchType,
                    heroUUIDEntity: this.heroUUID,
                    geolocationController: this.geolocationController,
                    geolocationPosition: position
                }
            )
            this.context.transitionTo(inGameState)
        }
        if (window.localStorage.getItem("gameplayStartInfo") != "YES") {
            window.localStorage.setItem("gameplayStartInfo", "YES")
            _alert({
                text: _t("GPS_NOT_DETECTED_WELCOME_MESSAGE"),
                okCallback: gotoInGameState
            })
        }
        else {
            gotoInGameState()
        }
    }

    private destroySelectorPanel() {
        this.stopCapitalCardsGlide()
        if (this.windowResizeHandler != null) {
            window.removeEventListener("resize", this.windowResizeHandler)
            this.windowResizeHandler = null
        }
        this.context.sceneController.removeCssObjectWithName(CountryCapitalSelectorState.selectorPlaneName)
    }

    private stopCapitalCardsGlide() {
        if (this.glideAnimationFrameId != null) {
            cancelAnimationFrame(this.glideAnimationFrameId)
            this.glideAnimationFrameId = null
        }
    }

    authorizeControllerDidAuthorize(
        _: AuthorizeController,
        heroUUID: string
    ): void {
        this.heroUUID = heroUUID
        this.gotoInGameStateIfPossible()
    }

    authorizeControllerDidReceiveError(
        _: AuthorizeController,
        message: string
    ): void {
        _alert({
            text: `AuthorizeController error: ${message}`,
            okCallback: () => {
                GameUtils.gotoWiki({ locale: this.context.translator.locale })
            }
        })
    }
}
