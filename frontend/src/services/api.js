// API client for the FitAI FastAPI backend.
// Uses Vite proxy in development (/api -> http://127.0.0.1:8000) or
// VITE_API_BASE_URL when deployed separately.

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function parseErrorMessage(response) {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) {
      return data.detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
    }
    return data?.message || `Request failed (${response.status})`;
  } catch {
    return `Request failed with status ${response.status}`;
  }
}

export async function getHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json();
}

export async function getProfile() {
  const res = await fetch(`${API_BASE}/api/profile`);
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json();
}

export async function saveProfile(payload) {
  const res = await fetch(`${API_BASE}/api/profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json();
}

export async function getRecentSessions(limit = 10) {
  const res = await fetch(`${API_BASE}/api/sessions?limit=${limit}`);
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json();
}

export async function predictFit(payload) {
  const res = await fetch(`${API_BASE}/api/fit-prediction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json();
}

export async function generateTryOn({
  personFile,
  garmentFile,
  category,
  garmentPhotoType = "model",
  numTimesteps = 50,
  guidanceScale = 1.5,
  seed = 42,
  segmentationFree = true,
}) {
  const formData = new FormData();
  formData.append("person_image", personFile);
  formData.append("garment_image", garmentFile);
  formData.append("category", category);
  formData.append("garment_photo_type", garmentPhotoType);
  formData.append("num_timesteps", String(numTimesteps));
  formData.append("guidance_scale", String(guidanceScale));
  formData.append("seed", String(seed));
  formData.append("segmentation_free", String(segmentationFree));

  const res = await fetch(`${API_BASE}/api/tryon`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json();
}

// Helper unit conversion utilities
export const cmToIn = (cm) =>
  cm === null || cm === undefined || cm === "" ? "" : (Number(cm) / 2.54).toFixed(1);

export const inToCm = (inches) =>
  inches === null || inches === undefined || inches === ""
    ? null
    : Number((Number(inches) * 2.54).toFixed(1));
