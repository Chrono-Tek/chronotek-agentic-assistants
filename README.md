# Chronotek Agentic Assistants

Source files for the **Chronotek Agentic Supervisor / AI Admin** Grok Bot template, version **0.15.0** (release tag `v0.15.0`).

The template sets up a Grok Bot that works as an assistant supervisor, or as an assistant admin on a company or region administrator connection, in Chronotek. It detects the role from live data, runs daily check-ins with an on-the-clock map, walks the owner through infraction issue cards with GPS maps, builds reports and a performance scorecard, adds Break Compliance (California compliance) on admin connections whose company has it, and offers an opt-in **Operations Dashboard** Page on AI Admin connections. It reads anything the connection can see and changes nothing in Chronotek without the owner's approval of the exact values.

## Layout

| Path | What it is |
|---|---|
| `scripts/` | Generic helper files: 7 Python scripts (`build_export.py`, `infractions_5wk_plot.py`, `make_gps_map.py`, `make_on_clock_map.py`, `sched_vs_actual_plot.py`, `schedule_week_plot.py`, `score.py`), `requirements.txt`, the Operations Dashboard Page template `operations-dashboard-template.tsx`, and `validate_dashboard_slot.py` |
| `skills/` | The 13 template skills, one Markdown file per skill (`<name>.md`, with `name` and `description` frontmatter) |
| `routines/` | The check-in routine, plus the optional Break Compliance follow-up routine |
| `memory/` | 38 starting memories, one file each (`NN-<kind>.md`, with the memory kind in frontmatter) |
| `profile.json` | Suggested bot name and description |
| `manifest.json` | Version, pinned URLs, and the SHA-256 and byte size of every file in `scripts/`, `skills/`, `routines/` and `memory/` |
| `SETUP_PROMPT.md` | The setup instruction to paste into a new bot |
| `CHANGELOG.md` | What changed in each version |

### Adding files in later versions

- **Scripts.** Keep shared helper scripts in `scripts/`. If admin-only or supervisor-only scripts grow numerous, put them in `scripts/admin/` or `scripts/supervisor/` and list them in `manifest.json` by their full path.
- **Pages.** The Operations Dashboard template lives in `scripts/` in this release because the dashboard skill names it there. Future Pages can live in a top-level `pages/` folder (for example `pages/operations-dashboard/operations-dashboard-template.tsx` with its validator and any slot fixtures beside it); keep the old path as a copy for one release if a skill still points to it, and say so in `CHANGELOG.md`.
- **Skills, routines, memories.** Add new files beside the existing ones. Never rename a file that a pinned skill references without updating that skill in the same release.

## How templates fetch pinned assets and verify them

Skills in the native template no longer embed script source. Instead they tell the bot to download files from this repository at a **pinned release tag**, so a later commit to `main` cannot change what an installed template runs:

- Raw base URL for this release: `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.0/`
- A skill that needs a script downloads `manifest.json` from that base URL, then `scripts/<file>`.
- It computes the downloaded file's SHA-256 and byte size and compares them with the entry whose `path` is `scripts/<file>` in `manifest.json`.
- If the download fails or the hash or size differs, the bot does not run the file; it tells the owner and stops.
- A verified file is saved unchanged as `chronotek/scripts/<file>` on the bot's box and can be reused without downloading again.

The Operations Dashboard skill does the same for `scripts/operations-dashboard-template.tsx` and `scripts/validate_dashboard_slot.py` before it fills in the 7 placeholders and creates the Page.

To verify a checkout by hand, compare every `files[]` entry in `manifest.json` with the SHA-256 (`sha256sum <path>`) and size of the file at that path.

## Releases and tags

- Each release is an annotated tag named `vMAJOR.MINOR.PATCH`, matching `version` in `manifest.json` (this release: `v0.15.0`).
- Tags are never moved or deleted once a template pins them. A fix ships as a new tag (for example `v0.15.1`).
- The next feature release would be `v0.16.0`. In that release, update the pinned URLs inside `skills/`, `SETUP_PROMPT.md`, `README.md` and `raw_base_url` in `manifest.json` to `v0.16.0`, then recompute the hashes.
- Before tagging: regenerate `manifest.json`, verify every hash, run `python3 -m py_compile` on every `scripts/*.py`, and check that no customer or personal data is present.

## Defaults to tune with the owner

Check-in times, watched teams, whether admin fixes appear on cards, the MCP-calls line (off by default), the time zone label passed to scripts with `--tz-label`, the scorecard weights and thresholds (`CONFIG` in `score.py`), the week start day for charts, and, for the Operations Dashboard, the automatic refresh schedule (suggested default: weekdays at 6:00 AM local time).

## Notes

- Company, region, team, employee and site names are filled in during setup. None ship with the template.
- Maps use OpenStreetMap tiles (© OpenStreetMap contributors).
- Built for Chronotek server 9.1.0. The bot re-reads the live guidance every session, and the server wins on mechanics.
