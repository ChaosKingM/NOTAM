// Imports
const fs = require('fs');
const path = require('path');
const express = require('express');

// Load local .env file if present (supports Node 20.12+ and earlier versions)
const envPath = path.join(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  } else {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = (match[2] || '').replace(/^(['"])(.*)\1$/, '$2');
      }
    }
  }
}

const app = express();
const port = 3000;

app.use(express.json());

// Expose public client configuration from environment variables for local dev
app.get('/js/config.js', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.type('application/javascript');
  res.send(
    `export const MAPTILER_API_KEY = ${JSON.stringify(process.env.MAPTILER_API_KEY || '')};\n`
  );
});

app.use(express.static(path.join(__dirname, '../frontend')));

// We start the server
app.listen(port, () => {
  console.log(`Express server listening in http://localhost:${port}`);
});
