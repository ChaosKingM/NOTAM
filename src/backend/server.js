// Imports
const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const {
  MAX_FILE_SIZE_BYTES,
  KmlParseError,
  parseKmlOrKmzFile
} = require('./services/kml-parser');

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
const port = Number(process.env.PORT) || 3000;
const MAX_UPLOAD_FILES = 10;
const MAX_TOTAL_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB aggregate multipart cap

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '1mb' }));

// In-memory multer upload handler (no disk persistence)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_UPLOAD_FILES
  }
});

// Expose public client configuration from environment variables for local dev
app.get('/js/config.js', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.type('application/javascript');
  res.send(
    `export const MAPTILER_API_KEY = ${JSON.stringify((process.env.MAPTILER_API_KEY || '').trim())};\n`
  );
});

// Guard against aggregate multi-file memory amplification before multer buffers the request
function enforceTotalUploadLimit(req, res, next) {
  const rawLength = req.headers['content-length'];
  const contentLength = rawLength ? Number(rawLength) : 0;
  if (Number.isFinite(contentLength) && contentLength > MAX_TOTAL_UPLOAD_BYTES) {
    return res.status(413).json({
      error: `Total upload size exceeds the ${Math.round(MAX_TOTAL_UPLOAD_BYTES / (1024 * 1024))} MB request limit.`,
      code: 'TOTAL_UPLOAD_TOO_LARGE',
      results: [],
      errors: []
    });
  }
  return next();
}

// Parse one or more .kml / .kmz files in memory into GeoJSON FeatureCollections
app.post('/api/kml/parse', enforceTotalUploadLimit, upload.array('files', MAX_UPLOAD_FILES), async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];

  if (files.length === 0) {
    return res.status(400).json({
      error: 'No files uploaded. Select at least one .kml or .kmz file.',
      code: 'NO_FILES',
      results: [],
      errors: []
    });
  }

  const results = [];
  const errors = [];

  for (const file of files) {
    try {
      const parsed = await parseKmlOrKmzFile(file);
      results.push(parsed);
    } catch (err) {
      if (err instanceof KmlParseError) {
        errors.push({
          fileName: path.basename(file.originalname || 'unknown'),
          error: err.message,
          code: err.code,
          statusCode: err.statusCode,
          warnings: err.warnings || []
        });
      } else {
        errors.push({
          fileName: path.basename(file.originalname || 'unknown'),
          error: 'Unexpected error while parsing KML/KMZ file.',
          code: 'INTERNAL_PARSE_ERROR',
          statusCode: 500,
          warnings: []
        });
      }
    }
  }

  if (results.length === 0) {
    const firstErr = errors[0];
    return res.status(firstErr?.statusCode || 422).json({
      error: firstErr?.error || 'Failed to parse uploaded file(s).',
      code: firstErr?.code || 'PARSE_FAILED',
      results: [],
      errors
    });
  }

  return res.status(200).json({ results, errors });
});

const distDir = path.join(__dirname, '../../dist');
const frontendFallbackDir = path.join(__dirname, '../frontend');
const staticDir = fs.existsSync(path.join(distDir, 'index.html')) ? distDir : frontendFallbackDir;

app.use(express.static(staticDir));

// Centralized error handling middleware (Multer limits & unexpected errors)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: `File exceeds the maximum allowed size of ${Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB.`,
        code: 'FILE_TOO_LARGE',
        results: [],
        errors: []
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: `Too many files uploaded at once (maximum ${MAX_UPLOAD_FILES}).`,
        code: 'TOO_MANY_FILES',
        results: [],
        errors: []
      });
    }
    return res.status(400).json({
      error: `Upload error: ${err.message}`,
      code: err.code || 'UPLOAD_ERROR',
      results: [],
      errors: []
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    error: 'Internal server error.',
    code: 'INTERNAL_ERROR'
  });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Express server listening in http://localhost:${port}`);
  });
}

module.exports = { app };
