from fastapi import APIRouter, HTTPException
import httpx
from app.core.config import settings
from app.services.supabase_repo import save_summary
from datetime import datetime, timedelta, timezone
try:
    from langchain_community.llms import Ollama
    _HAS_LANGCHAIN_OLLAMA = True
except Exception:
    _HAS_LANGCHAIN_OLLAMA = False

router = APIRouter()


@router.post("/summarize")
async def summarize(payload: dict) -> dict:
    text = payload.get("text", "").strip()
    if not text:
        return {"summary": "", "message": "No text provided"}

    prompt = f"Summarize succinctly with key bullets and action items.\n\n{text}"

    if _HAS_LANGCHAIN_OLLAMA:
        try:
            llm = Ollama(model="llama3:8b", base_url=settings.ollama_base_url)
            summary = llm.invoke(prompt)
        except Exception as e:
            summary = None
        if summary is not None:
            try:
                now = datetime.now(timezone.utc)
                save_summary("demo-user", (now - timedelta(days=1)).isoformat(), now.isoformat(), summary)
            except Exception:
                pass
            return {"summary": summary}

    # Fallback: call local Ollama HTTP API
    base_url = settings.ollama_base_url
    if not base_url:
        raise HTTPException(status_code=500, detail="OLLAMA_BASE_URL not configured")
    try:
        async with httpx.AsyncClient(base_url=base_url, timeout=60) as client:
            resp = await client.post("/api/generate", json={"model": "llama3:8b", "prompt": prompt, "stream": False})
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"Ollama error: {str(e)}")
    summary = data.get("response", "")
    try:
        now = datetime.now(timezone.utc)
        save_summary("demo-user", (now - timedelta(days=1)).isoformat(), now.isoformat(), summary)
    except Exception:
        pass
    return {"summary": summary}


