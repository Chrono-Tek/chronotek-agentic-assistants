#!/usr/bin/env python3
"""Validate a Chronotek Operations Dashboard 'brief' slot JSON payload.

Checks:
- Compact UTF-8 JSON size <= 63,000 bytes (hard platform limit: 65,536 bytes)
- Required top-level keys and bottomSlot ("cac" | "travel")
- Required details keys, 9 attention group keys, 6 kpi group keys
- 12-key Event contract on every item in details.events
- No raw GPS coordinates or dollar amounts in notes/rendered strings

Usage:
    python3 validate_dashboard_slot.py /path/to/snapshot.json
"""
import json
import re
import sys
from pathlib import Path

SOFT_LIMIT = 63000
HARD_LIMIT = 65536

REQUIRED_TOP_KEYS = [
    "asOf", "company", "region", "weekLabel", "bottomSlot", "headline",
    "attention", "alerts", "missedByDay", "onClock", "coverage", "overtime",
    "breakCompliance", "trends", "notes", "compliance", "details",
]

REQUIRED_ATT_KEYS = {
    "missedClockOut", "travel", "gps", "late", "noShow",
    "missedShifts", "notClockedIn", "unfilled", "bcReview",
}

REQUIRED_KPI_KEYS = {
    "onClock", "shiftsToday", "notClockedIn",
    "alerts", "payrollBlockers", "overtimeEarned",
}

EVENT_REQUIRED_TYPES = {
    "kind": str,
    "type": str,
    "cat": str,
    "emp": int,
    "job": int,
    "date": str,
    "when": str,
    "whenUtc": str,
    "sev": str,
    "status": str,
    "reviewed": int,
    "open": int,
}

COORD_RE = re.compile(r"-?\b\d{1,3}\.\d{5,}\b")
MONEY_RE = re.compile(r"\$\s?\d")


def validate(data: dict) -> tuple[list[str], list[str], int]:
    errors: list[str] = []
    warnings: list[str] = []

    compact = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    size = len(compact)
    if size > HARD_LIMIT:
        errors.append(f"Compact JSON is {size:,} bytes (exceeds hard limit {HARD_LIMIT:,}).")
    elif size > SOFT_LIMIT:
        warnings.append(f"Compact JSON is {size:,} bytes (exceeds target cap {SOFT_LIMIT:,}; shrink detail caps).")

    for k in REQUIRED_TOP_KEYS:
        if k not in data:
            errors.append(f"Missing top-level key: {k}")

    bs = data.get("bottomSlot")
    if bs not in ("cac", "travel"):
        errors.append(f"bottomSlot must be 'cac' or 'travel', got {bs!r}")

    details = data.get("details")
    if not isinstance(details, dict):
        errors.append("details must be a JSON object")
        return errors, warnings, size

    for dk in ("asOf", "tz", "people", "jobs", "schedules", "events", "attention", "heat", "kpi"):
        if dk not in details:
            errors.append(f"Missing details.{dk}")

    att = details.get("attention", [])
    if isinstance(att, list):
        att_keys = {x.get("key") for x in att if isinstance(x, dict)}
        missing_att = REQUIRED_ATT_KEYS - att_keys
        if missing_att:
            errors.append(f"Missing details.attention keys: {sorted(missing_att)}")
    elif isinstance(att, dict):
        missing_att = REQUIRED_ATT_KEYS - set(att.keys())
        if missing_att:
            errors.append(f"Missing details.attention keys: {sorted(missing_att)}")

    kpi = details.get("kpi", [])
    if isinstance(kpi, list):
        kpi_keys = {x.get("key") for x in kpi if isinstance(x, dict)}
        missing_kpi = REQUIRED_KPI_KEYS - kpi_keys
        if missing_kpi:
            errors.append(f"Missing details.kpi keys: {sorted(missing_kpi)}")
    elif isinstance(kpi, dict):
        missing_kpi = REQUIRED_KPI_KEYS - set(kpi.keys())
        if missing_kpi:
            errors.append(f"Missing details.kpi keys: {sorted(missing_kpi)}")

    events = details.get("events", [])
    if isinstance(events, list):
        for i, ev in enumerate(events):
            if not isinstance(ev, dict):
                errors.append(f"details.events[{i}] is not an object")
                continue
            for ek, etype in EVENT_REQUIRED_TYPES.items():
                if ek not in ev:
                    errors.append(f"details.events[{i}] missing required key '{ek}'")
                elif not isinstance(ev[ek], etype) or isinstance(ev[ek], bool):
                    errors.append(f"details.events[{i}].{ek} must be {etype.__name__}, got {type(ev[ek]).__name__}")

    notes = data.get("notes", [])
    if isinstance(notes, list):
        for i, n in enumerate(notes):
            if isinstance(n, str):
                if COORD_RE.search(n):
                    errors.append(f"notes[{i}] appears to contain raw GPS coordinates")
                if MONEY_RE.search(n):
                    errors.append(f"notes[{i}] appears to contain a dollar amount")

    return errors, warnings, size


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: validate_dashboard_slot.py <snapshot.json>", file=sys.stderr)
        return 2
    p = Path(sys.argv[1])
    data = json.loads(p.read_text(encoding="utf-8"))
    errors, warnings, size = validate(data)
    print(f"Slot size: {size:,} bytes (soft cap {SOFT_LIMIT:,}, hard limit {HARD_LIMIT:,})")
    for w in warnings:
        print(f"WARN: {w}")
    for e in errors:
        print(f"ERROR: {e}")
    if errors:
        return 1
    print("OK: dashboard brief slot is valid.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
