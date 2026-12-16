"use strict";
const { SESSION_SECONDS, LOGIN_LIMIT, LOGIN_WINDOW_SECONDS } = require("./session-security");

async function initSessions(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash CHAR(64) PRIMARY KEY,
      username TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    );
    CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx ON auth_sessions (expires_at);
    CREATE TABLE IF NOT EXISTS auth_login_limit (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      window_start TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL
    );
  `);
}

function createSessionStore(pool) {
  return {
    async consumeLoginAttempt() {
      // Bounded global bucket, shared across processes; no trust in IP headers.
      const { rows } = await pool.query(`
        INSERT INTO auth_login_limit (id, window_start, attempts)
        VALUES (1, NOW(), 1)
        ON CONFLICT (id) DO UPDATE SET
          attempts = CASE WHEN auth_login_limit.window_start <= NOW() - ($1::integer * INTERVAL '1 second')
            THEN 1 ELSE LEAST(auth_login_limit.attempts + 1, $2::integer + 1) END,
          window_start = CASE WHEN auth_login_limit.window_start <= NOW() - ($1::integer * INTERVAL '1 second')
            THEN NOW() ELSE auth_login_limit.window_start END
        RETURNING attempts
      `, [LOGIN_WINDOW_SECONDS, LOGIN_LIMIT]);
      return rows[0].attempts <= LOGIN_LIMIT;
    },
    async create(hash, username) {
      await pool.query("DELETE FROM auth_sessions WHERE expires_at <= NOW()");
      await pool.query("INSERT INTO auth_sessions (token_hash, username, expires_at) VALUES ($1, $2, NOW() + ($3::integer * INTERVAL '1 second'))",
        [hash, username, SESSION_SECONDS]);
    },
    async find(hash, username) {
      const { rows } = await pool.query("SELECT username FROM auth_sessions WHERE token_hash = $1 AND username = $2 AND expires_at > NOW()", [hash, username]);
      return rows[0] || null;
    },
    async revoke(hash) {
      await pool.query("DELETE FROM auth_sessions WHERE token_hash = $1", [hash]);
    }
  };
}
module.exports = { initSessions, createSessionStore };
