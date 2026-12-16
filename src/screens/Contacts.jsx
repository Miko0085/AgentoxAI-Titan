import React, { useState, useEffect, useCallback } from "react";
import SaveContactModal from "../components/SaveContactModal";
import { apiFetch } from "../api";

const Contacts = ({ onCallNumber }) => {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);

    const fetchContacts = useCallback(() => {
        setLoading(true);
        apiFetch("/contacts")
            .then((r) => r.json())
            .then((data) => { setContacts(data); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => { fetchContacts(); }, [fetchContacts]);

    const handleDelete = async (id) => {
        await apiFetch(`/contacts/${id}`, { method: "DELETE" });
        setContacts((prev) => prev.filter((c) => c.id !== id));
    };

    const filtered = contacts.filter(
        (c) =>
            c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.phone.includes(search)
    );

    return (
        <div className="list-screen">
            <div className="search-bar-wrap">
                <input
                    className="search-bar"
                    type="text"
                    placeholder="🔍  Search contacts…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {loading ? (
                <div className="screen-empty">Loading…</div>
            ) : filtered.length === 0 ? (
                <div className="screen-empty">
                    {search ? "No results" : "No contacts yet"}
                </div>
            ) : (
                filtered.map((c) => (
                    <div key={c.id} className="list-row">
                        <div className="contact-avatar">
                            {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="list-row__info">
                            <span className="list-row__name">{c.name}</span>
                            <span className="list-row__sub">{c.phone}</span>
                        </div>
                        <div className="list-row__actions">
                            <button
                                className="action-btn action-btn--call"
                                title="Call"
                                onClick={() => onCallNumber(c.phone)}
                            >
                                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                                    <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.2 2.2z" />
                                </svg>
                            </button>
                            <button
                                className="action-btn action-btn--delete"
                                title="Delete"
                                onClick={() => handleDelete(c.id)}
                            >
                                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                                    <path d="M6 19a2 2 0 002 2h8a2 2 0 002-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                                </svg>
                            </button>
                        </div>
                    </div>
                ))
            )}

            <button
                className="fab"
                title="Add contact"
                onClick={() => setShowModal(true)}
            >
                +
            </button>

            {showModal && (
                <SaveContactModal
                    onSave={() => { setShowModal(false); fetchContacts(); }}
                    onClose={() => setShowModal(false)}
                />
            )}
        </div>
    );
};

export default Contacts;
