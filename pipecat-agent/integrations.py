"""KYLA Connected Apps integration scaffold.

Admin-only endpoints expose configured provider status and integration requirements.
Actual OAuth/token workflows are intentionally gated until admin auth + durable
credential storage are configured; never persist provider tokens in process memory.
"""
import os
from fastapi import APIRouter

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

@router.get("/status")
async def integration_status():
    providers = {}
    for key, item in PROVIDERS.items():
        missing = [name for name in item["env"] if not os.getenv(name)]
        providers[key] = {
            "label": item["label"],
            "configured": not missing,
            "connected": False,
            "missing": missing,
            "scopes": item["scopes"],
            "description": item["description"],
            "state": "Needs developer credentials" if missing else "Credentials configured; OAuth/token storage setup required",
        }
    return {
        "providers": providers,
        "publishing_enabled": False,
        "notice": "KYLA must be secured with admin authentication and durable encrypted OAuth token storage before provider publishing is enabled.",
    }

@router.get("/requirements")
async def integration_requirements():
    return {
        "linkedin": "Create a LinkedIn Developer app, enable Sign In with LinkedIn and Share on LinkedIn, set the redirect URI, and request organization permissions if publishing to a company page.",
        "facebook": "Create a Meta Developer app, add Facebook Login, configure the OAuth redirect URI, and obtain approved Page permissions for the target Page.",
        "gmail": "Create a Google Cloud OAuth client, configure the redirect URI, and enable the Gmail API. Gmail send scope may require OAuth consent verification.",
        "security": "Set credentials as Render backend environment variables. Do not put secrets in browser JavaScript or commit them to GitHub. Provider tokens require a persistent encrypted database and authenticated admin session.",
    }
