import { useState } from "react";
import {
  AlertCircle,
  Loader2,
  Ruler,
  ShieldAlert,
  Sparkles,
  Download,
  ArrowRight,
} from "lucide-react";
import ImageUploadCard from "../components/ImageUploadCard.jsx";
import { generateTryOn, predictFit } from "../services/api.js";

const CATEGORIES = [
  { id: "tops", label: "Tops", desc: "Shirts, T-shirts, jackets" },
  { id: "bottoms", label: "Bottoms", desc: "Jeans, trousers, skirts" },
  { id: "one-pieces", label: "One-Pieces", desc: "Dresses, jumpsuits" },
];

const PHOTO_TYPES = [
  { id: "model", label: "Worn on a model" },
  { id: "flat-lay", label: "Flat-lay / product only" },
];

export default function TryOnPage({
  profile,
  personPhoto,
  onPersonPhotoChange,
  garmentPhoto,
  onGarmentPhotoChange,
  onSessionComplete,
  onNavigate,
  tryOnResult,
  fitResult,
}) {
  const [category, setCategory] = useState("tops");
  const [garmentPhotoType, setGarmentPhotoType] = useState("model");
  const [stretch, setStretch] = useState("low");

  // Optional garment measurements (never guessed from photo)
  const [garmentChest, setGarmentChest] = useState("");
  const [garmentWaist, setGarmentWaist] = useState("");
  const [garmentHip, setGarmentHip] = useState("");
  const [garmentLength, setGarmentLength] = useState("");
  const [availableSizes, setAvailableSizes] = useState("S, M, L, XL");

  // Optional consent checkbox before sending personal photo to HF Space
  const [consentChecked, setConsentChecked] = useState(false);

  const [generatingTryOn, setGeneratingTryOn] = useState(false);
  const [checkingFit, setCheckingFit] = useState(false);
  const [tryOnError, setTryOnError] = useState("");
  const [fitError, setFitError] = useState("");

  const buildFitPayload = () => {
    const garmentObj = {
      chest_cm: garmentChest ? Number(garmentChest) : null,
      waist_cm: garmentWaist ? Number(garmentWaist) : null,
      hip_cm: garmentHip ? Number(garmentHip) : null,
      length_cm: garmentLength ? Number(garmentLength) : null,
    };
    const hasAnyGarment = Object.values(garmentObj).some((v) => v !== null);

    return {
      body_measurements: {
        height_cm: profile?.height_cm ?? null,
        weight_kg: profile?.weight_kg ?? null,
        chest_cm: profile?.chest_cm ?? null,
        waist_cm: profile?.waist_cm ?? null,
        hip_cm: profile?.hip_cm ?? null,
        shoulder_cm: profile?.shoulder_cm ?? null,
      },
      garment_measurements: hasAnyGarment ? garmentObj : null,
      category,
      stretch,
      available_sizes: availableSizes
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
  };

  const handleRunFitOnly = async () => {
    setFitError("");
    setCheckingFit(true);
    try {
      const result = await predictFit(buildFitPayload());
      onSessionComplete({ fitResult: result, category });
      onNavigate("results");
    } catch (err) {
      setFitError(err.message || "Failed to calculate fit prediction.");
    } finally {
      setCheckingFit(false);
    }
  };

  const handleGenerateTryOn = async () => {
    setTryOnError("");
    setFitError("");

    if (!personPhoto?.file) {
      setTryOnError("Please upload a front-facing person photo first.");
      return;
    }
    if (!garmentPhoto?.file) {
      setTryOnError("Please upload a garment image first.");
      return;
    }
    if (!consentChecked) {
      setTryOnError(
        "Please confirm consent to send your selected images to the official Hugging Face FASHN VTON 1.5 Space."
      );
      return;
    }

    setGeneratingTryOn(true);

    let nextFit = fitResult;
    try {
      nextFit = await predictFit(buildFitPayload());
    } catch (err) {
      setFitError(err.message || "Fit prediction failed.");
    }

    try {
      const nextTryOn = await generateTryOn({
        personFile: personPhoto.file,
        garmentFile: garmentPhoto.file,
        category,
        garmentPhotoType,
        numTimesteps: 50,
        guidanceScale: 1.5,
        seed: 42,
        segmentationFree: true,
      });

      onSessionComplete({
        tryOnResult: nextTryOn,
        fitResult: nextFit,
        category,
      });
    } catch (err) {
      setTryOnError(err.message || "Virtual try-on failed.");
      if (nextFit) {
        onSessionComplete({ fitResult: nextFit, category });
      }
    } finally {
      setGeneratingTryOn(false);
    }
  };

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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Virtual Try-On Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload a person photo and a garment image. Physical fit prediction is
          computed separately from actual garment measurements.
        </p>
      </div>

      {/* Category & Garment Photo Type */}
      <div className="card-surface p-6 space-y-5">
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800">
              Garment Category
            </label>
            <div className="grid grid-cols-3 gap-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    category === cat.id
                      ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-600"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {cat.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{cat.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800">
              Garment Photo Type{" "}
              <span className="text-xs font-normal text-slate-400">
                (required by FASHN VTON 1.5)
              </span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {PHOTO_TYPES.map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => setGarmentPhotoType(pt.id)}
                  className={`rounded-xl border p-3 text-left text-sm font-semibold transition ${
                    garmentPhotoType === pt.id
                      ? "border-brand-600 bg-brand-50/70 text-brand-700 ring-1 ring-brand-600"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Upload Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          <ImageUploadCard
            label="Person Photo (Front-facing)"
            helperText="Clear full-body front-facing photo works best."
            previewUrl={personPhoto?.previewUrl}
            onSelect={(file, previewUrl) =>
              onPersonPhotoChange({ file, previewUrl })
            }
            onClear={() => onPersonPhotoChange(null)}
          />
          <ImageUploadCard
            label="Garment Product Image"
            helperText="Future online catalogue items will plug in here."
            previewUrl={garmentPhoto?.previewUrl}
            onSelect={(file, previewUrl) =>
              onGarmentPhotoChange({ file, previewUrl })
            }
            onClear={() => onGarmentPhotoChange(null)}
          />
        </div>
      </div>

      {/* Optional Garment Measurements for Separate Fit Prediction */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Garment Measurements{" "}
              <span className="text-xs font-normal text-slate-500">
                (for physical fit prediction)
              </span>
            </h2>
          </div>
          {!profile?.chest_cm && !profile?.waist_cm && !profile?.hip_cm && (
            <button
              type="button"
              onClick={() => onNavigate("profile")}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 self-start"
            >
              Add body measurements first →
            </button>
          )}
        </div>

        <p className="text-xs text-slate-500">
          FitAI never guesses garment measurements from a photo. Leave these
          blank if unknown — physical fit prediction will clearly show that
          measurements are required.
        </p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Chest (cm)
            </label>
            <input
              type="number"
              step="0.1"
              value={garmentChest}
              onChange={(e) => setGarmentChest(e.target.value)}
              placeholder="e.g. 104"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Waist (cm)
            </label>
            <input
              type="number"
              step="0.1"
              value={garmentWaist}
              onChange={(e) => setGarmentWaist(e.target.value)}
              placeholder="e.g. 84"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Hip (cm)
            </label>
            <input
              type="number"
              step="0.1"
              value={garmentHip}
              onChange={(e) => setGarmentHip(e.target.value)}
              placeholder="e.g. 102"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Length (cm)
            </label>
            <input
              type="number"
              step="0.1"
              value={garmentLength}
              onChange={(e) => setGarmentLength(e.target.value)}
              placeholder="e.g. 70"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Fabric Stretch
            </label>
            <select
              value={stretch}
              onChange={(e) => setStretch(e.target.value)}
              className="input-field"
            >
              <option value="none">None (rigid)</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pt-1">
          <div className="w-full sm:max-w-xs">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Available Sizes (comma-separated)
            </label>
            <input
              type="text"
              value={availableSizes}
              onChange={(e) => setAvailableSizes(e.target.value)}
              placeholder="S, M, L, XL"
              className="input-field"
            />
          </div>
          <button
            type="button"
            onClick={handleRunFitOnly}
            disabled={checkingFit}
            className="btn-secondary"
          >
            {checkingFit ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Ruler className="h-4 w-4" />
            )}
            Check Physical Fit Only
          </button>
        </div>

        {fitError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
            {fitError}
          </div>
        )}
      </div>

      {/* Consent & Generate */}
      <div className="card-surface p-6 space-y-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span className="text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-800">
              Consent for third-party inference:{" "}
            </span>
            I understand that clicking Generate Try-On sends the two uploaded
            images temporarily to the public official{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
              fashn-ai/fashn-vton-1.5
            </code>{" "}
            Hugging Face Space for processing. FitAI does not store my images.
          </span>
        </label>

        {tryOnError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{tryOnError}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
            Free Hugging Face ZeroGPU may take 30–90 seconds or hit queue limits.
          </p>
          <button
            type="button"
            onClick={handleGenerateTryOn}
            disabled={generatingTryOn}
            className="btn-primary px-7 py-3"
          >
            {generatingTryOn ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Try-On...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Try-On
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inline Preview if generated */}
      {tryOnResult?.image_data_url && (
        <div className="card-surface p-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Generated Virtual Try-On
              </h2>
              <p className="text-xs text-slate-500">
                Generated via {tryOnResult.space_id} · Category:{" "}
                <span className="capitalize">{tryOnResult.category}</span>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="btn-secondary"
              >
                <Download className="h-4 w-4" />
                Download
              </button>
              <button
                type="button"
                onClick={() => onNavigate("results")}
                className="btn-primary"
              >
                View Full Fit Results
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 max-h-[520px] flex items-center justify-center">
            <img
              src={tryOnResult.image_data_url}
              alt="Generated virtual try-on"
              className="max-h-[520px] w-auto object-contain"
            />
          </div>
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {tryOnResult.note}
          </p>
        </div>
      )}
    </div>
  );
}
