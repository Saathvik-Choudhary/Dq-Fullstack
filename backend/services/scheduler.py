"""Schedule management for recurring DQ runs.

Stores schedule definitions in a JSON file and uses APScheduler
for background cron-based execution.
"""

import json
import uuid
from pathlib import Path
from datetime import datetime, timezone
from typing import Optional

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger

SCHEDULES_FILE = Path(__file__).parent.parent / ".schedules.json"

_scheduler: Optional[BackgroundScheduler] = None


def _load_schedules() -> list[dict]:
    if SCHEDULES_FILE.exists():
        try:
            return json.loads(SCHEDULES_FILE.read_text())
        except (json.JSONDecodeError, OSError):
            return []
    return []


def _save_schedules(schedules: list[dict]):
    SCHEDULES_FILE.write_text(json.dumps(schedules, indent=2))


def get_schedules() -> list[dict]:
    return _load_schedules()


def get_schedule(schedule_id: str) -> Optional[dict]:
    for s in _load_schedules():
        if s["id"] == schedule_id:
            return s
    return None


def create_schedule(name: str, tables: list[str], cron: str, enabled: bool = True) -> dict:
    CronTrigger.from_crontab(cron)

    schedule = {
        "id": str(uuid.uuid4())[:8],
        "name": name,
        "tables": tables,
        "cron": cron,
        "enabled": enabled,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "last_run_at": None,
        "last_status": None,
    }

    schedules = _load_schedules()
    schedules.append(schedule)
    _save_schedules(schedules)

    if enabled:
        _register_job(schedule)

    return schedule


def update_schedule(schedule_id: str, updates: dict) -> Optional[dict]:
    schedules = _load_schedules()
    for i, s in enumerate(schedules):
        if s["id"] == schedule_id:
            if "cron" in updates:
                CronTrigger.from_crontab(updates["cron"])
            schedules[i] = {**s, **updates}
            _save_schedules(schedules)

            _unregister_job(schedule_id)
            if schedules[i].get("enabled", True):
                _register_job(schedules[i])

            return schedules[i]
    return None


def delete_schedule(schedule_id: str) -> bool:
    schedules = _load_schedules()
    filtered = [s for s in schedules if s["id"] != schedule_id]
    if len(filtered) == len(schedules):
        return False
    _save_schedules(filtered)
    _unregister_job(schedule_id)
    return True


def toggle_schedule(schedule_id: str) -> Optional[dict]:
    schedules = _load_schedules()
    for i, s in enumerate(schedules):
        if s["id"] == schedule_id:
            new_enabled = not s["enabled"]
            schedules[i]["enabled"] = new_enabled
            _save_schedules(schedules)

            if new_enabled:
                _register_job(schedules[i])
            else:
                _unregister_job(schedule_id)

            return schedules[i]
    return None


def run_schedule_now(schedule_id: str) -> Optional[dict]:
    schedule = get_schedule(schedule_id)
    if not schedule:
        return None
    _execute_dq_run(schedule["tables"], schedule_id)
    return get_schedule(schedule_id)


def _execute_dq_run(tables: list[str], schedule_id: Optional[str] = None):
    """Execute DQ profiling for a list of tables."""
    from backend.services.dqx_profiling import profile_table

    results = []
    for table in tables:
        try:
            result = profile_table(table)
            results.append({"table": table, "status": "completed", "run_id": result.get("run_id")})
        except Exception as e:
            results.append({"table": table, "status": "failed", "error": str(e)})

    if schedule_id:
        schedules = _load_schedules()
        for i, s in enumerate(schedules):
            if s["id"] == schedule_id:
                all_ok = all(r["status"] == "completed" for r in results)
                schedules[i]["last_run_at"] = datetime.now(timezone.utc).isoformat()
                schedules[i]["last_status"] = "completed" if all_ok else "partial_failure"
                break
        _save_schedules(schedules)

    return results


def _register_job(schedule: dict):
    global _scheduler
    if not _scheduler or not _scheduler.running:
        return
    try:
        _scheduler.add_job(
            _execute_dq_run,
            trigger=CronTrigger.from_crontab(schedule["cron"]),
            id=schedule["id"],
            replace_existing=True,
            args=[schedule["tables"], schedule["id"]],
            name=schedule.get("name", schedule["id"]),
        )
    except Exception as e:
        print(f"Failed to register schedule {schedule['id']}: {e}")


def _unregister_job(schedule_id: str):
    global _scheduler
    if not _scheduler or not _scheduler.running:
        return
    try:
        _scheduler.remove_job(schedule_id)
    except Exception:
        pass


def start_scheduler():
    global _scheduler
    if _scheduler and _scheduler.running:
        return
    _scheduler = BackgroundScheduler()
    _scheduler.start()

    for s in _load_schedules():
        if s.get("enabled", True):
            _register_job(s)

    print(f"Scheduler started with {len(_load_schedules())} schedule(s)")


def stop_scheduler():
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
        _scheduler = None
