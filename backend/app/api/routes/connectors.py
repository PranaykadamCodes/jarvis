from fastapi import APIRouter

router = APIRouter()


@router.get("/emails")
async def fetch_emails() -> dict:
    return {"items": [], "source": "gmail", "message": "Placeholder for Gmail emails"}


@router.get("/meetings")
async def fetch_meetings() -> dict:
    return {"items": [], "source": "google_calendar", "message": "Placeholder for Calendar events"}


@router.get("/tasks")
async def fetch_tasks() -> dict:
    return {"items": [], "source": "taiga", "message": "Placeholder for Taiga tasks"}


@router.get("/mentions")
async def fetch_mentions() -> dict:
    return {"items": [], "source": "slack", "message": "Placeholder for Slack mentions"}


