"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createAuth } = require("../server/auth");
const { createSessionSecurity, COOKIE_NAME, LOGIN_LIMIT } = require("../server/session-security");
const config = { publicOrigin: "https://dialer.example.test", auth: { username: "operator",
  password: "fixture-password-only", sessionSecret: "a".repeat(64) } };

test("session primitives: distinct random tokens, rotation, constant-length digests", () => {
  const a = createSessionSecurity(config.auth);
  const t = a.newToken();
  assert.match(t, /^[a-f0-9]{64}$/);
  assert.notEqual(a.newToken(), t);
  assert.notEqual(a.tokenHash(t), t);
  assert.equal(a.credentialsMatch("operator", config.auth.password), true);
  assert.equal(a.credentialsMatch("other", config.auth.password), false);
  assert.equal(a.credentialsMatch("operator", {}), false);
  assert.notEqual(a.tokenHash(t), createSessionSecurity({ ...config.auth, sessionSecret: "b".repeat(64) }).tokenHash(t));
  assert.notEqual(a.tokenHash(t), createSessionSecurity({ ...config.auth, password: "another-fixture-password" }).tokenHash(t));
});

test("HTTP session lifecycle, CSRF, legacy bearer rejection, throttling and store failure", async t => {
  const rows = new Map();
  let attempts = 0, broken = false;
  const store = {
    async consumeLoginAttempt() { if (broken) throw Error("offline"); return ++attempts <= LOGIN_LIMIT; },
    async create(hash, username) { rows.set(hash, {username, expired:false}); },
    async find(hash, username) { if (broken) throw Error("offline"); const r = rows.get(hash); return r && r.username === username && !r.expired ? r : null; },
    async revoke(hash) { rows.delete(hash); }
  };
  const app = express(); app.use(express.json());
  const auth = createAuth({ config, store });
  app.use("/auth", auth.router);
  app.get("/private", auth.requireAuth, (req,res) => res.json(req.user));
  app.post("/private", auth.requireAuth, (req,res) => res.json(req.user));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve,reject) => { server.once("listening",resolve); server.once("error",reject); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  const req = (path, {method="GET", cookie, origin, body, bearer}={}) => fetch(base+path, {method,
    headers: { ...(cookie ? {Cookie:cookie}:{}), ...(origin ? {Origin:origin}:{}),
      ...(body ? {"Content-Type":"application/json"}:{}), ...(bearer ? {Authorization:"Bearer "+bearer}:{}) },
    ...(body ? {body:JSON.stringify(body)}:{})});
  const login = (extra={}) => req("/auth/login", { method:"POST", origin:config.publicOrigin,
    body:{username:config.auth.username,password:config.auth.password}, ...extra });
  assert.equal((await req("/private", {bearer:"legacy"})).status,401);
  assert.equal((await login({origin:"https://evil.test"})).status,403);
  assert.equal((await login({origin:null})).status,403);
  assert.equal(attempts,0);
  assert.equal((await login({body:{username:"operator",password:"bad"}})).status,401);
  const response = await login();
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{authenticated:true});
  const header = response.headers.get("set-cookie");
  assert.match(header,/HttpOnly/i); assert.match(header,/Secure/i); assert.match(header,/SameSite=Strict/i);
  assert.match(header,/Path=\//); assert.doesNotMatch(header,/Domain=/i);
  const cookie = header.split(";")[0];
  assert.ok(cookie.startsWith(COOKIE_NAME+"="));
  assert.ok(!rows.has(cookie.split("=")[1]));
  assert.equal((await req("/auth/session",{cookie})).status,200);
  assert.equal((await req("/private",{cookie:cookie+"; "+cookie})).status,401);
  assert.equal((await req("/private",{method:"POST",cookie})).status,403);
  assert.equal((await req("/private",{method:"POST",cookie,origin:"https://evil.test"})).status,403);
  assert.equal((await req("/private",{method:"POST",cookie,origin:config.publicOrigin})).status,200);
  assert.equal((await req("/auth/logout",{method:"POST",cookie,origin:"https://evil.test"})).status,403);
  const rotated = await login({cookie});
  assert.equal(rotated.status,200);
  const nextCookie=rotated.headers.get("set-cookie").split(";")[0];
  assert.notEqual(cookie,nextCookie);
  assert.equal((await req("/private",{cookie})).status,401);
  broken=true;
  assert.equal((await req("/private",{cookie:nextCookie})).status,503);
  assert.equal((await login()).status,503);
  broken=false;
  const out = await req("/auth/logout",{method:"POST",cookie:nextCookie,origin:config.publicOrigin});
  assert.equal(out.status,200);
  assert.match(out.headers.get("set-cookie"),/Expires=/i);
  assert.equal((await req("/private",{cookie:nextCookie})).status,401);
  const third=await login();
  assert.equal(third.status,200);
  const thirdCookie=third.headers.get("set-cookie").split(";")[0];
  for (const row of rows.values()) row.expired=true;
  assert.equal((await req("/private",{cookie:thirdCookie})).status,401);
  while (attempts < LOGIN_LIMIT) assert.equal((await login({body:{username:"x",password:"x"}})).status,401);
  assert.equal((await login()).status,429);
});
