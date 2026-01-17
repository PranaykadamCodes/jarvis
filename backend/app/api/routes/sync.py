from fastapi import APIRouter

router = APIRouter()


@router.post("/run")
async def run_sync() -> dict:
    # Trigger a one-off sync (placeholder)
    return {"status": "enqueued"}


