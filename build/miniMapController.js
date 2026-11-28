export class MiniMapController {
    constructor(startPosition, mapElementName) {
        this.cameraZoom = 19;
        this.mapCenterMinimalInterval = 1000;
        this.map = null;
        this.entitiesPlacemarks = [];
        this.shouldShowEntities = false;
        this.lastMapCenterTime = 0;
        this.startPosition = startPosition;
        this.mapElementName = mapElementName;
    }
    initialize() {
        // @ts-ignore
        if (!document.global_yandexMapsInitialized) {
            const self = this;
            // @ts-ignore
            ymaps.ready(() => {
                self.injectYadMap();
            });
        }
        else {
            this.injectYadMap();
        }
    }
    injectYadMap() {
        const handleMapAppearance = (mutationsList, observer) => {
            for (let mutation of mutationsList) {
                if (mutation.type != 'childList') {
                    continue;
                }
                for (let node of mutation.addedNodes) {
                    if (node.id == this.mapElementName) {
                        this.initializeYadMap();
                        observer.disconnect();
                        return;
                    }
                }
            }
        };
        const mapElement = document.getElementById("map");
        if (mapElement) {
            this.initializeYadMap();
        }
        else {
            const observer = new MutationObserver(handleMapAppearance);
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }
    initializeYadMap() {
        // @ts-ignore
        this.map = new ymaps.Map(this.mapElementName, {
            center: [this.startPosition.latitude, this.startPosition.longitude],
            zoom: this.cameraZoom,
            controls: []
        }, { suppressMapOpenBlock: true });
    }
    setPlayerLocationAndCenter(location) {
        const currentTime = Date.now();
        if (currentTime - this.lastMapCenterTime < this.mapCenterMinimalInterval) {
            return false;
        }
        this.lastMapCenterTime = currentTime;
        if (this.map != null) {
            this.map.setCenter([
                location.latitude,
                location.longitude
            ], this.cameraZoom);
        }
        return true;
    }
    showEntities(entities) {
        if (this.shouldShowEntities == false) {
            return;
        }
        if (this.map == null) {
            return;
        }
        const self = this;
        this.entitiesPlacemarks.forEach(e => {
            self.map.geoObjects.remove(e);
        });
        entities.forEach(e => {
            // @ts-ignore
            const entityPlacemark = new ymaps.Placemark([
                e.position.latitude,
                e.position.longitude
            ], {
                hintContent: "Что-то на игровой карте"
            });
            self.entitiesPlacemarks.push(entityPlacemark);
            self.map.geoObjects.add(entityPlacemark);
        });
    }
}
