const express = require("express");
const router = express.Router();
const https = require("https");
const config = require("../config");

// Use a direct HTTPS call — more reliable than SDK wrapper for balance endpoint
const twilioRequest = (path) => {
    return new Promise((resolve, reject) => {
        // Auth: API Key acts as "username", API Secret as "password"
        const auth = Buffer.from(
            `${config.twilio.apiKey}:${config.twilio.apiSecret}`
        ).toString("base64");

        const options = {
            hostname: "api.twilio.com",
            path: `/2010-04-01/Accounts/${config.twilio.accountSid}${path}`,
            method: "GET",
            headers: {
                Authorization: `Basic ${auth}`,
                Accept: "application/json",
            },
        };

        const req = https.request(options, (res) => {
            let body = "";
            res.on("data", (chunk) => (body += chunk));
            res.on("end", () => {
                try {
                    resolve(JSON.parse(body));
                } catch {
                    reject(new Error("Invalid JSON response from Twilio"));
                }
            });
        });

        req.on("error", reject);
        req.end();
    });
};

// GET /titan-api/billing
router.get("/", async (req, res) => {
    try {
        // Fetch balance and account info in parallel
        const [balanceData, accountData] = await Promise.allSettled([
            twilioRequest("/Balance.json"),
            twilioRequest(".json"),
        ]);

        const balance =
            balanceData.status === "fulfilled" ? balanceData.value : {};
        const account =
            accountData.status === "fulfilled" ? accountData.value : {};

        // Log raw response in development for debugging
        if (process.env.NODE_ENV !== "production") {
            console.log("Twilio balance raw:", balance);
        }

        res.json({
            balance: balance.balance ?? null,
            currency: balance.currency ?? "USD",
            accountName: account.friendly_name ?? "Unknown",
            status: account.status ?? "unknown",
            type: account.type ?? "unknown",
            dateCreated: account.date_created ?? null,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
