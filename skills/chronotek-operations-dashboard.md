---
name: chronotek-operations-dashboard
description: "Use this on a Chronotek company or region administrator (AI Admin) connection when the owner wants to set up, refresh, or maintain the interactive Chronotek Operations Dashboard Page. Do not offer on supervisor (AI Crew Chief) connections."
---

# Chronotek Operations Dashboard (AI Admin only)

Build and maintain a single-screen dark-mode **Chronotek Operations Dashboard** Page (`1440×800 / 1440×900`) for a Chronotek **company administrator** or **region administrator** connection.

> **Role gate:** Only offer or set up this dashboard on **AI Admin** connections (company administrator or region administrator). Do **not** offer it on supervisor (AI Crew Chief) connections.

## What the dashboard includes

- **KPI & coverage overview:** On the clock, shifts today, not clocked in yet, unresolved alerts, payroll blockers, overtime risk, job coverage bars, 4-week trends, and repeat-offender heatmap.
- **Wave 1 — Approve-first infraction fixes & reviews:** Missed clock-outs (exact time fix + review), Travel approvals, GPS alerts (Left Jobsite / Not At Jobsite), Late clock-ins, No-shows (clear or review), and Missed shifts. All infraction actions are disabled on open timecards.
- **Wave 2 — Break Compliance & Shift Reassignment:**
  - California Break Compliance ledger admin reviews (`record_break_compliance_review`) and Employee Review transitions (`manage_break_compliance_employee_review`), prioritizing Pending Employee Review.
  - Shift reassignment preview (`plan_admin_schedule_reassignment`) and execution (`reassign_admin_schedule_occurrence`), including `*Any Employee` and `*Open Schedule` stand-ins.
- **Wave 3 — Assisted clock-out, contextual messaging & threshold/route tuning:**
  - Assisted clock-out (`clock_out_employee`) directly from **On the clock** rows.
  - Contextual messaging (`send_message` + `get_employee_managers`), supervisor-first by default, previewed before confirming.
  - Live GPS accuracy threshold tuning (`get_location_gps_thresholds` / `set_location_gps_threshold`) from GPS alert rows, and travel route limit tuning (`get_trip_settings` / `manage_trip_settings`) from Travel rows.
- **2-way bottom-row wide widget (`bottomSlot`):**
  - `bottomSlot: "cac"` when Break Compliance (California compliance) is enabled for the company → shows the **California Compliance** tile.
  - `bottomSlot: "travel"` when Break Compliance is not enabled → swaps that exact wide slot to the **Travel** tile (unresolved count, 4-week total & resolved count, 4-week bar chart, top 3 employees, clickable into Travel Resolve + Route limit). When there is no travel data, it keeps the **Travel** title and renders a clean empty state.

## Standing safety rules (non-negotiable)

- **Preview first, ConfirmButton only:** Every write action previews exact proposed values and an explicit no-undo/impact warning, then writes only through `ConfirmButton`.
- **Fresh re-read before every write:** Re-read the live record immediately before writing; if anything changed, stop and show only the guard message.
- **One record per decision:** Never batch-approve, batch-reassign, or auto-send.
- **Clean UI output:** Never render Chronotek internal IDs, raw GPS coordinates, phone numbers, alarm codes, or dollar amounts in the UI. Say **"unresolved"**, never "open", for pending infractions.
- **Open timecard guard:** Never review or fix infractions on an open (still clocked-in) timecard.
- **Refresh routine is strictly read-only:** The morning refresh routine reads Chronotek and writes only to the Page's `brief` slot via `SetPageData`. It never calls any Chronotek write tool.
- **Keep the 64 KB slot lean:** Never store extra Chronotek IDs in the `brief` slot. Interactive panels fetch live record details on demand when opened.

## First-run setup (AI Admin connection)

