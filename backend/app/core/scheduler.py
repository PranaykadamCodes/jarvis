from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from zoneinfo import ZoneInfo

from app.core.config import settings
from app.jobs.digest import generate_daily_digest


def _daily_digest_job() -> None:
    _ = generate_daily_digest()


def create_scheduler() -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler(timezone=ZoneInfo(settings.scheduler_timezone))
    scheduler.add_job(
        _daily_digest_job,
        CronTrigger(hour=7, minute=0),  # 7:00 daily
        id="daily-digest",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
    )
    return scheduler


