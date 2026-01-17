from fastapi import APIRouter
from app.jobs.digest import generate_daily_digest

router = APIRouter()


@router.get("/today")
async def today_digest() -> dict:
    return generate_daily_digest()


