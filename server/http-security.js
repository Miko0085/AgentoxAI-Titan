"use strict";
const path = require("node:path");
const express = require("express");

function safeErrorHandler(err, req, res, next) {
  if (res.headersSent) { res.destroy(); return; }
  const known = {
    "entity.too.large": [413, "Request too large"],
    "parameters.too.many": [413, "Too many parameters"],
    "entity.parse.failed": [400, "Invalid request body"],
    "request.size.invalid": [400, "Invalid request size"],
    "request.aborted": [400, "Request aborted"],
    "encoding.unsupported": [415, "Unsupported content encoding"],
    "charset.unsupported": [415, "Unsupported charset"]
  };
  const entry = Object.prototype.hasOwnProperty.call(known, err?.type) ? known[err.type] : null;
  const [status, message] = entry || (err?.status === 404 || err?.code === "ENOENT"
    ? [404, "Not found"] : err?.status === 403 ? [403, "Forbidden"] : [500, "Internal server error"]);
  if (status === 500) console.error("[http] Request failed");
  res.set("Cache-Control", "no-store").status(status).json({ error: message });
}

function mountFrontend(app, buildPath) {
  // Support the accepted CRA build during migration and Vite's hashed assets after it.
  for (const prefix of ["static", "assets"]) {
    app.use("/" + prefix, express.static(path.join(buildPath, prefix), {
      index: false, redirect: false, dotfiles: "deny", fallthrough: false,
      maxAge: 0
    }));
  }
  app.get(["/", "/index.html", "/sw.js", "/manifest.json", "/agentox-fav.png", "/favicon.png", "/favicon.ico"], (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const filename = req.path === "/" ? "index.html" : path.basename(req.path);
    res.sendFile(path.join(buildPath, filename), err => { if (err) next(err); });
  });
  // This app has in-page tabs, not URL-based SPA routes. No blanket HTML fallback.
  app.use((req, res) => res.status(404).set("Cache-Control", "no-store").json({ error: "Not found" }));
}

module.exports = { safeErrorHandler, mountFrontend };
