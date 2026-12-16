const { required, publicOrigin } = require("./security");
const env = process.env;
const sessionSecret = required(env, "SESSION_SECRET");
if (!/^[a-fA-F0-9]{64}$/.test(sessionSecret)) {
  throw new Error("SESSION_SECRET must be 32 random bytes encoded as 64 hex characters");
}
const password = required(env, "APP_PASSWORD");
if (password.length < 16 || password.length > 1024) throw new Error("APP_PASSWORD must contain 16–1024 characters");
if (required(env, "APP_USERNAME").length > 256) throw new Error("APP_USERNAME too long");

module.exports = {
  publicOrigin: publicOrigin(required(env, "PUBLIC_ORIGIN"), env),
  twilio: {
    authToken: required(env, "TWILIO_AUTH_TOKEN"),
    accountSid: required(env, "TWILIO_ACCOUNT_SID"),
    apiKey: required(env, "TWILIO_API_KEY"),
    apiSecret: required(env, "TWILIO_API_SECRET"),
    outgoingApplicationSid: process.env.TWILIO_TWIML_APP_SID,
    incomingAllow: process.env.TWILIO_ALLOW_INCOMING_CALLS === "true",
    callerId: required(env, "FROM_NUMBER"),
    identity: process.env.TWILIO_IDENTITY || "agent"
  },
  databaseUrl: process.env.DATABASE_URL,
  auth: {
    username: required(env, "APP_USERNAME"),
    password,
    sessionSecret
  },
  vapid: {
    publicKey: required(env, "VAPID_PUBLIC_KEY"),
    privateKey: required(env, "VAPID_PRIVATE_KEY"),
    mailto: process.env.VAPID_MAILTO || "mailto:hello@agentox.ai"
  }
};

