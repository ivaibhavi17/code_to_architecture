const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const authRoutes = require('./routes/auth');
const llmRoutes = require('./routes/llm');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust reverse proxy headers (Render/Nginx/Cloudflare) for accurate req.ip rate limiting
app.set('trust proxy', 1);

// Security headers (production hardened)
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Simple in-memory rate limiter for auth endpoints (anti brute-force)
const authHits = new Map();
function authRateLimiter(req, res, next) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 1000;
  const max = 25;
  const entry = authHits.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  authHits.set(key, entry);
  if (entry.count > max) {
    return res.status(429).json({ error: 'Too many auth requests. Please wait a minute.' });
  }
  next();
}

// Middleware
const allowedOrigin = process.env.CORS_ORIGIN || true;
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json({ limit: '5mb' }));

// Routes
app.use('/api/auth', authRateLimiter, authRoutes);
app.use('/api/llm', llmRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running securely', timestamp: new Date().toISOString() });
});

// Serve built Vite frontend in production (single-server / Docker deploy)
const distDir = path.resolve(__dirname, '../dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Export Express app for Vercel Serverless / Express runtime;
// only bind a port when executed directly.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`CodeGraph Studio Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
