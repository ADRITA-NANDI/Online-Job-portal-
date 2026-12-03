import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/Admin/PageHeader";
import StatusBadge from "../../components/Admin/StatusBadge";
import Avatar from "../../components/Admin/Avatar";
import { th, td } from "../../components/Admin/styles";
import { useAuth } from "../../Context/AuthContext";
import { apiFetch } from "../../api";

const day = (d) => new Date(d).toLocaleDateString([], { dateStyle: "medium" });

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch("/api/stats/admin"),
      apiFetch("/api/jobs/admin/all"),
      apiFetch("/api/applications"),
    ])
      .then(([s, j, a]) => {
        setStats(s);
        setJobs(j);
        setApplications(a);
      })
      .catch((e) => setError(e.message));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const pending = stats?.pendingCompanies || [];

  const cards = [
    { label: "Total users", value: stats?.users, note: "Registered accounts" },
    { label: "Companies", value: stats?.companies, note: pending.length + " waiting for approval" },
    { label: "Active jobs", value: stats?.activeJobs, note: jobs.length + " jobs in total" },
    { label: "Applications", value: stats?.applications, note: "From all job seekers" },
  ];

  return (
    <>
      <PageHeader
        title={`${greeting}, ${user?.name?.split(" ")[0] || "Admin"}`}
        subtitle="Here's what's happening across JobHub."
      />

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((s) => (
          <div
            key={s.label}
            className="cursor-default rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
          >
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-2 font-display text-3xl font-semibold text-ink">{s.value ?? "…"}</p>
            <p className="mt-2 text-xs font-medium text-accent">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Recent jobs */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-ink">Recent job postings</h2>
            <Link to="/admin/jobs" className="text-sm font-medium text-accent hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-slate-400">
                  <th className={th}>Role</th>
                  <th className={th}>Location</th>
                  <th className={th}>Applicants</th>
                  <th className={th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 5).map((j) => (
                  <tr key={j._id} className="border-t border-slate-100 transition-colors hover:bg-mist">
                    <td className={td}>
                      <p className="font-medium text-ink">{j.title}</p>
                      <p className="text-xs text-slate-400">{j.companyName} · {day(j.createdAt)}</p>
                    </td>
                    <td className={td + " text-slate-600"}>{j.location}</td>
                    <td className={td + " text-slate-600"}>{j.applicants}</td>
                    <td className={td}><StatusBadge status={j.status} /></td>
                  </tr>
                ))}
                {jobs.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-5 py-8 text-center text-sm text-slate-400">No jobs posted yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-6">
          {/* Pending approvals */}
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-ink">Pending approvals</h2>
              <Link to="/admin/companies" className="text-sm font-medium text-accent hover:underline">
                Review
              </Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {pending.length === 0 && (
                <li className="px-5 py-6 text-sm text-slate-400">All caught up.</li>
              )}
              {pending.map((c) => (
                <li key={c._id} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-mist">
                  <Avatar name={c.name} square />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{c.name}</p>
                    <p className="text-xs text-slate-400">{[c.industry, c.location].filter(Boolean).join(" · ") || "No details yet"}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Recent applications */}
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-ink">Recent applications</h2>
              <Link to="/admin/applications" className="text-sm font-medium text-accent hover:underline">
                View all
              </Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {applications.slice(0, 4).map((a) => (
                <li key={a._id} className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-mist">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{a.applicant?.name || a.applicant?.email || "Unknown"}</p>
                    <p className="truncate text-xs text-slate-400">{a.job?.title}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
              {applications.length === 0 && (
                <li className="px-5 py-6 text-sm text-slate-400">No applications yet.</li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}