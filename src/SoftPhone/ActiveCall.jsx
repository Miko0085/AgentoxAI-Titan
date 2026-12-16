import React, { useState, useEffect, useRef } from "react";

const MicIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 14a3 3 0 003-3V5a3 3 0 10-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 0014 0h-2zm-5 9a1 1 0 01-1-1v-1.07A7.007 7.007 0 015 11H5v0h2a5 5 0 0010 0h2A7.007 7.007 0 0113 17.93V19a1 1 0 01-1 1z" />
    </svg>
);

const MicOffIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23A6.94 6.94 0 0019 11zm-4.02.17c0-.06.02-.11.02-.17V5a3 3 0 00-6 0v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11a3 3 0 004.73 2.46L15 14.73A4.93 4.93 0 0112 16a5 5 0 01-5-5H5a7 7 0 006 6.92V21h2v-3.08c.57-.08 1.12-.24 1.64-.46l5.09 5.09L21.14 21 4.27 3z" />
    </svg>
);

const PhoneOffIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28a1 1 0 01-.71-.3L.29 13.08a.956.956 0 010-1.36C3.69 8.55 7.62 7 12 7s8.31 1.55 11.71 4.72c.18.18.29.44.29.71 0 .28-.11.53-.29.71l-2.48 2.48a1 1 0 01-.71.29c-.27 0-.52-.1-.7-.28a11.27 11.27 0 00-2.67-1.85.996.996 0 01-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" />
    </svg>
);

const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
};

const ActiveCall = ({ number, onHangup, onMute, isMuted, showMuteWarning }) => {
    const [seconds, setSeconds] = useState(0);
    const interval = useRef(null);

    useEffect(() => {
        interval.current = setInterval(() => setSeconds((s) => s + 1), 1000);
        return () => clearInterval(interval.current);
    }, []);

    return (
        <div className="active-call screen-enter">
            {showMuteWarning && (
                <div className="mute-warning">⚠️ You are speaking — you're on mute!</div>
            )}

            <div className="active-call__number">{number || "Connected"}</div>
            <div className="active-call__timer">{formatTime(seconds)}</div>

            <div className="active-call__controls">
                <button
                    className={`btn-mute${isMuted ? " btn-mute--active" : ""}`}
                    onClick={onMute}
                    type="button"
                >
                    {isMuted ? <MicOffIcon /> : <MicIcon />}
                    <span className="btn-mute__label">{isMuted ? "Unmute" : "Mute"}</span>
                </button>

                <button className="btn-hangup" onClick={onHangup} type="button">
                    <PhoneOffIcon />
                </button>
            </div>
        </div>
    );
};

export default ActiveCall;
