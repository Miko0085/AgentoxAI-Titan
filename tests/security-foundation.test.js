"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { required, publicOrigin, databaseOptions, requireTwilioSignature } = require("../server/security");

test("missing required configuration fails closed", () => {
  assert.throws(() => required({}, "JWT_SECRET"), /Missing configuration/);
});
test("canonical origin rejects untrusted or ambiguous public URLs", () => {
  assert.equal(publicOrigin("https://dialer.example.test/", {}), "https://dialer.example.test");
  for (const url of ["http://dialer.example.test", "https://a.test/path", "https://a.test/?x=1", "https://u:p@a.test", "https://a.test/#x"]) {
    assert.throws(() => publicOrigin(url, {}));
  }
});
test("database defaults to verified TLS, accepts configured CA", () => {
  const options = databaseOptions({ DATABASE_URL: "postgres://user:pass@db.example.test/db", DATABASE_CA_PEM: "test-ca" });
  assert.deepEqual(options.ssl, { rejectUnauthorized: true, ca: "test-ca" });
});
test("reject TLS overrides in database URL", () => {
  for (const p of ["sslmode=disable", "ssl=false", "sslrootcert=x", "host=elsewhere"]) {
    assert.throws(() => databaseOptions({ DATABASE_URL: "postgres://u:p@localhost/db?" + p }));
  }
});
test("plaintext database is only allowed on local development/test loopback", () => {
  const env = { DATABASE_URL: "postgres://u:p@localhost/db", DATABASE_TLS_MODE: "disable" };
  assert.throws(() => databaseOptions({ ...env, NODE_ENV: "production" }));
  assert.equal(databaseOptions({ ...env, NODE_ENV: "test" }).ssl, false);
  assert.throws(() => databaseOptions({ ...env, NODE_ENV: "test", DATABASE_URL: "postgres://u:p@remote.test/db" }));
});
test("webhook middleware fails closed, ignores attacker-controlled proxy headers", () => {
  const calls = [];
  const middleware = requireTwilioSignature({ origin: "https://dialer.example.test", accountSid: "ACtest",
    authToken: "fixture", validateRequest: (...args) => { calls.push(args); return args[1] === "valid"; } });
  for (const path of ["/voice", "/voice/incoming", "/voice/incoming/complete"]) {
    for (const [signature, account, type, expected] of [["valid","ACtest",true,200],["bad","ACtest",true,403],[undefined,"ACtest",true,403],["valid","ACother",true,403],["valid","ACtest",false,403]]) {
      let status = 200, next = false;
      const req = { originalUrl: path + "?x=1", body: { AccountSid: account }, get: () => signature, is: () => type,
        headers: { "x-forwarded-host": "evil.test", "x-forwarded-proto": "http" } };
      const res = { status(n) { status = n; return this; }, json() {} };
      middleware(req, res, () => { next = true; });
      assert.equal(status, expected); assert.equal(next, expected === 200);
    }
  }
  assert.ok(calls.every(c => c[2].startsWith("https://dialer.example.test/voice")));
});
test("real Twilio signing verifies valid body and rejects tampering", () => {
  const twilio = require("twilio");
  const authToken = "fixture-only-not-a-real-credential";
  const origin = "https://dialer.example.test";
  const body = { AccountSid: "ACtest", From: "+12025550100", To: "+12025550101" };
  const path = "/voice/incoming";
  // Independently sign the fixture; the pinned SDK does not export a signing helper.
  const input = origin + path + Object.keys(body).sort().map(key => key + body[key]).join("");
  const signature = require("node:crypto").createHmac("sha1", authToken).update(input).digest("base64");
  assert.equal(typeof twilio.validateRequest, "function");
  const middleware = requireTwilioSignature({ validateRequest: twilio.validateRequest, origin, authToken, accountSid: body.AccountSid });
  for (const [params, expected] of [[body,200],[{...body,To:"+12025550102"},403]]) {
    let status=200, next=false;
    middleware({ originalUrl:path, body:params, get:()=>signature, is:()=>true },
      {status(n){status=n;return this;},json(){}},()=>{next=true;});
    assert.equal(status,expected); assert.equal(next,expected===200);
  }
});
