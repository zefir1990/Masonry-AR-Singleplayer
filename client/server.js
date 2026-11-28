const express = require('express');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const useSSL = process.env.USE_LOCALHOST_SSL !== 'false';

const app = express();
const port = 8080;

app.use(express.static(__dirname));

if (useSSL) {
    const httpsOptions = {
        key: fs.readFileSync(path.join(__dirname, 'certs/server.key')),
        cert: fs.readFileSync(path.join(__dirname, 'certs/server.cert'))
    };

    https.createServer(httpsOptions, app).listen(port, () => {
        console.log(`Client Server running at https://localhost:${port}`);
    });
} else {
    http.createServer(app).listen(port, () => {
        console.log(`Client Server running at http://localhost:${port}`);
    });
}
