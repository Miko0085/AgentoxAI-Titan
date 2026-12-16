import React, { useState } from "react";
import { login } from "./api";

const LoginScreen = ({ onLogin }) => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await login(username, password);
            onLogin();
        } catch (err) {
            setError(err.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.card}>
                <p style={styles.brand}>AgentoxAI</p>
                <h2 style={styles.title}>Titan Dialer</h2>
                <p style={styles.subtitle}>Sign in to continue</p>

                <form onSubmit={handleSubmit} style={styles.form}>
                    <input
                        style={styles.input}
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoFocus
                        autoComplete="username"
                    />
                    <input
                        style={styles.input}
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                    />
                    {error && <p style={styles.error}>{error}</p>}
                    <button
                        type="submit"
                        style={loading ? { ...styles.btn, ...styles.btnDisabled } : styles.btn}
                        disabled={loading}
                    >
                        {loading ? "Signing in…" : "Sign In"}
                    </button>
                </form>
            </div>
        </div>
    );
};

const styles = {
    page: {
        minHeight: "100vh",
        background: "#000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        padding: "24px",
    },
    card: {
        background: "rgba(20,20,20,0.95)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: "24px",
        padding: "40px 36px",
        width: "100%",
        maxWidth: "360px",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
    },
    brand: {
        color: "rgba(255,255,255,0.3)",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "3px",
        textTransform: "uppercase",
        margin: "0 0 4px",
    },
    title: {
        color: "#fff",
        fontSize: "26px",
        fontWeight: 700,
        margin: 0,
    },
    subtitle: {
        color: "rgba(255,255,255,0.4)",
        fontSize: "14px",
        margin: "0 0 24px",
    },
    form: {
        display: "flex",
        flexDirection: "column",
        gap: "12px",
    },
    input: {
        padding: "13px 16px",
        borderRadius: "12px",
        border: "1px solid rgba(255,255,255,0.1)",
        background: "rgba(40,40,40,0.9)",
        color: "#fff",
        fontSize: "15px",
        outline: "none",
        fontFamily: "inherit",
        transition: "border-color 0.2s",
    },
    error: {
        color: "#FF3B30",
        fontSize: "13px",
        margin: 0,
    },
    btn: {
        marginTop: "8px",
        padding: "14px",
        borderRadius: "14px",
        border: "none",
        background: "#34C759",
        color: "#fff",
        fontSize: "16px",
        fontWeight: 600,
        cursor: "pointer",
        boxShadow: "0 4px 20px rgba(52,199,89,0.35)",
        fontFamily: "inherit",
        transition: "all 0.3s ease",
    },
    btnDisabled: {
        opacity: 0.5,
        cursor: "not-allowed",
        boxShadow: "none",
    },
};

export default LoginScreen;
