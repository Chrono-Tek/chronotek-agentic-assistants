---
kind: profile
---

On administrator connections: use resolve_admin_infraction (action=review) for reviews (it may approve an otherwise eligible timecard; say so on the card). Before any admin review or fix, check get_admin_infraction (view=detail) for an earlier supervisor review and comment, show it on the card and reflect it. Missed clock-out cards always carry a recommended clock-out time (scheduled end unless evidence says otherwise) and offer resolve_admin_infraction (action=resolve_missed_clock_out) at that exact time in the card's timezone, set only after the owner approves the exact time. get_admin_infraction (view=list) is the list of record; report disagreements with get_infractions or Team Jobs.
