import { Joystick } from "purejoyjs"

export class JoypadController {

    private static readonly joystickId = "movementJoypad"
    private static readonly deadZone = 0.1
    private static readonly margin = 16
    private static readonly zDepth = 4
    private static readonly minSize = 150
    private static readonly maxSize = 220
    private static readonly sizeToScreenRatio = 0.42

    private joystick: Joystick | null = null
    private visible = false
    private joypadSize = 0
    private currentNormalizedX = 0
    private currentNormalizedY = 0
    private currentIsDragging = false

    constructor() {
        window.addEventListener(
            "resize",
            () => {
                if (this.visible) {
                    this.placeJoystick()
                }
            }
        )
    }

    public show() {
        if (this.visible) {
            return
        }
        this.visible = true
        if (this.joystick == null) {
            this.joypadSize = Math.min(
                JoypadController.maxSize,
                Math.max(
                    JoypadController.minSize,
                    Math.round(
                        Math.min(window.innerWidth, window.innerHeight) *
                        JoypadController.sizeToScreenRatio
                    )
                )
            )
            this.joystick = new Joystick(
                JoypadController.joystickId,
                (_, x: number, y: number, isDragging: boolean) => {
                    this.currentNormalizedX = x
                    this.currentNormalizedY = y
                    this.currentIsDragging = isDragging
                },
                this.joypadSize
            )
        }
        this.placeJoystick()
        this.container().style.display = "block"
    }

    public hide() {
        if (this.visible == false) {
            return
        }
        this.visible = false
        if (this.joystick) {
            this.joystick.reset()
            this.container().style.display = "none"
        }
    }

    public step() {
        if (this.visible && this.joystick) {
            this.joystick.draw()
        }
    }

    public isDragging(): boolean {
        return this.currentIsDragging
    }

    public normalizedX(): number {
        return this.currentNormalizedX
    }

    public normalizedY(): number {
        return this.currentNormalizedY
    }

    public hasMovementBeyondDeadZone(): boolean {
        if (this.currentIsDragging == false) {
            return false
        }
        const magnitude = Math.sqrt(
            this.currentNormalizedX * this.currentNormalizedX +
            this.currentNormalizedY * this.currentNormalizedY
        )
        return magnitude > JoypadController.deadZone
    }

    private container(): HTMLElement {
        return document.getElementById(`joystick${JoypadController.joystickId}_container`) as HTMLElement
    }

    private placeJoystick() {
        const x = window.innerWidth - this.joypadSize - JoypadController.margin
        const y = window.innerHeight - this.joypadSize - JoypadController.margin
        this.joystick!.placeJoystickAt(
            x,
            y,
            JoypadController.zDepth
        )
    }

}
