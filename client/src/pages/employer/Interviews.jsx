import { useEffect, useState } from "react";
import PageHeader from "../../components/Admin/PageHeader";
import { apiFetch } from "../../api";
import { useAuth } from "../../Context/AuthContext";
import VideoRoom, { joinState, useNow } from "../../components/VideoRoom";

const fmt = (d) =>
  new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

const badge = {
  Scheduled: "bg-blue-50 text-blue-700",
  Completed: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-red-50 text-red-600",
};

function openPicker(e) {
  try {
    e.currentTarget.showPicker();
  } catch {
   
  }
}

export default function EmployerInterviews() {
  const [interviews, setInterviews] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [applicationId, setApplicationId] = useState("");
  const [when, setWhen] = useState("");
  const [duration, setDuration] = useState(30);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const { user } = useAuth();
  const now = useNow();
  const [tab, setTab] = useState("Upcoming");
  const [active, setActive] = useState(null);

  async function load() {
    try {
      setInterviews(await apiFetch("/api/interviews/mine"));
      setApplicants(await apiFetch("/api/applications/employer"));
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  async function schedule(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await apiFetch("/api/interviews", {
        method: "POST",
        body: {
          applicationId,
          scheduledAt: new Date(when).toISOString(),
          durationMin: Number(duration),
          note,
        },
      });
      setMsg("Interview scheduled. The candidate has been notified.");
      setApplicationId("");
      setWhen("");
      setNote("");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function update(id, body) {
    setError("");
    try {
      await apiFetch("/api/interviews/" + id, { method: "PATCH", body });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  function reschedule(iv) {
    const v = window.prompt("New date and time (example: 2026-12-01 15:30)");
    if (!v) return;
    const d = new Date(v.replace(" ", "T"));
    if (isNaN(d)) return setError("Could not understand that date");
    update(iv._id, { scheduledAt: d.toISOString() });
  }

  if (active) {
    return (
      <VideoRoom
        interview={active}
        myName={user?.name}
        otherName={active.seeker?.name || active.seeker?.email}
        onLeave={() => setActive(null)}
      />
    );
  }

  const shown = interviews.filter((iv) => (tab === "Upcoming" ? iv.status === "Scheduled" : iv.status !== "Scheduled"));

  const input =
    "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none";

  return (
    <>
      <PageHeader
        title="Live interviews"
        subtitle="Schedule a video interview. A meeting link is created for you automatically."
      />

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {msg && <p className="mb-3 text-sm text-emerald-600">{msg}</p>}

      <form onSubmit={schedule} className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-medium text-ink">Schedule an interview</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-600">
            Candidate
            <select required value={applicationId} onChange={(e) => setApplicationId(e.target.value)} className={input}>
              <option value="">Choose an applicant…</option>
              {applicants
                .filter((a) => a.job && a.applicant)
                .map((a) => (
                  <option key={a._id} value={a._id}>
                    {(a.applicant.name || a.applicant.email) + " — " + a.job.title}
                  </option>
                ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            Date and time
            <input
              required
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              onClick={openPicker}
              onFocus={openPicker}
              className={input + " cursor-pointer"}
            />
          </label>
          <label className="text-sm text-slate-600">
            Length (minutes)
            <input type="number" min="10" max="240" value={duration} onChange={(e) => setDuration(e.target.value)} className={input} />
          </label>
          <label className="text-sm text-slate-600">
            Note for the candidate (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} className={input} />
          </label>
        </div>
        <button type="submit" className="mt-4 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-accent">
          Schedule interview
        </button>
      </form>

      <div className="mb-3 flex gap-2">
        {["Upcoming", "Past"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={"rounded-lg border px-4 py-1.5 text-sm font-medium " + (tab === t ? "border-accent bg-accent text-white" : "border-slate-200 bg-white text-slate-600")}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="divide-y divide-slate-100">
          {shown.map((iv) => (
            <div key={iv._id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-medium text-ink">
                  {iv.seeker?.name || iv.seeker?.email} <span className="text-slate-400">·</span> {iv.job?.title}
                </p>
                <p className="text-sm text-slate-500">
                  {fmt(iv.scheduledAt)} · {iv.durationMin} min
                </p>
                {iv.status === "Scheduled" && <p className="text-xs font-medium text-accent">{joinState(iv, now).label}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={"rounded-full px-2.5 py-1 text-xs font-medium " + badge[iv.status]}>{iv.status}</span>
                {iv.status === "Scheduled" && (
                  <>
                    <button
                      disabled={!joinState(iv, now).can}
                      onClick={() => setActive(iv)}
                      className={"rounded-md px-3 py-1.5 text-xs font-medium text-white " + (joinState(iv, now).can ? "bg-accent" : "cursor-not-allowed bg-slate-400")}
                    >
                      Join call
                    </button>
                    <button onClick={() => reschedule(iv)} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
                      Reschedule
                    </button>
                    <button onClick={() => update(iv._id, { status: "Completed" })} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
                      Mark done
                    </button>
                    <button onClick={() => update(iv._id, { status: "Cancelled" })} className="rounded-md border border-red-200 px-3 py-1.5 text-xs text-red-600">
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {shown.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-slate-400">{tab === "Upcoming" ? "No upcoming interviews." : "No past interviews."}</p>
          )}
        </div>
      </div>
    </>
  );
}