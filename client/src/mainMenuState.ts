import { State } from "./state.js"
import { Context } from "./context.js"
import { InitializationScreenState } from "./initializationScreenState.js"
import { GameVector3 } from "./gameVector3.js"
declare function _t(key: string): string;

export class MainMenuState implements State {
    public name: string
    context: Context

    constructor(
        name: string,
        context: Context
    ) {
        this.name = name
        this.context = context
    }

    initialize() {
        this.context.sceneController.switchSkyboxIfNeeded(
            {
                name: "com.demensdeum.masonry.black",
                environmentOnly: false
            }
        )

        const self = this

        const playButtonDiv = document.createElement('div')
        playButtonDiv.onclick = () => {
            self.playButtonDidPress()
        }
        playButtonDiv.textContent = _t("PLAY_BUTTON")
        playButtonDiv.style.color = "white"
        playButtonDiv.style.backgroundColor = 'gray'  
        playButtonDiv.style.fontSize = "30px"
        playButtonDiv.style.padding = "22px"    

        this.context.sceneController.addCssPlaneObject(
            {
                name: "playButton",
                div: playButtonDiv,
                planeSize: {
                    width: 2,
                    height: 2
                },
                position: GameVector3.zeroBut(
                    {   
                        x: 0,
                        y: 0.6,
                        z: -5
                    }
                ),
                rotation: new GameVector3(
                    0,
                    0,
                    0,
                ),
                scale: new GameVector3(
                    0.01,
                    0.01,
                    0.01
                ),
                shadows: {
                    receiveShadow: false,
                    castShadow: false
                },
                display: {
                    isTop: true,
                    stickToCamera: true
                }
            }
        )

        const wikiButtonDiv = document.createElement('div')
        wikiButtonDiv.onclick = () => {
            const url = this.context.translator.locale == "ru" ? "https://demensdeum.com/masonry-ar-wiki-ru/" : "https://translate.google.com/translate?sl=auto&tl=en&hl=en&u=https://demensdeum.com/masonry-ar-wiki-ru/&client=webapp"
            window.location.assign(url)
        }
        wikiButtonDiv.textContent = _t("WIKI_BUTTON")
        wikiButtonDiv.style.color = "white"
        wikiButtonDiv.style.backgroundColor = 'gray'  
        wikiButtonDiv.style.fontSize = "30px"
        wikiButtonDiv.style.padding = "22px"    

        this.context.sceneController.addCssPlaneObject(
            {
                name: "wikiButton",
                div: wikiButtonDiv,
                planeSize: {
                    width: 2,
                    height: 2
                },
                position: GameVector3.zeroBut(
                    {   
                        x: 0,
                        y: -0.25,
                        z: -5
                    }
                ),
                rotation: new GameVector3(
                    0,
                    0,
                    0,
                ),
                scale: new GameVector3(
                    0.01,
                    0.01,
                    0.01
                ),
                shadows: {
                    receiveShadow: false,
                    castShadow: false
                },
                display: {
                    isTop: true,
                    stickToCamera: true
                }
            }
        )              
    }

    step() {
    }

    public playButtonDidPress() {
        this.context.sceneController.removeAllSceneObjectsExceptCamera();
        
        const initializationScreenState = new InitializationScreenState(
            "initializationScreenState",
            this.context
        )

        this.context.transitionTo(initializationScreenState)
    }

}
