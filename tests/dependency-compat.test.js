"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const twilio = require("twilio");
const express = require("express");
const { safeErrorHandler } = require("../server/http-security");
const { voiceToken } = require("../server/tokens");
const { requireTwilioSignature } = require("../server/security");

// All SIDs, credentials and URLs are synthetic. No API client is contacted.
const config = { twilio: {
  accountSid: "AC" + "1".repeat(32),
  apiKey: "SK" + "2".repeat(32),
  apiSecret: "fixture-only-secret-not-real",
  outgoingApplicationSid: "AP" + "3".repeat(32),
  incomingAllow: true
}};
test("Voice token identity, 15-minute TTL and no outgoing grant", () => {
  const identity = "legion_fixture_operator";
  const jwt = voiceToken(identity, config).toJwt();
  const [header, payload, signature] = jwt.split(".");
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  assert.equal(JSON.parse(Buffer.from(header, "base64url")).alg, "HS256");
  assert.equal(crypto.createHmac("sha256", config.twilio.apiSecret).update(header+"."+payload).digest("base64url"), signature);
  assert.equal(decoded.iss, config.twilio.apiKey);
  assert.equal(decoded.sub, config.twilio.accountSid);
  assert.equal(decoded.grants.identity, identity);
  assert.equal(decoded.grants.voice.incoming.allow, true);
  assert.equal(decoded.grants.voice.outgoing, undefined);
  assert.equal(decoded.exp - decoded.iat, 900);
  assert.ok(Math.abs(decoded.iat - Math.floor(Date.now()/1000)) <= 10);
});
test("incoming disabled does not silently enable a Voice grant", () => {
  const jwt = voiceToken("operator", {twilio:{...config.twilio,incomingAllow:false}}).toJwt();
  const voice = JSON.parse(Buffer.from(jwt.split(".")[1],"base64url")).grants.voice;
  assert.notEqual(voice?.incoming?.allow, true);
  assert.equal(voice?.outgoing, undefined);
});
test("TwiML hangup and incoming client serialization", () => {
  const response = new twilio.twiml.VoiceResponse();
  response.hangup();
  assert.match(response.toString(), /<Hangup\s*\/>/);
  assert.doesNotMatch(response.toString(), /<Dial/);
  const incoming = new twilio.twiml.VoiceResponse();
  incoming.dial({callerId:"+12025550100",answerOnBridge:true,timeout:20,
    action:"https://dialer.example.test/voice/incoming/complete",method:"POST"}).client("legion_fixture_operator");
  assert.match(incoming.toString(), /<Client>legion_fixture_operator<\/Client>/);
  assert.doesNotMatch(incoming.toString(), /<Number>/);
});
test("real Express parser and SDK verification reject invalid signatures and oversized bodies", async t => {
  const app = express();
  app.use(express.urlencoded({extended:false,limit:"16kb",parameterLimit:100,inflate:false}));
  app.use(express.json({limit:"32kb",inflate:false}));
  const origin="https://dialer.example.test", path="/voice/incoming";
  const authToken="fixture-only-not-real";
  const body={AccountSid:config.twilio.accountSid,From:"+12025550100",To:"+12025550101"};
  const input=origin+path+Object.keys(body).sort().map(k=>k+body[k]).join("");
  const signature=crypto.createHmac("sha1",authToken).update(input).digest("base64");
  app.post(path,requireTwilioSignature({validateRequest:twilio.validateRequest,authToken,origin,accountSid:body.AccountSid}),
    (req,res)=>res.status(204).end());
  app.use(safeErrorHandler);
  const server=app.listen(0,"127.0.0.1");
  await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url="http://127.0.0.1:"+server.address().port+path;
  const post=(payload,sig,type="application/x-www-form-urlencoded")=>fetch(url,{method:"POST",headers:{"Content-Type":type,"X-Twilio-Signature":sig},body:payload});
  assert.equal((await post(new URLSearchParams(body),signature)).status,204);
  assert.equal((await post(new URLSearchParams({...body,To:"+12025550102"}),signature)).status,403);
  assert.equal((await post(new URLSearchParams(body),"invalid")).status,403);
  assert.equal((await post(JSON.stringify(body),signature,"application/json")).status,403);
  const oversized = await post("data="+"a".repeat(17000),signature);
  assert.equal(oversized.status,413);
  assert.deepEqual(await oversized.json(), { error: "Request too large" });
});
