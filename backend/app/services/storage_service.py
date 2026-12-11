"""Unified storage service supporting LOCAL filesystem and PostgreSQL DATABASE (BYTEA)."""
from __future__ import annotations

import os
import re
import uuid
from pathlib import Path

from app.core.config import settings

LOCAL_UPLOAD_ROOT = Path(settings.UPLOAD_STORAGE_DIR).resolve()


class StorageError(Exception):
    """Raised when storing or deleting an uploaded artifact fails."""


def sanitize_filename(filename: str) -> str:
    """Strip directory traversal sequences and unsafe characters."""
    name = os.path.basename(filename)
    safe = re.sub(r"[^\w\s.-]", "", name).strip()
    return safe or f"document_{uuid.uuid4().hex[:8]}"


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
    if backend == "DATABASE":
        if len(content) > settings.MAX_DB_UPLOAD_SIZE_BYTES:
            raise StorageError(
                f"File size ({len(content)} bytes) exceeds maximum DATABASE storage limit "
                f"({settings.MAX_DB_UPLOAD_SIZE_BYTES} bytes)."
            )
        return "DATABASE", relative_path, safe_name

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
    if backend == "DATABASE":
        # BYTEA content lives on the BrandGuidelineDocument row and is removed atomically with it.
        return

    file_dest = (LOCAL_UPLOAD_ROOT / storage_path).resolve()
    if file_dest.is_file() and file_dest.is_relative_to(LOCAL_UPLOAD_ROOT.resolve()):
        try:
            file_dest.unlink()
        except OSError:
            pass
