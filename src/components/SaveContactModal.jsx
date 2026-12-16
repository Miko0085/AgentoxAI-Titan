import React, { useState } from "react";
import { apiFetch } from "../api";

const SaveContactModal = ({ initialPhone = "", onSave, onClose }) => {
    const [name, setName] = useState("");
    const [phone, setPhone] = useState(initialPhone);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim() || !phone.trim()) {
            setError("Both name and phone are required.");
            return;
        }
        setSaving(true);
        try {
            const res = await apiFetch("/contacts", {
                method: "POST",
                body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Save failed");
            onSave(data);
        } catch (err) {
            setError(err.message);
            setSaving(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal">
                <h3 className="modal__title">Save Contact</h3>
                <form onSubmit={handleSubmit} className="modal__form">
                    <input
                        className="modal__input"
                        type="text"
                        placeholder="Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoFocus
                    />
                    <input
                        className="modal__input"
                        type="tel"
                        placeholder="Phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />
                    {error && <p className="modal__error">{error}</p>}
                    <div className="modal__actions">
                        <button type="button" className="modal__btn modal__btn--cancel" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="modal__btn modal__btn--save" disabled={saving}>
                            {saving ? "Saving…" : "Save"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default SaveContactModal;
