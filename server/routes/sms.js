const express = require("express");
const router = express.Router();
const twilio = require("twilio");
const config = require("../config");

const getClient = () =>
    twilio(config.twilio.apiKey, config.twilio.apiSecret, {
        accountSid: config.twilio.accountSid,
    });

// GET /titan-api/sms  — list incoming SMS messages (newest first)
router.get("/", async (req, res) => {
    try {
        const client = getClient();
        const messages = await client.messages.list({
            to: config.twilio.callerId, // your Twilio number
            limit: 100,
        });
        const formatted = messages.map((m) => ({
            sid: m.sid,
            from: m.from,
            to: m.to,
            body: m.body,
            status: m.status,
            direction: m.direction,
            dateSent: m.dateSent,
            dateCreated: m.dateCreated,
            numSegments: m.numSegments,
        }));
        res.json(formatted);
    } catch (err) {
        res.status(500).set("Cache-Control", "no-store").json({ error: "Internal server error" });
    }
});

module.exports = router;