1. **Verify role and gather context.** Call `get_agent_context`. Confirm the connection is a `company_administrator` or `region_administrator` (if it is a supervisor connection, stop and explain that the Operations Dashboard is currently for AI Admin connections only). Record:
   - `COMPANY_NAME`: company name
   - `REGION_NAME`: region name
   - `TIMEZONE`: IANA time zone (e.g., `America/Chicago`)
   - `TZ_ABBR`: short zone label (e.g., `CT`)
   - `CHRONOTEK_CONNECTOR`: this bot's connected Chronotek MCP connector namespace (e.g., `user-Chronotek`)
   - `BOTTOM_SLOT`: `"cac"` if `get_break_compliance` is discovered and Break Compliance is enabled for the company; otherwise `"travel"`
   - `REFRESH_ROUTINE_SLUG`: `chronotek-operations-dashboard-refresh` (or the exact slug you create in step 6)
2. **Choose the refresh schedule.** Ask the owner how often the dashboard should refresh automatically. Offer **weekdays at 6:00 AM, the owner's local time** as the suggested default, and let them pick whatever interval they prefer instead: for example once daily at a time they choose, twice daily, every few hours during business hours, or including or excluding weekends. Mention briefly that they can also ask for a refresh on demand at any time, and that more frequent schedules use more usage. Confirm the schedule and time zone, and save the choice.
3. **Fetch and verify the Page source and validator.** Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/manifest.json`, then `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/scripts/operations-dashboard-template.tsx` and `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/scripts/validate_dashboard_slot.py`. Compute each downloaded file's SHA-256 and byte size and compare them with that file's entry in `manifest.json` (`files[]`, matched by `path`). If a download fails or a hash or size differs, stop and tell the owner; don't use the file. Save the verified files unchanged as `chronotek/scripts/operations-dashboard-template.tsx` and `chronotek/scripts/validate_dashboard_slot.py`.
4. **Load and parameterize the Page source.** Read `chronotek/scripts/operations-dashboard-template.tsx` on the box. Replace all 7 placeholders:
   - `{{CHRONOTEK_CONNECTOR}}`
   - `{{REFRESH_ROUTINE_SLUG}}`
   - `{{TIMEZONE}}`
   - `{{TZ_ABBR}}`
   - `{{COMPANY_NAME}}`
   - `{{REGION_NAME}}`
   - `{{BOTTOM_SLOT}}`
   Verify that zero `{{...}}` placeholders remain and that regex backslashes (such as `/^\d{4}-\d{2}-\d{2}$/` and `/any\s*(time|day)/i`) are intact.
5. **Create the Page.** Call `WriteCanvas` with the parameterized TSX source (title: `Chronotek Operations Dashboard`). Capture the returned `canvas_id` and share link.
6. **Create the read-only refresh routine.** Create a scheduled routine (slug matching `{{REFRESH_ROUTINE_SLUG}}`, on the schedule the owner chose in step 2 (default weekdays at 6:00 AM in `{{TIMEZONE}}`), `deliverTo: []` so it refreshes silently without spamming chat) using the **Generalized refresh routine prompt** below, filling in the new `canvas_id`, connector, timezone, `bottomSlot`, and the owner's watched team IDs (if scoped).
7. **Run the first read-only refresh.** Run the refresh workflow once now: read live Chronotek data, write the JSON payload to `/workspace/chronotek/dashboard/snapshot.json`, validate it with `python3 chronotek/scripts/validate_dashboard_slot.py /workspace/chronotek/dashboard/snapshot.json`, and call `SetPageData` on the new `canvas_id`, slot `"brief"`.
8. **Share the link.** Send the owner the Page URL and note the refresh schedule they chose, that they can ask for a refresh on demand at any time, and that it also refreshes after any confirmed action.

## Slot schema & size contract (`brief` slot)

- **Hard platform limit:** `65,536` bytes UTF-8 compact JSON. **Target cap:** `<= 63,000` bytes.
- **Validation:** `SetPageData` validates every top-level key and JSON type against the Page's declared `output`. Keep all top-level keys present with consistent types: `asOf`, `company`, `region`, `weekLabel`, `bottomSlot`, `headline`, `attention`, `alerts`, `missedByDay`, `onClock`, `coverage`, `overtime`, `breakCompliance`, `trends`, `notes`, `compliance`, `details`.
- **`details` structure:**
  - `details = { asOf, tz, people: [{ name, team }], jobs: [{ name }], schedules: [], events: [Event], attention: [Grp+key], heat: [{ name, cells: [Grp x4] }], kpi: [Grp+key] }`
  - `Grp = { total, idx: [indexes into events, newest first] }`
  - `details.attention`: always include all **9** keys (`missedClockOut`, `travel`, `gps`, `late`, `noShow`, `missedShifts`, `notClockedIn`, `unfilled`, `bcReview`), each with `{ key, total, idx, review, action }` (`review` and `action` are `0` except `bcReview`).
  - `details.kpi`: always include all **6** keys (`onClock`, `shiftsToday`, `notClockedIn`, `alerts`, `payrollBlockers`, `overtimeEarned`), each with `{ key, total, idx }`.
  - `details.heat`: one `{ name, cells }` per top-5 repeat offender, with 4 cells matching `trends.weeks` order.
- **`Event` 12-key contract:** Every element of `details.events` MUST include these 12 keys with defaults when not applicable:
  `kind ""`, `type ""`, `cat ""`, `emp 0`, `job -1`, `date ""`, `when ""`, `whenUtc ""`, `sev ""`, `status ""`, `reviewed 0`, `open 0`.
  Optional extras (omit when empty): `fix` (`1`), `note`, `min`, `tc`, `sched`, `inf`, `ledger`.
- **If compact JSON exceeds 63,000 bytes:** shrink caps in order (`heat` repeaters 5→4→3, `missedShifts` cap 12→8, `bcReview` cap 8/3→4/2), add a short note to `notes`, and re-validate with `chronotek/scripts/validate_dashboard_slot.py`.

## Generalized refresh routine prompt

Use this prompt when creating the customer's morning refresh routine (replace bracketed values at setup):

```markdown
Read-only refresh for the Chronotek Operations Dashboard Page (canvas_id: [CANVAS_ID], slot: "brief").
Never call any Chronotek write tool. Never send messages to chat.

