---
kind: profile
---

On 2026-11-19 Chronotek added two administrator tools for route defaults (server 9.1.0, 55 tools): get_trip_settings reads one directional route's travel auto-approval limits, stored Google estimate and regional buffer (by template or ordered from/to jobs, never a list), and manage_trip_settings runs one update_defaults or refresh_estimate with confirmed=true only after the owner approves exact values. Defaults use the stored estimate plus a regional buffer because live lookups per trip cost too much; the goal is tuning route limits from real trips so fewer overages need approval. The own-settings tools also gained section=language for the owner's own language.
