const express = require("express");
const router = express.Router();
const { pool } = require("../db");

// GET /api/call-logs — last 100 calls newest first
router.get("/", async (req, res) => {
    try {
        const { rows } = await pool.query(`
      SELECT
        cl.*,
        COALESCE(c.name, cl.contact_name) AS resolved_name
      FROM call_logs cl
      LEFT JOIN contacts c ON c.phone = cl.phone
      ORDER BY cl.started_at DESC
      LIMIT 100
    `);
        res.json(rows);
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

// POST /api/call-logs — save a call record
router.post("/", async (req, res) => {
    const { phone, direction, status, duration_seconds } = req.body;
    if (!phone || !direction || !status) {
        return res.status(400).json({ error: "phone, direction, and status required" });
    }
    try {
        // Try to resolve contact name at log time
        const contact = await pool.query(
            "SELECT name FROM contacts WHERE phone = $1 LIMIT 1",
            [phone]
        );
        const contact_name = contact.rows[0]?.name || null;

        const { rows } = await pool.query(
            `INSERT INTO call_logs (phone, contact_name, direction, status, duration_seconds)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [phone, contact_name, direction, status, duration_seconds || 0]
        );
        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

module.exports = router;
