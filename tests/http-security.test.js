"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { safeErrorHandler, mountFrontend } = require("../server/http-security");

test("static CRA/Vite assets, API 404, generic errors and proxy headers", async t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"legion-http-"));
  for (const p of ["assets","static"]) fs.mkdirSync(path.join(dir,p));
  for (const [file,body] of [["index.html","<html>fixture</html>"],["sw.js","// push fixture"],
    ["assets/main.js","// vite fixture"],["static/legacy.js","// cra fixture"],[".env","secret fixture"]]) {
    fs.writeFileSync(path.join(dir,file),body);
  }
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const app=express(); app.set("trust proxy",false);
  app.use(express.json({limit:"32kb",inflate:false}));
  app.get("/probe-ip",(req,res)=>res.json({ip:req.ip,ips:req.ips}));
  app.get("/probe-error",(req,res,next)=>next(new Error("private-path-credential-fixture")));
  app.post("/probe-body",(req,res)=>res.json({ok:true}));
  mountFrontend(app,dir); app.use(safeErrorHandler);
  const server=app.listen(0,"127.0.0.1");
  await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base="http://127.0.0.1:"+server.address().port;
  const get=path=>fetch(base+path);
  for(const p of ["/","/index.html","/sw.js","/assets/main.js","/static/legacy.js"]) assert.equal((await get(p)).status,200);
  for(const p of ["/.env","/assets/missing.js","/titan-api/unknown","/voice/unknown","/server/index.js"]) {
    const r=await get(p); assert.equal(r.status,404); assert.deepEqual(await r.json(),{error:"Not found"});
  }
  const error=await get("/probe-error");
  assert.equal(error.status,500);
  assert.deepEqual(await error.json(),{error:"Internal server error"});
  assert.equal(error.headers.get("cache-control"),"no-store");
  const invalid=await fetch(base+"/probe-body",{method:"POST",headers:{"Content-Type":"application/json"},body:"{bad"});
  assert.equal(invalid.status,400); assert.deepEqual(await invalid.json(),{error:"Invalid request body"});
  const ip=await fetch(base+"/probe-ip",{headers:{"X-Forwarded-For":"203.0.113.1","X-Forwarded-Host":"evil.test"}});
  assert.deepEqual(await ip.json(),{ip:"127.0.0.1",ips:[]});
});
