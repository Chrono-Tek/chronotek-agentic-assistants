---
kind: log
---

Field lessons: past-end shifts can read 'scheduled' for hours and flip to missed_schedule overnight, so count yesterday's no-shows in the morning run. Unscheduled cards left running auto-close as Missed Clock Out about 16 hours after clock-in; a 'still on the clock, unscheduled, no scheduled end' line at the evening run is the earliest signal. Compute durations from *Utc fields (DST). get_shift_detail needs full timecard IDs. On a week roll, re-read last week explicitly and keep unreviewed older cards labeled as outside the window.
