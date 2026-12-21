---
name: chronotek-infractions-chart
description: "Use this when the owner wants a multi-week chart of infractions per employee by type (top offenders, repeat patterns) with a CSV."
---
# Chronotek infractions chart ("top offenders")

A chart of infractions per employee by type over several weeks (default 5) plus a per-week heatmap, with a CSV of every row. Good as a weekly routine or for a coaching conversation. Read-only.

## Rules
- Resolution state comes from Chronotek: a row is **unresolved** only when `hasUnresolvedIssues` is true; otherwise it is "not flagged unresolved". Never call an unapproved alert on an unflagged card unresolved.
- Missed schedules come from the schedules (status `missed_schedule`). No-shows and alerts with no reviewable alert say "resolve manually in ETC" (or, on an admin connection, that a `resolve_admin_infraction` (action=clear_no_show) can be proposed; see chronotek-admin-actions).
- **Stand-ins never get a bar.** Rows on *Any Employee (`anyemployee`), *Open Schedule (`openschedules`) or a legacy look-alike (star-prefixed placeholder name) are dropped by the script. An untaken *Any Employee no-show is a team coverage gap; mention coverage gaps in one line, never as a person's offense.
- End date = last fully closed day; nothing later is counted. Never include alarm codes or coordinates.
- **No IDs in what people see.** The chart and the CSV label rows by employee, job, date and type only. The script leaves the `timecard_id` and `alert_id` columns out unless you pass `--with-ids`, which you do only when the owner asks for IDs. In chat, describe items by person, date and job, never by ID.
- Always pass the watched team IDs; admin logins see the whole region.
- Present as facts and patterns ("3 Left Jobsite in 2 weeks, all around the same time"), with coaching ideas as proposals. If misses cluster on second legs of two-site days, call out the schedule design, not the people. If the same GPS miss shows up across several employees at one job, that's a settings observation (chronotek-supervisor-guide "Patterns"), not a people finding.

## Steps
1. `get_infractions` (resolution_state all, watched `team_ids`) for the range, one file per week (`selected_date` inside each week): `chronotek/data/inf_<weekStart>.json`.
2. `get_schedules` with `group_by=employee` and the watched `team_ids` for each week: `chronotek/data/sched_<weekStart>.json` (adds missed-schedule rows and the roster).
3. Optional: `get_shift_detail` for missed shifts, saved as `{timecardId: data}` in `details.json`, to pick up no-show alerts on missed shifts.
4. Get the script (see **Script** below) as `chronotek/scripts/infractions_5wk_plot.py` and run:
```bash
python3 chronotek/scripts/infractions_5wk_plot.py --infractions chronotek/data/inf_*.json --sched chronotek/data/sched_*.json \
  --start <YYYY-MM-DD> --end <YYYY-MM-DD> --out chronotek/out/infractions_<end> \
  --title "<Company> · <Region>: infractions <range>" --team-label "<Team>" --week-start <0=Mon..6=Sun from profile> [--details details.json]
```
5. Check the PNG visually, attach it, and offer the CSV (no ID columns unless the owner asked for them).

## Script
The script is not embedded in this skill. Fetch `scripts/infractions_5wk_plot.py` from the pinned v0.15.2 release:
1. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/manifest.json`.
2. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/scripts/<file>` for each file above, unchanged.
3. Compute each downloaded file's SHA-256 and byte size and compare them with that file's entry in `manifest.json` (`files[]`, matched by `path`). If a download fails or a hash or size differs, do not run the file: tell the owner and stop.
4. Save each verified file unchanged as `chronotek/scripts/<file>` (install `chronotek/scripts/requirements.txt` if the packages are missing). A copy already verified against this release can be reused without downloading again.
