import { AlertTriangle, CheckCircle2, Info, HelpCircle } from "lucide-react";

const STATUS_MAP = {
  too_tight: {
    label: "Too Tight",
    bg: "bg-rose-50 border-rose-200 text-rose-700",
    Icon: AlertTriangle,
  },
  good_fit: {
    label: "Good Fit",
    bg: "bg-emerald-50 border-emerald-200 text-emerald-700",
    Icon: CheckCircle2,
  },
  too_loose: {
    label: "Too Loose",
    bg: "bg-amber-50 border-amber-200 text-amber-800",
    Icon: Info,
  },
  unavailable: {
    label: "Unavailable",
    bg: "bg-slate-100 border-slate-200 text-slate-700",
    Icon: HelpCircle,
  },
};

export default function FitStatusBadge({ status, size = "md" }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.unavailable;
  const Icon = cfg.Icon;
  const padding = size === "lg" ? "px-4 py-2 text-sm" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${padding} ${cfg.bg}`}
    >
      <Icon className={size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5"} />
      {cfg.label}
    </span>
  );
}
