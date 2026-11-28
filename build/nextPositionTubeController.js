export class NextPositionTubeController {
    constructor(sceneController) {
        this.visible = false;
        this.sceneController = sceneController;
    }
    showAheadOfHero(movementDirectionX, movementDirectionZ) {
        const movementMagnitude = Math.sqrt(movementDirectionX * movementDirectionX +
            movementDirectionZ * movementDirectionZ);
        if (movementMagnitude <= Number.EPSILON) {
            this.hide();
            return;
        }
        const unitDirectionX = movementDirectionX / movementMagnitude;
        const unitDirectionZ = movementDirectionZ / movementMagnitude;
        const nextPositionX = unitDirectionX * NextPositionTubeController.previewDistance;
        const nextPositionZ = unitDirectionZ * NextPositionTubeController.previewDistance;
        const tubeCenterY = NextPositionTubeController.tubeHeight / 2 -
            NextPositionTubeController.tubeGroundOverlap;
        if (this.visible == false) {
            this.sceneController.addTubeAt(NextPositionTubeController.tubeObjectName, nextPositionX, tubeCenterY, nextPositionZ, NextPositionTubeController.tubeRadius, NextPositionTubeController.tubeHeight, NextPositionTubeController.tubeColor, true, NextPositionTubeController.tubeOpacity);
            this.visible = true;
        }
        else {
            this.sceneController.moveObjectTo(NextPositionTubeController.tubeObjectName, nextPositionX, tubeCenterY, nextPositionZ);
        }
    }
    hide() {
        if (this.visible == false) {
            return;
        }
        this.sceneController.removeSceneObjectWithName(NextPositionTubeController.tubeObjectName);
        this.visible = false;
    }
}
NextPositionTubeController.tubeObjectName = "nextPositionTube";
NextPositionTubeController.tubeRadius = 0.6;
NextPositionTubeController.tubeHeight = 0.12;
NextPositionTubeController.tubeColor = 0x00FF00;
NextPositionTubeController.tubeOpacity = 0.75;
NextPositionTubeController.previewDistance = 1.8;
NextPositionTubeController.tubeGroundOverlap = 0.02;
