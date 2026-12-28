// server/config.js
const crypto = require('crypto');

// Shared JWT secret across auth and llm routes so they never drift apart
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

if (!process.env.JWT_SECRET) {
  console.warn('[SECURITY] JWT_SECRET not set in server/.env — using shared ephemeral runtime secret.');
}

module.exports = { JWT_SECRET };
