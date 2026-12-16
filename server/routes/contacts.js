const express = require("express");
const router = express.Router();
const { pool } = require("../db");

// GET /api/contacts — list all
router.get("/", async (req, res) => {
    try {
        const { rows } = await pool.query(
            "SELECT * FROM contacts ORDER BY name ASC"
        );
        res.json(rows);
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

// GET /api/contacts/lookup/:phone — find by phone number
router.get("/lookup/:phone", async (req, res) => {
    try {
        const { rows } = await pool.query(
            "SELECT * FROM contacts WHERE phone = $1 LIMIT 1",
            [req.params.phone]
        );
        res.json(rows[0] || null);
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

// POST /api/contacts — create
router.post("/", async (req, res) => {
    const { name, phone } = req.body;
    if (!name || !phone) return res.status(400).json({ error: "name and phone required" });
    try {
        const { rows } = await pool.query(
            "INSERT INTO contacts (name, phone) VALUES ($1, $2) ON CONFLICT (phone) DO UPDATE SET name = $1 RETURNING *",
            [name.trim(), phone.trim()]
        );
        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

// PUT /api/contacts/:id — update name
router.put("/:id", async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });
    try {
        const { rows } = await pool.query(
            "UPDATE contacts SET name = $1 WHERE id = $2 RETURNING *",
            [name.trim(), req.params.id]
        );
        if (!rows.length) return res.status(404).json({ error: "Not found" });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

// DELETE /api/contacts/:id
router.delete("/:id", async (req, res) => {
    try {
        await pool.query("DELETE FROM contacts WHERE id = $1", [req.params.id]);
        res.json({ deleted: true });
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

module.exports = router;
