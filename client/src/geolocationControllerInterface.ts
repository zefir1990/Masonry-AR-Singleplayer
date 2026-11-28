export interface GeolocationControllerInterface {
    askOnce(): void
    trackPosition(): void
    requiresUserMovementInput(): boolean
}
