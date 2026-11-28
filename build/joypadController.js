import { Joystick } from "purejoyjs";
export class JoypadController {
    constructor() {
        this.joystick = null;
        this.visible = false;
        this.joypadSize = 0;
        this.currentNormalizedX = 0;
        this.currentNormalizedY = 0;
        this.currentIsDragging = false;
        window.addEventListener("resize", () => {
            if (this.visible) {
                this.placeJoystick();
            }
        });
    }
    show() {
        if (this.visible) {
            return;
        }
        this.visible = true;
        if (this.joystick == null) {
            this.joypadSize = Math.min(JoypadController.maxSize, Math.max(JoypadController.minSize, Math.round(Math.min(window.innerWidth, window.innerHeight) *
                JoypadController.sizeToScreenRatio)));
            this.joystick = new Joystick(JoypadController.joystickId, (_, x, y, isDragging) => {
                this.currentNormalizedX = x;
                this.currentNormalizedY = y;
                this.currentIsDragging = isDragging;
            }, this.joypadSize);
        }
        this.placeJoystick();
        this.container().style.display = "block";
    }
    hide() {
        if (this.visible == false) {
            return;
        }
        this.visible = false;
        if (this.joystick) {
            this.joystick.reset();
            this.container().style.display = "none";
        }
    }
    step() {
        if (this.visible && this.joystick) {
            this.joystick.draw();
        }
    }
    isDragging() {
        return this.currentIsDragging;
    }
    normalizedX() {
        return this.currentNormalizedX;
    }
    normalizedY() {
        return this.currentNormalizedY;
    }
    hasMovementBeyondDeadZone() {
        if (this.currentIsDragging == false) {
            return false;
        }
        const magnitude = Math.sqrt(this.currentNormalizedX * this.currentNormalizedX +
            this.currentNormalizedY * this.currentNormalizedY);
        return magnitude > JoypadController.deadZone;
    }
    container() {
        return document.getElementById(`joystick${JoypadController.joystickId}_container`);
    }
    placeJoystick() {
        const x = window.innerWidth - this.joypadSize - JoypadController.margin;
        const y = window.innerHeight - this.joypadSize - JoypadController.margin;
        this.joystick.placeJoystickAt(x, y, JoypadController.zDepth);
    }
}
JoypadController.joystickId = "movementJoypad";
JoypadController.deadZone = 0.1;
JoypadController.margin = 16;
JoypadController.zDepth = 4;
JoypadController.minSize = 150;
JoypadController.maxSize = 220;
JoypadController.sizeToScreenRatio = 0.42;
