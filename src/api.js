// Same-origin server sessions; no application token is exposed to JavaScript.
const BASE = "/titan-api";
const request = (path, options = {}) => fetch(path, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
});

const isAuthenticated = async () => {
    // Migrate old browser storage without trusting it.
    try { localStorage.removeItem("titan_token"); } catch {}
    const res = await request("/auth/session");
    if (res.status === 401) return false;
    if (!res.ok) throw new Error("Session check unavailable");
    return (await res.json()).authenticated === true;
};

const authenticatedRequest = async (path, options) => {
    const res = await request(path, options);
    if (res.status === 401) {
        window.location.reload();
        throw new Error("Session expired — please log in again");
    }
    return res;
};
const apiFetch = (path, options = {}) => authenticatedRequest(BASE + path, options);

const login = async (username, password) => {
    const res = await request("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Login failed");
    }
    return res.json();
};

const fetchVoiceToken = async () => {
    const res = await authenticatedRequest("/voice/token", { method: "POST", body: "{}" });
    if (!res.ok) throw new Error("Voice token unavailable");
    return res.json();
};

const logout = async () => {
    const res = await request("/auth/logout", { method: "POST", body: "{}" });
    if (!res.ok) throw new Error("Sign out failed. Please retry.");
    window.location.reload();
};
export { apiFetch, login, logout, isAuthenticated, fetchVoiceToken };
