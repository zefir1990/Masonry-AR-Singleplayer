import { InGameState } from "./inGameState.js";
export class GameplayGuiController {
    constructor(gameData) {
        this.renderingBalance = 0;
        this.guiBalanceText = document.getElementById("guiBalanceText");
        this.guiVersionText = document.getElementById("guiVersionText");
        this.guiBalanceText.style.userSelect = "none";
        this.guiVersionText.style.userSelect = "none";
        this.gameData = gameData;
        this.gameData.delegate = this;
        this.render();
    }
    gameDataDidChangeBalance(_, __) {
    }
    gameDataDidChangeName(_, __) {
    }
    gameDataDidChangeOrder(_, __) {
    }
    render() {
        this.guiVersionText.textContent = InGameState.versionDate;
        this.guiBalanceText.textContent = `${this.renderingBalance.toString()} ₳`;
    }
    step() {
        const diff = this.gameData.balance - this.renderingBalance;
        var stepAmount = Math.min(1000, Math.abs(diff));
        if (stepAmount < 1000 && stepAmount != 0) {
            stepAmount = 1;
        }
        if (diff > 0) {
            this.renderingBalance += stepAmount;
        }
        else if (diff < 0) {
            this.renderingBalance -= stepAmount;
        }
        this.render();
    }
}
