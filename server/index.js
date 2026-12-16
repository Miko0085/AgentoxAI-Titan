const config = require("./config");
const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const { requireTwilioSignature } = require("./security");
const twilio = require("twilio");
const { voiceToken } = require("./tokens");
const { VoiceResponse } = require("twilio").twiml;
const { pool, init: dbInit } = require("./db");
const { createAuth } = require("./auth");
const { createSessionStore } = require("./session-store");
const { router: authRouter, requireAuth } = createAuth({ config, store: createSessionStore(pool) });
const contactsRouter = require("./routes/contacts");
const callLogsRouter = require("./routes/callLogs");
const billingRouter = require("./routes/billing");
const smsRouter = require("./routes/sms");
const pushSubscriptionsRouter = require("./routes/pushSubscriptions");
const webpush = require("web-push");

// ---- Configure web-push VAPID ----
webpush.setVapidDetails(
  config.vapid.mailto,
  config.vapid.publicKey,
  config.vapid.privateKey
);

const app = express();
app.disable("x-powered-by");
app.use(bodyParser.urlencoded({ extended: false, limit: "16kb", parameterLimit: 100 }));
app.use(bodyParser.json({ limit: "32kb" }));
app.use((req, res, next) => {
  if (/^\/(auth|titan-api|voice)(\/|$)/.test(req.path)) res.set("Cache-Control", "no-store");
  next();
});
const verifyTwilio = requireTwilioSignature({
  validateRequest: twilio.validateRequest,
  authToken: config.twilio.authToken,
  origin: config.publicOrigin,
  accountSid: config.twilio.accountSid
});

// ---- Allowlist middleware — block all unknown paths ----
// Only let through explicitly defined paths; everything else → 404
const ALLOWED_PREFIXES = [
  "/auth/",
  "/titan-api/",
  "/voice",
  "/chat/token",
  "/video/token",
  "/voice/token",
  "/vapid-public-key",
];
app.use((req, res, next) => {
  // Always allow static files in production and root
  if (
    req.method === "GET" &&
    (req.path === "/" ||
      req.path.startsWith("/static/") ||
      req.path.endsWith(".html") ||
      req.path.endsWith(".js") ||
      req.path.endsWith(".css") ||
      req.path.endsWith(".ico") ||
      req.path.endsWith(".json") ||
      req.path.endsWith(".png") ||
      req.path.endsWith(".svg"))
  ) {
    return next();
  }
  const allowed = ALLOWED_PREFIXES.some((p) => req.path.startsWith(p));
  if (!allowed) {
    return res.status(404).json({ error: "Not found" });
  }
  next();
});

// ---- Auth ----
app.use("/auth", authRouter);

// ---- Protected API routes (prefix: /titan-api) ----
app.use("/titan-api", requireAuth);
app.use("/titan-api/contacts", contactsRouter);
app.use("/titan-api/call-logs", callLogsRouter);
app.use("/titan-api/billing", billingRouter);
app.use("/titan-api/sms", smsRouter);
app.use("/titan-api/push-subscription", pushSubscriptionsRouter);

// ---- Public VAPID key endpoint (needed by frontend to subscribe) ----
app.get("/vapid-public-key", (req, res) => {
  res.json({ publicKey: config.vapid.publicKey });
});

// ---- Token helpers ----
const sendTokenResponse = (token, res) => {
  res.set("Content-Type", "application/json");
  res.send(JSON.stringify({ token: token.toJwt() }));
};

app.get("/voice/token", (req, res) => res.status(405).set("Allow", "POST").json({ error: "Use POST" }));

app.post("/voice/token", requireAuth, (req, res) => {
  const identity = config.twilio.identity;
  const token = voiceToken(identity, config);
  sendTokenResponse(token, res);
});

// Outbound calling is deliberately blocked until SEC-02 authorization and spend controls exist.
app.post("/voice", verifyTwilio, (req, res) => {
  const response = new VoiceResponse();
  response.hangup();
  res.type("text/xml").send(response.toString());
});

app.post("/voice/incoming", verifyTwilio, (req, res) => {
  const callbackUrl = config.publicOrigin + "/voice/incoming/complete";

  const response = new VoiceResponse();
  const dial = response.dial({
    callerId: req.body.From,
    answerOnBridge: true,
    action: callbackUrl,
    timeout: 20,
    method: "POST"
  });
  dial.client(config.twilio.identity);
  res.set("Content-Type", "text/xml");
  res.send(response.toString());
});

app.post("/voice/incoming/complete", verifyTwilio, async (req, res) => {
  const dialStatus = req.body.DialCallStatus;
  const callerPhone = req.body.From || "Unknown";
  const duration = parseInt(req.body.DialCallDuration || "0", 10);

  // Map Twilio dial status to our call log status
  const callStatus = dialStatus === "completed" ? "answered" : "missed";

  // Log to DB — this captures calls even when the app is closed/offline
  try {
    const contact = await pool.query(
      "SELECT name FROM contacts WHERE phone = $1 LIMIT 1",
      [callerPhone]
    );
    const contact_name = contact.rows[0]?.name || null;
    await pool.query(
      `INSERT INTO call_logs (phone, contact_name, direction, status, duration_seconds)
       VALUES ($1, $2, 'incoming', $3, $4)`,
      [callerPhone, contact_name, callStatus, duration]
    );

    // Send push notification for missed calls
    if (callStatus === "missed") {
      const { rows: subs } = await pool.query("SELECT * FROM push_subscriptions");
      const displayName = contact_name || callerPhone;
      const payload = JSON.stringify({
        title: "📞 Missed Call",
        body: `Missed call from ${displayName}`,
        tag: `missed-call-${Date.now()}`,
        url: "/"
      });
      const pushResults = subs.map((sub) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        ).catch((err) => {
          // Remove expired/invalid subscriptions
          if (err.statusCode === 410 || err.statusCode === 404) {
            pool.query("DELETE FROM push_subscriptions WHERE endpoint = $1", [sub.endpoint])
              .catch(() => { });
          } else {
            console.error("[push] Notification delivery failed");
          }
        })
      );
      await Promise.all(pushResults);
      console.log(`[push] Sent missed-call notification to ${subs.length} subscriber(s)`);
    }
  } catch (err) {
    console.error("[/voice/incoming/complete] Failed to log call:", err.message);
  }

  const response = new VoiceResponse();
  if (dialStatus !== "completed") {
    response.say(
      { voice: "Polly.Joanna" },
      "The agent is currently unavailable. Please try again later."
    );
  }
  response.hangup();
  res.set("Content-Type", "text/xml");
  res.send(response.toString());
});

// ---- Serve React production build ----
const buildPath = path.join(__dirname, "..", "build");
app.use(express.static(buildPath));
app.get("*", (req, res) => {
  res.sendFile(path.join(buildPath, "index.html"));
});

// ---- Start server after DB init ----
dbInit()
  .then(() => {
    app.listen(3001, () =>
      console.log("Express server is running on localhost:3001")
    );
  })
  .catch((err) => {
    console.error("DB init failed:", err.message);
    process.exit(1);
  });
