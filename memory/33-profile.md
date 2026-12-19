---
kind: profile
---

Any Time and Any Day schedules: a duration-only schedule's stored start and end are meaningless placeholders; only the duration matters. There are exactly two kinds: Any Time (can be done any time on its day) and Any Day (one obligation that can be done on any day in its date range; Chronotek shows it on every day of the range, but its hours count once). There is no selected-weekday list. Fields: isDurationOnly (placeholders); isMergeDay plus mergeDayStartDateRegionLocal / mergeDayEndDateRegionLocal = Any Day; after clock-in isDurationOnly turns false and wasDurationOnlySchedule true, and the stored window is rewritten (e.g. 12:00–7:00 AM).
