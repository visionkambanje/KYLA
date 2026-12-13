"""Secure, per-user OAuth linking for KYLA Connected Apps.

Provider tokens are encrypted at rest and accessed only by the trusted backend.
Required backend environment variables:
  SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
  KYLA_TOKEN_ENCRYPTION_KEY (Fernet key), KYLA_OAUTH_STATE_SECRET (random secret)
  LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_REDIRECT_URI
"""
import base64
import hashlib
import hmac
import json
import os
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
from uuid import UUID

import httpx
from cryptography.fernet import Fernet, InvalidToken
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse

router = APIRouter(prefix="/integrations", tags=["integrations"])

PROVIDERS = {
    "linkedin": {
        "label": "LinkedIn",
        "env": ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_REDIRECT_URI"],
        "scopes": ["openid", "profile", "w_member_social"],
        "description": "Draft and publish posts to an authorized LinkedIn profile or organization.",
    },
    "facebook": {
        "label": "Facebook",
        "env": ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
        "scopes": ["pages_show_list", "pages_read_engagement", "pages_manage_posts"],
        "description": "Draft and publish posts to a Facebook Page you manage.",
    },
    "gmail": {
        "label": "Gmail",
        "env": ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET", "GOOGLE_OAUTH_REDIRECT_URI"],
        "scopes": ["openid", "email", "https://www.googleapis.com/auth/gmail.send"],
        "description": "Compose, save drafts, and send business email after review.",
    },
}

FRONTEND_RETURN = "https://kyla-ai.onrender.com/connected-apps.html"


def _env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise HTTPException(status_code=503, detail=f"Backend configuration is missing {name}.")
    return value


def _fernet() -> Fernet:
    try:
        return Fernet(_env("KYLA_TOKEN_ENCRYPTION_KEY").encode())
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=503, detail="Token encryption key is invalid.") from exc


def _state_sign(payload: dict) -> str:
    raw = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode()
    encoded = base64.urlsafe_b64encode(raw).decode().rstrip("=")
    sig = hmac.new(_env("KYLA_OAUTH_STATE_SECRET").encode(), encoded.encode(), hashlib.sha256).digest()
    signature = base64.urlsafe_b64encode(sig).decode().rstrip("=")
    return encoded + "." + signature


def _state_verify(state: str) -> dict:
    try:
        encoded, signature = state.split(".", 1)
        expected = hmac.new(_env("KYLA_OAUTH_STATE_SECRET").encode(), encoded.encode(), hashlib.sha256).digest()
        actual = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
        if not hmac.compare_digest(expected, actual):
            raise ValueError("signature mismatch")
        raw = base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4))
        payload = json.loads(raw)
        if int(payload["exp"]) < int(time.time()) or payload.get("provider") != "linkedin":
            raise ValueError("expired or invalid state")
        payload["owner_id"] = str(UUID(payload["owner_id"]))
        return payload
    except Exception as exc:
        raise HTTPException(status_code=400, detail="OAuth state is invalid or expired.") from exc


async def _authenticated_user(request: Request) -> dict:
    authorization = request.headers.get("authorization", "")
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Sign in to KYLA before connecting an app.")
    access_token = authorization.split(" ", 1)[1].strip()
    if not access_token:
        raise HTTPException(status_code=401, detail="A valid KYLA access token is required.")
    base = _env("SUPABASE_URL").rstrip("/")
    anon = _env("SUPABASE_ANON_KEY")
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(
                base + "/auth/v1/user",
                headers={"apikey": anon, "Authorization": "Bearer " + access_token},
            )
        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="Your KYLA session is invalid or expired. Sign in again.")
        user = response.json()
        user_id = str(UUID(user["id"]))
        return {"id": user_id, "email": user.get("email", "")}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Could not validate the KYLA session.") from exc


def _db_headers() -> dict:
    key = _env("SUPABASE_SERVICE_ROLE_KEY")
    return {"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json"}


async def _db_request(method: str, path: str, *, params=None, body=None, prefer=None):
    base = _env("SUPABASE_URL").rstrip("/") + "/rest/v1/"
    headers = _db_headers()
    if prefer:
        headers["Prefer"] = prefer
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.request(method, base + path, headers=headers, params=params, json=body)
    if response.status_code >= 400:
        # Avoid echoing DB responses which might contain sensitive values.
        raise HTTPException(status_code=502, detail="Secure connection storage failed.")
    return response.json() if response.content else None


@router.get("/status")
async def integration_status():
    providers = {}
    for key, item in PROVIDERS.items():
        missing = [name for name in item["env"] if not os.getenv(name)]
        providers[key] = {
            "label": item["label"], "configured": not missing, "connected": False,
            "missing": missing, "scopes": item["scopes"], "description": item["description"],
            "state": "Needs developer credentials" if missing else "OAuth setup ready",
        }
    return {"providers": providers, "publishing_enabled": False,
            "notice": "OAuth account linking is being enabled; publishing requires separate approved actions."}


