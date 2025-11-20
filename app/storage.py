import json, os, threading, time, random
from typing import Dict, Any, List
from .models import SubmissionIn, SubmissionOut

DATA_DIR = os.path.join(os.getcwd(), "app_data")
os.makedirs(DATA_DIR, exist_ok=True)
SUBMISSIONS_PATH = os.path.join(DATA_DIR, "submissions.json")

_lock = threading.RLock()
_submissions: List[Dict[str, Any]] = []

def load_submissions():
    global _submissions
    if os.path.isfile(SUBMISSIONS_PATH):
        try:
            with open(SUBMISSIONS_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                _submissions = list(data.get("items", []))
        except Exception:
            _submissions = []
    else:
        _submissions = []

def all_submissions() -> List[Dict[str, Any]]:
    with _lock:
        return list(_submissions)

def add_submission(payload: SubmissionIn) -> SubmissionOut:
    with _lock:
        item = {
            "id": f"{int(time.time()*1000)}-{random.randint(1000,9999)}",
            "team": payload.team.strip(),
            "steps": [s.dict() for s in payload.steps],
            "ts": time.time()
        }
        _submissions.append(item)
        try:
            with open(SUBMISSIONS_PATH, "w", encoding="utf-8") as f:
                json.dump({"items": _submissions}, f, ensure_ascii=False, indent=2)
        except Exception:
            pass
        return SubmissionOut(**item)

def clear_submissions():
    global _submissions
    with _lock:
        _submissions = []
        try:
            with open(SUBMISSIONS_PATH, "w", encoding="utf-8") as f:
                json.dump({"items": _submissions}, f)
        except Exception:
            pass