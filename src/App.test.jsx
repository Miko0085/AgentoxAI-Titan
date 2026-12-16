import React, { act } from "react";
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
