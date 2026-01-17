from qdrant_client import QdrantClient
from supabase import create_client, Client as SupabaseClient
from app.core.config import settings


def get_supabase_client() -> SupabaseClient | None:
    if not settings.supabase_url or not settings.supabase_anon_key:
        return None
    return create_client(settings.supabase_url, settings.supabase_anon_key)


def get_qdrant_client() -> QdrantClient:
    return QdrantClient(url=settings.qdrant_url)


