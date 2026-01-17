from authlib.integrations.starlette_client import OAuth
from starlette.requests import Request
from app.core.config import settings


def create_oauth() -> OAuth:
    oauth = OAuth()

    oauth.register(
        name="google",
        client_id=settings.google_client_id or "",
        client_secret=settings.google_client_secret or "",
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={
            "scope": "openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/calendar.readonly",
            "prompt": "consent",
            "access_type": "offline",
        },
    )

    oauth.register(
        name="slack",
        client_id=settings.slack_client_id or "",
        client_secret=settings.slack_client_secret or "",
        authorize_url="https://slack.com/oauth/v2/authorize",
        access_token_url="https://slack.com/api/oauth.v2.access",
        api_base_url="https://slack.com/api/",
        client_kwargs={
            "scope": "channels:read chat:write im:read users:read users:read.email",
        },
    )

    # Taiga placeholder (fill in when client creds available)
    if settings.taiga_client_id and settings.taiga_client_secret:
        oauth.register(
            name="taiga",
            client_id=settings.taiga_client_id,
            client_secret=settings.taiga_client_secret,
            authorize_url=f"{settings.taiga_base_url}/auth/authorize",
            access_token_url=f"{settings.taiga_base_url}/auth/token",
            api_base_url=settings.taiga_base_url,
            client_kwargs={"scope": "read"},
        )

    return oauth


oauth = create_oauth()


