import React, { useState, useEffect, useCallback } from "react";
import SaveContactModal from "../components/SaveContactModal";
import { apiFetch } from "../api";

const DirectionIcon = ({ direction, status }) => {
    if (direction === "outgoing") {
        return <span className="call-icon call-icon--out" title="Outgoing">↗</span>;
    }
    if (status === "missed") {
        return <span className="call-icon call-icon--missed" title="Missed">↙</span>;
    }
    return <span className="call-icon call-icon--in" title="Incoming">↙</span>;
};

const formatDate = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    return d.toLocaleDateString([], { month: "short", day: "numeric" }) +
        " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatDuration = (secs) => {
    if (!secs) return "";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
};

const RecentCalls = ({ onCallNumber, contacts }) => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saveModal, setSaveModal] = useState(null);

    const fetchLogs = useCallback(() => {
        setLoading(true);
        apiFetch("/call-logs")
            .then((r) => r.json())
            .then((data) => { setLogs(data); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => { fetchLogs(); }, [fetchLogs]);

    const isContactSaved = (phone) =>
        contacts.some((c) => c.phone === phone);

    const getDisplayName = (log) =>
        log.resolved_name || log.contact_name || log.phone;

    if (loading) {
        return <div className="screen-empty">Loading…</div>;
    }

    if (!logs.length) {
        return <div className="screen-empty">No recent calls</div>;
    }

    return (
        <div className="list-screen">
            {logs.map((log) => (
                <div key={log.id} className="list-row">
                    <DirectionIcon direction={log.direction} status={log.status} />
                    <div className="list-row__info">
                        <span className="list-row__name">{getDisplayName(log)}</span>
                        <span className="list-row__sub">
                            {formatDate(log.started_at)}
                            {log.duration_seconds > 0 && ` · ${formatDuration(log.duration_seconds)}`}
                            {" · "}<span className={`badge badge--${log.status}`}>{log.status}</span>
                        </span>
                    </div>
                    <div className="list-row__actions">
                        {!isContactSaved(log.phone) && (
                            <button
                                className="action-btn action-btn--save"
                                title="Save contact"
                                onClick={() => setSaveModal({ phone: log.phone })}
                            >
                                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                                    <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                                    <path d="M19 7v2h-2V7h-2V5h2V3h2v2h2v2h-2z" />
                                </svg>
                            </button>
                        )}
                        <button
                            className="action-btn action-btn--call"
                            title="Redial"
                            onClick={() => onCallNumber(log.phone)}
                        >
                            <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                                <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.2 2.2z" />
                            </svg>
                        </button>
                    </div>
                </div>
            ))}

            {saveModal && (
                <SaveContactModal
                    initialPhone={saveModal.phone}
                    onSave={() => { setSaveModal(null); fetchLogs(); }}
                    onClose={() => setSaveModal(null)}
                />
            )}
        </div>
    );
};

export default RecentCalls;
