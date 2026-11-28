# Masonry-AR

![Screenshot](Screenshot.png)

Masonry-AR is an augmented reality (AR) game centered around Freemasonry. Players engage in strategic gameplay, building Masonic lodges, and competing for control over real-world locations.

## Key Features

- **Tactical Conquest**: Build Masonic lodges strategically to expand influence.
- **Territorial Battles**: Compete against other players for control of landmarks.
- **Order Creation**: Establish personalized Masonic orders with unique characteristics.
- **Hidden Discoveries**: Uncover secret knowledge and artifacts through exploration.
- **Alliance Formation**: Collaborate with others to strengthen positions.
- **Engaging Narrative**: Immerse yourself in a rich world of mystery and intrigue.

## Architecture

This is the singleplayer edition of Masonry-AR. The whole game runs in the browser and does not require a backend service.

- **Client**: TypeScript-based web application (Three.js, WebXR). Served via Node.js on port 8080.
- **Game Logic**: The singleplayer game server is implemented in TypeScript and runs inside the client bundle.
- **Persistence**: Game state (hero, buildings, spawned entities and settings) is stored in the browser `localStorage`.
- **Geolocation**: Positions come from the browser geolocation API.

## Prerequisites

- **Node.js**: v20+ (client only)
- **Python**: v3.x (for build scripts)

## SSL Configuration

By default, the application runs on HTTPS using self-signed certificates **to support local development features like location access, which require a secure context**.

> **WARNING**: These self-signed certificates are for **DEVELOPMENT ONLY**. NEVER use them in a production environment.

To run in HTTP mode (useful for reverse proxies like Nginx), set the `USE_LOCALHOST_SSL` environment variable to `false`.

```bash
# Example in docker-compose.yml
environment:
  - USE_LOCALHOST_SSL=false
```

## Setup & Run

1.  **Install Tools**:
    ```bash
    python3 install_tools.py
    ```

2.  **Build & Run**:
    ```bash
    python3 build_run.py
    ```
    This script will:
    -   Install client dependencies if needed.
    -   Build the client TypeScript code.
    -   Start the **Client Server** at `https://localhost:8080`.

3.  **Access the Game**:
    Open [https://localhost:8080](https://localhost:8080) in your browser.

    > **Note**: Because the project uses self-signed certificates for HTTPS (required for WebXR), you must accept the security warning in your browser.

## Tests

The singleplayer game logic has an automated test suite powered by the Node.js test runner.

```bash
cd client
npm test
```

## Docker

### Production Run
To run the application in a production environment (e.g., on a VPS behind a reverse proxy like Nginx), you can use the following command. This disables the development-only self-signed certificates and lets your proxy handle SSL.

```bash
# Set USE_LOCALHOST_SSL=false to disable internal HTTPS
# This is enough for a production run if you have a reverse proxy handling SSL
USE_LOCALHOST_SSL="false" docker compose up --build -d
```

## GitHub Pages

The game can be published as a static site. The deployment builds the client and pushes only the runtime files to the orphan `gh-pages` branch.

```bash
python3 client/tools/deploy_gh_pages.py
```

After the first deployment, open the repository settings and set **Pages → Build and deployment → Source** to **Deploy from a branch**, branch `gh-pages`, folder `/ (root)`. The site is then served at `https://zefir1990.github.io/Masonry-AR-Singleplayer/`.

## Tools & Technologies

-   [Three.js](https://threejs.org/)
-   [TypeScript](https://www.typescriptlang.org/)
-   [Node.js](https://nodejs.org/) (client server only)
-   [Python](https://www.python.org/)
