import React, { useState, useEffect, useRef } from "react";
import { Device } from "@twilio/voice-sdk";
import SoftPhone from "./SoftPhone";
import { apiFetch } from "./api";

const STATES = {
  CONNECTING: "connecting",
  READY: "ready",
  INCOMING: "incoming",
  ON_CALL: "on_call",
  OFFLINE: "offline",
};

const lookupContact = async (phone) => {
  try {
    const res = await apiFetch(`/contacts/lookup/${encodeURIComponent(phone)}`);
    const data = await res.json();
    return data ? data.name : null;
  } catch {
    return null;
  }
};

const logCall = async ({ phone, direction, status, duration_seconds }) => {
  try {
    await apiFetch("/call-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, direction, status, duration_seconds }),
    });
  } catch (err) {
    console.error("Failed to log call:", err);
  }
};

const Phone = ({ token, dialNumber, onDialNumberConsumed }) => {
  const [state, setState] = useState(STATES.CONNECTING);
  const [number, setNumber] = useState("");
  const [conn, setConn] = useState(null);
  const [device, setDevice] = useState(null);
  const [incomingFrom, setIncomingFrom] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const callStartTime = useRef(null);
  const callPhone = useRef(null);
  const callDirection = useRef(null);

  // If parent passes a number to dial (from Recent/Contacts tab)
  useEffect(() => {
    if (dialNumber) {
      setNumber(dialNumber);
      onDialNumberConsumed();
    }
  }, [dialNumber, onDialNumberConsumed]);

  useEffect(() => {
    const newDevice = new Device(token, { logLevel: 1 });
    newDevice.register();

    newDevice.on("registered", () => {
      setDevice(newDevice);
      setState(STATES.READY);
    });

    newDevice.on("error", (error) => {
      console.error("Twilio Device error:", error.message, error);
    });

    newDevice.on("incoming", async (call) => {
      const rawPhone = (call.parameters && call.parameters.From) || "Unknown";
      const name = await lookupContact(rawPhone);
      setIncomingFrom(name || rawPhone);
      callPhone.current = rawPhone;
      callDirection.current = "incoming";
      setConn(call);
      setState(STATES.INCOMING);

      call.on("cancel", () => {
        // Logged server-side via /voice/incoming/complete webhook
        setState(STATES.READY); setConn(null); setIncomingFrom(null); setIsMuted(false);
      });
      call.on("reject", () => {
        logCall({ phone: rawPhone, direction: "incoming", status: "declined", duration_seconds: 0 });
        setState(STATES.READY); setConn(null); setIncomingFrom(null); setIsMuted(false);
      });
      call.on("disconnect", () => {
        // Logged server-side via /voice/incoming/complete webhook (answered + duration)
        callStartTime.current = null;
        setState(STATES.READY); setConn(null); setIncomingFrom(null); setIsMuted(false);
      });
    });

    return () => {
      newDevice.destroy();
      setDevice(null);
      setState(STATES.OFFLINE);
    };
  }, [token]);

  const handleCall = async () => {
    if (!device || !number) return;
    const call = await device.connect({ params: { To: number } });
    callPhone.current = number;
    callDirection.current = "outgoing";
    callStartTime.current = Date.now();
    setConn(call);
    setState(STATES.ON_CALL);
    setIsMuted(false);

    call.on("disconnect", () => {
      const secs = callStartTime.current
        ? Math.round((Date.now() - callStartTime.current) / 1000)
        : 0;
      logCall({ phone: callPhone.current, direction: "outgoing", status: "answered", duration_seconds: secs });
      callStartTime.current = null;
      setState(STATES.READY); setConn(null); setIsMuted(false);
    });
  };

  const handleHangup = () => {
    if (conn) conn.disconnect();
  };

  const handleAccept = () => {
    if (conn) {
      callStartTime.current = Date.now();
      conn.accept();
      setState(STATES.ON_CALL);
    }
  };

  const handleReject = () => {
    if (conn) {
      conn.reject();
      setState(STATES.READY);
      setConn(null);
      setIncomingFrom(null);
    }
  };

  const handleMute = () => {
    if (conn) {
      const next = !isMuted;
      conn.mute(next);
      setIsMuted(next);
    }
  };

  return (
    <SoftPhone
      state={state}
      number={number}
      onNumberChange={setNumber}
      incomingFrom={incomingFrom}
      onCall={handleCall}
      onHangup={handleHangup}
      onAccept={handleAccept}
      onReject={handleReject}
      onMute={handleMute}
      isMuted={isMuted}
    />
  );
};

export default Phone;
