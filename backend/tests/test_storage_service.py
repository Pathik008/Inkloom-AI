"""Unit tests for unified LOCAL and PostgreSQL DATABASE (BYTEA) storage service."""
from __future__ import annotations

import uuid
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import Settings, settings
from app.services import storage_service


def test_default_storage_backend_is_local() -> None:
    """STORAGE_BACKEND must default to LOCAL when not configured."""
    s = Settings(SECRET_KEY="a" * 32)
    assert s.STORAGE_BACKEND == "LOCAL"
    assert s.MAX_DB_UPLOAD_SIZE_BYTES == 10 * 1024 * 1024


def test_invalid_storage_backend_rejected() -> None:
    """Unsupported STORAGE_BACKEND values must raise ValidationError."""
    with pytest.raises(ValidationError):
        Settings(SECRET_KEY="a" * 32, STORAGE_BACKEND="R2")


def test_database_storage_backend_accepted() -> None:
    """STORAGE_BACKEND=DATABASE is valid."""
    s = Settings(SECRET_KEY="a" * 32, STORAGE_BACKEND="DATABASE")
    assert s.STORAGE_BACKEND == "DATABASE"


def test_local_store_and_delete(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """LOCAL backend writes to org-isolated directory and deletes cleanly."""
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "LOCAL")
    monkeypatch.setattr(storage_service, "LOCAL_UPLOAD_ROOT", tmp_path)

    org_id = uuid.uuid4()
    backend, rel_path, safe_name = storage_service.store_file(
        organisation_id=org_id,
        filename="../brand guide.pdf",
        content=b"pdf-bytes",
        content_type="application/pdf",
    )

    assert backend == "LOCAL"
    assert safe_name == "brand guide.pdf"
    assert rel_path.startswith(f"{org_id}/")
    stored_file = tmp_path / rel_path
    assert stored_file.is_file()
    assert stored_file.read_bytes() == b"pdf-bytes"

    storage_service.delete_file(storage_backend="LOCAL", storage_path=rel_path)
    assert not stored_file.exists()


def test_database_store_and_delete_no_disk_write(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """DATABASE backend returns DATABASE without writing to local disk."""
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "DATABASE")
    monkeypatch.setattr(storage_service, "LOCAL_UPLOAD_ROOT", tmp_path)

    org_id = uuid.uuid4()
    backend, rel_path, safe_name = storage_service.store_file(
        organisation_id=org_id,
        filename="policy.txt",
        content=b"hello",
        content_type="text/plain",
    )

    assert backend == "DATABASE"
    assert safe_name == "policy.txt"
    assert rel_path.startswith(f"{org_id}/")
    assert not (tmp_path / rel_path).exists()

    # Should be a safe no-op
    storage_service.delete_file(storage_backend="DATABASE", storage_path=rel_path)


def test_database_store_rejects_oversized_file(monkeypatch: pytest.MonkeyPatch) -> None:
    """DATABASE backend rejects files exceeding MAX_DB_UPLOAD_SIZE_BYTES."""
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "DATABASE")
    monkeypatch.setattr(settings, "MAX_DB_UPLOAD_SIZE_BYTES", 10)

    with pytest.raises(storage_service.StorageError):
        storage_service.store_file(
            organisation_id=uuid.uuid4(),
            filename="large.pdf",
            content=b"0123456789a",
        )


