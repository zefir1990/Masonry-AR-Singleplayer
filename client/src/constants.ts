export class Constants {
    static readonly currentClientVersion = 6
    static readonly apiPath = (window as any).GAME_CONFIG?.apiPath || "https://localhost:3000"
}
