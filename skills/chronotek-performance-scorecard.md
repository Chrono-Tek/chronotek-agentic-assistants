---
name: chronotek-performance-scorecard
description: "Use this when the owner asks how employees are performing, wants a ranked team-relative scorecard, or a periodic scorecard routine."
---
# Chronotek performance scorecard

A rolling 28-day, team-relative scorecard for each employee, with a trend between halves of the window. For the owner and supervisors only; never shared with employees or posted. Read-only. Export with chronotek-scorecard-export.

## How it scores
- Each dimension is a per-employee rate. Robust z = (value − team median) / max(MAD × 1.4826, floor); score = 50 + 20 × z (sign flipped where lower is better), clipped 0–100. 50 = team typical.
- Dimensions:
  - **Reliability** (weight 3): scheduled work shifts worked; an unresolved no-show counts double.
  - **Punctuality**: average minutes late past a 5-minute grace. Any Time and Any Day (duration-only) assignments have no real start, so they are left out of punctuality.
  - **Site**: GPS alerts (Not At Jobsite, Left Jobsite, clock in/out not at job) per worked shift.
  - **Adherence**: minutes early-out plus over-schedule per scheduled hour.
  - **Travel**: actual ÷ estimated drive minutes on closed travel cards. Scored only when the team has at least 8 closed travel cards with an estimate (2 per employee); otherwise excluded from totals and noted.
  - **Clean**: share of closed cards with any flag or a long card (60+ min past scheduled end). Any Time / Any Day cards are never long cards by the placeholder end; their flags still count.
  - Any Day projections share one timecard, so each Any Day counts once toward reliability and adherence (the script dedupes by timecard).
- Total = weighted mean of available dimensions. Tiers: Strong ≥ 60, Steady 40–59, Needs focus < 40. Fewer than 3 worked shifts = thin data. Employees with no scorable data are listed in gaps, not scored.
- Leg analysis: work assignments of 120+ scheduled minutes are numbered per day (leg 1, leg 2). The output carries team leg counts so a second-leg problem can be shown as a schedule-design issue.
- **Stand-ins are never scored.** *Any Employee (`anyemployee`), *Open Schedule (`openschedules`) and legacy look-alike records (star-prefixed placeholder names) are dropped before scoring; the gaps list says how many assignments were left out. Their missed occurrences never lower a real employee's reliability.
- Tunables live in `CONFIG` at the top of the script; change them only with the owner.

## Steps
1. For each of the last 4–5 weeks (`selected_date` inside each week, and the watched `team_ids`): `get_shift_board` → `chronotek/data/score/shiftboard_<weekStart>.json`; `get_infractions` resolution_state all → `chronotek/data/score/inf_<weekStart>.json`. Pass `--team-id` when the files hold several teams.
2. Get the script (see **Script** below) as `chronotek/scripts/score.py` and run:
```bash
python3 chronotek/scripts/score.py --raw chronotek/data/score --end <last closed day YYYY-MM-DD> --out chronotek/out/scorecard.json \
  --company "<Company>" --region "<Region>" --team "<Team>" [--team-id <teamId from roster>]
```
3. Present in chat: a ranked table (Employee · Total · Tier · Trend · weakest dimension with the plain fact behind it), team leg counts, and the gaps list. Use names only; `scorecard.json` keeps employee IDs for matching, but they never appear in the table or the export. Phrase every action as a proposal (coaching conversation, schedule change).
4. Offer the HTML/PDF export (chronotek-scorecard-export) and a routine (for example every other Monday).

## Script
The script is not embedded in this skill. Fetch `scripts/score.py` from the pinned v0.15.2 release:
1. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/manifest.json`.
2. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/scripts/<file>` for each file above, unchanged.
3. Compute each downloaded file's SHA-256 and byte size and compare them with that file's entry in `manifest.json` (`files[]`, matched by `path`). If a download fails or a hash or size differs, do not run the file: tell the owner and stop.
4. Save each verified file unchanged as `chronotek/scripts/<file>` (install `chronotek/scripts/requirements.txt` if the packages are missing). A copy already verified against this release can be reused without downloading again.
