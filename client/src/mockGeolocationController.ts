import { GeolocationControllerDelegate } from "./geolocationControllerDelegate.js";
import { GeolocationControllerInterface } from "./geolocationControllerInterface.js";
import { GameGeolocationPosition } from "./gameGeolocationPosition.js";
import { Utils } from "./utils.js";

const CityCoordinates = [
    new GameGeolocationPosition(51.509865, -0.118092), // London
    new GameGeolocationPosition(47.6062, -122.3321),   // Seattle
    new GameGeolocationPosition(40.7128, -74.0060),    // New York
    new GameGeolocationPosition(35.6895, 139.6917),    // Tokyo
    new GameGeolocationPosition(39.9042, 116.4074),    // Beijing
    new GameGeolocationPosition(41.7151, 44.8271),     // Tbilisi
    new GameGeolocationPosition(41.0082, 28.9784),     // Istanbul
    new GameGeolocationPosition(41.9028, 12.4964),     // Rome
    new GameGeolocationPosition(48.8566, 2.3522),      // Paris
    new GameGeolocationPosition(52.5200, 13.4050),     // Berlin
    new GameGeolocationPosition(40.4168, -3.7038),     // Madrid
    new GameGeolocationPosition(55.7558, 37.6173),     // Moscow
    new GameGeolocationPosition(30.0444, 31.2357),     // Cairo
    new GameGeolocationPosition(-33.8688, 151.2093),   // Sydney
    new GameGeolocationPosition(-22.9068, -43.1729),   // Rio de Janeiro
    new GameGeolocationPosition(43.6532, -79.3832),    // Toronto
    new GameGeolocationPosition(25.2048, 55.2708),     // Dubai
    new GameGeolocationPosition(19.0760, 72.8777),     // Mumbai
    new GameGeolocationPosition(1.3521, 103.8198),     // Singapore
    new GameGeolocationPosition(34.0522, -118.2437),   // Los Angeles
    new GameGeolocationPosition(37.7749, -122.4194),   // San Francisco
    new GameGeolocationPosition(19.4326, -99.1332),    // Mexico City
    new GameGeolocationPosition(-34.6037, -58.3816),   // Buenos Aires
    new GameGeolocationPosition(37.5665, 126.9780),    // Seoul
    new GameGeolocationPosition(-6.2088, 106.8456)     // Jakarta
]

export class MockGeolocationController implements GeolocationControllerInterface {

    public delegate: GeolocationControllerDelegate

    private position = CityCoordinates[Utils.randomInt(CityCoordinates.length - 1)]

    constructor(
        delegate: GeolocationControllerDelegate
    ) {
        this.delegate = delegate
    }

    askOnce(): void {
        this.delegate.geolocationControllerGeolocationDidReceiveGeolocationOnce(
            this,
            this.position.clone()
        )
    }

    requiresUserMovementInput(): boolean {
        return true
    }

    trackPosition(): void {
        this.delegate.geolocationControllerDidGetPosition(
            this,
            this.position.clone()
        )
    }

}
