import { Utils } from "./utils.js";
export class GreenFieldMapScrollController {
    constructor(sceneController) {
        this.columns = 17;
        this.rows = 17;
        this.planeSize = 6;
        this.sceneController = sceneController;
    }
    leftBorder() {
        return -(this.planeSize * Math.floor(this.columns / 2));
    }
    rightBorder() {
        return this.leftBorder() + this.columns * this.planeSize;
    }
    bottomBorder() {
        return -(this.planeSize * Math.floor(this.rows / 2));
    }
    topBorder() {
        return this.bottomBorder() + this.rows * this.planeSize;
    }
    initialize() {
        for (var y = 0; y < this.rows; y++) {
            for (var x = 0; x < this.columns; x++) {
                this.sceneController.addPlaneAt(this.planeName(x, y), this.leftBorder() + x * this.planeSize, 0, this.bottomBorder() + y * this.planeSize, this.planeSize, this.planeSize, "com.demensdeum.tile");
                this.sceneController.rotateObjectTo(this.planeName(x, y), Utils.degreesToRadians(90), 0, 0);
            }
        }
    }
    planeName(x, y) {
        return `map plane: ${x} - ${y}`;
    }
    scroll(offsetX, offsetY) {
        for (var y = 0; y < this.rows; y++) {
            for (var x = 0; x < this.columns; x++) {
                const planePosition = this.sceneController.sceneObjectPosition(this.planeName(x, y));
                if (planePosition.x > this.rightBorder()) {
                    planePosition.x -= this.columns * this.planeSize;
                }
                else if (planePosition.x < this.leftBorder()) {
                    planePosition.x += this.columns * this.planeSize;
                }
                if (planePosition.z > this.topBorder()) {
                    planePosition.z -= this.rows * this.planeSize;
                }
                else if (planePosition.z < this.bottomBorder()) {
                    planePosition.z += this.rows * this.planeSize;
                }
                planePosition.x += offsetX;
                planePosition.z += offsetY;
                this.sceneController.moveObjectTo(this.planeName(x, y), planePosition.x, planePosition.y, planePosition.z);
            }
        }
    }
}
