import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, Video } from "lucide-react";

// Video server. Change it with VITE_JITSI_DOMAIN in client/.env if it ever stops working.
export const JITSI_DOMAIN = import.meta.env.VITE_JITSI_DOMAIN || "meet.ffmuc.net";

export const roomOf = (iv) => iv.meetingUrl.split("/").filter(Boolean).pop();
export const callUrl = (iv, name) =>
  `https://${JITSI_DOMAIN}/${roomOf(iv)}#userInfo.displayName=${encodeURIComponent(JSON.stringify(name || "Guest"))}`;

// You can join from 10 minutes before the start until 30 minutes after the end.
export function joinState(iv, now = Date.now()) {
  const start = new Date(iv.scheduledAt).getTime();
  const end = start + (iv.durationMin || 30) * 60000;
  if (iv.status !== "Scheduled") return { can: false, label: iv.status };
  if (now < start - 10 * 60000) return { can: false, label: "Opens 10 min before: " + untilText(start - now) };
  if (now > end + 30 * 60000) return { can: false, label: "Time is over" };
  return { can: true, label: now < start ? "Starts in " + untilText(start - now) : "In progress" };
}

function untilText(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${Math.floor(m / 1440)} day(s)`;
}

// Re-renders every 20 seconds so countdowns stay fresh
export function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(t);
  }, []);
  return now;
}

// The call screen, shown inside the app
export default function VideoRoom({ interview, myName, otherName, onLeave }) {
  const url = callUrl(interview, myName);
  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "0.9rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, color: "#111827", fontSize: "1.15rem" }}>
            <Video size={18} /> Interview: {interview.job?.title}
          </div>
          <div style={{ color: "#6B7280", fontSize: "0.85rem" }}>
            With {otherName || "the other person"} · {new Date(interview.scheduledAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} · {interview.durationMin} min
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <a href={url} target="_blank" rel="noreferrer" style={{ border: "1px solid #D1D5DB", background: "#fff", color: "#374151", padding: "0.5rem 0.9rem", borderRadius: "10px", fontSize: "0.82rem", fontWeight: 600, textDecoration: "none", display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <ExternalLink size={14} /> Open in new tab
          </a>
          <button onClick={onLeave} style={{ border: "none", background: "#111827", color: "#fff", padding: "0.5rem 0.9rem", borderRadius: "10px", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <ArrowLeft size={14} /> Leave call
          </button>
        </div>
      </div>
      <iframe
        title="Video interview"
        src={url}
        allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
        style={{ width: "100%", height: "calc(100vh - 230px)", minHeight: "480px", border: "1px solid #E5E7EB", borderRadius: "14px", background: "#111827" }}
      />
      <p style={{ color: "#6B7280", fontSize: "0.8rem", marginTop: "0.6rem" }}>
        Allow camera and microphone when the browser asks. If the video does not load, click "Open in new tab".
      </p>
    </div>
  );
}
