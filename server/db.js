const { Pool } = require("pg");
const config = require("./config");

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: { rejectUnauthorized: false }
});

const init = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contacts (
      id         SERIAL PRIMARY KEY,
      name       VARCHAR(255) NOT NULL,
      phone      VARCHAR(50)  NOT NULL UNIQUE,
      created_at TIMESTAMPTZ  DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id         SERIAL PRIMARY KEY,
      endpoint   TEXT UNIQUE NOT NULL,
      p256dh     TEXT NOT NULL,
      auth       TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS call_logs (
      id               SERIAL PRIMARY KEY,
      phone            VARCHAR(50)  NOT NULL,
      contact_name     VARCHAR(255),
      direction        VARCHAR(10)  NOT NULL,
      status           VARCHAR(10)  NOT NULL,
      duration_seconds INTEGER      DEFAULT 0,
      started_at       TIMESTAMPTZ  DEFAULT NOW()
    );
  `);

  console.log("DB tables ready");
};

module.exports = { pool, init };
