import { Entity } from "./entity.js";
import { GameGeolocationPosition } from "./gameGeolocationPosition.js";
import { Utils } from "./utils.js";
export class MockEntitiesController {
    constructor(delegate) {
        this.eye = new Entity(Utils.generateUUID(), "eye-1", "NONE", "NONE", "eye", "DEFAULT", 1000, new GameGeolocationPosition(0.0, 0.0));
        this.building = new Entity(Utils.generateUUID(), "building-1", "NONE", "NONE", "building", "DEFAULT", 0, new GameGeolocationPosition(0.0, 0.0));
        this.hero = new Entity(Utils.generateUUID(), "hero-1", "NONE", "NONE", "hero", "com.demensdeum.cat.gray", 1000, new GameGeolocationPosition(0.0, 0.0));
        this.isEyePositionSet = false;
        this.isBuildingOnSceneSet = false;
        this.delegate = delegate;
    }
    async getEntities(position) {
        if (this.isEyePositionSet == false) {
            this.eye.position = position.clone();
            this.hero.position = position.clone();
            //this.hero.position.longitude -= 0.0002
            this.isEyePositionSet = true;
        }
        else {
            this.eye.position.latitude -= 0.0001;
            this.hero.position.longitude += 0.0001;
            //this.eye.position.longitude += 0.0004
        }
        var entities = [this.eye, this.hero];
        if (this.isBuildingOnSceneSet) {
            entities.push(this.building);
        }
        this.delegate.entitiesControllerDidFetchEntities(this, entities);
    }
    async build() {
        if (this.isBuildingOnSceneSet) {
            this.delegate.entitiesControllerDidNotBuildEntityError(this, "There is building in this area already!");
        }
        else {
            const position = this.dataSource?.mockEntitiesControllerDidRequestGeolocationPosition(this);
            if (position) {
                this.building.position = position.clone();
                this.isBuildingOnSceneSet = true;
                this.delegate.entitiesControllerDidBuildEntity(this, this.building);
            }
        }
    }
    async destroy(entity) {
        this.delegate.entitiesControllerDidDestroyEntity(this, entity);
        this.isBuildingOnSceneSet = false;
    }
    async catch(_) {
        this.delegate.entitiesControllerDidCatchEntity(this, this.eye);
        this.isEyePositionSet = false;
    }
}
