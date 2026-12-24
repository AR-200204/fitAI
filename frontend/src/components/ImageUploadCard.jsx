import { Upload, X, Image as ImageIcon } from "lucide-react";
import { useRef, useState } from "react";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const MAX_BYTES = 10 * 1024 * 1024;

export default function ImageUploadCard({
  label,
  helperText,
  previewUrl,
  onSelect,
  onClear,
  optional = false,
  compact = false,
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");

  const handleFileChange = (event) => {
    setError("");
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.toLowerCase().split(".").pop();
    if (!ALLOWED_TYPES.includes(file.type) && !["jpg", "jpeg", "png"].includes(ext)) {
      setError("Please upload a JPG, JPEG, or PNG image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("Image exceeds the 10 MB maximum size.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onSelect(file, reader.result);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-slate-800">
          {label}{" "}
          {optional && (
            <span className="text-xs font-normal text-slate-400">(optional)</span>
          )}
        </label>
        {previewUrl && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => {
                setError("");
                onClear();
              }}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-500 hover:text-rose-600"
            >
              <X className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        onChange={handleFileChange}
        className="hidden"
      />

      {previewUrl ? (
        <div
          className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${
            compact ? "h-44" : "h-72"
          }`}
        >
          <img
            src={previewUrl}
            alt={label}
            className="h-full w-full object-contain"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`group flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 text-center transition hover:border-brand-500 hover:bg-brand-50/40 ${
            compact ? "h-44" : "h-72"
          }`}
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm transition group-hover:text-brand-600">
            {compact ? (
              <ImageIcon className="h-5 w-5" />
            ) : (
              <Upload className="h-5 w-5" />
            )}
          </div>
          <p className="text-sm font-semibold text-slate-700">
            Click to upload image
          </p>
          <p className="mt-1 text-xs text-slate-500">JPG, JPEG, or PNG · Max 10 MB</p>
        </button>
      )}

      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
