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

The project stack:
-   **Client**: TypeScript-based web application (Three.js, WebXR). Served via Node.js on port 8080.
-   **Server**: Rust (Axum) API on port 3000.
-   **Database**: MongoDB (Persistent Data: Heroes, Buildings) + Redis (Volatile Data: Entities, Geo-index).

## Prerequisites

-   **Rust**: v1.88+ (with cargo)
-   **Node.js**: v20+ (client only)
-   **Python**: v3.x (for build scripts)
-   **MongoDB**: Running locally on port 27017.
-   **Redis**: Running locally on port 6379.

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
    -   Build the client TypeScript code.
    -   Build the Rust API server (`cargo build`).
    -   Start the **API Server** at `https://localhost:3000`.
    -   Start the **Client Server** at `https://localhost:8080`.

3.  **Access the Game**:
    Open [https://localhost:8080](https://localhost:8080) in your browser.
    
    > **Note**: Because the project uses self-signed certificates for HTTPS (required for WebXR), you must accept the security warning in your browser for **BOTH** `https://localhost:3000` (API) and `https://localhost:8080` (Client).

## Docker

### Production Run
To run the application in a production environment (e.g., on a VPS behind a reverse proxy like Nginx), you can use the following command. This disables the development-only self-signed certificates and lets your proxy handle SSL.

```bash
# Set USE_LOCALHOST_SSL=false to disable internal HTTPS
# This is enough for a production run if you have a reverse proxy handling SSL
USE_LOCALHOST_SSL="false" docker compose up --build -d
```

## Configuration

You can configure the server and client URLs using environment variables when running the build script:

### Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `API_PATH` | The base URL of the API server (used by the Client). | `https://localhost:3000` |
| `CLIENT_URL` | The origin of the Client app (used by Server for CORS). | `https://localhost:8080` |

### Custom Domain Example

If you are running the client and server on different domains/ports, you must specify both to ensure Cross-Origin Resource Sharing (CORS) works correctly:

```bash
# Example: Client on port 9000, API on custom domain
export CLIENT_URL=https://localhost:9000
export API_PATH=https://my-api-server.com

python3 build_run.py
```

> **Important**: The `CLIENT_URL` must match the actual origin from which you access the client in your browser. If they do not match, the server will reject API requests with credential errors.

## Tools & Technologies

-   [Three.js](https://threejs.org/)
-   [TypeScript](https://www.typescriptlang.org/)
-   [Rust](https://www.rust-lang.org/)
-   [Axum](https://github.com/tokio-rs/axum)
-   [Node.js](https://nodejs.org/) (client server only)
-   [MongoDB](https://www.mongodb.com/)
-   [Redis](https://redis.io/)
-   [Python](https://www.python.org/)