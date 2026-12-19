---
kind: profile
---

On 2026-11-17 at 11:14 PM ET, Chronotek replaced update_employee_app_settings with update_employee. The connector is still 53 tools. update_employee has two independent sections. section=app_settings is the same complete three-value TimeTile scan state as before (prompt_for_time_tile_scan, require_scan_at_clock_in, require_scan_at_clock_out; both requirements must be false if prompting is off). section=language sets one employee language: read get_employees (operation=detail) first (detail now includes language choices), show the current and proposed language by display name, write only after the owner approves that exact language_key (one canonical active key from supportedLanguages), call once, and on an unknown outcome read back and never retry without fresh approval. App settings follow the same write rules after reading get_employees (operation=app_settings).
