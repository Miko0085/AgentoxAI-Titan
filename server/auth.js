"use strict";
const express = require("express");
const { COOKIE_NAME, COOKIE_OPTIONS, SESSION_SECONDS, LOGIN_WINDOW_SECONDS,
  readSession, createSessionSecurity, checkOrigin } = require("./session-security");

function createAuth({ config, store }) {
  const router = express.Router();
  const security = createSessionSecurity(config.auth);
  const getHash = req => {
    const token = readSession(req.get("Cookie"));
    return token ? security.tokenHash(token) : null;
  };
  const unavailable = res => res.status(503).json({ error: "Authentication unavailable" });
  const denied = res => res.status(401).json({ error: "Unauthorized" });
  const originGuard = (req, res, next) => checkOrigin(req, config.publicOrigin)
    ? next() : res.status(403).json({ error: "Forbidden origin" });

  router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
  router.use(originGuard);
  router.post("/login", async (req, res) => {
    if (!req.is("application/json")) return res.status(415).json({ error: "JSON required" });
    try {
      if (!await store.consumeLoginAttempt()) {
        res.set("Retry-After", String(LOGIN_WINDOW_SECONDS));
        return res.status(429).json({ error: "Too many sign-in attempts. Try again later." });
      }
      const { username, password } = req.body || {};
      if (!security.credentialsMatch(username, password)) return denied(res);
      const old = getHash(req);
      if (old) await store.revoke(old);
      const token = security.newToken();
      await store.create(security.tokenHash(token), security.username);
      res.cookie(COOKIE_NAME, token, { ...COOKIE_OPTIONS, maxAge: SESSION_SECONDS * 1000 });
      return res.json({ authenticated: true });
    } catch { return unavailable(res); }
  });

  async function requireAuth(req, res, next) {
    res.set("Cache-Control", "no-store");
    if (!checkOrigin(req, config.publicOrigin)) return res.status(403).json({ error: "Forbidden origin" });
    const hash = getHash(req);
    if (!hash) return denied(res);
    try {
      const session = await store.find(hash, security.username);
      if (!session) return denied(res);
      req.user = { username: session.username };
      return next();
    } catch { return unavailable(res); }
  }

  router.get("/session", requireAuth, (req, res) => res.json({ authenticated: true }));
  router.post("/logout", async (req, res) => {
    try {
      const hash = getHash(req);
      if (hash) await store.revoke(hash);
      res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
      return res.json({ authenticated: false });
    } catch { return unavailable(res); }
  });
  return { router, requireAuth };
}
module.exports = { createAuth };
