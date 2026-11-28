import { SceneController } from "./sceneController.js"

export class NextPositionTubeController {

    private static readonly tubeObjectName = "nextPositionTube"
    private static readonly tubeRadius = 0.6
    private static readonly tubeHeight = 0.12
    private static readonly tubeColor = 0x00FF00
    private static readonly tubeOpacity = 0.75
    private static readonly previewDistance = 1.8
    private static readonly tubeGroundOverlap = 0.02

    private readonly sceneController: SceneController
    private visible = false

    constructor(
        sceneController: SceneController
    ) {
        this.sceneController = sceneController
    }

    public showAheadOfHero(
        movementDirectionX: number,
        movementDirectionZ: number
    ) {
        const movementMagnitude = Math.sqrt(
            movementDirectionX * movementDirectionX +
            movementDirectionZ * movementDirectionZ
        )
        if (movementMagnitude <= Number.EPSILON) {
            this.hide()
            return
        }
        const unitDirectionX = movementDirectionX / movementMagnitude
        const unitDirectionZ = movementDirectionZ / movementMagnitude
        const nextPositionX = unitDirectionX * NextPositionTubeController.previewDistance
        const nextPositionZ = unitDirectionZ * NextPositionTubeController.previewDistance
        const tubeCenterY = NextPositionTubeController.tubeHeight / 2 -
            NextPositionTubeController.tubeGroundOverlap

        if (this.visible == false) {
            this.sceneController.addTubeAt(
                NextPositionTubeController.tubeObjectName,
                nextPositionX,
                tubeCenterY,
                nextPositionZ,
                NextPositionTubeController.tubeRadius,
                NextPositionTubeController.tubeHeight,
                NextPositionTubeController.tubeColor,
                true,
                NextPositionTubeController.tubeOpacity
            )
            this.visible = true
        }
        else {
            this.sceneController.moveObjectTo(
                NextPositionTubeController.tubeObjectName,
                nextPositionX,
                tubeCenterY,
                nextPositionZ
            )
        }
    }

    public hide() {
        if (this.visible == false) {
            return
        }
        this.sceneController.removeSceneObjectWithName(
            NextPositionTubeController.tubeObjectName
        )
        this.visible = false
    }

}
