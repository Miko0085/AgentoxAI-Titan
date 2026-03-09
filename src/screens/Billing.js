import React, { useState, useEffect } from "react";
import { apiFetch } from "../api";

const Billing = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        apiFetch("/billing")
            .then((r) => r.json())
            .then((d) => { setData(d); setLoading(false); })
            .catch((e) => { setError(e.message); setLoading(false); });
    }, []);

    const formatDate = (iso) =>
        iso ? new Date(iso).toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" }) : "—";

    if (loading) return <div className="screen-empty">Loading billing info…</div>;
    if (error) return <div className="screen-empty" style={{ color: "var(--sp-red)" }}>Error: {error}</div>;

    const balanceNum = parseFloat(data.balance);
    const isLow = !isNaN(balanceNum) && balanceNum < 5;
    const balanceDisplay = !isNaN(balanceNum)
        ? `${data.currency} ${balanceNum.toFixed(2)}`
        : "Unavailable";

    return (
        <div className="billing-screen">
            {/* Balance card */}
            <div className="billing-card">
                <p className="billing-card__label">Account Balance</p>
                <p className={`billing-card__amount${isLow ? " billing-card__amount--low" : ""}`}>
                    {balanceDisplay}
                </p>
                {isLow && (
                    <p className="billing-card__warning">⚠️ Low balance — top up soon</p>
                )}
            </div>

            {/* Account details */}
            <div className="billing-details">
                <div className="billing-row">
                    <span className="billing-row__label">Account Name</span>
                    <span className="billing-row__value">{data.accountName}</span>
                </div>
                <div className="billing-row">
                    <span className="billing-row__label">Account Type</span>
                    <span className="billing-row__value" style={{ textTransform: "capitalize" }}>{data.type}</span>
                </div>
                <div className="billing-row">
                    <span className="billing-row__label">Status</span>
                    <span className={`billing-row__value billing-status billing-status--${data.status}`}>
                        {data.status}
                    </span>
                </div>
                <div className="billing-row">
                    <span className="billing-row__label">Member Since</span>
                    <span className="billing-row__value">{formatDate(data.dateCreated)}</span>
                </div>
            </div>

            <a
                href="https://console.twilio.com/us1/billing/manage-billing/billing-overview"
                target="_blank"
                rel="noreferrer"
                className="billing-link"
            >
                Manage Billing on Twilio Console ↗
            </a>
        </div>
    );
};

export default Billing;
