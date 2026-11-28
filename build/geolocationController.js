import { GameGeolocationPosition } from "./gameGeolocationPosition.js";
export class GeolocationController {
    constructor(delegate) {
        this.delegate = delegate;
    }
    reassign(args) {
        this.delegate = args.delegate;
    }
    requiresUserMovementInput() {
        return false;
    }
    askOnce() {
        const self = this;
        navigator.geolocation.getCurrentPosition((position) => {
            self.delegate.geolocationControllerGeolocationDidReceiveGeolocationOnce(this, new GameGeolocationPosition(position.coords.latitude, position.coords.longitude));
        });
    }
    trackPosition() {
        const self = this;
        navigator.geolocation.watchPosition((position) => {
            self.delegate.geolocationControllerDidGetPosition(self, new GameGeolocationPosition(position.coords.latitude, position.coords.longitude));
        }, (error) => {
            if (error.code == error.PERMISSION_DENIED) {
                self.delegate.geolocationControllerGeolocationPermissionDenied(self);
            }
            else {
                self.delegate.geolocationControllerGeolocationDidReceiveError(self, `${error.code}: ${error.message}`);
            }
        });
    }
}
