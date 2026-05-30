from __future__ import annotations

from fastapi import APIRouter, Request

from backend.schemas import CredentialCreate, CredentialPublic
from memory.vault import CredentialVault

router = APIRouter()


def get_vault(request: Request) -> CredentialVault:
    return CredentialVault(request.app.state.settings, request.app.state.database)


@router.post("/credentials", response_model=CredentialPublic)
async def save_credential(payload: CredentialCreate, request: Request) -> CredentialPublic:
    vault = get_vault(request)
    credential_id = await vault.save(payload)
    rows = await vault.list_public()
    return next(row for row in rows if row.id == credential_id)


@router.get("/credentials", response_model=list[CredentialPublic])
async def list_credentials(request: Request) -> list[CredentialPublic]:
    return await get_vault(request).list_public()


@router.delete("/credentials/{credential_id}")
async def delete_credential(credential_id: str, request: Request) -> dict[str, str]:
    await request.app.state.database.delete_credential(credential_id)
    return {"status": "deleted"}

