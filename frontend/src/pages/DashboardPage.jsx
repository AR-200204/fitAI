import {
  ArrowRight,
  Clock,
  Ruler,
  Shirt,
  User,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import FitStatusBadge from "../components/FitStatusBadge.jsx";

export default function DashboardPage({
  profile,
  sessions,
  onNavigate,
  backendOk,
}) {
  const hasMeasurements =
    profile &&
    (profile.chest_cm || profile.waist_cm || profile.hip_cm || profile.height_cm);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome to FitAI
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your body measurements, start a virtual try-on, and review
            recent sessions.
          </p>
        </div>
        <button
          onClick={() => onNavigate("tryon")}
          className="btn-primary self-start sm:self-auto"
        >
          <Shirt className="h-4 w-4" />
          Start New Try-On
        </button>
      </div>

      {/* Status Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">
              Body Profile
            </span>
            <User className="h-4 w-4 text-brand-600" />
          </div>
          <p className="mt-3 text-lg font-bold text-slate-900">
            {hasMeasurements ? "Measurements Saved" : "Not Set Yet"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hasMeasurements
              ? `Height ${profile.height_cm ?? "—"} cm · Chest ${profile.chest_cm ?? "—"} cm · Waist ${profile.waist_cm ?? "—"} cm`
              : "Add your measurements to unlock physical fit predictions."}
          </p>
          <button
            onClick={() => onNavigate("profile")}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            {hasMeasurements ? "Edit Profile" : "Set Up Profile"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">
              Recent Sessions
            </span>
            <Clock className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-3 text-lg font-bold text-slate-900">
            {sessions.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Metadata only — uploaded photos are never persisted.
          </p>
          <button
            onClick={() => onNavigate("results")}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            View Fit Results
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">
              Backend Status
            </span>
            {backendOk ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-amber-600" />
            )}
          </div>
          <p className="mt-3 text-lg font-bold text-slate-900">
            {backendOk ? "Connected" : "Offline"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {backendOk
              ? "Ready to run fit prediction and call FASHN VTON 1.5."
              : "Start the FastAPI backend on port 8000."}
          </p>
          <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Ruler className="h-3.5 w-3.5" />
            SQLite local storage
          </div>
        </div>
      </div>

      {/* Recent Sessions Table */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Try-On Activity
          </h2>
        </div>
        {sessions.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No try-on sessions recorded yet. Start your first session to see
            activity here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Try-On</th>
                  <th className="px-6 py-3">Fit Status</th>
                  <th className="px-6 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3 text-xs text-slate-500">
                      {new Date(s.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-3 capitalize font-medium text-slate-800">
                      {s.category}
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          s.tryon_status === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {s.tryon_status}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      {s.fit_status ? (
                        <FitStatusBadge status={s.fit_status} />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-600 max-w-xs truncate">
                      {s.summary || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
