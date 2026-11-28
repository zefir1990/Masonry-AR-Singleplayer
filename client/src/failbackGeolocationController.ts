import { GeolocationControllerInterface } from "./geolocationControllerInterface.js"
import { GeolocationControllerDelegate } from "./geolocationControllerDelegate.js"
import { GameGeolocationPosition } from "./gameGeolocationPosition.js"
import { GeolocationController } from "./geolocationController.js"
import { MockGeolocationController } from "./mockGeolocationController.js"

export class FailbackGeolocationController implements GeolocationControllerInterface,
                                                        GeolocationControllerDelegate {
    private geolocationController: GeolocationControllerInterface
    private delegate: GeolocationControllerDelegate
    private failbackActive = false

    constructor(delegate: GeolocationControllerDelegate) {
        this.geolocationController = new GeolocationController(this)
        this.delegate = delegate
    }

    public reassign(args: {delegate: GeolocationControllerDelegate}) {
        this.delegate = args.delegate
    }

    public askOnce(): void {
        this.geolocationController.askOnce()
    }

    public trackPosition(): void {
        this.geolocationController.trackPosition()
    }

    public requiresUserMovementInput(): boolean {
        return this.failbackActive
    }

    public geolocationControllerGeolocationDidReceiveError(
        _: GeolocationControllerInterface,
        __: string
    ): void {
        this.delegate.geolocationControllerGeolocationWasNotFound(this)
    }

    geolocationControllerGeolocationPermissionDenied(
        _: GeolocationControllerInterface
    ): void {
        this.startManualMovementFallback()
        this.delegate.geolocationControllerGeolocationWasNotFound(this)
    }

    geolocationControllerGeolocationDidReceiveGeolocationOnce(
        _: GeolocationControllerInterface,
        position: GameGeolocationPosition
    ): void {
        this.delegate.geolocationControllerGeolocationDidReceiveGeolocationOnce(this, position)
    }

    public geolocationControllerDidGetPosition(
        _: GeolocationControllerInterface,
        position: GameGeolocationPosition
    ): void {
        this.delegate.geolocationControllerDidGetPosition(this, position)
    }

    geolocationControllerGeolocationWasNotFound(
        _: GeolocationControllerInterface
    ): void {
        this.delegate.geolocationControllerGeolocationWasNotFound(this)
    }

    private startManualMovementFallback() {
        if (this.geolocationController instanceof MockGeolocationController) {
            return
        }
        this.failbackActive = true
        this.geolocationController = new MockGeolocationController(this)
    }
}
