const twilio = require("twilio");
const AccessToken = twilio.jwt.AccessToken;
const { ChatGrant, VideoGrant, VoiceGrant } = AccessToken;

const generateToken = (identity, config) => {
  return new AccessToken(
    config.twilio.accountSid,
    config.twilio.apiKey,
    config.twilio.apiSecret,
    { identity, ttl: 900 }
  );
};

const chatToken = (identity, config) => {
  const chatGrant = new ChatGrant({
    serviceSid: config.twilio.chatService
  });
  const token = generateToken(identity, config);
  token.addGrant(chatGrant);
  return token;
};

const videoToken = (identity, room, config) => {
  let videoGrant;
  if (typeof room !== "undefined") {
    videoGrant = new VideoGrant({ room });
  } else {
    videoGrant = new VideoGrant();
  }
  const token = generateToken(identity, config);
  token.addGrant(videoGrant);
  return token;
};

const voiceToken = (identity, config) => {
  // SEC-02: no outgoing grant until outbound authorization and cost limits are implemented.
  const voiceGrant = new VoiceGrant({ incomingAllow: config.twilio.incomingAllow });
  const token = generateToken(identity, config);
  token.addGrant(voiceGrant);
  return token;
};

module.exports = { chatToken, videoToken, voiceToken };
