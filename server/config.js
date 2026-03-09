module.exports = {
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    apiKey: process.env.TWILIO_API_KEY,
    apiSecret: process.env.TWILIO_API_SECRET,
    outgoingApplicationSid: process.env.TWILIO_TWIML_APP_SID,
    incomingAllow: process.env.TWILIO_ALLOW_INCOMING_CALLS === "true",
    callerId: process.env.FROM_NUMBER,
    identity: process.env.TWILIO_IDENTITY || "agent"
  },
  databaseUrl: process.env.DATABASE_URL,
  auth: {
    username: process.env.APP_USERNAME,
    password: process.env.APP_PASSWORD,
    jwtSecret: process.env.JWT_SECRET || "changeme-use-strong-secret"
  },
  vapid: {
    publicKey: process.env.VAPID_PUBLIC_KEY,
    privateKey: process.env.VAPID_PRIVATE_KEY,
    mailto: process.env.VAPID_MAILTO || "mailto:hello@agentox.ai"
  }
};

