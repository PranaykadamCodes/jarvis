from datetime import datetime, timedelta, timezone


def generate_daily_digest() -> dict:
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=1)).isoformat()
    end = now.isoformat()
    # Placeholder: fetch items from connectors and compose a digest
    return {
        "window": {"start": start, "end": end},
        "emails": [],
        "meetings": [],
        "tasks": [],
        "mentions": [],
    }