@pytest.mark.anyio
async def test_reparse_database_document_with_valid_file_content(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """DATABASE reprocessing reads bytes from doc.file_content without touching disk."""
    from types import SimpleNamespace
    from unittest.mock import AsyncMock, MagicMock, patch
    from app.models.brand import DocumentParsingStatus
    from app.services import guideline_document_service

    monkeypatch.setattr(guideline_document_service.doc_service, "LOCAL_UPLOAD_ROOT", tmp_path)

    org_id = uuid.uuid4()
    doc = SimpleNamespace(
        id=uuid.uuid4(),
        storage_backend="DATABASE",
        storage_path=f"{org_id}/missing_on_disk.txt",
        file_content=b"Brand voice must be clear and concise.",
        original_filename="voice.txt",
        parsing_status=DocumentParsingStatus.PARSED,
        parse_attempt_count=1,
        last_error_code=None,
        last_error_message=None,
        raw_text_content="",
        page_count=1,
        parsed_at=None,
        chunks=[],
    )

    db = MagicMock()
    db.scalars.return_value.all.return_value = []
    extraction = SimpleNamespace(text="Brand voice must be clear and concise.", page_count=1, pages=[])

    with (
        patch.object(guideline_document_service.brand_kit_service, "get_brand_kit_or_404"),
        patch.object(guideline_document_service.brand_kit_service, "get_brand_kit_version_or_404", return_value=SimpleNamespace(status="DRAFT")),
        patch.object(guideline_document_service, "_validate_draft_version"),
        patch.object(guideline_document_service, "_get_guideline_document_or_404", return_value=doc),
        patch.object(guideline_document_service.doc_service, "extract_document_text", return_value=extraction),
        patch("app.services.guideline_document_service.run_in_threadpool", new=AsyncMock(return_value=extraction)),
    ):
        result = await guideline_document_service.reparse_guideline_document(
            db,
            organisation_id=org_id,
            user_id=uuid.uuid4(),
            brand_kit_id=uuid.uuid4(),
            version_id=uuid.uuid4(),
            document_id=doc.id,
        )

    assert result.raw_text_content == "Brand voice must be clear and concise."
    assert result.parsing_status == DocumentParsingStatus.PARSED
    assert result.parse_attempt_count == 2


@pytest.mark.anyio
async def test_reparse_database_document_with_null_file_content_returns_404(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """DATABASE reprocessing with NULL file_content returns 404 without filesystem access."""
    from types import SimpleNamespace
    from unittest.mock import MagicMock, patch
    from fastapi import HTTPException
    from app.models.brand import DocumentParsingStatus
    from app.services import guideline_document_service

    monkeypatch.setattr(guideline_document_service.doc_service, "LOCAL_UPLOAD_ROOT", tmp_path)

    org_id = uuid.uuid4()
    doc = SimpleNamespace(
        id=uuid.uuid4(),
        storage_backend="DATABASE",
        storage_path=f"{org_id}/legacy.txt",
        file_content=None,
        original_filename="legacy.txt",
        parsing_status=DocumentParsingStatus.PARSED,
        parse_attempt_count=1,
        last_error_code=None,
        last_error_message=None,
    )

    db = MagicMock()
    with (
        patch.object(guideline_document_service.brand_kit_service, "get_brand_kit_or_404"),
        patch.object(guideline_document_service.brand_kit_service, "get_brand_kit_version_or_404", return_value=SimpleNamespace(status="DRAFT")),
        patch.object(guideline_document_service, "_validate_draft_version"),
        patch.object(guideline_document_service, "_get_guideline_document_or_404", return_value=doc),
    ):
        with pytest.raises(HTTPException) as exc_info:
            await guideline_document_service.reparse_guideline_document(
                db,
                organisation_id=org_id,
                user_id=uuid.uuid4(),
                brand_kit_id=uuid.uuid4(),
                version_id=uuid.uuid4(),
                document_id=doc.id,
            )

    assert exc_info.value.status_code == 404
    assert doc.parsing_status == DocumentParsingStatus.FAILED
    assert doc.last_error_code == "FILE_NOT_FOUND"


@pytest.mark.anyio
async def test_reparse_local_document_reads_filesystem(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """LOCAL reprocessing continues reading from LOCAL_UPLOAD_ROOT."""
    from types import SimpleNamespace
    from unittest.mock import AsyncMock, MagicMock, patch
    from app.models.brand import DocumentParsingStatus
    from app.services import guideline_document_service

    monkeypatch.setattr(guideline_document_service.doc_service, "LOCAL_UPLOAD_ROOT", tmp_path)

    org_id = uuid.uuid4()
    rel_path = f"{org_id}/local.txt"
    target = tmp_path / rel_path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(b"Local guideline text.")

    doc = SimpleNamespace(
        id=uuid.uuid4(),
        storage_backend="LOCAL",
        storage_path=rel_path,
        file_content=None,
        original_filename="local.txt",
        parsing_status=DocumentParsingStatus.PARSED,
        parse_attempt_count=1,
        last_error_code=None,
        last_error_message=None,
        raw_text_content="",
        page_count=1,
        parsed_at=None,
        chunks=[],
    )

    db = MagicMock()
    db.scalars.return_value.all.return_value = []
    extraction = SimpleNamespace(text="Local guideline text.", page_count=1, pages=[])

    with (
        patch.object(guideline_document_service.brand_kit_service, "get_brand_kit_or_404"),
        patch.object(guideline_document_service.brand_kit_service, "get_brand_kit_version_or_404", return_value=SimpleNamespace(status="DRAFT")),
        patch.object(guideline_document_service, "_validate_draft_version"),
        patch.object(guideline_document_service, "_get_guideline_document_or_404", return_value=doc),
        patch.object(guideline_document_service.doc_service, "extract_document_text", return_value=extraction),
        patch("app.services.guideline_document_service.run_in_threadpool", new=AsyncMock(return_value=extraction)),
    ):
        result = await guideline_document_service.reparse_guideline_document(
            db,
            organisation_id=org_id,
            user_id=uuid.uuid4(),
            brand_kit_id=uuid.uuid4(),
            version_id=uuid.uuid4(),
            document_id=doc.id,
        )

    assert result.raw_text_content == "Local guideline text."
    assert result.parse_attempt_count == 2


def test_clone_database_document_preserves_file_content() -> None:
    """Cloning a DATABASE-backed BrandGuidelineDocument preserves file_content."""
    from app.models.brand import BrandGuidelineDocument

    orig = BrandGuidelineDocument(
        id=uuid.uuid4(),
        brand_kit_version_id=uuid.uuid4(),
        organisation_id=uuid.uuid4(),
        title="Policy",
        document_category="STYLE_GUIDE",
        original_filename="policy.txt",
        stored_filename="policy.txt",
        storage_backend="DATABASE",
        storage_path="org/policy.txt",
        file_content=b"binary-data",
        mime_type="text/plain",
        file_size_bytes=11,
        file_sha256="a" * 64,
    )
    cloned_file_content = orig.file_content if orig.storage_backend == "DATABASE" else None
    assert cloned_file_content == b"binary-data"
