import React from "react";
import "./SoftPhone.css";
import Dialer from "./Dialer";
import IncomingCall from "./IncomingCall";
import ActiveCall from "./ActiveCall";

const STATUS_MAP = {
    connecting: { label: "Connecting", cls: "status-pill--connecting", pulse: true },
    ready: { label: "Ready", cls: "status-pill--ready" },
    incoming: { label: "Incoming", cls: "status-pill--incoming" },
    on_call: { label: "On Call", cls: "status-pill--on_call" },
    offline: { label: "Offline", cls: "status-pill--offline" },
};

const SoftPhone = (props) => {
    const { state } = props;
    const status = STATUS_MAP[state] || STATUS_MAP.offline;

    return (
        <div className="softphone">
            <div className={`status-pill ${status.cls}`}>
                <span className={`status-dot${status.pulse ? " status-dot--pulse" : ""}`} />
                {status.label}
            </div>

            {(state === "ready" || state === "connecting" || state === "offline") && (
                <Dialer
                    number={props.number}
                    onNumberChange={props.onNumberChange}
                    onCall={props.onCall}
                    disabled={state === "offline"}
                    connecting={state === "connecting"}
                />
            )}

            {state === "incoming" && (
                <IncomingCall
                    incomingFrom={props.incomingFrom}
                    onAccept={props.onAccept}
                    onReject={props.onReject}
                />
            )}

            {state === "on_call" && (
                <ActiveCall
                    number={props.number}
                    onHangup={props.onHangup}
                    onMute={props.onMute}
                    isMuted={props.isMuted}
                    showMuteWarning={props.showMuteWarning}
                />
            )}
        </div>
    );
};

export default SoftPhone;
