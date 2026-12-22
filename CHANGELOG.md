# Changelog

## v0.15.3 (2026-12-21)

Patch release on 0.15.2. Adds the default production Chronotek MCP server URL so a new bot knows where to connect while the official marketplace connector is pending approval.

- **Getting started (`skills/getting-started.md`, step 1 "Connect Chronotek").** The bot first checks whether the owner already has a Chronotek connector connected or whether an official Chronotek connector is available in the plugin marketplace. If neither applies, it connects as a custom MCP server at the production URL `https://admin.mychronotek.com/mcp` and walks the owner through adding it and signing in. A different server URL from the owner's Chronotek admin is still honored.
- **Memory (`memory/01-log.md`).** No longer says the connector is a custom server that isn't in the plugin marketplace and that the owner supplies the URL. It now says to check for an official Chronotek connector in the plugin marketplace first and, if it is not listed yet, to connect it as a custom MCP server at `https://admin.mychronotek.com/mcp` (unless the owner's Chronotek admin provided a different server URL).
- **Pinned tag.** Pinned URLs in `skills/`, `SETUP_PROMPT.md`, `README.md` and `raw_base_url` in `manifest.json` now point to `v0.15.3`; `manifest.json` hashes and sizes were recomputed.

## 0.15.2 (2026-12-21)

Patch release on 0.15.1. Removes the leftover debugging/testing prompt for an MCP tool call count at the end of check-ins. The internal call-volume log file (`chronotek/logs/mcp-calls.jsonl`) and the rate-limit pacing rules are kept.

- **Getting started (`skills/getting-started.md`).** Removed onboarding step 8, "Call-volume line. Ask whether they want a one-line "MCP calls" count at the end of each check-in (it's always logged to a file). Default: no." The following "Name" step is renumbered from 9 to 8.
- **Supervisor guide (`skills/chronotek-supervisor-guide.md`, section 10).** "Call-volume log (optional line)" no longer says to add the "MCP calls: …" line to the check-in if the owner wants it; it now says to keep the count in the log file and never add an "MCP calls" line to the check-in.
- **Check-in routine (`routines/chronotek-supervisor-check-ins.md`).** Step 7c no longer says to add the "MCP calls: …" line if the owner asked for it (now "Never add an "MCP calls" line to the check-in."), and the check-in Format no longer ends with "and the MCP calls line only if the owner wants it".
- **Memory (`memory/20-log.md`).** Removed "; the "MCP calls" line appears in the check-in only if the owner wants it"; the memory now says the check-in never adds an "MCP calls" line.
- **README (`README.md`).** "Defaults to tune with the owner" no longer lists "the MCP-calls line (off by default)".
- **Pinned tag.** Pinned URLs in `skills/`, `SETUP_PROMPT.md`, `README.md` and `raw_base_url` in `manifest.json` now point to `v0.15.2`; `manifest.json` hashes and sizes were recomputed.

## 0.15.1 (2026-12-21)

Patch release on 0.15.0. Only the Operations Dashboard Page template changes; skills, routines, memories and scripts are otherwise unchanged apart from the pinned tag.

- **Operations Dashboard: mobile-only layout (`scripts/operations-dashboard-template.tsx`).** Every change applies only when the Page is narrower than 820 px (`w < 820`); the desktop / laptop / external-monitor layout (820 px and wider, the fixed 1440x740 board) is unchanged.
  - **Outer grid and tiles.** A module-level `MOBILE` flag (set by App from `w < 820`) makes the 6 KPI cards span one column each in the 2-column mobile grid and every major tile span the full width (`1 / -1`).
  - **KPI cards.** Value/delta rows and legend rows wrap instead of clipping on a narrow screen.
  - **Header and Refresh.** The title stays on one line, metadata wraps beneath it, and the Notes pill and Refresh button sit on a right-aligned row.
  - **Scheduled vs. Actual (coverage by job).** Each job name moves onto its own line above the bar and hours.
  - **Repeat offenders heatmap.** Compact `minmax(0, 1fr) repeat(4, 34px) 36px 36px` columns with wrapping names, so it fits about 375-412 px wide without clipping.
  - **California Compliance and Travel tiles.** The side-by-side two-column split stacks vertically, with a top divider instead of a left divider.
  - **Detail modal.** On mobile it is fixed to the viewport with 12 px padding and scrolls inside, so it opens correctly even when the Page is scrolled down.
