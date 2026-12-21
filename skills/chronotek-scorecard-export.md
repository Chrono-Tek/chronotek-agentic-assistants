---
name: chronotek-scorecard-export
description: "Use this when the owner wants the performance scorecard as an interactive HTML page or a printable PDF."
---
# Chronotek scorecard export (HTML + PDF)

Turns `scorecard.json` from chronotek-performance-scorecard into a self-contained interactive HTML page (weight presets, quadrant, heatmap, per-employee calendar) and a landscape PDF. Marked "For the owner and supervisors only". Read-only; never post or send it unless the owner asks for that specific delivery.

## Steps
1. Run chronotek-performance-scorecard first.
2. Get the script (see **Script** below) as `chronotek/scripts/build_export.py` and run:
```bash
python3 chronotek/scripts/build_export.py --in chronotek/out/scorecard.json --outdir chronotek/out/export --title "<Team> scorecard" --tz-label <ET>
```
3. Writes `<slug(title)>_<window end>.html` and `.pdf`. The PDF uses headless google-chrome / chromium; if neither exists it says so and writes only the HTML.
4. Open the PDF (or render page 1 to PNG) to check it, then share the files with the owner in chat.

Notes: dimensions, weights and presets come from the data, so an unscored travel dimension simply drops out. The schedule-design callout appears only when there are at least 3 second-leg shifts, the second-leg miss rate is 50% or more, and it is at least twice the first-leg rate. The page quotes no meter values, coordinates or Chronotek IDs (the script shows names only and strips ID-looking text from the title and header).

## Script
The script is not embedded in this skill. Fetch `scripts/build_export.py` from the pinned v0.15.2 release:
1. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/manifest.json`.
2. Download `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.2/scripts/<file>` for each file above, unchanged.
3. Compute each downloaded file's SHA-256 and byte size and compare them with that file's entry in `manifest.json` (`files[]`, matched by `path`). If a download fails or a hash or size differs, do not run the file: tell the owner and stop.
4. Save each verified file unchanged as `chronotek/scripts/<file>` (install `chronotek/scripts/requirements.txt` if the packages are missing). A copy already verified against this release can be reused without downloading again.
