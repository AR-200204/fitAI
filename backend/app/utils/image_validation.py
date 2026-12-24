"""Safe image validation and temporary-file helpers.

Ensures only JPG/JPEG/PNG images within size limits are accepted,
verifies actual image bytes via Pillow, and never logs image content.
"""

from __future__ import annotations

import io
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from app.config import settings


async def validate_and_read_image(
    upload: UploadFile,
    field_name: str,
) -> tuple[bytes, str]:
    """Validate file extension, MIME type, size, and image integrity.

    Returns (raw_bytes, safe_extension).
    """
    filename = (upload.filename or "").strip()
    ext = Path(filename).suffix.lower()

    if ext and ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=(
                f"{field_name}: Unsupported file format '{ext}'. "
                "Please upload a JPG, JPEG, or PNG image."
            ),
        )

    content_type = (upload.content_type or "").lower()
    if content_type and content_type not in settings.ALLOWED_IMAGE_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"{field_name}: Unsupported content type '{content_type}'. "
                "Please upload a JPG, JPEG, or PNG image."
            ),
        )

    raw_bytes = await upload.read()
    if not raw_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"{field_name}: Uploaded file is empty.",
        )

    if len(raw_bytes) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=(
                f"{field_name}: File exceeds maximum allowed size of "
                f"{settings.MAX_UPLOAD_MB} MB."
            ),
        )

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
            detected_format = (img.format or "").upper()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=400,
            detail=f"{field_name}: Invalid or corrupted image file.",
        ) from exc

    if detected_format not in ("JPEG", "PNG"):
        raise HTTPException(
            status_code=400,
            detail=(
                f"{field_name}: Detected image format '{detected_format}' is not supported. "
                "Please upload a JPG, JPEG, or PNG image."
            ),
        )

    safe_ext = ".png" if detected_format == "PNG" else ".jpg"
    return raw_bytes, safe_ext
