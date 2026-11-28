declare module "purejoyjs" {
    export class Joystick {
        constructor(
            id: string,
            delegate: (id: string, x: number, y: number, isDragging: boolean) => void,
            size: number
        )
        placeJoystickAt(x: number, y: number, zDepth: number): void
        draw(): void
        reset(): void
    }
}
