const express = require('express');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const useSSL = process.env.USE_LOCALHOST_SSL !== 'false';

const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const port = 8080;

// Proxy API requests to the API Server
// If API_SERVER_URL is not set, default to localhost:3000 (for local dev without docker)
// In Docker, this will be set to http://api:3000
let apiServerUrl = process.env.API_SERVER_URL || 'https://localhost:3000';

// Auto-fix protocol mismatch for Docker default if SSL is disabled
if (!useSSL && apiServerUrl === 'https://api:3000') {
    apiServerUrl = 'http://api:3000';
}

app.use('/server', createProxyMiddleware({
    target: apiServerUrl + '/server',
    changeOrigin: true,
    secure: false, // Accept self-signed certs
    ws: true
}));

// Serve static files from the current directory
app.use(express.static(__dirname));

// Serve Config
app.get('/config.js', (req, res) => {
    // If not using SSL, default to http://localhost:3000 if not specified
    const defaultApi = useSSL ? 'https://localhost:3000' : 'http://localhost:3000';
    const apiPath = process.env.API_PATH || defaultApi;
    res.type('.js');
    res.send(`window.GAME_CONFIG = { apiPath: "${apiPath}" };`);
});

if (useSSL) {
    // Use certificates from the main server directory
    const httpsOptions = {
        key: fs.readFileSync(path.join(__dirname, '../server/certs/server.key')),
        cert: fs.readFileSync(path.join(__dirname, '../server/certs/server.cert'))
    };

    https.createServer(httpsOptions, app).listen(port, () => {
        console.log(`Client Server running at https://localhost:${port}`);
    });
} else {
    http.createServer(app).listen(port, () => {
        console.log(`Client Server running at http://localhost:${port}`);
    });
}
