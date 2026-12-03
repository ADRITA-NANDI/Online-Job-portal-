import { useEffect, useState } from "react";
import { Video, Calendar, Clock } from "lucide-react";
import { apiFetch } from "../../api";

const fmt = (d) => new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

const STATUS = {
  Scheduled: { background: "#DBEAFE", color: "#2563EB" },
  Completed: { background: "#D1FAE5", color: "#047857" },
  Cancelled: { background: "#FEE2E2", color: "#B91C1C" },
};

export default function Interviews() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    apiFetch("/api/interviews/mine")
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoaded(true));
  }, []);

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <h1 style={{ color: "#111827", marginBottom: "0.3rem", fontSize: "1.7rem" }}>Live Interviews</h1>
      <p style={{ color: "#6B7280", marginBottom: "1.5rem" }}>
        Video interviews scheduled by employers. Click Join at the interview time.
      </p>
      {error && <p style={{ color: "#DC2626", marginBottom: "1rem" }}>{error}</p>}

      {loaded && items.length === 0 && !error && (
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: "14px", padding: "3rem 2rem", textAlign: "center", color: "#6B7280" }}>
          No interviews yet. When an employer schedules one, it will appear here.
        </div>
      )}

      <div style={{ display: "grid", gap: "1rem" }}>
        {items.map((iv) => (
          <div
            key={iv._id}
            style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: "14px", padding: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}
          >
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
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ ...STATUS[iv.status], padding: "0.25rem 0.7rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }}>
                {iv.status}
              </span>
              {iv.status === "Scheduled" && (
                <a
                  href={iv.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ background: "#2563EB", color: "#fff", padding: "0.55rem 1rem", borderRadius: "10px", fontSize: "0.85rem", fontWeight: 600, textDecoration: "none", display: "flex", alignItems: "center", gap: "0.4rem" }}
                >
                  <Video size={15} /> Join call
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
