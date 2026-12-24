"""Modular virtual try-on service using the official FASHN VTON 1.5 Hugging Face Space.

Uses the verified live Gradio endpoint discovered on:
  https://huggingface.co/spaces/fashn-ai/fashn-vton-1.5
  API endpoint: /try_on
  Parameters:
    - person_image (Image / handle_file)
    - garment_image (Image / handle_file)
    - category ("tops" | "bottoms" | "one-pieces")
    - garment_photo_type ("model" | "flat-lay")
    - num_timesteps (int)
    - guidance_scale (float)
    - seed (int)
    - segmentation_free (bool)

Never uses the paid FASHN hosted API and never logs or permanently stores user images.
Includes a clean adapter interface so another compatible deployment can be plugged in.
"""

from __future__ import annotations

import base64
import logging
import mimetypes
import os
import tempfile
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from app.config import settings

logger = logging.getLogger(__name__)

GarmentCategory = Literal["tops", "bottoms", "one-pieces"]
GarmentPhotoType = Literal["model", "flat-lay"]


class VirtualTryOnError(Exception):
    """Raised when virtual try-on generation fails or the Space is unavailable."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


@dataclass(frozen=True)
class TryOnResult:
    """Generated image returned by a virtual try-on backend."""

    image_bytes: bytes
    mime_type: str
    space_id: str
    category: str

    def to_data_url(self) -> str:
        encoded = base64.b64encode(self.image_bytes).decode("ascii")
        return f"data:{self.mime_type};base64,{encoded}"


class BaseVirtualTryOnProvider(ABC):
    """Adapter interface for virtual try-on providers."""

    @abstractmethod
    def generate(
        self,
        *,
        person_image_bytes: bytes,
        person_ext: str,
        garment_image_bytes: bytes,
        garment_ext: str,
        category: GarmentCategory,
        garment_photo_type: GarmentPhotoType = "model",
        num_timesteps: int = 50,
        guidance_scale: float = 1.5,
        seed: int = 42,
        segmentation_free: bool = True,
    ) -> TryOnResult:
        raise NotImplementedError


def _extract_result_path(raw_result: object) -> str | None:
    """Normalize the output returned by gradio_client.Client.predict()."""
    if isinstance(raw_result, str):
        return raw_result
    if isinstance(raw_result, dict):
        return raw_result.get("path") or raw_result.get("url")
    if isinstance(raw_result, (list, tuple)) and raw_result:
        return _extract_result_path(raw_result[0])
    return None


def _friendly_hf_error(exc: Exception, space_id: str) -> VirtualTryOnError:
    """Convert raw Gradio/Hugging Face exceptions into actionable user errors."""
    msg = str(exc)
    lower = msg.lower()

    if "quota" in lower or "zerogpu" in lower or "exceeded" in lower:
        return VirtualTryOnError(
            f"The free Hugging Face Space '{space_id}' reached its ZeroGPU quota limit. "
            "Please wait a while and try again (or configure a free HF_TOKEN in backend/.env "
            "if you have a Hugging Face account).",
            status_code=429,
        )
    if "sleeping" in lower or "paused" in lower or "building" in lower:
        return VirtualTryOnError(
            f"The Hugging Face Space '{space_id}' is currently sleeping or starting up. "
            "Please try again in a minute.",
            status_code=503,
        )
    if "401" in lower or "403" in lower or "unauthorized" in lower:
        return VirtualTryOnError(
            f"Authentication required to access Hugging Face Space '{space_id}'. "
            "Please set a valid HF_TOKEN in backend/.env.",
            status_code=401,
        )
    if "timeout" in lower or "timed out" in lower:
        return VirtualTryOnError(
            f"Timed out waiting for '{space_id}' to generate the try-on image. "
            "The free GPU queue may be busy — please try again shortly.",
            status_code=504,
        )
    if "queue" in lower or "busy" in lower or "overloaded" in lower:
        return VirtualTryOnError(
            f"The Hugging Face Space '{space_id}' is currently busy or overloaded. "
            "Please try again in a few moments.",
            status_code=503,
        )
    return VirtualTryOnError(
        f"Virtual try-on generation via '{space_id}' failed: {msg}",
        status_code=502,
    )


class FashnHuggingFaceTryOnProvider(BaseVirtualTryOnProvider):
    """Calls the official fashn-ai/fashn-vton-1.5 Hugging Face Space via gradio_client."""

    def __init__(self, space_id: str | None = None, hf_token: str | None = None) -> None:
        self.space_id = (space_id or settings.HF_SPACE_ID).strip()
        self.hf_token = hf_token if hf_token is not None else settings.HF_TOKEN

    def generate(
        self,
        *,
        person_image_bytes: bytes,
        person_ext: str,
        garment_image_bytes: bytes,
        garment_ext: str,
        category: GarmentCategory,
        garment_photo_type: GarmentPhotoType = "model",
        num_timesteps: int = 50,
        guidance_scale: float = 1.5,
        seed: int = 42,
        segmentation_free: bool = True,
    ) -> TryOnResult:
        try:
            from gradio_client import Client, handle_file
        except ImportError as exc:
            raise VirtualTryOnError(
                "gradio_client is not installed on the backend. "
                "Run 'pip install -r requirements.txt' inside backend/.",
                status_code=500,
            ) from exc

        person_tmp_path: str | None = None
        garment_tmp_path: str | None = None

        try:
            # Write validated bytes to short-lived temporary files, removed in finally.
            with tempfile.NamedTemporaryFile(
                suffix=person_ext, delete=False, prefix="fitai_person_"
            ) as pf:
                pf.write(person_image_bytes)
                person_tmp_path = pf.name

            with tempfile.NamedTemporaryFile(
                suffix=garment_ext, delete=False, prefix="fitai_garment_"
            ) as gf:
                gf.write(garment_image_bytes)
                garment_tmp_path = gf.name

            logger.info(
                "Calling HF Space '%s' endpoint '/try_on' (category=%s, garment_photo_type=%s)",
                self.space_id,
                category,
                garment_photo_type,
            )

            client_kwargs: dict[str, object] = {}
            if self.hf_token:
                # gradio_client v1/v2 supports token= (or hf_token= in older versions)
                client_kwargs["token"] = self.hf_token

            try:
                client = Client(self.space_id, **client_kwargs)
            except TypeError:
                if self.hf_token:
                    client = Client(self.space_id, hf_token=self.hf_token)
                else:
                    client = Client(self.space_id)

            raw_result = client.predict(
                person_image=handle_file(person_tmp_path),
                garment_image=handle_file(garment_tmp_path),
                category=category,
                garment_photo_type=garment_photo_type,
                num_timesteps=int(num_timesteps),
                guidance_scale=float(guidance_scale),
                seed=int(seed),
                segmentation_free=bool(segmentation_free),
                api_name="/try_on",
            )

            result_ref = _extract_result_path(raw_result)
            if not result_ref:
                raise VirtualTryOnError(
                    f"The Space '{self.space_id}' did not return a valid generated image.",
                    status_code=502,
                )

            if result_ref.startswith(("http://", "https://")):
                import httpx

                with httpx.Client(timeout=60) as http_client:
                    resp = http_client.get(result_ref)
                    resp.raise_for_status()
                    image_bytes = resp.content
                    mime_type = (
                        resp.headers.get("content-type", "image/png").split(";")[0].strip()
                    )
            else:
                result_path = Path(result_ref)
                if not result_path.exists():
                    raise VirtualTryOnError(
                        "Generated image file returned by Gradio client was not found on disk.",
                        status_code=502,
                    )
                image_bytes = result_path.read_bytes()
                guessed, _ = mimetypes.guess_type(str(result_path))
                mime_type = guessed or "image/png"
                # Remove temporary downloaded file created by gradio_client if inside temp dir
                try:
                    if str(result_path).startswith(tempfile.gettempdir()):
                        result_path.unlink(missing_ok=True)
                except OSError:
                    pass

            if not image_bytes:
                raise VirtualTryOnError(
                    "The generated image returned by the Space was empty.",
                    status_code=502,
                )

            return TryOnResult(
                image_bytes=image_bytes,
                mime_type=mime_type,
                space_id=self.space_id,
                category=category,
            )

        except VirtualTryOnError:
            raise
        except Exception as exc:
            logger.warning("HF Space try-on error: %s", type(exc).__name__)
            raise _friendly_hf_error(exc, self.space_id) from exc
        finally:
            for tmp_path in (person_tmp_path, garment_tmp_path):
                if tmp_path and os.path.exists(tmp_path):
                    try:
                        os.unlink(tmp_path)
                    except OSError:
                        pass


default_tryon_provider: BaseVirtualTryOnProvider = FashnHuggingFaceTryOnProvider()
