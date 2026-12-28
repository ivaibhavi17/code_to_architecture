const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// On serverless platforms (e.g. Vercel), the project directory is read-only;
// fall back to /tmp so Express doesn't crash on cold start.
const dbPath = process.env.DATABASE_PATH
  || (process.env.VERCEL ? path.join('/tmp', 'database.sqlite') : path.resolve(__dirname, 'database.sqlite'));

if (process.env.VERCEL && !process.env.DATABASE_PATH) {
  console.warn('[DB] Running on Vercel with ephemeral /tmp SQLite. Use a hosted DB (Postgres/Turso/LibSQL) for persistent users.');
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      email TEXT,
      password TEXT
    )`, (tableErr) => {
      if (tableErr) {
        console.error('Error creating table', tableErr.message);
        return;
      }
      // Migration: safely add email column for pre-existing database.sqlite files
      db.all('PRAGMA table_info(users)', (pragmaErr, cols) => {
        if (!pragmaErr && Array.isArray(cols) && !cols.some(c => c.name === 'email')) {
          db.run('ALTER TABLE users ADD COLUMN email TEXT', () => {});
        }
      });
    });
  }
});

module.exports = db;
