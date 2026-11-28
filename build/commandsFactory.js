import * as THREE from "three";
import { SceneObjectCommandIdle } from "./sceneObjectCommandIdle.js";
import { SceneObjectCommandTranslate } from "./sceneObjectCommandTranslate.js";
import { SceneObjectCommandJump } from "./sceneObjectCommandJump.js";
import { SceneObjectCommandRotate } from "./sceneObjectCommandRotate.js";
export class SceneObjectCommandsFactory {
    static idle(name, time) {
        return new SceneObjectCommandIdle(name, time);
    }
    static moveForward(name, time) {
        return new SceneObjectCommandTranslate(name, time, new THREE.Vector3(0, 0, -0.05));
    }
    static moveBackward(name, time) {
        return new SceneObjectCommandTranslate(name, time, new THREE.Vector3(0, 0, 0.05));
    }
    static moveLeft(name, time) {
        return new SceneObjectCommandTranslate(name, time, new THREE.Vector3(-0.1, 0.0, 0));
    }
    static moveRight(name, time) {
        return new SceneObjectCommandTranslate(name, time, new THREE.Vector3(0.1, 0.0, 0));
    }
    static jump(name, time) {
        return new SceneObjectCommandJump(name, time);
    }
    static rotateLeft(name, time) {
        return new SceneObjectCommandRotate(name, time, new THREE.Vector3(0.0, 0.01, 0.0));
    }
    static rotateRight(name, time) {
        return new SceneObjectCommandRotate(name, time, new THREE.Vector3(0.0, -0.01, 0.0));
    }
}
