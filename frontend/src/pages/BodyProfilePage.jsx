import { useEffect, useState } from "react";
import { CheckCircle2, Info, Save, ShieldCheck } from "lucide-react";
import ImageUploadCard from "../components/ImageUploadCard.jsx";
import { cmToIn, inToCm, saveProfile } from "../services/api.js";

function toDisplay(cmVal, unit) {
  if (cmVal === null || cmVal === undefined || cmVal === "") return "";
  return unit === "in" ? cmToIn(cmVal) : String(cmVal);
}

function toCm(val, unit) {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  if (Number.isNaN(num)) return null;
  return unit === "in" ? inToCm(num) : num;
}

export default function BodyProfilePage({
  profile,
  onProfileSaved,
  photos,
  onPhotoChange,
}) {
  const [unit, setUnit] = useState(profile?.preferred_unit || "cm");
  const [heightCm, setHeightCm] = useState(
    profile?.height_cm != null ? String(profile.height_cm) : ""
  );
  const [weightKg, setWeightKg] = useState(
    profile?.weight_kg != null ? String(profile.weight_kg) : ""
  );
  const [chest, setChest] = useState(toDisplay(profile?.chest_cm, unit));
  const [waist, setWaist] = useState(toDisplay(profile?.waist_cm, unit));
  const [hip, setHip] = useState(toDisplay(profile?.hip_cm, unit));
  const [shoulder, setShoulder] = useState(toDisplay(profile?.shoulder_cm, unit));

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!profile) return;
    const u = profile.preferred_unit || "cm";
    setUnit(u);
    setHeightCm(profile.height_cm != null ? String(profile.height_cm) : "");
    setWeightKg(profile.weight_kg != null ? String(profile.weight_kg) : "");
    setChest(toDisplay(profile.chest_cm, u));
    setWaist(toDisplay(profile.waist_cm, u));
    setHip(toDisplay(profile.hip_cm, u));
    setShoulder(toDisplay(profile.shoulder_cm, u));
  }, [profile]);

  const handleUnitToggle = (nextUnit) => {
    if (nextUnit === unit) return;
    const convert = (val) => {
      if (val === "") return "";
      const cm = toCm(val, unit);
      return toDisplay(cm, nextUnit);
    };
    setChest(convert(chest));
    setWaist(convert(waist));
    setHip(convert(hip));
    setShoulder(convert(shoulder));
    setUnit(nextUnit);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    try {
      const payload = {
        height_cm: heightCm ? Number(heightCm) : null,
        weight_kg: weightKg ? Number(weightKg) : null,
        chest_cm: toCm(chest, unit),
        waist_cm: toCm(waist, unit),
        hip_cm: toCm(hip, unit),
        shoulder_cm: toCm(shoulder, unit),
        preferred_unit: unit,
        has_front_photo: Boolean(photos.front?.file),
        has_side_photo: Boolean(photos.side?.file),
        has_back_photo: Boolean(photos.back?.file),
      };
      const saved = await saveProfile(payload);
      onProfileSaved(saved);
      setStatusMsg("Body profile measurements saved locally.");
    } catch (err) {
      setErrorMsg(err.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Body Profile
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Used for measurement-based physical fit prediction and pre-filling
            your try-on photo.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 self-start">
          {["cm", "in"].map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => handleUnitToggle(u)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                unit === u
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {u.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Measurements */}
      <div className="card-surface p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900">
          Body Measurements
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Height (cm)
            </label>
            <input
              type="number"
              step="0.1"
              min="51"
              max="259"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="e.g. 172"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Weight (kg) <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              type="number"
              step="0.1"
              min="21"
              max="349"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="e.g. 68"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Chest ({unit})
            </label>
            <input
              type="number"
              step="0.1"
              value={chest}
              onChange={(e) => setChest(e.target.value)}
              placeholder={unit === "cm" ? "e.g. 96" : "e.g. 37.8"}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Waist ({unit})
            </label>
            <input
              type="number"
              step="0.1"
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
              placeholder={unit === "cm" ? "e.g. 80" : "e.g. 31.5"}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Hip ({unit})
            </label>
            <input
              type="number"
              step="0.1"
              value={hip}
              onChange={(e) => setHip(e.target.value)}
              placeholder={unit === "cm" ? "e.g. 98" : "e.g. 38.6"}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Shoulder ({unit}){" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              type="number"
              step="0.1"
              value={shoulder}
              onChange={(e) => setShoulder(e.target.value)}
              placeholder={unit === "cm" ? "e.g. 44" : "e.g. 17.3"}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Photos */}
      <div className="card-surface p-6 space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Body Photographs
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Kept in browser memory only — not saved to disk
          </span>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-xs text-indigo-900 flex gap-2.5">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600" />
          <div>
            <p className="font-semibold">How to take a useful full-body photo</p>
            <p className="mt-1 text-indigo-800/90">
              Stand straight facing the camera in good lighting against a simple
              background, wearing fitted clothing with arms slightly away from
              your body. Note: the official FASHN VTON 1.5 Space accepts{" "}
              <strong>one front-facing person image</strong> per try-on. Side
              and back photos are stored in your browser session for reference
              only.
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <ImageUploadCard
            label="Front-facing Full-Body Photo"
            helperText="Used by FASHN VTON 1.5 for virtual try-on."
            previewUrl={photos.front?.previewUrl}
            onSelect={(file, previewUrl) =>
              onPhotoChange("front", { file, previewUrl })
            }
            onClear={() => onPhotoChange("front", null)}
            compact
          />
          <ImageUploadCard
            label="Side Photo"
            helperText="Reference only (not sent to FASHN VTON 1.5)."
            previewUrl={photos.side?.previewUrl}
            onSelect={(file, previewUrl) =>
              onPhotoChange("side", { file, previewUrl })
            }
            onClear={() => onPhotoChange("side", null)}
            optional
            compact
          />
          <ImageUploadCard
            label="Back Photo"
            helperText="Reference only (not sent to FASHN VTON 1.5)."
            previewUrl={photos.back?.previewUrl}
            onSelect={(file, previewUrl) =>
              onPhotoChange("back", { file, previewUrl })
            }
            onClear={() => onPhotoChange("back", null)}
            optional
            compact
          />
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Body Profile"}
        </button>
      </div>
    </form>
  );
}
