import { ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-semibold text-slate-800">FitAI</p>
          <p className="text-xs text-slate-500">
            Virtual try-on powered by the official open-source FASHN VTON 1.5
            Hugging Face Space. Physical fit prediction is a separate
            measurement-based estimate.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>Photos are never permanently stored by FitAI.</span>
        </div>
      </div>
    </footer>
  );
}
