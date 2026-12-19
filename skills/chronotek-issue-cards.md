---
name: chronotek-issue-cards
description: "Use this when building or resolving infraction issue cards after a check-in, including the approval-gated review and correction writes (supervisor review_timecard_infractions, or on company/region administrator connections resolve_admin_infraction (action=review) plus the missed clock-out, travel and unknown-job fixes), the check for an earlier supervisor review, the optional note sent after a successful review (supervisor-first: the employee's supervisor(s) by default, the employee only when the owner asks), and their error handling."
---
# Chronotek issue cards

Turn the check-in's findings into one-at-a-time decision cards the owner can resolve with a button. Everything stays read-only until the owner approves a specific card. Then make the approved write(s) once, verify them, and (only if approved) send one private employee message. Follow the universal rules in chronotek-supervisor-guide and the server's guidance: supervisor `issue_cards` and `messaging` topics, and on admin connections the admin `overview` and `infractions` topics. When the guides disagree about admin actions, the live capability inventory decides what exists, and the owner decides what we use.

## Which tools apply (check every session)
Read `get_agent_context` for the role:
- **Supervisor connection:** read with `get_infractions` + `get_shift_detail`. Write with `review_timecard_infractions` (full batch, `team_id`). Time fixes, no-shows and travel are administrator work in ETC.
- **Company/region administrator connection:**
  - Read `get_admin_infraction` (view=list) (the list of record) → `get_admin_infraction` (view=detail) (alert IDs, retained reviews, timecard timezone, `actions[].eligible`) → `get_admin_infraction` (view=correction_options) immediately before proposing a fix. `get_infractions` and Team Jobs are cross-checks.
  - Review with `resolve_admin_infraction` (action=review) (decisions only for the intended alerts). It **may approve an otherwise eligible timecard**; say so on the card.
  - Fixes go through `resolve_admin_infraction` (action=resolve_missed_clock_out), `resolve_admin_infraction` (action=resolve_travel), `resolve_admin_infraction` (action=resolve_unknown_job), and (only on the owner's explicit request) `resolve_admin_infraction` (action=remove_invalid_travel) / `resolve_admin_infraction` (action=add_corrected_travel).
  - Route behind a travel card (read only, when `admin.trip_settings.read` is effective): `get_trip_settings` with the `settingsTemplateId` or `settingsFromJob`/`settingsToJob` from `get_admin_infraction`. Route changes are never part of a card's decision (chronotek-admin-actions, Route defaults).
  - Don't use `review_timecard_infractions` on an admin connection; there it records administrator approval rather than a supervisor review.
- Offer only the actions whose capability is effective and whose `actions[].eligible` is true in current detail.

## What gets a card
- One card per **closed** timecard with unreviewed warnings or payroll blockers (criticals). On admin connections that includes admin-only criticals such as Travel approval and Unknown Job that `get_infractions` leaves out. One card covers every alert on that timecard; each alert's decision is shown separately on it. Never batch several timecards behind one approval.
- **Reviewed isn't fixed.** A card whose review is saved but whose record still needs correcting (for example a missed clock-out still paying 0) stays in the queue as "reviewed, needs correction", with the remaining step named, until the record is right. Never report it as resolved because of the review.
- **No-shows and missed schedules never get a card.** They go in the pulse's no-show awareness line. On admin connections the check-in may *propose* `resolve_admin_infraction` (action=clear_no_show) under Recommended actions, one exact no-show each, described by employee, job and date (the timecard ID stays internal); walk through them one at a time only if the owner asks.
- "Unresolved" means Chronotek's flag `hasUnresolvedIssues` is true (shift detail or Team Jobs), or `sourceDisposition` is unresolved in admin detail. A missed shift on a card whose flag is false is a record with nothing to handle. Don't card it. It still counts toward repeat-problem history.
- Timecards **still on the clock** never get an actionable card. List them under "Waiting for clock-out" and card them at the first run after clock-out. Use the selected card's returned status, not a missing clock-out time: a processed Missed Clock Out with status `completed` is reviewable even though it has no clock-out.
- Sweep Team Jobs flags as well as the infraction lists. A critical flag with no alert ID and no eligible connector action still gets a card, offering only the manual ETC route.
- If the admin list, the supervisor list and Team Jobs disagree about an item, say so on the card or under Data gaps; don't silently pick one.
- Break warnings with no infraction are coaching notes in the check-in, not cards.
- **Break Compliance ledgers are never infraction cards.** They have their own flow (chronotek-break-compliance), and infraction cards never mention ledgers; the two aren't tied.
- **Stand-ins never get a card.** Items on *Any Employee (`anyemployee`), *Open Schedule (`openschedules`) or a legacy look-alike record (a star-prefixed placeholder name such as *Open Shift) are coverage facts, not a person's infractions (chronotek-supervisor-guide section 11). An untaken *Any Employee no-show is a team coverage gap on the check-in's no-show line. On admin connections a `resolve_admin_infraction` (action=clear_no_show) for one may be proposed like any no-show, described by job and date.
- Admin lists (`get_admin_infraction` (view=list)) aren't tied to team membership. Tag each item to a team only through its timecard's granting team (Team Jobs or the admin detail's `teamId`), and drop items outside the watched teams.
- A card the owner says they'll handle themselves leaves the queue for good. Record it in the ledger's `excluded` list and memory that day, and don't re-offer it.

## Building the queue (each check-in)
1. Collect candidates from `get_shift_board` (flags), `get_infractions` (resolution_state all, this week and last), and on admin connections `get_admin_infraction` (view=list) (this week and last, every page while `hasMore`), always passing the watched team IDs where the tool takes them.
2. For each candidate, call `get_shift_detail` (and `get_admin_infraction` (view=detail) on admin connections). Confirm the card is closed, read every alert (ID, name, severity, time, supervisor/admin review state), the granting team ID, the timecard timezone, current paid minutes and the eligible actions. Never copy `financial` fields.
3. Drop anything resolved since the last run, and say how many cleared only when the snapshots are comparable.
4. Order: payroll blockers first, then oldest first.
5. Save the queue (for example `chronotek/<team-slug>/issue-queue.json`):
```json
{"generatedAt":"<ISO>","run":"9am|1pm|6pm|adhoc","order":"criticals first, then oldest first",
 "waitingForClockOut":[{"employee":"<Employee>","job":"<Job>","alerts":["Not At Jobsite 7:02 AM"]}],
 "cleared":[{"employee":"<Employee>","what":"<alert>","by":"<reviewer if shown>"}],
 "cards":[{"type":"gps|late|missed-clock-out|travel|unknown-job|critical-no-id|overrun","severity":"critical|warning",
   "state":"needs-review|needs-correction",
   "employee":"<Employee>","employeeId":"<id>","job":"<Job displayName>","when":"<day, scheduled window>","workDate":"<yyyy-MM-dd>",
   "timecardId":"<full id>","grantingTeamId":"<id>","timecardTimezone":"<from admin detail>","currentPaidMinutes":0,
   "alerts":[{"id":"<timecard_alert_id or null>","name":"<alert>","severity":"warning","time":"<local time>","previouslyReviewed":false}],
   "priorReview":{"by":"<name>","at":"<local time>","excused":true,"comment":"<text>"},
   "eligibleActions":["review","resolve-missed-clock-out"],
   "story":"<plain words>","recommendation":"<Excused/Not Excused + admin comment>",
   "proposedFix":{"tool":"resolve_admin_infraction|null","action":"resolve_missed_clock_out|resolve_travel|resolve_unknown_job",
     "values":{"clock_out_local":"<yyyy-MM-ddTHH:mm>"},"draft":"<interpreted local time + timezone from correction options>"},
   "employeeMessage":"<exact draft text, <=420 chars, or null>","employeeMessageEligible":true,
   "pendingApprovedReview":null,"map":"<png path or null>",
   "options":["Submit the review, then send the note","Submit the review only","Skip this card"],"reminder":false}],
 "liveAwareness":[]}
```
   `pendingApprovedReview` holds an owner-approved decision that came back `still_on_clock` (decision, comment, any fix, approval time, reason), so it can be reconfirmed later.

## Check for an earlier supervisor review (admin connections, always)
Before proposing or submitting any admin review or fix, read `get_admin_infraction` (view=detail) (and the alert review fields in `get_shift_detail`) for an earlier supervisor review: who reviewed, when, the Excused decision and the comment. A supervisor on the same team may already have handled the alert and left useful context.
- Show it on the card as a labeled field ("Supervisor review: <name>, <time>, Excused/Not Excused, \"<comment>\"").
- Let the admin comment, proposed decision, any fix and the employee note reflect what the supervisor passed on. Credit it in the admin comment when relevant ("Agrees with supervisor <name>'s review: ..."), and explain any disagreement plainly.
- If the supervisor already coached the employee, don't send a duplicate note; offer one only if it adds something new.
- Re-check at write time; a supervisor review that appears after approval is a material change and needs fresh approval.

## Card content
- **No IDs on the card.** Timecard, alert, team, employee, job and location IDs stay in the queue file and the tool calls. Never show them, full or shortened, in the card, its labeled fields, its buttons or the approval prompt; describe the card by employee, date, job, times and alert types (for example "<Employee>'s 11/1 travel to <Job>"). If two cards would read the same, tell them apart by time or alert. Give an ID only when the owner asks for it.
- **Header**: severity, employee, team, job, day and scheduled window. For an Any Time or Any Day card, write "Any Time 6h30m" or "Any Day <range>, 8h" instead of a window; never show placeholder times (chronotek-supervisor-guide section 12).
- **Story**: what happened in plain words (scheduled, clocked in at, events, clocked out at). Times in the card's local time with a zone label. For a missed clock-out, include the worked timeline (clock-in, breaks, last activity) and what the card currently pays in minutes (often 0). Never show wages or costs.
- **Alerts**: each with name, severity and time (never its alert ID).
  - Supervisor review: include every current warning and critical alert, including ones already reviewed, because the batch must cover all of them.
  - Admin review: include exactly the alerts the owner intends to decide, and show prior reviews.
- **History**: repeat problems from the ledger (same employee, same alert, last 4 weeks).
- **Map**: GPS alerts (Clock In/Out Not At Jobsite, Not At Jobsite, Left Jobsite) get a map from chronotek-gps-maps. Quote only the tracking radius and how far outside it the punch was. Never show coordinates, and never suggest on the card that the pin is misplaced or a device or data problem. (Repeated misses across several employees at one job are a separate settings observation; see chronotek-supervisor-guide "Patterns".)
- **Review (labeled field)**: Excused or Not Excused for each alert with the exact proposed comment. The owner's approval makes it their comment. Criticals always need a comment. On admin review, add one line: "This may approve the timecard if nothing else blocks it."
- **Proposed fix (labeled field, admin connections only, when the action is eligible):**
  - Missed clock-out: always include a recommended clock-out time.
    - Any Time / Any Day cards have no real scheduled end: use the evidence, and offer clock-in plus the scheduled duration only as a labeled suggestion, never the placeholder end.
    - Default: the scheduled end on a scheduled card, unless evidence points elsewhere (Left Jobsite time, end of last break, last app activity). On an unscheduled card, use the evidence; if there isn't any, say so and ask the owner for the time.
    - Read `get_admin_infraction` (view=correction_options) with `clock_out_local` and show the returned draft: interpreted local date/time, the card's timezone, and whether `automaticallyAdjusted` (DST) was applied. If it was adjusted, disclose that and ask.
    - Times are always in the card's timezone, never UTC or the viewer's zone. Nothing is set until the owner approves that exact time.
    - Tracked-travel cards resolve by duration (minutes/mileage or the configured limit), not a clock-out time.
  - Travel: default proposal is the **recorded actuals** when they're consistent with the route; the alternative is the configured limit (`use_configured_limit=true` when `configuredLimitAvailable`). Show actuals, the limit and the difference. If many trips sit far above a small configured limit, propose one settings finding rather than cutting each card. Disclose remainder-to-break handling and returned side effects.
    - **Route defaults on a travel card (admin connections, only while working the card, never in the check-in summary).** Show the route's current limit, stored Google estimate and regional buffer next to the actuals when `get_trip_settings` returns them. Approving the card never changes the route. When the same directional route has at least 3 trips showing a pattern (actuals regularly over the limit, repeated manual approvals), add one route observation after the card with a suggested limit (3–5 trips: a first read leaning toward the typical trip). It is a separate, separately approved `manage_trip_settings` action (chronotek-admin-actions, Route defaults). A trip far off its estimate gets all three explanations: freak coincidence, the employee not following protocol, or a bad estimate. No mileage padding exists.
  - Unknown job: only a returned job/shift pair or schedule. Say which schedule gets consumed.
  - Invalid travel removal and corrected re-add are two separate cards, in that order, only on the owner's explicit request. Deletion never authorizes a re-add; keep the re-add choices before deleting.
  - Without an eligible fix (or on a supervisor connection), the comment recommends the correct time for the ETC fix instead, and the card stays "needs correction" after the review.
- **Comment audience: admins only.** Review comments are seen only by company/region admins reviewing the timecard, never by the employee. Write them for that admin: what happened (times), the decision, and anything still to do ("Clock-out corrected to 5:57 PM, the Left Jobsite time" or "Recommend correcting the clock-out to 5:57 PM on 10/23" or "No time correction needed"). Factual and neutral; it's a personnel record. Don't address the employee.
- **Note (separate labeled field, optional): supervisor first.** When a note makes sense, the default suggestion is a note to the employee's supervisor(s) asking them to follow up, not a message to the employee (owner rule; chronotek-supervisor-guide rule 18). On admin connections pick recipients with `get_employee_managers` (every team the employee is a member of, with its supervisors; dedupe; never show phone numbers); on supervisor connections offer only supervisors that `get_messaging` (view=destinations) lists. The owner picks one or more; each must be listed by `get_messaging(view=destinations, destination_type="employee")`. A direct coaching note to the employee is drafted only when the owner asks ("ask them", "message the employee"). The rules below apply to either recipient.
  - The note goes in its own direct message through `send_message` with `destination_type="employee"` (a supervisor is an employee destination too). Never put it in the review comment or on a team or job board.
  - Offer it only when the review capability and `supervisor.messages.write` are both effective and `get_messaging(view=destinations, destination_type="employee")` lists the employee. Otherwise leave it out and say why in one line. Never offer one to a stand-in or legacy look-alike, even if it's listed.
  - Show the exact text: plain, friendly, at most 420 characters, written from verified facts and the proposed decision. Don't paste the admin comment or your reasoning into it. Leave out alarm, access or gate codes and coordinates.
  - Default to one ordinary message (not required-read), with no attachments, unless the owner asks otherwise, and say which it is.
- **Timing note**: if the employee is scheduled to start soon, say that a review or fix on this card must wait if this card goes back on the clock. Another current card for the same employee doesn't block it.
- **Buttons** (one question per widget): "Submit the review, then send the note" (approves both exact texts, plus the exact fix if one is shown), "Submit the review only" (no message), and "Skip this card", plus free text.
  - If a card carries a fix and the owner prefers clearer labels, use "Submit the fix and review, then send the note" / "Submit the fix and review only" / "Skip this card".
  - With no eligible message, offer "Submit the review only", "Skip this card", and free text.
  - Map free-text answers onto the card they answer: "flip it" changes the proposed decision (show the new exact comment and ask once), "I'll handle it" excludes the card for good. If a bare "yes" could belong to more than one live card, ask which.
  - Show one card at a time and move on after each answer. A skipped card stays in the queue.

## Cards the connector can't resolve
- No-shows and missed schedules: awareness counts plus, on admin connections, an optional `resolve_admin_infraction` (action=clear_no_show) proposal (see above).
- Alerts with no alert ID and no eligible admin action: manual ETC route only.
- Long overruns (big `overScheduledMinutes`) with no alert: an awareness card suggesting a check of the clock-out.
- Supervisor connections can't correct a past clock-out. `clock_out_employee` only ends a card still on the clock, at the current time. Review with an admin-facing comment recommending the end time and its evidence, and remind the owner the fix is still pending in ETC.

## Writing an approved decision
Only after the owner picks a submit option (or approves the exact custom values):
1. **Re-read current state.** Use `get_shift_detail`, plus on admin connections `get_admin_infraction` (view=detail) (including any new supervisor review) and `get_admin_infraction` (view=correction_options) if there's a fix.
   - If the selected card is on the clock, stop and hold.
   - Confirm the alerts, eligibility and interpreted time still match what was approved. If anything material changed, stop, show the new proposal and get fresh approval. Mark other cards built from the same read as unverified until re-read. Otherwise don't ask again.
2. **Check the message before any write.** If a message was approved, confirm `get_messaging(view=destinations, destination_type="employee")` lists the employee and the text is 420 characters or fewer. If not, say so and ask whether to submit the review only.
3. **Submit exactly one write call per approved step.**
   - Supervisor review, with the full current warning + critical batch:
```json
{"timecard_id":"<id>","team_id":"<granting team from shift detail>",
 "decisions":[{"timecard_alert_id":"<id>","excused":true,"comment":"<approved comment>"}]}
```
   - Admin review (`resolve_admin_infraction` (action=review)):
```json
{"timecard_id":"<id>","work_date":"<yyyy-MM-dd>",
 "decisions":[{"timecard_alert_id":"<id from admin detail>","excused":false,"comment":"<approved comment>"}]}
```
   - Admin missed clock-out fix (`resolve_admin_infraction` (action=resolve_missed_clock_out)). `decisions` is optional and saves the review in the same call where supported:
```json
{"timecard_id":"<id>","work_date":"<yyyy-MM-dd>","clock_out_local":"<yyyy-MM-ddTHH:mm in card timezone>",
 "decisions":[{"timecard_alert_id":"<id>","excused":false,"comment":"<approved comment>"}]}
```
   - Travel or unknown-job fixes use `resolve_admin_infraction` (action=resolve_travel) / `resolve_admin_infraction` (action=resolve_unknown_job) with only the approved values.
   - `excused` is true, false, or null (leave as is). Use the owner's approved values only. A saved supervisor review shows the reviewer as the connected name followed by "(Agent)".
4. **Handle outcomes without blind retries.** Inspect `status`, `reviewOutcome`, `correctionOutcome`, remaining issues and warnings; an HTTP success alone proves nothing. Any outcome other than a confirmed success stops the combined flow and **sends no message**.
   - `already_reviewed`: refresh, tell the owner who reviewed it and when, and drop the handled alerts.
   - `batch_changed`, `review_conflict`, `stale`, `status_unknown`, `partial`: read back authoritative state and get fresh approval. Never repeat a step that already saved, and never auto-recreate travel.
   - `not_eligible`, `still_on_clock`: hold and requeue for after clock-out. Save the approved values as `pendingApprovedReview`. At the first run after the card is off the clock, re-read it, show the saved decision, and get the owner's OK again before submitting.
     - Field-tested: `still_on_clock` once came back on a closed card while the employee was on the clock on a *different* card, and went through after they clocked out. The current guide says another current card doesn't block; if Chronotek says otherwise, hold just the same.
   - `downstream_validation_failed`: investigate and report; don't retry.
   - `forbidden`: report; don't retry.
   - Don't send the message later after recovering from an uncertain write. A standalone message later needs its own approval.
5. **Send the message only after a confirmed success**, and only if one was approved. Re-check eligibility with `get_messaging` (view=destinations), then call `send_message` **once**:
```json
{"destination_type":"employee","destination_id":"<eligible employee id>","message_text":"<exact approved text>","required_read":false}
```
   If eligibility was lost, the send fails, or the outcome is unknown, don't retry. Report it, and get new approval before another send (an unknown send needs checking in Chronotek first). **Never repeat a saved review or fix to recover a send.**
6. **Verify and report.** Check with `get_shift_detail` / `get_admin_infraction` (view=detail) and report what the read shows, not what the call was supposed to do. Report each outcome separately, for example "Fix saved; review saved; message sent", "Review saved; still needs correction; message not sent". A review alone never fixes the time, and neither a review nor a fix means payroll approval. A sent message proves publication only. Log every write in the ledger's `runs[]`. If the employee later replies to the note, re-open the item for the owner.