@router.get("/requirements")
async def integration_requirements():
    return {
        "linkedin": "Create a LinkedIn Developer app, enable Sign In with LinkedIn and Share on LinkedIn, set the redirect URI, and request organization permissions if publishing to a company page.",
        "facebook": "Create a Meta Developer app, add Facebook Login, configure the OAuth redirect URI, and obtain approved Page permissions for the target Page.",
        "gmail": "Create a Google Cloud OAuth client, configure the redirect URI, and enable the Gmail API. Gmail send scope may require OAuth consent verification.",
        "security": "Provider tokens are encrypted before backend-only persistence; per-user ownership is derived from validated KYLA sessions.",
    }


@router.get("/connections")
async def list_connections(request: Request):
    user = await _authenticated_user(request)
    rows = await _db_request("GET", "kyla_connected_accounts",
        params={"select": "id,provider,provider_account_id,account_label,granted_scopes,created_at",
                "owner_id": "eq." + user["id"]})
    return {"connections": rows or []}


@router.post("/linkedin/connect")
async def linkedin_connect(request: Request):
    user = await _authenticated_user(request)
    client_id = _env("LINKEDIN_CLIENT_ID")
    redirect_uri = _env("LINKEDIN_REDIRECT_URI")
    state = _state_sign({"provider": "linkedin", "owner_id": user["id"], "exp": int(time.time()) + 600})
    query = urlencode({
        "response_type": "code", "client_id": client_id, "redirect_uri": redirect_uri,
        "state": state, "scope": "openid profile w_member_social",
    })
    return {"authorization_url": "https://www.linkedin.com/oauth/v2/authorization?" + query}


@router.get("/linkedin/callback")
async def linkedin_callback(code: str | None = None, state: str | None = None,
                           error: str | None = None, error_description: str | None = None):
    if error:
        return RedirectResponse(FRONTEND_RETURN + "?oauth=linkedin_error", status_code=303)
    if not code or not state:
        raise HTTPException(status_code=400, detail="LinkedIn callback is missing code or state.")
    state_payload = _state_verify(state)
    client_id = _env("LINKEDIN_CLIENT_ID")
    client_secret = _env("LINKEDIN_CLIENT_SECRET")
    redirect_uri = _env("LINKEDIN_REDIRECT_URI")
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            token_response = await client.post("https://www.linkedin.com/oauth/v2/accessToken",
                data={"grant_type": "authorization_code", "code": code, "redirect_uri": redirect_uri,
                      "client_id": client_id, "client_secret": client_secret},
                headers={"Content-Type": "application/x-www-form-urlencoded"})
            if token_response.status_code != 200:
                raise HTTPException(status_code=502, detail="LinkedIn token exchange failed. Check app credentials and redirect URI.")
            token_data = token_response.json()
            access_token = token_data.get("access_token")
            if not access_token:
                raise HTTPException(status_code=502, detail="LinkedIn did not return an access token.")
            profile_response = await client.get("https://api.linkedin.com/v2/userinfo",
                headers={"Authorization": "Bearer " + access_token})
            if profile_response.status_code != 200:
                raise HTTPException(status_code=502, detail="LinkedIn profile lookup failed.")
            profile = profile_response.json()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Unable to complete LinkedIn authorization.") from exc

    owner_id = state_payload["owner_id"]
    account_id = profile.get("sub")
    if not account_id:
        raise HTTPException(status_code=502, detail="LinkedIn profile response lacked account identity.")
    expires_in = int(token_data.get("expires_in", 0))
    expires_at = (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat() if expires_in else None
    cipher = _fernet()
    record = {
        "owner_id": owner_id, "provider": "linkedin", "provider_account_id": account_id,
        "account_label": profile.get("name") or profile.get("email") or "LinkedIn account",
        "access_token_ciphertext": cipher.encrypt(access_token.encode()).decode(),
        "refresh_token_ciphertext": cipher.encrypt(token_data["refresh_token"].encode()).decode()
            if token_data.get("refresh_token") else None,
        "token_expires_at": expires_at,
        "granted_scopes": token_data.get("scope", "openid profile w_member_social").split(),
        "metadata": {"name": profile.get("name"), "email": profile.get("email"),
                     "picture": profile.get("picture")},
        "connected_by": owner_id, "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await _db_request("POST", "kyla_connected_accounts",
        params={"on_conflict": "owner_id,provider,provider_account_id"},
        body=record, prefer="resolution=merge-duplicates,return=minimal")
    return RedirectResponse(FRONTEND_RETURN + "?oauth=linkedin_connected", status_code=303)


@router.delete("/connections/{provider}")
async def disconnect_provider(provider: str, request: Request):
    if provider not in PROVIDERS:
        raise HTTPException(status_code=404, detail="Unknown provider.")
    user = await _authenticated_user(request)
    await _db_request("DELETE", "kyla_connected_accounts",
        params={"owner_id": "eq." + user["id"], "provider": "eq." + provider},
        prefer="return=minimal")
    return {"disconnected": provider}


@router.get("/health")
async def integrations_health():
    return {"oauth_routes": "available", "linkedin_connect": "POST /integrations/linkedin/connect",
            "connections": "GET /integrations/connections"}
