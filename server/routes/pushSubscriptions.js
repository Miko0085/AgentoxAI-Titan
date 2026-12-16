const express = require("express");
const router = express.Router();
const { pool } = require("../db");

// POST /titan-api/push-subscription — save or update a push subscription
router.post("/", async (req, res) => {
    const { endpoint, keys } = req.body;
    if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
        return res.status(400).json({ error: "Invalid subscription object" });
    }

    try {
        await pool.query(
            `INSERT INTO push_subscriptions (endpoint, p256dh, auth)
       VALUES ($1, $2, $3)
       ON CONFLICT (endpoint) DO UPDATE
         SET p256dh = EXCLUDED.p256dh,
             auth   = EXCLUDED.auth`,
            [endpoint, keys.p256dh, keys.auth]
        );
        res.status(201).json({ ok: true });
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

module.exports = router;
