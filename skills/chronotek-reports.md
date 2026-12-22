---
name: chronotek-reports
description: "Use this when the owner asks for an overtime watch, a weekly schedule chart, scheduled vs actual, paid hours, time analysis, timecard detail, Week at a Glance, or other Chronotek operational reports, or wants one delivered on a schedule. Dollar reports are in chronotek-financial-reports."
---
# Chronotek reports: OT watch, scheduled vs actual, weekly schedule

Offer reports plainly: "I can run reports for you, like overtime, scheduled vs actual, paid hours or travel time." Every report is read-only. The header carries company · region · team and the date range; times are local with a zone label; plain language.

## Tools (server 7.x)
- Closed-timecard reports come from one tool: `get_supervisor_report(report_type=…, filter={…})` with `report_type` one of `overtime-watch`, `job-hours-variance`, `paid-hours-rollup`, `time-analysis`, `timecard-detail`. Filter keys: `startDate`, `endDate`, `weekStartDate`, `period`, `employeeId`, `customerId`, `locationId`, `jobId`, `grain`, `teamIds`, `page`, `pageSize`. The response is `{slice, rows, hasMore, employeeSubtotals, warnings}`.
- Schedules come from `get_schedules(group_by=employee|job, selected_date, team_ids, employee_ids, job_ids)`. The response has `groups[]`, each with `employee` (or `job`) and `assignments[]`, and each assignment is wrapped as `{assignment:{…}, teamId, teamName, relationship, shiftId, …}`. Use `group_by=employee` for the scripts below; never merge the two groupings.
- Live views: Team Jobs (`get_shift_board`), `get_workforce_summary`, and on admin connections `get_week_at_a_glance` (region-wide, no team filter).
- Pay periods: `get_pay_periods`.
- Break Compliance reports (admin connections where the company has Break Compliance; the tools are hidden otherwise): `get_break_compliance_report` with `compliance_exceptions`, `break_violation_reasons_by_employee` or `split_shift_violations_by_employee`, plus the pay-period summary. Use chronotek-break-compliance for how to read and word them (closed ledgers only, every ledger finalized or not, premium cap).

## Ground rules
- Report tools cover **closed timecards only** and may lag after close. Team Jobs, schedules and Week at a Glance are live. Label sources and keep them separate; never reconcile or subtract one from the other.
- Always pass the watched team IDs (`filter.teamIds` / `team_ids`) when the login can see more teams than the owner watches. Follow `hasMore` before claiming totals.
- Use report numbers exactly as returned; aggregate if needed, never re-derive from clock times. Null means unresolved or unavailable, not zero; `hasUnresolvedTime` means OT isn't computable yet (a clearly labeled estimate is allowed).
- Never use a generic 40-hour OT threshold; use the report's OT fields. For one person's OT, leave out job, customer and location filters. OT-watch rows cover all of a person's work, so quote OT per person, never as a team's hours.
- Filters span up to 62 days. Never include future days in actuals (variance `scheduled` can include the rest of the week). If a tool returns `closed_pay_period_data_restricted`, say so.
- Disclose `hasIncompleteData` / exclusion warnings (for example cards still on the clock excluded). Never sum overlapping teams.
- Never show wage, rate or cost fields; dollar reports run only on request through chronotek-financial-reports.
- **No IDs in reports.** Tables, charts and CSVs meant for people label rows by employee, job or site, team and date, never by Chronotek IDs, full or shortened. If two jobs share a display name, tell them apart by site, customer or schedule window. Add IDs only when the owner asks for them. Keep IDs in working files on the box.
- **Stand-ins aren't people** (chronotek-supervisor-guide section 11). Schedules, Team Jobs, job-hours-variance at employee grain and workforce-summary scheduled figures can include *Any Employee (`anyemployee`), *Open Schedule (`openschedules`) or legacy look-alike rows (star-prefixed placeholder names); actuals, Week at a Glance and OT watch carry no time for them. Show their scheduled minutes as coverage still needing a person, never as anyone's hours; leave them out of headcount, per-person rates, per-employee scheduled vs actual and OT projections; and say when a returned total includes stand-in minutes that can't be separated (Team Jobs day totals, workforce-summary scheduled minutes and `scheduledEmployeeHeadcount`). The scripts below drop them from per-person rows and print them separately.
- **Any Time and Any Day schedules** (chronotek-supervisor-guide section 12). Label them Any Time or Any Day and never print their placeholder start/end times. Use Chronotek's schedule totals; if you add schedules yourself, count each Any Day once (Team Jobs' per-day `scheduledPaidMinutes` repeats it on every day of its range, so one 8h Any Day across Mon–Fri looks like 40h). Compare scheduled duration with actual paid time; never measure late starts, early outs or "past scheduled end" against a placeholder. A missed Any Time reads "the 6h30m Any Time work wasn't done Monday". Observed, not a rule: workforce summary and job-hours-variance left *Any Employee rows out, so an Any Day on *Any Employee may be missing there.
- Ask choices with buttons: team, job, employee, date range, grain, format (chat table, CSV, chart).
- Once the owner likes a report, offer it as a routine (for example "the OT watch every Monday at 8 AM").
- Add "Operational figures; not certified payroll." whenever a report could be mistaken for payroll numbers.

