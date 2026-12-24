import { AlertTriangle, Download, ImageOff, Ruler, Shirt } from "lucide-react";
import FitStatusBadge from "../components/FitStatusBadge.jsx";

export default function ResultsPage({ tryOnResult, fitResult, onNavigate }) {
  const handleDownload = () => {
    if (!tryOnResult?.image_data_url) return;
    const link = document.createElement("a");
    link.href = tryOnResult.image_data_url;
    const ext = tryOnResult.mime_type === "image/jpeg" ? "jpg" : "png";
    link.download = `fitai-tryon-${tryOnResult.category}.${ext}`;
    link.click();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Fit Results
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Two independent evaluations. Visual try-on does not measure physical
            garment fit.
          </p>
        </div>
        <button
          onClick={() => onNavigate("tryon")}
          className="btn-primary self-start sm:self-auto"
        >
          <Shirt className="h-4 w-4" />
          New Try-On
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* SECTION A: Virtual Try-On */}
        <section className="card-surface p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                Section A
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Virtual Try-On Image
              </h2>
            </div>
            {tryOnResult?.category && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                {tryOnResult.category}
              </span>
            )}
          </div>

          {tryOnResult?.image_data_url ? (
            <>
              <div className="flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 min-h-[340px]">
                <img
                  src={tryOnResult.image_data_url}
                  alt="AI virtual try-on result"
                  className="max-h-[480px] w-auto object-contain"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">
                  Source: {tryOnResult.space_id}
                </span>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="btn-secondary"
                >
                  <Download className="h-4 w-4" />
                  Download Result
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
              <ImageOff className="h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                No generated try-on image yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Upload a front-facing person photo and garment image in the
                Virtual Try-On Studio to generate an image.
              </p>
            </div>
          )}
        </section>

        {/* SECTION B: Physical Fit Prediction */}
        <section className="card-surface p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                Section B
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Physical Fit Prediction
              </h2>
            </div>
            {fitResult && <FitStatusBadge status={fitResult.fit_status} size="lg" />}
          </div>

          {fitResult ? (
            <div className="space-y-5">
              {fitResult.recommended_size && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-emerald-900">
                    Recommended Size
                  </span>
                  <span className="text-xl font-extrabold text-emerald-700">
                    {fitResult.recommended_size}
                  </span>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 leading-relaxed">
                {fitResult.explanation}
              </div>

              {fitResult.measurement_differences?.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Area</th>
                        <th className="px-4 py-2.5">Body</th>
                        <th className="px-4 py-2.5">Garment</th>
                        <th className="px-4 py-2.5">Ease Diff</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {fitResult.measurement_differences.map((row) => (
                        <tr key={row.area}>
                          <td className="px-4 py-2.5 font-semibold capitalize text-slate-800">
                            {row.area}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {row.body_cm} cm
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {row.garment_cm} cm
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-800">
                            {row.difference_cm > 0
                              ? `+${row.difference_cm}`
                              : row.difference_cm}{" "}
                            cm
                          </td>
                          <td className="px-4 py-2.5">
                            <FitStatusBadge status={row.area_status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {fitResult.missing_measurements?.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <p className="font-semibold">Missing Measurements</p>
                    <p className="mt-1">
                      {fitResult.missing_measurements.join(", ")}
                    </p>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-400">
                Engine: {fitResult.engine} · Labelled strictly as an estimate.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
              <Ruler className="h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                No fit prediction run yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Enter your body measurements and actual garment measurements to
                estimate physical fit.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
