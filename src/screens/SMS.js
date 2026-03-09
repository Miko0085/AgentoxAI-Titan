import React, { useState, useEffect, useCallback } from "react";
import { apiFetch } from "../api";

const formatDateTime = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) +
        " · " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const SMS = () => {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null); // message detail view

    const fetchMessages = useCallback(() => {
        setLoading(true);
        apiFetch("/sms")
            .then((r) => r.json())
            .then((data) => { setMessages(data); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => { fetchMessages(); }, [fetchMessages]);

    // Group messages by sender phone number (thread view)
    const threads = messages.reduce((acc, msg) => {
        const key = msg.from;
        if (!acc[key]) acc[key] = { from: msg.from, messages: [] };
        acc[key].messages.push(msg);
        return acc;
    }, {});
    const threadList = Object.values(threads);

    if (loading) return <div className="screen-empty">Loading messages…</div>;

    // Detail view — show full thread
    if (selected) {
        const thread = threads[selected];
        return (
            <div className="sms-detail screen-enter">
                <button className="sms-back" onClick={() => setSelected(null)}>
                    ← Back
                </button>
                <div className="sms-detail__number">{thread.from}</div>
                <div className="sms-messages">
                    {[...thread.messages].reverse().map((m) => (
                        <div key={m.sid} className="sms-bubble">
                            <p className="sms-bubble__body">{m.body}</p>
                            <p className="sms-bubble__meta">{formatDateTime(m.dateSent || m.dateCreated)}</p>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Thread list view
    if (!threadList.length) {
        return <div className="screen-empty">No SMS messages</div>;
    }

    return (
        <div className="list-screen">
            {threadList.map((t) => {
                const latest = t.messages[0];
                return (
                    <div key={t.from} className="list-row sms-thread-row" onClick={() => setSelected(t.from)}>
                        <div className="contact-avatar">{t.from.slice(-2)}</div>
                        <div className="list-row__info">
                            <span className="list-row__name">{t.from}</span>
                            <span className="list-row__sub sms-preview">
                                {latest.body.length > 45 ? latest.body.slice(0, 45) + "…" : latest.body}
                            </span>
                        </div>
                        <div style={{ flexShrink: 0 }}>
                            <span className="sms-time">
                                {new Date(latest.dateSent || latest.dateCreated).toLocaleDateString([], {
                                    month: "short", day: "numeric"
                                })}
                            </span>
                            {t.messages.length > 1 && (
                                <span className="sms-count">{t.messages.length}</span>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default SMS;
