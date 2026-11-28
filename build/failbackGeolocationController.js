import { GeolocationController } from "./geolocationController.js";
import { MockGeolocationController } from "./mockGeolocationController.js";
export class FailbackGeolocationController {
    constructor(delegate) {
        this.failbackActive = false;
        this.geolocationController = new GeolocationController(this);
        this.delegate = delegate;
    }
    reassign(args) {
        this.delegate = args.delegate;
    }
    askOnce() {
        this.geolocationController.askOnce();
    }
    trackPosition() {
        this.geolocationController.trackPosition();
    }
    requiresUserMovementInput() {
        return this.failbackActive;
    }
    geolocationControllerGeolocationDidReceiveError(_, __) {
        this.delegate.geolocationControllerGeolocationWasNotFound(this);
    }
    geolocationControllerGeolocationPermissionDenied(_) {
        this.startManualMovementFallback();
        this.delegate.geolocationControllerGeolocationWasNotFound(this);
    }
    geolocationControllerGeolocationDidReceiveGeolocationOnce(_, position) {
        this.delegate.geolocationControllerGeolocationDidReceiveGeolocationOnce(this, position);
    }
    geolocationControllerDidGetPosition(_, position) {
        this.delegate.geolocationControllerDidGetPosition(this, position);
    }
    geolocationControllerGeolocationWasNotFound(_) {
        this.delegate.geolocationControllerGeolocationWasNotFound(this);
    }
    startManualMovementFallback() {
        if (this.geolocationController instanceof MockGeolocationController) {
            return;
        }
        this.failbackActive = true;
        this.geolocationController = new MockGeolocationController(this);
    }
}
