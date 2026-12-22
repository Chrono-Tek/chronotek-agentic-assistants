---
name: chronotek-gps-maps
description: "Use this when an issue card involves a GPS alert (Not At Jobsite, Left Jobsite, clock in/out not at job) or the owner asks to see where a punch happened."
---
# Chronotek GPS maps (for GPS issue cards)

Draw a map for any GPS infraction card: Clock In Not At Jobsite, Clock Out Not At Jobsite, Not At Jobsite, Left Jobsite. Read-only. Pull location tracks only for a card or when the owner asks; they're sensitive.

## Rules
- **Never put coordinates in text.** Coordinates live only inside the map image/HTML.
- **No IDs on the map or in its caption.** Title, subtitle, labels and the card text use the employee, job, date and times, never a timecard, employee, job or location ID (the script strips ID-looking text from the title and subtitle as a backstop). Timecard IDs may appear only in working file names on the box, which nobody is asked to read.
- The job pin (the Location's coordinates) is trusted. Draw one fence: the tracking radius `continuousTrackingRadiusMeters`, the only radius ever shown or quoted.
- In text, say only how far outside the tracking radius the punch was ("about 400 m outside the 150 m tracking radius"). On an employee's card, never suggest a misplaced pin, device fault or data offset.
- When the same miss repeats across several employees at one job, keep each card as above and raise ONE separate settings observation instead (chronotek-supervisor-guide "Patterns"; on admin connections a GPS accuracy threshold proposal through chronotek-admin-actions). The location's GPS accuracy threshold (`locationAccuracyThreshold`) is not the geofence; never draw or quote it as a radius.
- Location is evidence, not continuous presence. Left Jobsite while still clocked in is "worth a conversation", not proof.
- Attach the PNG to the card; offer the HTML (hover shows each event's time) on request.

## Conventions drawn by the script
- Green pin = the Location (job pin); purple circle = tracking radius.
- Clock-in / clock-out inside the fence: red pin snapped to a fixed in-fence slot (real in-fence coordinates are never plotted).
- Any event outside the fence: red pin at the actual recorded spot with its accuracy circle, plus a gray placeholder in that event's fixed in-fence slot.
- Left Jobsite: `--plot-other` draws the off-site path while on the clock as orange dots.
- Title: "<Employee> – <Job>"; subtitle: day and date; times in local time with the zone label.

## Steps
1. `get_timecard_location_tracks` for the card's timecard; save the response to a file (for example `chronotek/data/tracks_<timecard>.json`). Read field paths defensively (geofence coordinates may sit under `geofence.jobsite`).
2. Get the script once (see **Script** below) and keep it as `chronotek/scripts/make_gps_map.py` (needs `pip install matplotlib pillow requests` if missing). Set `MAP_TILE_CONTACT` to the owner-approved contact (an email or URL) so OpenStreetMap tile requests identify you.
3. Run:
```bash
MAP_TILE_CONTACT="<contact>" python3 chronotek/scripts/make_gps_map.py chronotek/data/tracks_<timecard>.json \
  --out chronotek/out/gps_<employee>_<date> --title "<Employee> – <Job>" --subtitle "<Day, Mon D>" --tz-label <ET> [--plot-other]
```
4. It prints a JSON summary (files, distances outside the radius). Check the PNG visually before attaching. Use the summary's distance in the card's story; never the coordinates.

## Script
The script is not embedded in this skill. Fetch `scripts/make_gps_map.py` from the pinned v0.15.3 release:
1. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.3/manifest.json`.
2. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.3/scripts/<file>` for each file above, unchanged.
3. Compute each downloaded file's SHA-256 and byte size and compare them with that file's entry in `manifest.json` (`files[]`, matched by `path`). If a download fails or a hash or size differs, do not run the file: tell the owner and stop.
4. Save each verified file unchanged as `chronotek/scripts/<file>` (install `chronotek/scripts/requirements.txt` if the packages are missing). A copy already verified against this release can be reused without downloading again.
