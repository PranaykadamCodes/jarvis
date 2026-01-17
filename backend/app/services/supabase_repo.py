from typing import Optional
from app.services.storage import get_supabase_client


def save_connection(user_id: str, provider: str, access_token: str, refresh_token: Optional[str]) -> None:
    sb = get_supabase_client()
    if not sb:
        return
    sb.table("connections").upsert({
        "user_id": user_id,
        "provider": provider,
        "access_token": access_token,
        "refresh_token": refresh_token,
    }).execute()


def save_summary(user_id: str, window_start: str, window_end: str, summary: str) -> None:
    sb = get_supabase_client()
    if not sb:
        return
    sb.table("summaries").insert({
        "user_id": user_id,
        "window_start": window_start,
        "window_end": window_end,
        "summary": summary,
    }).execute()


