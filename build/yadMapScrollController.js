import { debugPrint } from "./runtime.js";
import { GameVector3 } from "./gameVector3.js";
import { Utils } from "./utils.js";
export class YadMapScrollController {
    constructor(sceneController) {
        this.sceneController = sceneController;
        debugPrint(this.sceneController);
    }
    initialize() {
        const div = document.createElement('div');
        div.id = "map";
        div.style.width = '2048px';
        div.style.height = '2048px';
        div.style.background = 'radial-gradient(circle at center, transparent, white)';
        div.style.userSelect = "none";
        document.querySelector("#css-canvas-bottom").style.backgroundColor = 'white';
        this.sceneController.addCssPlaneObject({
            name: "map",
            div: div,
            planeSize: {
                width: 20.4,
                height: 20.4
            },
            position: GameVector3.zero(),
            rotation: new GameVector3(Utils.degreesToRadians(270), 0, 0),
            scale: new GameVector3(0.01, 0.01, 0.01),
            shadows: {
                receiveShadow: true,
                castShadow: false
            },
            display: {
                isTop: false,
                stickToCamera: false
            }
        });
    }
    scroll(_, __) {
        // debugPrint(offsetX)
        // debugPrint(offsetY)
    }
}