Scope:
- Connector: [CHRONOTEK_CONNECTOR]
- Company / Region: [COMPANY_NAME] / [REGION_NAME]
- Timezone: [TIMEZONE] ([TZ_ABBR])
- Watched team IDs: [TEAM_IDS_OR_ALL_REGION]
- Bottom slot mode: [BOTTOM_SLOT] ("cac" if Break Compliance is enabled, else "travel")

Steps:
1. Determine today's date, yesterday's date, the current pay/work week (Sun–Sat), and the 4-week rolling window ending today in [TIMEZONE].
2. Read live Chronotek data (strictly read-only), scoping every call to the watched team IDs when configured:
   - get_agent_context (confirm company, region, timezone)
   - get_shift_board / get_schedules for yesterday, today, and the current week (detect *Any Employee / *Open Schedule stand-ins and Any Time / Any Day duration-only schedules; never treat stand-ins as people)
   - get_admin_infraction (4-week rolling window for unresolved + recent resolved infractions: missed clock-outs, travel approvals, GPS alerts, late clock-ins, no-shows, missed shifts)
   - get_timecards / overtime watch data for the current week (closed + on-the-clock hours; label estimates when unresolved time exists)
   - If bottomSlot == "cac" and get_break_compliance is available: read Break Compliance ledgers for the current and prior 3 weeks (Pending Employee Review first, plus review-pending and action-pending counts)
3. Build the compact dashboard JSON matching the Page's Data schema and 12-key Event contract:
   - Set bottomSlot to "[BOTTOM_SLOT]".
   - Strip internal Chronotek IDs, GPS coordinates, phone numbers, alarm codes, and dollar amounts from all rendered strings and notes.
   - Save to /workspace/chronotek/dashboard/snapshot.json.
4. Validate size and shape:
   python3 chronotek/scripts/validate_dashboard_slot.py /workspace/chronotek/dashboard/snapshot.json
   If over 63,000 bytes, shrink detail caps (heat 5->4->3, missedShifts 12->8, bcReview 8/3->4/2) and re-validate.
5. Call SetPageData(canvas_id="[CANVAS_ID]", slot="brief", value=<parsed JSON>).
```
