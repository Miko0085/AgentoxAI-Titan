const { required, publicOrigin } = require("./security");
const env = process.env;
const jwtSecret = required(env, "JWT_SECRET");
if (Buffer.byteLength(jwtSecret) < 32 || jwtSecret === "changeme-use-strong-secret") {
  throw new Error("JWT_SECRET must be a randomly generated secret of at least 32 bytes");
}
const password = required(env, "APP_PASSWORD");
if (password.length < 16) throw new Error("APP_PASSWORD must be at least 16 characters");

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
    jwtSecret
  },
  vapid: {
    publicKey: required(env, "VAPID_PUBLIC_KEY"),
    privateKey: required(env, "VAPID_PRIVATE_KEY"),
    mailto: process.env.VAPID_MAILTO || "mailto:hello@agentox.ai"
  }
};

