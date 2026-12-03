import { useEffect, useState } from "react";
import { Video, Calendar, Clock, CalendarX } from "lucide-react";
import { apiFetch } from "../../api";
import { useAuth } from "../../Context/AuthContext";
import VideoRoom, { joinState, useNow } from "../../components/VideoRoom";

const fmt = (d) => new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

const STATUS = {
  Scheduled: { background: "#DBEAFE", color: "#2563EB" },
  Completed: { background: "#D1FAE5", color: "#047857" },
  Cancelled: { background: "#FEE2E2", color: "#B91C1C" },
};

const TABS = ["Upcoming", "Past"];

export default function Interviews() {
  const { user } = useAuth();
  const now = useNow();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("Upcoming");
  const [active, setActive] = useState(null); // interview we are calling in

  async function load() {
    try {
      setItems(await apiFetch("/api/interviews/mine"));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // pick up reschedules and cancellations
    return () => clearInterval(t);
  }, []);

  async function cantAttend(iv) {
    const why = window.prompt("Why can't you attend? (optional)");
    if (why === null) return;
    setError("");
    try {
      await apiFetch(`/api/interviews/${iv._id}/request-change`, { method: "POST", body: { text: why } });
      setMsg("The employer has been told. They will send a new time.");
    } catch (e) {
      setError(e.message);
    }
  }

  if (active) {
    return (
      <VideoRoom
        interview={active}
        myName={user?.name}
        otherName={active.employer?.name || active.job?.companyName}
        onLeave={() => setActive(null)}
      />
    );
  }

  const upcoming = (iv) => iv.status === "Scheduled";
  const shown = items.filter((iv) => (tab === "Upcoming" ? upcoming(iv) : !upcoming(iv)));

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <h1 style={{ color: "#111827", marginBottom: "0.3rem", fontSize: "1.7rem" }}>Live Interviews</h1>
      <p style={{ color: "#6B7280", marginBottom: "1.2rem" }}>
        Video interviews scheduled by employers. The Join button opens 10 minutes before the start.
      </p>
      {error && <p style={{ color: "#DC2626", marginBottom: "1rem" }}>{error}</p>}
      {msg && <p style={{ color: "#047857", marginBottom: "1rem" }}>{msg}</p>}

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.2rem" }}>
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: "0.45rem 1rem", borderRadius: "10px", border: "1px solid #D1D5DB", background: tab === t ? "#2563EB" : "#fff", color: tab === t ? "#fff" : "#374151", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>
            {t}
          </button>
        ))}
      </div>

      {loaded && shown.length === 0 && !error && (
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: "14px", padding: "3rem 2rem", textAlign: "center", color: "#6B7280" }}>
          {tab === "Upcoming" ? "No upcoming interviews. When an employer schedules one, it will appear here." : "No past interviews yet."}
        </div>
      )}

      <div style={{ display: "grid", gap: "1rem" }}>
        {shown.map((iv) => {
          const js = joinState(iv, now);
          return (
            <div key={iv._id} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: "14px", padding: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: 600, color: "#111827" }}>{iv.job?.title}</div>
                <div style={{ color: "#6B7280", fontSize: "0.85rem", marginBottom: "0.4rem" }}>
                  {iv.employer?.name || iv.job?.companyName || "Employer"}
                </div>
                <div style={{ display: "flex", gap: "1rem", color: "#374151", fontSize: "0.85rem", flexWrap: "wrap" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}><Calendar size={14} /> {fmt(iv.scheduledAt)}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}><Clock size={14} /> {iv.durationMin} min</span>
                </div>
                {iv.note && <div style={{ marginTop: "0.5rem", color: "#6B7280", fontSize: "0.85rem" }}>Note: {iv.note}</div>}
                {iv.status === "Scheduled" && <div style={{ marginTop: "0.4rem", color: "#2563EB", fontSize: "0.8rem", fontWeight: 600 }}>{js.label}</div>}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                <span style={{ ...STATUS[iv.status], padding: "0.25rem 0.7rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }}>{iv.status}</span>
                {iv.status === "Scheduled" && (
                  <>
                    <button onClick={() => cantAttend(iv)} style={{ border: "1px solid #D1D5DB", background: "#fff", color: "#374151", padding: "0.5rem 0.8rem", borderRadius: "10px", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <CalendarX size={14} /> Can't attend
                    </button>
                    <button
                      disabled={!js.can}
                      onClick={() => setActive(iv)}
                      style={{ background: js.can ? "#2563EB" : "#9CA3AF", color: "#fff", border: "none", padding: "0.55rem 1rem", borderRadius: "10px", fontSize: "0.85rem", fontWeight: 600, cursor: js.can ? "pointer" : "not-allowed", display: "flex", alignItems: "center", gap: "0.4rem" }}
                    >
                      <Video size={15} /> Join call
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
