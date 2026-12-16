"use strict";
// One-time source/manifest migration. Run only in a clean, detached QA worktree.
// Registry resolution is a separate explicit command; do not hand-edit the lock.
const fs = require("node:fs");
const path = require("node:path");
const cp = require("node:child_process");
const root = path.resolve(__dirname, "..");
process.chdir(root);
const git = args => cp.execFileSync("git",args,{encoding:"utf8"}).trim();
if (process.argv[2] !== "--apply") throw new Error("Usage: node scripts/prepare-frontend-modernization.cjs --apply");
if (git(["status","--porcelain"])) throw new Error("Working tree must be clean");
if (git(["rev-parse","--abbrev-ref","HEAD"]) !== "HEAD") throw new Error("Use a detached QA worktree");
if (fs.existsSync(".env") || fs.existsSync(".env.local")) throw new Error("Remove credentials from QA worktree before migration");
const pkg = JSON.parse(fs.readFileSync("package.json","utf8"));
const lock = JSON.parse(fs.readFileSync("package-lock.json","utf8"));
if (pkg.dependencies.express !== "4.22.3" || pkg.dependencies.twilio !== "6.4.1" || !pkg.dependencies["react-scripts"]) throw new Error("Unexpected dependency baseline");
const pin = name => {
  const version = lock.packages["node_modules/" + name]?.version;
  if (!version) throw new Error("Missing locked version: " + name);
  return version;
};
const jsx = ["src/index.js","src/App.js","src/App.test.js","src/LoginScreen.js","src/Phone.js",
  "src/SoftPhone/index.js","src/SoftPhone/ActiveCall.js","src/SoftPhone/Dialer.js","src/SoftPhone/IncomingCall.js",
  "src/components/SaveContactModal.js","src/components/TabNav.js","src/screens/Billing.js","src/screens/Contacts.js",
  "src/screens/RecentCalls.js","src/screens/SMS.js"];
for (const file of [...jsx,"src/serviceWorker.js","public/index.html"]) if (!fs.existsSync(file)) throw new Error("Missing source " + file);
for (const file of ["index.html","vite.config.mjs","tests/build-artifacts.check.cjs"]) if (fs.existsSync(file)) throw new Error("Already exists: " + file);
const write = (file,content) => fs.writeFileSync(file,content);
for (const file of jsx) fs.renameSync(file,file.replace(/\.js$/,".jsx"));
const oldHtml=fs.readFileSync("public/index.html","utf8");
const html=oldHtml.replaceAll("%PUBLIC_URL%","").replace(/\s*<!-- Register Service Worker for Push Notifications -->[\s\S]*?<\/script>/,'\n  <script type="module" src="/src/index.jsx"></script>');
if(!html.includes('/src/index.jsx')||html.includes('%PUBLIC_URL%')) throw new Error("HTML conversion failed");
write("index.html",html+"\n");
fs.unlinkSync("public/index.html");
fs.unlinkSync("src/serviceWorker.js");
write("src/index.jsx",`import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")).render(<App />);

// Preserve the push-only worker; do not unregister it on startup.
// No registration in dev, and never cache API/session data.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => console.warn("[SW] Registration failed"));
  });
}
`);
write("vite.config.mjs",`import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/",
  envDir: false,
  build: {
    outDir: "build",
    emptyOutDir: true,
    sourcemap: false,
    target: ["es2022", "safari16.4"]
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: Object.fromEntries(["/auth", "/titan-api", "/voice", "/vapid-public-key"].map(
      p => [p, { target: "http://127.0.0.1:3001", changeOrigin: false }]
    ))
  },
  preview: { host: "127.0.0.1", strictPort: true },
  test: { environment: "jsdom", include: ["src/**/*.test.jsx"] }
});
`);
write("src/App.test.jsx",`import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";

// No Twilio connection, no actual credentials or network calls.
vi.mock("@twilio/voice-sdk", () => ({ Device: vi.fn() }));
let div, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  div = document.createElement("div");
  document.body.appendChild(div);
  root = createRoot(div);
});
afterEach(async () => {
  await act(async () => root.unmount());
  div.remove();
  vi.unstubAllGlobals();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
it("renders sign in for an unauthenticated session", async () => {
  const fetchMock = vi.fn(async () => ({status:401,ok:false}));
  vi.stubGlobal("fetch",fetchMock);
  await act(async () => root.render(<App />));
  expect(div.textContent).toContain("Sign In");
  expect(fetchMock).toHaveBeenCalledWith("/auth/session",expect.objectContaining({credentials:"same-origin",cache:"no-store"}));
});
it("renders launch screen for authenticated session without starting a call", async () => {
  const fetchMock = vi.fn(async () => ({status:200,ok:true,json:async()=>({authenticated:true})}));
  vi.stubGlobal("fetch",fetchMock);
  await act(async () => root.render(<App />));
  expect(div.textContent).toContain("Launch Dialer");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
`);
write("tests/build-artifacts.check.cjs",`"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"..","build");
const html = fs.readFileSync(path.join(root,"index.html"),"utf8");
assert.ok(!html.includes("%PUBLIC_URL%") && !html.includes("/src/index.jsx"));
const assets = [...html.matchAll(/(?:src|href)="(\\/assets\\/[^"]+)"/g)].map(m=>m[1]);
assert.ok(assets.some(p=>p.endsWith(".js")));
for (const asset of assets) assert.ok(fs.existsSync(path.join(root,asset.slice(1))),asset);
for (const name of ["sw.js","manifest.json","agentox-fav.png"]) assert.ok(fs.existsSync(path.join(root,name)),name);
assert.ok(fs.readFileSync(path.join(root,"sw.js"),"utf8").includes("notificationclick"));
const walk = dir => fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
for (const file of walk(root)) assert.ok(!file.endsWith(".map") && !path.basename(file).startsWith(".env"),file);
console.log("Build artifact checks PASS");
`);
pkg.dependencies = {express:pin("express"),pg:pin("pg"),twilio:pin("twilio"),"web-push":pin("web-push")};
pkg.devDependencies = {"@twilio/voice-sdk":pin("@twilio/voice-sdk")};
pkg.scripts = {
  start:"vite", dev:"vite", build:"vite build",
  test:"npm run test:security && npm run test:frontend",
  "test:security":"node --test tests/*.test.js",
  "test:frontend":"vitest run",
  "test:build":"node tests/build-artifacts.check.cjs",
  server:"node --env-file=.env --watch server/index.js",
  "start:prod":"node --env-file-if-exists=.env server/index.js"
};
pkg.engines = {node:">=24 <25"};
pkg.overrides = {"proxy-addr":"2.0.8"};
delete pkg.homepage; delete pkg.proxy; delete pkg.eslintConfig; delete pkg.browserslist;
write("package.json",JSON.stringify(pkg,null,2)+"\n");
console.log("Source migration prepared. Run the exact-version npm install command from docs before npm ci. Do not commit until all QA passes.");
