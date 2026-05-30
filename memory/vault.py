from __future__ import annotations

import base64
import json
from pathlib import Path
from typing import Any

from cryptography.fernet import Fernet

from backend.database import Database
from backend.schemas import CredentialCreate, CredentialPublic
from config.settings import Settings


class CredentialVault:
    """Encrypted credential storage. Secrets are never persisted as plaintext."""

    def __init__(self, settings: Settings, database: Database):
        self.settings = settings
        self.database = database

    def _fernet(self) -> Fernet:
        key = self.settings.vault_key
        if not key:
            key_path: Path = self.settings.vault_key_file
            key_path.parent.mkdir(parents=True, exist_ok=True)
            if key_path.exists():
                key = key_path.read_text(encoding="utf-8").strip()
            else:
                key = Fernet.generate_key().decode("ascii")
                key_path.write_text(key, encoding="utf-8")
        normalized = key.encode("ascii")
        try:
            base64.urlsafe_b64decode(normalized)
        except Exception as exc:
            raise RuntimeError("VAIBHAV_VAULT_KEY must be a valid Fernet key") from exc
        return Fernet(normalized)

    async def save(self, payload: CredentialCreate) -> str:
        secret_payload = {
            "password": payload.password,
            "totp_secret": payload.totp_secret,
            "notes": payload.notes,
        }
        encrypted = self._fernet().encrypt(json.dumps(secret_payload).encode("utf-8")).decode("ascii")
        return await self.database.save_credential(
            name=payload.name,
            domain=payload.domain,
            username=payload.username,
            encrypted_payload=encrypted,
        )

    async def list_public(self) -> list[CredentialPublic]:
        rows = await self.database.list_credentials()
        records: list[CredentialPublic] = []
        for row in rows:
            payload = self._decrypt(row["encrypted_payload"])
            records.append(
                CredentialPublic(
                    id=row["id"],
                    name=row["name"],
                    domain=row["domain"],
                    username=row["username"],
                    has_password=bool(payload.get("password")),
                    has_totp=bool(payload.get("totp_secret")),
                    created_at=row.get("created_at"),
                )
            )
        return records

    async def sensitive_data_for_task(self, domains: list[str]) -> dict[str, Any]:
        result: dict[str, Any] = {}
        for domain in domains:
            for row in await self.database.get_credentials_for_domain(domain):
                payload = self._decrypt(row["encrypted_payload"])
                scoped: dict[str, Any] = {}
                if row.get("username"):
                    scoped[f"{row['name']}_username"] = row["username"]
                if payload.get("password"):
                    scoped[f"{row['name']}_password"] = payload["password"]
                if payload.get("totp_secret"):
                    scoped[f"{row['name']}_bu_2fa_code"] = payload["totp_secret"]
                if scoped:
                    result[f"https://*.{row['domain']}"] = scoped
        return result

    def _decrypt(self, encrypted_payload: str) -> dict[str, Any]:
        raw = self._fernet().decrypt(encrypted_payload.encode("ascii"))
        return json.loads(raw.decode("utf-8"))