- **Pinned tag.** Pinned URLs in `skills/`, `SETUP_PROMPT.md`, `README.md` and `raw_base_url` in `manifest.json` now point to `v0.15.1`; `manifest.json` hashes and sizes were recomputed.

## 0.15.0 (2026-12-18)

- **New skill: `chronotek-operations-dashboard` (AI Admin connections only).** Sets up, refreshes, and maintains the single-screen dark-mode Chronotek Operations Dashboard Page (Waves 1–3 approve-first actions: infraction fixes & reviews, California Break Compliance reviews & Employee Review transitions, shift reassignment, assisted clock-out, supervisor-first contextual messaging, and live GPS threshold / travel route tuning).
- **2-way bottom-row widget (`bottomSlot`).** Shows **California Compliance** when Break Compliance is enabled (`"cac"`), and swaps cleanly to **Travel** when it is off (`"travel"`), with a clean empty state if there are no travel approvals in the 4-week window.
- **Parameterized Page template & validator.** Added `scripts/operations-dashboard-template.tsx` (zero hardcoded company/region/timezone/connector/fallback data; 7 documented placeholders; includes both Travel widget polish fixes) and `scripts/validate_dashboard_slot.py` (validates compact UTF-8 size <= 63,000 bytes, required keys, and 12-key Event shape).
- **Updated `getting-started`.** Added step 7a offering the Operations Dashboard as an opt-in setup option on AI Admin connections only (skipped silently on supervisor / AI Crew Chief connections).

- **Public repository, pinned by tag.** This release is published at https://github.com/Chrono-Tek/chronotek-agentic-assistants under the tag `v0.15.0`. Skills fetch scripts and the dashboard template from `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.0/` and verify each file's SHA-256 and byte size against `manifest.json` before using it.
- **Scripts no longer embedded in skills.** The embedded Python source was removed from chronotek-gps-maps, chronotek-on-clock-map, chronotek-reports, chronotek-infractions-chart, chronotek-performance-scorecard and chronotek-scorecard-export and replaced with the pinned fetch-and-verify instructions. The scripts themselves are unchanged in `scripts/`.
- **Refresh schedule chosen by the owner.** `getting-started` step 7a and `chronotek-operations-dashboard` no longer assume a fixed weekday 6:00 AM refresh. When the owner opts in, the bot asks how often the dashboard should refresh, suggests weekdays at 6:00 AM local time as the default, lets the owner pick any schedule, and mentions on-demand refresh and that more frequent schedules use more usage.

## 0.14.0 pre-release (2026-11-20)

Minor version on 0.13.1. Matches Chronotek Agentic Operations Guide 2.7.0 (admin 1.5.0), built on live supervisor guide 3.1.2 and admin guide 2.2.0 (server 9.1.0, capability catalog 2026-11-19.1, semantic catalog 7.1.0, 55 tools on a region administrator connection). On 2026-11-19 Chronotek added `get_trip_settings` and `manage_trip_settings` and a language section on the own-settings tools.

- **Route defaults (trip settings), admin connections.** `get_trip_settings` reads one directional route's travel auto-approval limits, stored Google estimate and regional buffer; `manage_trip_settings` runs one `update_defaults` or `refresh_estimate`, with `confirmed=true` only after the owner approves exact values. Historical trips and timecards never change.
- **The owner's rules.** Defaults use the stored estimate plus a regional buffer because live lookups per trip cost too much; the goal is tuning route limits from real trips so fewer overages need approval. Route suggestions only while working travel, never in check-ins. At least 3 trips on a route before recommending a change (3–5: a first read leaning toward the typical trip). Older auto-calculated trips count too. No mileage padding. A trip far off its estimate: freak coincidence, protocol, or a bad estimate. Refresh only cautiously, with the overwrite warning; no live or preview estimate tool, on purpose. An occasional, separately approved route tune-up.
- **Own language.** `get_own_settings` / `update_own_settings` (section=language) for the owner's own language; never mixed with `update_employee`.
- **Skills.** chronotek-supervisor-guide: section 0 (trip_settings topic, server 9.1.0), the pulse header line (route defaults stay out), section 13 (own language), new section 14 (trip settings). chronotek-issue-cards: route read and route observation on travel cards. chronotek-admin-actions: new Route defaults section, including the tune-up.
- **Routine.** New route-defaults rule: no route suggestions in check-ins, never `manage_trip_settings`.
- **Memories.** Two new memories (now 38).
- **Rename map.** Unchanged: the two trip tools are new, not renames.
- **Versions.** Proposed guide 2.7.0 / admin 1.5.0. Template 0.14.0.


