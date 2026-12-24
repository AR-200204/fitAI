import {
  ArrowRight,
  Camera,
  Lock,
  Ruler,
  Shirt,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

export default function LandingPage({ onNavigate }) {
  return (
    <div className="space-y-20">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-brand-50/40 to-indigo-50/50 px-6 py-16 sm:px-12 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3.5 py-1 text-xs font-semibold text-brand-700 shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Powered by FASHN VTON 1.5 &amp; Measurement-Based Fit Analysis
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            See How It Fits{" "}
            <span className="bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent">
              Before You Buy.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-slate-600 sm:text-lg">
            FitAI separates visual appearance from physical fit. Preview how an
            outfit looks with AI virtual try-on, and check whether the garment
            measurements actually match your body.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              onClick={() => onNavigate("tryon")}
              className="btn-primary w-full px-7 py-3 text-base sm:w-auto"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate("profile")}
              className="btn-secondary w-full px-7 py-3 text-base sm:w-auto"
            >
              Set Up Body Profile
            </button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How FitAI Works
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Three straightforward steps combining two distinct AI &amp; sizing tools.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              icon: Camera,
              title: "Add Your Body Profile",
              desc: "Enter your body measurements and upload a clear front-facing full-body photo.",
            },
            {
              step: "02",
              icon: Shirt,
              title: "Upload a Garment",
              desc: "Choose tops, bottoms, or one-pieces. Add garment measurements for a physical fit estimate.",
            },
            {
              step: "03",
              icon: Ruler,
              title: "Review Two Separate Results",
              desc: "Inspect the AI virtual try-on image separately from the transparent ease-based fit prediction.",
            },
          ].map(({ step, icon: Icon, title, desc }) => (
            <div key={step} className="card-surface p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-slate-400">{step}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="card-surface p-8">
          <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Result A · Visual
          </span>
          <h3 className="mt-4 text-xl font-bold text-slate-900">
            AI Virtual Try-On
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Uses the official open-source FASHN VTON 1.5 Space on Hugging Face
            to render the selected garment on your front-facing photo.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-600" />
              Supports tops, bottoms, and one-pieces
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-600" />
              Download generated try-on images directly
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-600" />
              Honest error reporting if the free GPU Space is busy
            </li>
          </ul>
        </div>

        <div className="card-surface p-8">
          <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Result B · Measurements
          </span>
          <h3 className="mt-4 text-xl font-bold text-slate-900">
            Physical Clothing Fit Prediction
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Never trusts a generated image to judge size. Compares real body and
            garment measurements using garment-specific ease rules.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Estimates Too Tight, Good Fit, or Too Loose
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Accounts for fabric stretch and garment category
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Clearly warns when garment measurements are missing
            </li>
          </ul>
        </div>
      </section>

      {/* Privacy */}
      <section className="card-surface border-emerald-200/70 bg-emerald-50/40 p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Privacy-First by Design
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              Your body photographs are validated locally for type and size,
              passed through short-lived temporary files only when you explicitly
              click <strong>Generate Try-On</strong>, and immediately deleted
              from the backend. FitAI never stores personal photos in the
              database or exposes them publicly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
