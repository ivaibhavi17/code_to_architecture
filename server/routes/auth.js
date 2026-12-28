const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../config');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email || '' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/signup', async (req, res) => {
  const { username, email = '', password } = req.body || {};
  const cleanUser = String(username || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanUser || cleanUser.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters.' });
  }
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);
    db.run(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [cleanUser, cleanEmail || null, hashedPassword],
      function (err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ error: 'Username already exists.' });
          }
          return res.status(500).json({ error: 'Database error.' });
        }
        const token = signToken({ id: this.lastID, username: cleanUser, email: cleanEmail });
        res.status(201).json({ token, username: cleanUser, email: cleanEmail });
      }
    );
  } catch {
    res.status(500).json({ error: 'Server error.' });
  }
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const cleanId = String(username || '').trim();

  if (!cleanId || !password) {
    return res.status(400).json({ error: 'Username/email and password are required.' });
  }

  db.get(
    'SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?))',
    [cleanId, cleanId],
    async (err, user) => {
      if (err) return res.status(500).json({ error: 'Database error.' });
      if (!user) return res.status(401).json({ error: 'Invalid username or password.' });

      try {
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Invalid username or password.' });

        const token = signToken(user);
        res.json({ token, username: user.username, email: user.email || '' });
      } catch {
        res.status(500).json({ error: 'Authentication error.' });
      }
    }
  );
});

router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token.' });

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    res.json({ id: payload.id, username: payload.username, email: payload.email || '' });
  });
});

router.delete('/account', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token.' });

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    db.run('DELETE FROM users WHERE id = ?', [payload.id], function (dbErr) {
      if (dbErr) return res.status(500).json({ error: 'Could not delete account.' });
      res.json({ deleted: true });
    });
  });
});

module.exports = router;
