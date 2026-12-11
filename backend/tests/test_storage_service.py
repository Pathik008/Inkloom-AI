"""Unit tests for unified LOCAL and Cloudflare R2 storage service."""
from __future__ import annotations

import uuid
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from pydantic import ValidationError

from app.core.config import Settings, settings
from app.services import storage_service


def test_default_storage_backend_is_local() -> None:
    """STORAGE_BACKEND must default to LOCAL when not configured."""
    s = Settings(SECRET_KEY="a" * 32)
    assert s.STORAGE_BACKEND == "LOCAL"


def test_r2_config_validation_requires_credentials() -> None:
    """STORAGE_BACKEND=R2 must reject missing required R2 settings."""
    with pytest.raises(ValidationError):
        Settings(SECRET_KEY="a" * 32, STORAGE_BACKEND="R2")


def test_r2_endpoint_derived_from_account_id() -> None:
    """R2 endpoint URL is derived from R2_ACCOUNT_ID when R2_ENDPOINT_URL is omitted."""
    s = Settings(
        SECRET_KEY="a" * 32,
        STORAGE_BACKEND="R2",
        R2_ACCOUNT_ID="acct123",
        R2_ACCESS_KEY_ID="key123",
        R2_SECRET_ACCESS_KEY="secret123",
        R2_BUCKET_NAME="inkloom-uploads",
    )
    assert s.r2_resolved_endpoint_url == "https://acct123.r2.cloudflarestorage.com"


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


def test_r2_store_and_delete_mocked(monkeypatch: pytest.MonkeyPatch) -> None:
    """R2 backend uploads private object via boto3 and deletes it."""
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "R2")
    monkeypatch.setattr(settings, "R2_BUCKET_NAME", "inkloom-bucket")

    mock_client = MagicMock()
    org_id = uuid.uuid4()

    with patch.object(storage_service, "_get_r2_client", return_value=mock_client):
        backend, rel_path, safe_name = storage_service.store_file(
            organisation_id=org_id,
            filename="policy.txt",
            content=b"hello",
            content_type="text/plain",
        )

        assert backend == "R2"
        assert safe_name == "policy.txt"
        assert rel_path.startswith(f"{org_id}/")
        mock_client.put_object.assert_called_once_with(
            Bucket="inkloom-bucket",
            Key=rel_path,
            Body=b"hello",
            ContentType="text/plain",
        )

        storage_service.delete_file(storage_backend="R2", storage_path=rel_path)
        mock_client.delete_object.assert_called_once_with(
            Bucket="inkloom-bucket",
            Key=rel_path,
        )


def test_r2_upload_failure_raises_storage_error(monkeypatch: pytest.MonkeyPatch) -> None:
    """R2 network/client errors raise StorageError without leaking credentials."""
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "R2")
    monkeypatch.setattr(settings, "R2_BUCKET_NAME", "inkloom-bucket")

    mock_client = MagicMock()
    mock_client.put_object.side_effect = RuntimeError("network timeout")

    with patch.object(storage_service, "_get_r2_client", return_value=mock_client):
        with pytest.raises(storage_service.StorageError):
            storage_service.store_file(
                organisation_id=uuid.uuid4(),
                filename="policy.txt",
                content=b"hello",
            )
