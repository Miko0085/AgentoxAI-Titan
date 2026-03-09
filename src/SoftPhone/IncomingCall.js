import React from "react";

const PhoneIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.2 2.2z" />
    </svg>
);

const PhoneOffIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.59 10.52c1.05.51 2.04 1.15 2.96 1.88a1 1 0 010 1.5l-1.8 1.8a1 1 0 01-1.25.13 9.55 9.55 0 00-2.82-1.14 1 1 0 01-.73-.95v-2.5a1 1 0 01.68-.95 13.5 13.5 0 012.96.23zM3.41 2.86L2 4.27l3.18 3.18A15.91 15.91 0 003.3 11.9a1 1 0 000 1.5l1.8 1.8a1 1 0 001.25.13 9.6 9.6 0 012.82-1.14 1 1 0 00.73-.95v-2.5c0-.08 0-.15-.02-.22l3.3 3.3a9.55 9.55 0 00-1.14 2.82 1 1 0 00.13 1.25l1.8 1.8a1 1 0 001.5 0 15.9 15.9 0 013.6-2.08L21.73 20l1.41-1.41L3.41 2.86z" />
    </svg>
);

const getInitials = (from) => {
    if (!from) return "?";
    if (from.startsWith("+")) return "📞";
    return from.slice(0, 2).toUpperCase();
};

const IncomingCall = ({ incomingFrom, onAccept, onReject }) => {
    return (
        <div className="incoming-call screen-enter">
            <div className="incoming-avatar-wrap">
                <div className="pulse-ring" />
                <div className="pulse-ring" />
                <div className="pulse-ring" />
                <div className="incoming-avatar">
                    <span className="incoming-avatar__initials">{getInitials(incomingFrom)}</span>
                </div>
            </div>

            <div className="incoming-call__number">{incomingFrom || "Unknown"}</div>
            <div className="incoming-call__label">Incoming Call</div>

            <div className="incoming-actions">
                <div className="incoming-action">
                    <button className="btn-reject" onClick={onReject} type="button">
                        <PhoneOffIcon />
                    </button>
                    <span className="incoming-action__label">Decline</span>
                </div>
                <div className="incoming-action">
                    <button className="btn-accept" onClick={onAccept} type="button">
                        <PhoneIcon />
                    </button>
                    <span className="incoming-action__label">Accept</span>
                </div>
            </div>
        </div>
    );
};

export default IncomingCall;
