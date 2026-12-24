import { Sparkles, Menu, X } from "lucide-react";
import { useState } from "react";

const NAV_ITEMS = [
  { id: "landing", label: "Home" },
  { id: "dashboard", label: "Dashboard" },
  { id: "profile", label: "Body Profile" },
  { id: "tryon", label: "Virtual Try-On" },
  { id: "results", label: "Fit Results" },
];

export default function Navbar({ activePage, onNavigate, backendOk }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          onClick={() => handleNav("landing")}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-slate-900 leading-none">
              FitAI
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-500 mt-0.5">
              Try-On & Fit
            </span>
          </div>
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                activePage === item.id
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <span
            title={backendOk ? "FastAPI backend connected" : "Backend offline"}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              backendOk
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                backendOk ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {backendOk ? "API Ready" : "API Offline"}
          </span>
          <button
            onClick={() => handleNav("tryon")}
            className="btn-primary px-4 py-2 text-xs"
          >
            New Try-On
          </button>
        </div>

        <button
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                  activePage === item.id
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
