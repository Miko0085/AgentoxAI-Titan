import React, { useState, useCallback, useEffect } from "react";
import Phone from "./Phone";
import TabNav from "./components/TabNav";
import RecentCalls from "./screens/RecentCalls";
import Contacts from "./screens/Contacts";
import SMS from "./screens/SMS";
import Billing from "./screens/Billing";
import LoginScreen from "./LoginScreen";
import { isAuthenticated, logout, fetchVoiceToken, apiFetch } from "./api";
import "./SoftPhone/SoftPhone.css";

// Convert base64 VAPID public key to Uint8Array for PushManager
const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return new Uint8Array([...rawData].map((c) => c.charCodeAt(0)));
};

// Step 1: Request permission — MUST be called synchronously in a user gesture (iOS requirement)
const requestNotificationPermission = () => {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    Notification.requestPermission(); // intentionally NOT awaited — must fire synchronously
  }
};

// Step 2: Subscribe to push — called after permission is granted and SW is ready
const completePushSubscription = async () => {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (Notification.permission !== "granted") return;
    const sw = await navigator.serviceWorker.ready;
    const { publicKey } = await fetch("/vapid-public-key").then((r) => r.json());
    const existing = await sw.pushManager.getSubscription();
    // Don't re-subscribe if already subscribed with same key
    const subscription = existing || await sw.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    await apiFetch("/push-subscription", {
      method: "POST",
      body: JSON.stringify(subscription),
    });
    console.log("[Push] Subscribed successfully");
  } catch (err) {
    console.warn("[Push] Subscription failed:", err.message);
  }
};

const App = () => {
  const [authed, setAuthed] = useState(null);
  const [sessionError, setSessionError] = useState("");
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("keypad");
  const [contacts, setContacts] = useState([]);
  const [dialNumber, setDialNumber] = useState(null);
  useEffect(() => {
    let active = true;
    isAuthenticated().then(value => { if (active) setAuthed(value); })
      .catch(() => { if (active) setSessionError("Session check unavailable. Reload to retry."); });
    return () => { active = false; };
  }, []);

  const handleLogout = () => {
    logout().catch(() => setSessionError("Sign out failed. Please retry."));
  };

  const handleLogin = () => {
    setAuthed(true);
  };

  const handleConnect = () => {
    setLoading(true);
    // iOS REQUIRES Notification.requestPermission() to be in the same
    // synchronous call stack as the button tap — must come before any async work
    requestNotificationPermission();

    fetchVoiceToken()
      .then(({ token }) => {
        setToken(token);
        setLoading(false);
        // Complete push subscription (doesn't need user gesture context)
        completePushSubscription();
        // Pre-load contacts cache for Recent screen
        apiFetch("/contacts")
          .then((r) => r.json())
          .then(setContacts)
          .catch(() => { });
      })
      .catch(() => setLoading(false));
  };

  const handleCallNumber = useCallback((number) => {
    setDialNumber(number);
    setActiveTab("keypad");
  }, []);

  const handleDialNumberConsumed = useCallback(() => {
    setDialNumber(null);
  }, []);

  if (authed === null) {
    return <div style={styles.page}><p style={{ color: "#fff" }}>{sessionError || "Checking session…"}</p>
      {sessionError && <button onClick={() => window.location.reload()}>Retry</button>}</div>;
  }
  if (!authed) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (!token) {
    return (
      <div style={styles.page}>
        <p style={styles.brand}>AgentoxAI Dialer</p>
        {sessionError && <p role="alert" style={{ color: "#fff" }}>{sessionError}</p>}
        <button
          style={loading ? { ...styles.connectBtn, ...styles.connectBtnDisabled } : styles.connectBtn}
          onClick={handleConnect}
          disabled={loading}
        >
          {loading ? "Connecting…" : "Launch Dialer"}
        </button>
        <button style={styles.logoutBtn} onClick={handleLogout}>Sign Out</button>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <p style={styles.brand}>AgentoxAI Dialer</p>
        {sessionError && <p role="alert" style={{ color: "#fff" }}>{sessionError}</p>}
        <button style={styles.logoutBtn} onClick={handleLogout}>Sign Out</button>
      </div>

      <div className="softphone-shell">
        <div style={{ display: activeTab === "keypad" ? "flex" : "none", flex: 1, flexDirection: "column" }}>
          <Phone
            token={token}
            dialNumber={dialNumber}
            onDialNumberConsumed={handleDialNumberConsumed}
          />
        </div>

        {activeTab === "recent" && (
          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <RecentCalls onCallNumber={handleCallNumber} contacts={contacts} />
          </div>
        )}

        {activeTab === "contacts" && (
          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <Contacts onCallNumber={handleCallNumber} />
          </div>
        )}

        {activeTab === "sms" && (
          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <SMS />
          </div>
        )}

        {activeTab === "billing" && (
          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <Billing />
          </div>
        )}

        <TabNav activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: "100vh",
    background: "#000",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "20px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  brand: {
    color: "rgba(255,255,255,0.25)",
    fontSize: "13px",
    fontWeight: 500,
    letterSpacing: "3px",
    textTransform: "uppercase",
    margin: 0,
  },
  connectBtn: {
    padding: "16px 48px",
    borderRadius: "50px",
    border: "none",
    background: "#34C759",
    color: "#fff",
    fontSize: "17px",
    fontWeight: 600,
    cursor: "pointer",
    boxShadow: "0 4px 24px rgba(52,199,89,0.4)",
    transition: "all 0.3s ease",
    fontFamily: "inherit",
  },
  connectBtnDisabled: {
    opacity: 0.5,
    cursor: "not-allowed",
    boxShadow: "none",
  },
  logoutBtn: {
    background: "none",
    border: "1px solid rgba(255,255,255,0.15)",
    color: "rgba(255,255,255,0.4)",
    padding: "6px 16px",
    borderRadius: "20px",
    fontSize: "12px",
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.2s",
  },
};

export default App;
