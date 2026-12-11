"""Unified object storage service supporting LOCAL filesystem and Cloudflare R2."""
from __future__ import annotations

import logging
import os
import re
import uuid
from pathlib import Path
from typing import Any

from app.core.config import settings

logger = logging.getLogger(__name__)

LOCAL_UPLOAD_ROOT = Path(settings.UPLOAD_STORAGE_DIR).resolve()


class StorageError(Exception):
    """Raised when storing or deleting an uploaded artifact fails."""


def sanitize_filename(filename: str) -> str:
    """Strip directory traversal sequences and unsafe characters."""
    name = os.path.basename(filename)
    safe = re.sub(r"[^\w\s.-]", "", name).strip()
    return safe or f"document_{uuid.uuid4().hex[:8]}"


def _get_r2_client() -> Any:
    """Create a boto3 S3 client configured for Cloudflare R2."""
    import boto3
    from botocore.config import Config

    endpoint_url = settings.r2_resolved_endpoint_url
    if not endpoint_url:
        raise StorageError("R2 endpoint URL could not be resolved.")

    return boto3.client(
        "s3",
        endpoint_url=endpoint_url,
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        region_name="auto",
        config=Config(signature_version="s3v4", retries={"max_attempts": 3, "mode": "standard"}),
    )


def store_file(
    *,
    organisation_id: uuid.UUID,
    filename: str,
    content: bytes,
    content_type: str = "application/octet-stream",
) -> tuple[str, str, str]:
    """Persist uploaded bytes to the configured storage backend.

    Returns:
        (storage_backend, relative_path, safe_name)
    """
    safe_name = sanitize_filename(filename)
    unique_prefix = uuid.uuid4().hex[:12]
    stored_name = f"{unique_prefix}_{safe_name}"
    relative_path = f"{organisation_id}/{stored_name}"

    backend = settings.STORAGE_BACKEND
    if backend == "R2":
        try:
            client = _get_r2_client()
            client.put_object(
                Bucket=settings.R2_BUCKET_NAME,
                Key=relative_path,
                Body=content,
                ContentType=content_type,
            )
        except StorageError:
            raise
        except Exception as exc:
            logger.error("Failed to upload object '%s' to R2: %s", relative_path, exc.__class__.__name__)
            raise StorageError("Failed to upload file to object storage.") from exc
        return "R2", relative_path, safe_name

    # Default: LOCAL filesystem storage
    upload_root = LOCAL_UPLOAD_ROOT.resolve()
    org_dir = (upload_root / str(organisation_id)).resolve()

    if not org_dir.is_relative_to(upload_root):
        raise StorageError("Security violation: Organisation storage path escapes upload root.")

    org_dir.mkdir(parents=True, exist_ok=True)
    dest_path = (org_dir / stored_name).resolve()

    if not dest_path.is_relative_to(upload_root) or not dest_path.is_relative_to(org_dir):
        raise StorageError("Security violation: Target file destination escapes upload storage root.")

    try:
        with open(dest_path, "wb") as f:
            f.write(content)
    except Exception:
        if dest_path.is_file():
            dest_path.unlink()
        raise

    return "LOCAL", relative_path, safe_name


def delete_file(*, storage_backend: str, storage_path: str) -> None:
    """Safely delete an uploaded artifact from its recorded storage backend."""
    backend = (storage_backend or "LOCAL").strip().upper()
    if backend == "R2":
        try:
            client = _get_r2_client()
            client.delete_object(Bucket=settings.R2_BUCKET_NAME, Key=storage_path)
        except Exception as exc:
            logger.warning(
                "Failed to delete object '%s' from R2: %s",
                storage_path,
                exc.__class__.__name__,
            )
        return

    file_dest = (LOCAL_UPLOAD_ROOT / storage_path).resolve()
    if file_dest.is_file() and file_dest.is_relative_to(LOCAL_UPLOAD_ROOT.resolve()):
        try:
            file_dest.unlink()
        except OSError:
            pass