## Overtime watch (chat table)
`get_supervisor_report` `report_type=overtime-watch` for the current week (rows are week-to-date per employee). Table: Employee · Regular · OT earned · Total · Scheduled rest of week · Projected. Projected = report total + remaining scheduled minutes from `get_schedules`/Team Jobs (label it a schedule-based projection). Flag anyone projected over their OT threshold, and suggest swaps only as proposals. Stand-in occurrences are nobody's remaining schedule: leave them out of every row. A near-term *Open Schedule shift and someone with OT room can be an occasional observation, never a proposal with a target. Early in the week, when the report is empty, say so and size risk from scheduled minutes (include travel rows). If a row has `hasUnresolvedTime`, say "not computable yet" rather than showing 0.

## Weekly schedule chart
For a week's plan (good as a Friday routine for next week).
1. `get_schedules` with `group_by=employee`, `selected_date` in that week and the watched `team_ids`; save to `chronotek/data/sched_<weekStart>.json`.
2. `python3 chronotek/scripts/schedule_week_plot.py chronotek/data/sched_<weekStart>.json --out chronotek/out/week_<weekStart> --title "<Company> · <Region>, <Team>: schedule for <week>" --subtitle "<scheduled hours, two-site days>" --tz-label <ET>`
3. It writes PNG + CSV and prints hours, two-site days, coverage gaps and `stand_in_coverage` (stand-in and look-alike occurrences, left out of per-person hours). List unassigned *Open Schedule shifts as coverage still needing a person. Two-shift days stack with a ✈ marker; the bottom strip shows per-job coverage with red hatching for gaps. Mention two-site days with tight handoffs and coverage gaps as optimization ideas. Any Time and Any Day rows are not drawn as time windows: the script lists them under `duration_only` (label, job, date or range, hours) and counts each Any Day once in per-person hours; present them as "Any Time, 6h30m" or "Any Day Mon–Fri, 8h" lines below the chart.

## Scheduled vs actual chart
For closed days only (end = the last fully closed day).
1. `get_schedules` (`group_by=employee`, watched `team_ids`) for every week in the range, one file per week.
2. `get_supervisor_report` `report_type=job-hours-variance` for the same range with `filter.grain` `job_employee` and again with `job_shift` (watched `filter.teamIds`); save each page. Without them the script falls back to schedule rows (and says so).
3. `python3 chronotek/scripts/sched_vs_actual_plot.py --sched chronotek/data/sched_*.json --start <YYYY-MM-DD> --end <YYYY-MM-DD> --variance-emp chronotek/data/var_emp.json --variance-job chronotek/data/var_job.json --out chronotek/out/sva_<start>_<end> --title "<Company> · <Region>, <Team>: scheduled vs actual" --tz-label <ET>`
4. Writes PNG + CSV. Stand-in and look-alike rows are left out of per-person bars (`stand_in_rows_excluded`, `stand_in_scheduled_hours`). Summarize: total scheduled vs actual, the biggest overruns (long cards), missed shifts and early-outs, as facts plus proposals. If it prints `unresolved_time_rows`, say those actuals aren't computable yet (they show as 0 in the chart). Any Time / Any Day rows have no scheduled window: the script tags them, skips late-start, left-early and past-end marks for them, and counts each Any Day once (`duration_only_rows`).

Other reports (paid-hours rollup, time analysis, timecard detail, workforce summary, Week at a Glance, pay periods) go to chat tables or CSV with the same header and source labels. In Week at a Glance and any day-by-day view, an Any Day shows as "can be done today" on each day of its range without adding its hours to each day; Any Time shows its duration, not a window. For a per-employee infractions chart see chronotek-infractions-chart.

Get both scripts (see **Scripts** below) into `chronotek/scripts/` (needs matplotlib). They accept the 7.x `get_schedules` shape (and the older employee-schedule shape).

## Scripts
The scripts are not embedded in this skill. Fetch `scripts/schedule_week_plot.py`, `scripts/sched_vs_actual_plot.py` from the pinned v0.15.3 release:
1. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.3/manifest.json`.
2. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.3/scripts/<file>` for each file above, unchanged.
3. Compute each downloaded file's SHA-256 and byte size and compare them with that file's entry in `manifest.json` (`files[]`, matched by `path`). If a download fails or a hash or size differs, do not run the file: tell the owner and stop.
4. Save each verified file unchanged as `chronotek/scripts/<file>` (install `chronotek/scripts/requirements.txt` if the packages are missing). A copy already verified against this release can be reused without downloading again.
