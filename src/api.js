// Centralised API helper — adds JWT + uses /titan-api prefix
const BASE = "/titan-api";

const getToken = () => localStorage.getItem("titan_token");

const setToken = (t) => localStorage.setItem("titan_token", t);

const clearToken = () => localStorage.removeItem("titan_token");

const isAuthenticated = () => !!getToken();

const apiFetch = async (path, options = {}) => {
    const token = getToken();
    const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };

    const res = await fetch(`${BASE}${path}`, { ...options, headers });

    // If 401, clear token so login screen shows
    if (res.status === 401) {
        clearToken();
        window.location.reload();
        throw new Error("Session expired — please log in again");
    }

    return res;
};

const login = async (username, password) => {
    const res = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Login failed");
    }
    const { token } = await res.json();
    setToken(token);
    return token;
};

// Convenience: authenticated voice token fetch (uses auth header)
const fetchVoiceToken = async (identity) => {
    const token = getToken();
    const res = await fetch(`/voice/token?identity=${encodeURIComponent(identity)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.status === 401) {
        clearToken();
        window.location.reload();
        throw new Error("Unauthorized");
    }
    return res.json();
};

export { apiFetch, login, logout, isAuthenticated, fetchVoiceToken };

function logout() {
    clearToken();
    window.location.reload();
}
