from fastapi import APIRouter, Request
from fastapi.responses import RedirectResponse
from app.core.oauth import oauth
from app.core.config import settings
from app.services.supabase_repo import save_connection

router = APIRouter()


@router.get("/google/login")
async def google_login(request: Request):
    redirect_uri = request.url_for("google_callback")
    return await oauth.google.authorize_redirect(request, str(redirect_uri))


@router.get("/google/callback")
async def google_callback(request: Request):
    token = await oauth.google.authorize_access_token(request)
    user_id = "demo-user"  # Replace with real user session
    save_connection(user_id, "google", token.get("access_token", ""), token.get("refresh_token"))
    return RedirectResponse(url="/")


@router.get("/slack/login")
async def slack_login(request: Request):
    redirect_uri = request.url_for("slack_callback")
    # If the app is not distributed, Slack requires a specific team/workspace
    # Pass the optional team parameter when provided
    if settings.slack_team_id:
        return await oauth.slack.authorize_redirect(request, str(redirect_uri), team=settings.slack_team_id)
    return await oauth.slack.authorize_redirect(request, str(redirect_uri))


@router.get("/slack/callback")
async def slack_callback(request: Request):
    token = await oauth.slack.authorize_access_token(request)
    user_id = "demo-user"
    save_connection(user_id, "slack", token.get("access_token", ""), token.get("refresh_token"))
    return RedirectResponse(url="/")


@router.get("/taiga/login")
async def taiga_login(request: Request):
    if not hasattr(oauth, "taiga"):
        return {"message": "Taiga OAuth not configured"}
    redirect_uri = request.url_for("taiga_callback")
    return await oauth.taiga.authorize_redirect(request, str(redirect_uri))


@router.get("/taiga/callback")
async def taiga_callback(request: Request):
    if not hasattr(oauth, "taiga"):
        return {"message": "Taiga OAuth not configured"}
    token = await oauth.taiga.authorize_access_token(request)
    user_id = "demo-user"
    save_connection(user_id, "taiga", token.get("access_token", ""), token.get("refresh_token"))
    return RedirectResponse(url="/")


