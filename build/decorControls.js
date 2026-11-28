import { SceneObjectCommandPerformer } from "./sceneObjectCommandPerformer.js";
export class DecorControls extends SceneObjectCommandPerformer {
    constructor(objectName, startCommand, delegate, dataSource, decorControlsDataSource) {
        super(objectName, delegate, dataSource);
        this.setCommand(startCommand);
        this.decorControlsDataSource = decorControlsDataSource;
    }
    setCommand(command) {
        command.reset();
        this.command = command;
    }
    step(delta) {
        super.step(delta);
        if (this.command != null) {
            if (this.command.isExpired()) {
                const nextCommandName = this.command.nextCommandName;
                if (nextCommandName != null && nextCommandName != "NONE") {
                    const command = this.decorControlsDataSource.decorControlsDidRequestCommandWithName(this, nextCommandName);
                    this.setCommand(command);
                }
            }
            else {
                this.handleCommand(this.command);
            }
        }
    }
}
