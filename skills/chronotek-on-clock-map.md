---
name: chronotek-on-clock-map
description: "Use this when a check-in or the owner needs a map of everyone currently on the clock with one status line per employee."
---
# Chronotek "Who's on the clock" map

Put every clocked-in employee on one map in each check-in's "On the clock now" section, followed by one line per employee. Read-only.

## Rules
- Each employee is placed at their latest recorded location event (clock-in point or last event). It is not live location; say "as of" the event time.
- Blue pin = latest point inside the job's fence, fanned on fixed slots (real in-fence coordinates are never plotted). Orange pin = outside the fence or after Left Jobsite (actual recorded point).
- Each Location is drawn with its trusted pin and the tracking radius (`continuousTrackingRadiusMeters`) only.
- **No IDs.** Map titles, labels and the per-employee lines use names, jobs and times only, never timecard, employee, job, team or location IDs (the script strips ID-looking text from titles, names, jobs and next-shift lines as a backstop).
- **Never put coordinates in text.** Text lines say job, clocked in at, time on the clock, scheduled end, last event and time, and "outside the tracking radius" or "past scheduled end" flags.
- **Any Time / Any Day cards have no scheduled end** (chronotek-supervisor-guide section 12). Leave `schedEnd` empty and set `schedNote` to the duration and what's left, for example "Any Time 6h30m, 2h10m left" (or "Any Time 6h30m, 25m over"). Never flag "past scheduled end" against a placeholder; the script shows `schedNote` instead of a scheduled end when it is set.
- Disclose anyone on the clock with no location observation instead of guessing a position.
- Stand-ins (*Any Employee, *Open Schedule) never hold actual time, so they never get a pin or a line. If a legacy look-alike record (star-prefixed placeholder name) shows as clocked in, mention it once as a data question, not as an employee.
- One map per watched team; never mix teams on a map. Never show wage or cost fields in the lines.
- If nobody is on the clock, the map says so and lists the next shifts (`nextShifts`).

## Steps
1. From `get_shift_board` (today, passing the watched team IDs; admin logins see the whole region) find assignments currently clocked in (clock-in present, no clock-out). Exclude travel timecards from the job pins but list them in text.
2. For each, call `get_timecard_location_tracks`; take the latest event, whether it is inside the fence, and the job's Location and tracking radius.
3. Build the input JSON (shape below) in `chronotek/data/onclock.json`. `jobIndex` points into `locations`. Times are local, pre-formatted strings.
```json
{"title":"Who's on the clock – <Team>","subtitle":"<Company> · <Region> · as of 11:05 AM ET","tzLabel":"ET",
 "locations":[{"name":"<Job>","lat":0.0,"lon":0.0,"radius":150}],
 "employees":[{"name":"<Employee>","job":"<Job>","jobIndex":0,"lat":0.0,"lon":0.0,"inside":true,
   "clockedIn":"9:00 AM","onClock":"2h 15m","schedEnd":"1:00 PM","lastEvent":"Clock in","lastEventTime":"9:00 AM"}],
 "nextShifts":["12:00 PM  <Employee> – <Job>"]}
```
4. Get both scripts (see **Scripts** below) and keep them in the same folder: `chronotek/scripts/make_on_clock_map.py` and `make_gps_map.py` (it imports it). Set `MAP_TILE_CONTACT`.
5. Run: `MAP_TILE_CONTACT="<contact>" python3 chronotek/scripts/make_on_clock_map.py chronotek/data/onclock.json --out chronotek/out/onclock_<date>_<time>`
6. Attach the PNG, then the per-employee lines.

## Scripts
The scripts are not embedded in this skill. Fetch `scripts/make_on_clock_map.py`, `scripts/make_gps_map.py` from the pinned v0.15.0 release:
1. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.0/manifest.json`.
2. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.0/scripts/<file>` for each file above, unchanged.
3. Compute each downloaded file's SHA-256 and byte size and compare them with that file's entry in `manifest.json` (`files[]`, matched by `path`). If a download fails or a hash or size differs, do not run the file: tell the owner and stop.
4. Save each verified file unchanged as `chronotek/scripts/<file>` (install `chronotek/scripts/requirements.txt` if the packages are missing). A copy already verified against this release can be reused without downloading again.
