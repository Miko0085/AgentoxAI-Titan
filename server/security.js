"use strict";

function required(env, name) {
  const value = env[name];
  if (typeof value !== "string" || !value.trim()) throw new Error("Missing configuration: " + name);
  return value;
}

function publicOrigin(value, env) {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
      (url.protocol !== "https:" && !(env.NODE_ENV === "test" && url.protocol === "http:" && url.hostname === "localhost"))) {
    throw new Error("PUBLIC_ORIGIN must be an HTTPS origin without a path");
  }
  return url.origin;
}

function databaseOptions(env) {
  const connectionString = required(env, "DATABASE_URL");
  const url = new URL(connectionString);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error("Invalid database protocol");
  // node-postgres connection-string parameters can override the explicit TLS options.
  for (const name of url.searchParams.keys()) {
    if (/^(ssl|uselibpqcompat|host|port)/i.test(name)) throw new Error("Database URL must not override TLS or host options");
  }
  const mode = env.DATABASE_TLS_MODE || "verify-full";
  if (mode === "disable") {
    if (!["development", "test"].includes(env.NODE_ENV) ||
        !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
      throw new Error("Database TLS can only be disabled on local development/test loopback");
    }
    return { connectionString, ssl: false };
  }
  if (mode !== "verify-full") throw new Error("Invalid DATABASE_TLS_MODE");
  return { connectionString, ssl: { rejectUnauthorized: true,
    ...(env.DATABASE_CA_PEM ? { ca: env.DATABASE_CA_PEM } : {}) } };
}

function requireTwilioSignature({ validateRequest, authToken, origin, accountSid }) {
  return (req, res, next) => {
    const signature = req.get("X-Twilio-Signature");
    let valid = false;
    try {
      if (typeof signature === "string" && signature &&
          req.is("application/x-www-form-urlencoded") &&
          req.body && req.body.AccountSid === accountSid &&
          typeof req.originalUrl === "string" && req.originalUrl.startsWith("/voice")) {
        valid = validateRequest(authToken, signature, origin + req.originalUrl, req.body);
      }
    } catch { valid = false; }
    if (!valid) return res.status(403).json({ error: "Forbidden" });
    return next();
  };
}

module.exports = { required, publicOrigin, databaseOptions, requireTwilioSignature };
