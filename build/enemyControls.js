import { SceneObjectCommandsFactory } from "./commandsFactory.js";
import { SceneObjectCommandPerformer } from "./sceneObjectCommandPerformer.js";
import { Utils } from "./utils.js";
export class EnemyControls extends SceneObjectCommandPerformer {
    constructor() {
        super(...arguments);
        this.moveCommand = SceneObjectCommandsFactory.idle("Idle", 0);
        this.secondaryMoveCommand = SceneObjectCommandsFactory.idle("Idle", 0);
        this.extraMoveCommand = SceneObjectCommandsFactory.idle("Idle", 0);
        this.rotationCommand = SceneObjectCommandsFactory.idle("Idle", 0);
    }
    step(delta) {
        super.step(delta);
        if (this.objectName == "NONE") {
            return;
        }
        if (!this.moveCommand.isExpired()) {
            super.handleCommand(this.moveCommand);
        }
        else {
            this.moveCommand = this.comeUpWithIdeaForMoveCommand();
        }
        if (!this.secondaryMoveCommand.isExpired()) {
            super.handleCommand(this.secondaryMoveCommand);
        }
        else {
            this.secondaryMoveCommand = this.comeUpWithIdeaForSecondaryMoveCommand();
        }
        if (!this.rotationCommand.isExpired()) {
            super.handleCommand(this.rotationCommand);
        }
        else {
            this.rotationCommand = this.comeUpWithIdeaForRotationCommand();
        }
        if (!this.extraMoveCommand.isExpired()) {
            super.handleCommand(this.extraMoveCommand);
        }
        else {
            this.extraMoveCommand = this.comeUpWithIdeaForExtraMoveCommand();
        }
    }
    comeUpWithIdeaForRotationCommand() {
        const idea = Utils.randomInt(30);
        if (idea == 9) {
            return SceneObjectCommandsFactory.rotateLeft("GoLeft", Utils.randomInt(1000));
        }
        else if (idea == 14) {
            return SceneObjectCommandsFactory.rotateRight("GoRight", Utils.randomInt(1000));
        }
        return SceneObjectCommandsFactory.idle("Idle", Utils.randomInt(10));
    }
    comeUpWithIdeaForMoveCommand() {
        const idea = Utils.randomInt(30);
        if (idea > 6 && idea < 20) {
            return SceneObjectCommandsFactory.moveForward("GoForward", 100 + Utils.randomInt(1000));
        }
        else if (idea == 4) {
            return SceneObjectCommandsFactory.moveBackward("GoBackward", 100 + Utils.randomInt(1000));
        }
        return SceneObjectCommandsFactory.idle("Idle", Utils.randomInt(10));
    }
    comeUpWithIdeaForSecondaryMoveCommand() {
        const idea = Utils.randomInt(30);
        if (idea == 3) {
            return SceneObjectCommandsFactory.jump("Jump", 10);
        }
        return SceneObjectCommandsFactory.idle("Idle", Utils.randomInt(10));
    }
    comeUpWithIdeaForExtraMoveCommand() {
        const idea = Utils.randomInt(30);
        if (idea == 4) {
            return SceneObjectCommandsFactory.moveLeft("GoLeft", 100 + Utils.randomInt(500));
        }
        else if (idea == 6) {
            return SceneObjectCommandsFactory.moveRight("GoRight", 100 + Utils.randomInt(500));
        }
        return SceneObjectCommandsFactory.idle("Idle", Utils.randomInt(10));
    }
}
