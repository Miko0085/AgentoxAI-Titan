"use strict";
const crypto = require("node:crypto");
const COOKIE_NAME = "__Host-legion_session";
const SESSION_SECONDS = 8 * 60 * 60;
const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_SECONDS = 15 * 60;
const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "strict", path: "/" };

function readSession(cookieHeader) {
  if (typeof cookieHeader !== "string") return null;
  const matches = cookieHeader.split(";").map(s => s.trim()).filter(s => s.startsWith(COOKIE_NAME + "="));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(COOKIE_NAME.length + 1);
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function createSessionSecurity({ username, password, sessionSecret }) {
  // A change to operator credentials or secret invalidates prior sessions.
  const key = crypto.createHmac("sha256", sessionSecret).update(JSON.stringify([username, password])).digest();
  const digest = value => crypto.createHmac("sha256", key).update(value).digest();
  const expected = digest(JSON.stringify([username, password]));
  return {
    username,
    credentialsMatch(user, pass) {
      if (typeof user !== "string" || typeof pass !== "string" || user.length > 256 || pass.length > 1024) return false;
      return crypto.timingSafeEqual(expected, digest(JSON.stringify([user, pass])));
    },
    newToken: () => crypto.randomBytes(32).toString("hex"),
    tokenHash: token => digest("session:" + token).toString("hex")
  };
}

function checkOrigin(req, origin) {
  return ["GET", "HEAD", "OPTIONS"].includes(req.method) || req.get("Origin") === origin;
}

module.exports = { COOKIE_NAME, COOKIE_OPTIONS, SESSION_SECONDS, LOGIN_LIMIT, LOGIN_WINDOW_SECONDS,
  readSession, createSessionSecurity, checkOrigin };