## 0.13.1 pre-release (2026-11-17)

Patch on 0.13.0. Matches Chronotek Agentic Operations Guide 2.6.1 (admin 1.4.1), built on live supervisor guide 3.0.0 and admin guide 2.0.0 (server 9.0.0, capability catalog 2026-11-17.1, semantic catalog 7.0.0, 53 tools on a region administrator connection). Later on 2026-11-17 (11:14 PM ET) Chronotek replaced `update_employee_app_settings` with `update_employee` and added a language write. Still 53 tools.

- **`update_employee` replaces `update_employee_app_settings`.** The new tool has two independent sections. `section=app_settings` is the same complete three-value TimeTile scan state as before (`prompt_for_time_tile_scan`, `require_scan_at_clock_in`, `require_scan_at_clock_out`; both requirements must be false if prompting is off). `section=language` is new: it takes `employee_id` plus `language_key`, which must be one canonical active key from `supportedLanguages` in employee detail. `get_employees` (operation=detail) now includes language choices.
- **Write rules.** To change an employee's language, read `get_employees` (operation=detail) first, show the exact current and proposed language by display name, write only after the owner approves that exact value, call once, and on an unknown outcome read back and never retry without fresh approval. App settings follow the same rules with the complete three-value state, after reading `get_employees` (operation=app_settings).
- **Skills.** chronotek-supervisor-guide: section 0 notes the replacement; new section 13, Changing an employee's language.
- **Routine.** The production routine prompt's baseline sentence notes the replacement.
- **Memories.** One new memory (now 36) describing `update_employee` and the language write.
- **Rename map.** `update_employee_app_settings` is now retired too; the map grows by one (`update_employee` (section=app_settings)). `section=language` has no retired-name equivalent.
- **Versions.** Proposed guide 2.6.1 / admin 1.4.1. Template 0.13.1.


## 0.13.0 pre-release (2026-11-17)

Matches Chronotek Agentic Operations Guide 2.6.0 (admin 1.4.0), built on live supervisor guide 3.0.0 and admin guide 2.0.0 (server 9.0.0, capability catalog 2026-11-17.1, semantic catalog 7.0.0, 53 tools on a region administrator connection). Chronotek consolidated its connector on 2026-11-17 (83 tools down to 53); every tool name in the skills, routine and memories now follows the live schema.

