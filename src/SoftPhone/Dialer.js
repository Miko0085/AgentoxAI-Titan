import React, { useEffect, useRef } from "react";

const KEYS = [
    { digit: "1", letters: "" },
    { digit: "2", letters: "ABC" },
    { digit: "3", letters: "DEF" },
    { digit: "4", letters: "GHI" },
    { digit: "5", letters: "JKL" },
    { digit: "6", letters: "MNO" },
    { digit: "7", letters: "PQRS" },
    { digit: "8", letters: "TUV" },
    { digit: "9", letters: "WXYZ" },
    { digit: "*", letters: "" },
    { digit: "0", letters: "+" },
    { digit: "#", letters: "" },
];

// Keys accepted from physical keyboard
const KEYBOARD_MAP = {
    "0": "0", "1": "1", "2": "2", "3": "3", "4": "4",
    "5": "5", "6": "6", "7": "7", "8": "8", "9": "9",
    "*": "*", "#": "#", "+": "+",
};

const BackspaceIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
        <path d="M7.4 4.8A2 2 0 019 4h11a2 2 0 012 2v12a2 2 0 01-2 2H9a2 2 0 01-1.6-.8l-5.1-6.4a1 1 0 010-1.2L7.4 4.8z" />
    </svg>
);

const PhoneIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.2 2.2z" />
    </svg>
);

const Dialer = ({ number, onNumberChange, onCall, disabled, connecting }) => {
    // Long-press for "+" on the 0 key
    const longPressTimer = useRef(null);
    const longPressTriggered = useRef(false);

    const handleKeyDown = (digit) => {
        longPressTriggered.current = false;
        if (digit === "0") {
            longPressTimer.current = setTimeout(() => {
                longPressTriggered.current = true;
                onNumberChange(number + "+");
            }, 500);
        }
    };

    const handleKeyUp = (digit) => {
        clearTimeout(longPressTimer.current);
        if (!longPressTriggered.current) {
            onNumberChange(number + digit);
        }
    };

    const handleBackspace = () => {
        onNumberChange(number.slice(0, -1));
    };

    // Keyboard support
    useEffect(() => {
        if (disabled || connecting) return;

        const onKeyDown = (e) => {
            // Prevent if user is typing in an input field elsewhere
            if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

            if (e.key === "Backspace") {
                e.preventDefault();
                onNumberChange((prev) => prev.slice(0, -1));
                return;
            }

            if (e.key === "Enter") {
                e.preventDefault();
                if (number && !disabled && !connecting) onCall();
                return;
            }

            if (e.key === "Escape") {
                e.preventDefault();
                onNumberChange("");
                return;
            }

            const mapped = KEYBOARD_MAP[e.key];
            if (mapped !== undefined) {
                e.preventDefault();
                onNumberChange((prev) => prev + mapped);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [disabled, connecting, number, onCall, onNumberChange]);

    const cls = `dialer${disabled ? " dialer--disabled" : ""}${connecting ? " dialer--connecting" : ""}`;

    return (
        <div className={cls}>
            <div className="number-display">
                {number ? (
                    <span className="number-display__text">{number}</span>
                ) : (
                    <span className="number-display__text number-display__placeholder">Enter number</span>
                )}
            </div>

            <div className="keypad">
                {KEYS.map((k) => (
                    <button
                        key={k.digit}
                        className="key"
                        onMouseDown={() => handleKeyDown(k.digit)}
                        onMouseUp={() => handleKeyUp(k.digit)}
                        onMouseLeave={() => clearTimeout(longPressTimer.current)}
                        onTouchStart={(e) => { e.preventDefault(); handleKeyDown(k.digit); }}
                        onTouchEnd={(e) => { e.preventDefault(); handleKeyUp(k.digit); }}
                        onTouchCancel={() => clearTimeout(longPressTimer.current)}
                        type="button"
                    >
                        <span className="key__number">{k.digit}</span>
                        {k.letters && <span className="key__letters">{k.letters}</span>}
                    </button>
                ))}
            </div>

            <div className="dialer-bottom">
                <div>
                    {number && (
                        <button className="btn-backspace" onClick={handleBackspace} type="button">
                            <BackspaceIcon />
                        </button>
                    )}
                </div>
                <button
                    className="btn-call"
                    onClick={onCall}
                    disabled={disabled || connecting || !number}
                    type="button"
                >
                    {connecting ? (
                        <span className="btn-call__label">Connecting…</span>
                    ) : (
                        <PhoneIcon />
                    )}
                </button>
                <div />
            </div>

            {!disabled && !connecting && (
                <p style={{
                    textAlign: "center",
                    fontSize: "11px",
                    color: "rgba(255,255,255,0.2)",
                    margin: "4px 0 0",
                    letterSpacing: "0.3px",
                }}>
                    Type on keyboard · Enter to call · Esc to clear · Hold 0 for +
                </p>
            )}
        </div>
    );
};

export default Dialer;
