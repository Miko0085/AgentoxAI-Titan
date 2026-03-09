const express = require("express");
const jwt = require("jsonwebtoken");
const config = require("./config");

const router = express.Router();

// POST /auth/login
router.post("/login", (req, res) => {
    const { username, password } = req.body;
    if (
        username === config.auth.username &&
        password === config.auth.password
    ) {
        const token = jwt.sign({ username }, config.auth.jwtSecret, {
            expiresIn: "24h",
        });
        return res.json({ token });
    }
    return res.status(401).json({ error: "Invalid credentials" });
});

// Middleware: verify JWT on protected routes
const requireAuth = (req, res, next) => {
    const header = req.headers["authorization"];
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    const token = header.slice(7);
    try {
        req.user = jwt.verify(token, config.auth.jwtSecret);
        next();
    } catch {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
};

module.exports = { router: router, requireAuth };