- **Any Time and Any Day schedules (owner definitions, 2026-11-17).** A duration-only schedule's stored start and end are meaningless placeholders; only the duration matters. There are exactly two kinds: **Any Time** (any time on its day) and **Any Day** (one obligation that can be done on any day in its date range; Chronotek shows it on every day of the range, but its hours count once). The bot labels them, never shows the placeholder times, never calls anyone late, absent or past scheduled end against a placeholder, counts each Any Day once, and uses Chronotek's schedule totals instead of doing its own schedule math (Team Jobs' per-day `scheduledPaidMinutes` repeats an Any Day on every day: one 8h Any Day across Mon–Fri looks like 40h). Fields: `isDurationOnly`, `isMergeDay` with `mergeDayStartDateRegionLocal` / `mergeDayEndDateRegionLocal`, and `wasDurationOnlySchedule` after clock-in. Converted duration-only travel is reported as a paid duration, never a midnight trip.
- **Tool consolidation (server 9.0.0).** Consolidated tools take a selector at the top level and the other arguments inside `request`. For example: `get_admin_infractions` / `get_admin_infraction_detail` / `get_infraction_correction_options` are now `get_admin_infraction` (view=list / detail / correction_options); `review_admin_timecard_infractions`, `clear_no_show`, `resolve_travel_exception`, `resolve_unknown_job_exception`, `resolve_missed_clock_out`, `remove_invalid_travel` and `add_corrected_travel` are `resolve_admin_infraction` (action=review / clear_no_show / resolve_travel / resolve_unknown_job / resolve_missed_clock_out / remove_invalid_travel / add_corrected_travel); the Break Compliance summary and detail are `get_break_compliance` (view=summary / detail); Employee Review start / complete / bypass / reopen is `manage_break_compliance_employee_review` (action=…); the two PDFs are `download_break_compliance_document` (document_type=premium_review / employee_review_addendum); schedule reassignment options and preview are `plan_admin_schedule_reassignment` (step=options / preview), still followed by `reassign_admin_schedule_occurrence`; `get_agent_profile` and `get_chronotek_capabilities` are both `get_agent_context`; messaging reads are `get_messaging` (view=destinations / history / required_reads). Full mapping in the guide's CHANGES-2.6.0.md.
- **Skills.** chronotek-supervisor-guide: consolidated-tools note in section 0, rule 19 (Any Time / Any Day), pulse sections 2, 3, 4 and 6, field lessons, five glossary rows, new section 12. chronotek-reports: ground rule plus the weekly schedule chart, scheduled vs actual and Week at a Glance notes. chronotek-admin-actions: say whether a reassigned occurrence is Any Time or Any Day, and what the preview says will move. chronotek-on-clock-map: Any Time / Any Day cards show the remaining duration (`schedNote`) instead of a scheduled end. chronotek-performance-scorecard: duration-only assignments are left out of punctuality, legs and long-card checks. chronotek-issue-cards: card header and missed clock-out default for duration-only cards. Every skill: tool names.
- **Scripts.** `schedule_week_plot.py` lists Any Time / Any Day under `duration_only` instead of drawing placeholder windows and counts each Any Day once; `sched_vs_actual_plot.py` tags them and skips late-start, left-early and past-end marks; `score.py` leaves them out of punctuality, legs and long cards; `make_on_clock_map.py` shows `schedNote` in place of a scheduled end.
- **Routine.** Schedule rule paragraph (label, suppress placeholders, no late or past-end flags against placeholders, count Any Day once, no own schedule math); evening-wrap wording; `manage_*` added to the never-call list; tool names.
- **Memories.** Three new memories (now 35): Any Time / Any Day definitions and fields, how to present them, and the connector consolidation. Existing memories use the new tool names.
- **Versions.** Proposed guide 2.6.0 / admin 1.4.0. Template 0.13.0.


## 0.12.0 pre-release (2026-11-16)

Matches Chronotek Agentic Operations Guide 2.5.0 (admin 1.3.0), built on live supervisor guide 2.4.0 and admin guide 1.2.0 (server 8.2.0, 83 tools on a region administrator connection). Live 2.4.0 / 1.2.0 already contain every earlier template rule except "IDs stay internal", which stays an owner rule here.

- **Break Compliance (CAC), new skill `chronotek-break-compliance`.** Only on company or region administrator connections, and only when the company has Break Compliance: the tools are hidden otherwise, so the bot detects them and skips silently when they're absent. Covers the check-in section (Pending Employee Review first, each with its wait in hours or days, then one "X additional ledger reviews not started yet" line with Dive in now / Defer), one-ledger walk-throughs, the admin review (a decision for every attestation including non-violation rests, all three premium counts, Admin Note), Employee Review start / complete / bypass / reopen, the Premium Review and Employee Review addendum PDFs, the three Break Compliance reports, and optional follow-up routines.
- **Break Compliance wording rules.** One day delayed (no ledger until the next day; never "blocked"); no paid time, no ledger; every ledger mention says Finalized or Not finalized; violation and compliance exception never interchanged; "Clean ledger" always with its status; one premium per type per workday ("2 detected, 1 granted" is the cap; report rows all showing premium granted are expected); never mention timecard infractions or unapproved timecards in Break Compliance updates (they aren't tied; a later paid-time edit re-flags the ledger until the pay period closes); say Employee Review, never remediation.
- **Employee Review dates** are regional `yyyy-MM-dd`, per the live server (8.2.0). The UTC-timestamp workaround from server 8.0.0 is retired.
- **Supervisor-first communication (owner rule).** In any flow where a note would help, the bot first suggests a note to the employee's supervisor(s), not the employee. On admin connections `get_employee_managers` lists every team the employee is a member of with its supervisors (deduped; phone numbers never shown); the owner picks one or more; each is validated with `get_message_destinations`; the text is drafted for approval. The Premium Review PDF can ride along as an attachment (download, stage for that recipient, send, all on one approval). Uploading documents to the employee's record is future functionality.
- **Skills.** chronotek-supervisor-guide: Break Compliance detection, rule 18 (supervisor first), onboarding starter, run-recipe step 8, check-in section 7c, messaging attachments, eight glossary rows. chronotek-issue-cards: the optional note is supervisor-first; Break Compliance ledgers are never infraction cards. chronotek-admin-actions, chronotek-reports and getting-started: pointers and a Break Compliance question for admins.
- **Routine.** New step 7d (Break Compliance, read-only, skipped silently when absent) and its place in the format; walk-through hand-off in Delivery. New optional `routines/chronotek-break-compliance-followup.md`.
- **Memories.** Five new memories (now 32).
- **Scripts.** Unchanged.
- **Versions.** Proposed guide 2.5.0 / admin 1.3.0. Template 0.12.0.


## 0.11.2 pre-release (2026-11-09)

Matches Chronotek Agentic Operations Guide 2.3.2 (admin 1.0.4; built on live supervisor guide 2.1.0 + admin guide 1.0.0, server 7.2.0, 72 capabilities).

- **Chronotek IDs stay internal (owner rule).** Timecard, alert, team, schedule, employee, job, location and planned-travel IDs, full or shortened, never appear in anything a person reads: check-ins, issue cards, recommended actions, proposals, approval prompts, observations, data-gap lines, reports, CSVs, maps or examples. Items are described by person, date, job or site, time and alert type. IDs stay in tool calls, ledgers, the issue queue and logs, so approvals still match the exact record. An ID is given only when the owner asks.
- **Skills.** New universal rule 17 in chronotek-supervisor-guide; "exact targets" wording replaced in the check-in recipe, recommendations, no-show line and stand-in observations; chronotek-admin-actions no longer puts a shortened timecard ID in the no-show proposal and gains an "IDs stay internal" ground rule; chronotek-issue-cards gains a "No IDs on the card" rule and alerts are shown without IDs; no-ID lines in chronotek-gps-maps, chronotek-on-clock-map, chronotek-reports, chronotek-infractions-chart, chronotek-performance-scorecard, chronotek-scorecard-export, chronotek-financial-reports and getting-started.
- **Routine.** New ID rule line; recommended actions, the no-show clear and issue cards describe targets plainly; cards list alerts by name, severity and time.
- **Memories.** One new memory with the rule (now 27 memories); the hard-rule, no-show and stand-in memories reworded.
- **Scripts.** Every script that draws or writes people-facing output gets `no_ids()`, which strips UUIDs and bare hex IDs or prefixes (and a label word in front, such as "timecard") from titles, subtitles, names, job labels and next-shift lines: `make_gps_map.py`, `make_on_clock_map.py`, `schedule_week_plot.py`, `sched_vs_actual_plot.py`, `infractions_5wk_plot.py`, `build_export.py`. `infractions_5wk_plot.py` drops the `timecard_id` and `alert_id` CSV columns unless `--with-ids` is passed (only when the owner asks), says "unresolved" instead of "open", and says "no reviewable alert" instead of "no alert ID". `score.py` is unchanged (its JSON is a working file).
- **Versions.** Proposed guide 2.3.2 / admin 1.0.4. Template 0.11.2.


## 0.11.1 pre-release (2026-11-09)

Matches Chronotek Agentic Operations Guide 2.3.1 (packaging rename of proposed guide 2.3.0 / admin 1.0.2 → 1.0.3; built on live supervisor guide 2.1.0 + admin guide 1.0.0, server 7.2.0, 72 capabilities). Behavior is unchanged from 0.11.0.

- **Document rename.** References to the shared guidance document now use **"Chronotek Agentic Operations Guide"** (supervisor and administrator guide) instead of "Chronotek Supervisor Guide" / "the supervisor guide" where that meant the document. Skill ids (including `chronotek-supervisor-guide`), folder names, the template name "Chronotek Agentic Supervisor", and connector tool names are unchanged.
- **Versions.** Proposed guide 2.3.1 / admin 1.0.3. Template 0.11.1.
- No skill, script, memory or routine behavior changes.


## 0.11.0 pre-release (2026-11-09)

Matches guide 2.3.0 (built on live supervisor guide 2.1.0 + admin guide 1.0.0, server 7.2.0, 72 capabilities; the tools are unchanged from 7.1.0).

- **New: *Any Employee and *Open Schedule (schedule stand-ins).** chronotek-supervisor-guide has a new section 11: what each stand-in is (*Any Employee can be taken by any eligible team member by clocking in and sends no-shows; *Open Schedule can't be worked until reassigned and sends none), the shared IDs `anyemployee` and `openschedules`, legacy look-alike records (star-prefixed placeholder names such as *Open Shift) handled like stand-ins, how to count them, and team isolation (a stand-in belongs to the granting team).
- **Stand-ins are never people.** No issue cards, messages, scorecard or OT rows, map pins, ledger or frequent-flyer entries, and no place in person counts. New rule 16 in the guide skill; matching lines in chronotek-issue-cards, chronotek-reports, chronotek-performance-scorecard, chronotek-infractions-chart and chronotek-on-clock-map.
- **Check-in coverage.** Unassigned *Open Schedule occurrences are listed through the end of the current regional week. An untaken *Any Employee no-show is a team coverage gap on the no-show line, never a person's no-show.
- **Stand-in moves are observations only.** Moves to or from a stand-in are never Recommended actions (no targets, no buttons, nothing to approve). They come up as an occasional plain observation, logged in the ledger's new `observations` list so they aren't repeated. A stand-in reassignment runs only when the owner asks, through the normal admin flow, which now names the `any_employee` and `open_schedule` destinations and their effects (chronotek-admin-actions).
- **Scripts.** `schedule_week_plot.py`, `sched_vs_actual_plot.py`, `infractions_5wk_plot.py` and `score.py` drop stand-in and look-alike rows from per-person figures and report them separately (`stand_in_coverage`, `stand_in_rows_excluded`, `stand_in_scheduled_hours`, a scorecard gaps line).
- **Totals that include stand-in minutes.** Reports say when a returned total can't be split (Team Jobs day totals, workforce-summary scheduled minutes and headcount, job-hours-variance scheduled minutes) and never subtract.
- **Hiring is an ordinary approved write.** Removed the leftover hiring ban (guide skill rule 14 and the "never hire, fire, promote or demote" memory). Hires follow read options → exact values → owner approval → one `hire_employee` → `get_hire_employee_status`. Check-in runs still never call `hire_*` tools. Support reports are filed only when the owner asks or approves the exact draft.
- **Wording.** Always write the star (*Any Employee, *Open Schedule); "unassigned" replaces the old "open schedule" meaning in the glossary.
- **Ledger.** New `standIns` weekly counts and `observations` log; stand-ins never get an `employees` entry.
- **Financial reports.** Stand-in pay profile and base rate estimates appear only in a requested dollar report, labeled as scheduled estimates.
- 26 starting memories (3 new: stand-ins, stand-in observations, hiring; 3 amended), 11 skills, 7 scripts.

## 0.10.0 pre-release (2026-11-09)

Matches guide 2.2.0 (built on live supervisor guide 2.1.0 + admin guide 1.0.0, server 7.1.0, 72 capabilities).

- **Supervisor and administrator connections.** The bot detects the role at runtime (`get_agent_profile`, `get_chronotek_capabilities`) and turns on admin workflows only when the role and the effective capability allow them. The "supervisor scope for now" wording is gone. (chronotek-supervisor-guide §0, §10; getting-started; memories.)
- **New tool names (server 7.x).** Reports use `get_supervisor_report(report_type=…)`, schedules use `get_schedules(group_by=…)`, messaging uses `get_message_destinations` / `get_messages` / `send_message`. The removed tools are gone from every skill, script and the routine.
- **Scripts fixed for the 7.x response shapes.** `schedule_week_plot.py`, `sched_vs_actual_plot.py` and `infractions_5wk_plot.py` read `get_schedules` `groups[]` and the `*Display` time fields (older shapes still work); the variance join now keys on job ID; unresolved report time is flagged instead of silently shown as 0. `score.py` reads `*Display` times from Team Jobs (punctuality and long-card checks were empty before). All tested read-only against live data.
- **Admin issue cards.** On admin connections, reviews use `review_admin_timecard_infractions` (the card warns it may approve the timecard). Before any admin review, the card shows any earlier supervisor review and comment and the admin comment reflects it. Missed clock-out cards always carry a recommended time (scheduled end unless evidence says otherwise) and offer `resolve_missed_clock_out` at that exact time, after approval. Travel (actuals by default, configured limit as the alternative) and unknown-job fixes are offered when eligible; travel removal and re-add are separate cards. (chronotek-issue-cards.)
- **Reviewed isn't fixed.** A reviewed card whose record still needs correcting stays in the queue as "needs correction". The admin list is the list of record; disagreements with the supervisor list or Team Jobs are reported. Re-reads that contradict an approval stop the write and flag sibling items.
- **Hold rule.** Only the selected card being on the clock blocks its review or fix; another current card for the same employee doesn't. A `still_on_clock` result is still held and requeued (field-tested note kept).
- **New skill: chronotek-admin-actions.** `clear_no_show`, one-shift schedule reassignment (options → preview → approval → one write), company announcements (preview first), location GPS accuracy thresholds, region switching and Week at a Glance.
- **New skill: chronotek-financial-reports.** Overtime with wages, job cost variance and employee financial detail, on request only. Never in check-ins, cards, maps or routines, and `financial` blocks from other reads are never echoed.
- **Check-ins may propose admin actions.** Runs stay read-only (no writes, no previews), but "Recommended actions (need your OK)" can now include card fixes, a `clear_no_show` with exact targets, a schedule reassignment or a GPS threshold change. No-shows are still reported as awareness and never carded.
- **Patterns, system first.** The same GPS miss across several employees at one job becomes one separate settings observation (never on an employee's card), with an exact GPS accuracy threshold proposal on admin connections. Employee cards still trust the pin, and only `continuousTrackingRadiusMeters` is quoted as the radius.
- **Smaller additions:** team isolation for multi-team logins; signal-only pulses with week-close and optional payroll-period lines; tenant/maintenance guard; "unresolved" instead of "open"; split shift as a compliance classification; the alert-diagnosis ladder for "why didn't this fire"; replies to coaching notes re-open the item; never hire/fire or contact support unless instructed; the MCP-calls line is now opt-in (always logged to file); "Resolve as recommended" is gone from the card buttons.
- 23 starting memories (rewritten), 11 skills, 7 scripts.

## 0.9.3 pre-release (2026-10-29)

- **Private employee messages are live.** The connector now has direct employee messaging (`get_employee_conversations`, `send_employee_message`). The coaching note that goes with an infraction review is no longer on hold. Each issue card shows the admin-facing review comment and the exact employee message as separate fields (at most 420 characters, an ordinary message unless you ask for required-read), with three choices: "Submit the review, then send the note", "Submit the review only", or "Skip this card". (chronotek-issue-cards; chronotek-supervisor-guide rule 4, section 4, onboarding menu and glossary; routine step 8 and delivery; memories 7 and 21.)
- **Review first, then message.** The bot checks that the employee is an eligible recipient, submits the review once, and sends the message only after the review comes back completed, re-checking eligibility just before sending. A failed, conflicted, already-reviewed or unknown review stops without sending. Review and send outcomes are reported separately, and a sent message isn't proof the employee read it. A saved review is never repeated to recover a send, and coaching never goes to a team or job board. (chronotek-issue-cards; guide section 4.)
- **Review field lessons.** A review held for `still_on_clock` goes through once the employee is off the clock, after you reconfirm it. Reviews show the reviewer as "<your name> (Agent)". A recommended clock-out in the comment doesn't change the timecard, so an admin still sets it in ETC. If the employee is about to start a shift, the card warns that clocking in will block reviews of their other cards. Before each review the bot re-reads shift detail and includes every current alert. (chronotek-issue-cards; guide field lessons; memory 22.)
- **Known gaps updated.** "No individual messaging" is no longer a gap. A past missed clock-out still can't be corrected through the connector.
- Matches proposed server guide 1.10.1 (based on live guide 1.10.0, server 6.4.0).

## 0.9.3 pre-release (2026-10-29)

- **Review comments are written for admins.** The comment on an infraction review is seen only by the company or region admins who review the timecard in ETC, never by the employee. Comments now say what happened (with times), the decision, and anything the admin should do, for example "Recommend correcting the clock-out to the Left Jobsite time, 5:57 PM". They no longer address the employee. (chronotek-issue-cards; chronotek-supervisor-guide rule 4, field lessons and glossary; routine step 8; memories 7 and 21.)
- **Employee coaching is a separate private note.** Coaching meant for the employee is drafted alongside the review as its own private message, sent only after the owner approves the exact text and only through a Chronotek individual messaging tool. The connector has only team-board and job-board messaging today, which aren't private, so these notes are on hold and are never posted to a board instead. (chronotek-issue-cards; guide section 4; memory 21.)
- **Two review field lessons.** A missed clock-out can't be corrected through the connector, so the review comment recommends the correct end time for the admin. A review can come back `still_on_clock` for a closed card while that employee is on the clock on another card; it waits until they clock out. (chronotek-issue-cards; guide field lessons; memory 22.)
- **Setup order fixed.** The README no longer asks you to connect Chronotek before attaching the zip. As in `SETUP_PROMPT.md`, the bot asks you to connect Chronotek during getting-started.
- Matches proposed server guide 1.8.1 (based on live guide 1.8.0).

## 0.9.1 pre-release (2026-10-27)

- **No-shows are awareness only.** Check-ins add one line: new no-shows since the last run, plus the total Chronotek still flags unresolved. No-shows never get issue cards or "how should I handle this" prompts, because clearing one means approving the timecard in ETC, which only an administrator can do. That's a role boundary, not a connector gap. (Routine steps 7, 7a and 8; chronotek-issue-cards; chronotek-supervisor-guide sections 2, 3 and the glossary; memories.)
- **MCP call-volume logging.** Each check-in self-tallies its Chronotek MCP calls, appends a JSON line to `chronotek/logs/mcp-calls.jsonl`, and ends with an "MCP calls: N total over X min, peak P in 10 s, peak M in any minute, no rate-limit errors" line. (Routine step 7b, format; guide section 10.)
- **Rate-limit awareness.** The guide explains that rate limits are token buckets shared per company, platform and connection. On a 429, wait for Retry-After and retry reads later; never auto-replay a write. (Guide section 10.)
- **Supervisor scope only for now.** The connector's initial rollout supports supervisor-scoped functions only, even for administrators. Admin capabilities like clearing no-shows or approving travel are planned for later. (Guide sections 2 and 10; memories.)
- **Payroll boundary.** Connector data is operational management data, not certified payroll. Payroll-ready data comes only from the payroll process in Chronotek's admin site. The bot recognizes payroll-export requests, says so plainly, and offers operational help instead. Reports that could be mistaken for payroll carry "Operational figures; not certified payroll." (Guide section 9; memories.)
- **Chronotek how-to help.** The bot answers "how do I do X in Chronotek" questions from the Chronotek help center (https://intercom.help/chronotekpro/en/) and links the exact article. (Guide section 8; memories.)
- **Housekeeping.** Five new starting memories (20 total). Routine delivery no longer mentions no-show cards. The scorecard tier name is "Steady" throughout. Setup prompt now creates `chronotek/logs/`.

## 0.9 pre-release (2026-10-26)

- First test bundle: 9 skills, starting memories, the supervisor check-in routine, and 7 helper scripts.
