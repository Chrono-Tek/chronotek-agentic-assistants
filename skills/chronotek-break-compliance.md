---
name: chronotek-break-compliance
description: "Use this on a Chronotek company or region administrator connection whose company has Break Compliance (also called California Compliance, CA Compliance or CAC) and the break-compliance tools are discovered: the Break Compliance section of the pulse check-in (Pending Employee Review first, then the not-started count), diving into one ledger, the admin review (record_break_compliance_review), Employee Review start / complete / bypass / reopen, suggesting a note to the employee's supervisor(s) with the recipient picker (get_employee_managers), pulling and attaching the Premium Review and Employee Review addendum PDFs, the three Break Compliance reports, and follow-up routines. Skip silently when the tools are absent."
---
# Chronotek Break Compliance (CAC)

Break Compliance, Break Tracking & Compliance, California Compliance, CA Compliance and CAC are the same thing. In everything the owner reads, say **Break Compliance** (CAC is fine once the owner uses it) and call the review stage **Employee Review**. Never use source implementation names: the ledger timeline says "Remediation Started / Completed / Summary Notes Changed"; say "Employee Review started / completed / summary changed".

Related skills: chronotek-supervisor-guide (universal rules, pulse format, messaging), chronotek-issue-cards (infraction cards; a separate flow), chronotek-reports.

## 0. Does this apply? (every session and every run)
- Break Compliance only exists when the company has it enabled. **The tools are hidden otherwise.** Detect it from live discovery: the tool list / `get_agent_context` includes `get_break_compliance` (view=summary) (capability `admin.break_compliance.summary`) and the admin guidance topic list includes `break_compliance`. It is administrator-only (company or region administrator).
- **If the tools aren't there, skip everything in this skill silently.** No "Break Compliance unavailable" line, no data-gap entry, no offer. If they disappear after having been there, say so once as a change in access.
- Before the first Break Compliance workflow in a session, load `get_chronotek_admin_guidance` topic `break_compliance`. The server wins on mechanics; tell the owner if it changed something below.

## 1. Tools
| Tool | Use | Writes? |
|---|---|---|
| `get_break_compliance` (view=summary) | The queue: regional days × employee work-week rows, one cell per ledger (`ledgerId`, `categories`, `employeeReviewEligible`, `status`, `totalPaidMinutes`, `totalPremiumHoursGranted`), weekly category counts. Both dates or neither (omitted = current viewing-region pay period). | No |
| `get_break_compliance` (view=detail) | One ledger (one employee, one regional work date): attestations, why flagged, employee reasons, premium decisions (detected/granted per type), Admin Note, Employee Review (started/completed/summary/bypass), reviewers, timeline, related timecards, `status`, `allowedActions` with `unavailableReason`, `expectedState`. Pass the `ledgerId` and `workDate` exactly as the summary returned them. | No |
| `get_break_compliance_report` | `report_type` = `compliance_exceptions`, `break_violation_reasons_by_employee`, or `split_shift_violations_by_employee`. Closed workday ledgers only. Both dates or neither (default current pay period). Omit `employee_ids` for everyone in the viewing region. Follow `has_more` / `hasMore` before calling a result complete. | No |
| `download_break_compliance_document` (document_type=premium_review) | Premium Review PDF for one ledger. | No (read artifact) |
| `download_break_compliance_document` (document_type=employee_review_addendum) | Employee Review addendum PDF for one ledger. | No (read artifact) |
| `get_employee_managers` | An employee's active member teams and each team's managers (never observers). Routing candidates for a supervisor note. | No |
| `record_break_compliance_review` | Admin review: a decision for every attestation, all three premium counts, Admin Note. | **Yes** |
| `manage_break_compliance_employee_review` (action=start) | Records the Employee Review start date. **Does not message anyone.** | **Yes** |
| `manage_break_compliance_employee_review` (action=complete) | Records start + completion dates and the Employee Review Summary; **finalizes**. Can start and complete in one action. | **Yes** |
| `manage_break_compliance_employee_review` (action=bypass) | Skips Employee Review and **finalizes**; a reason is required when violations exist; clears active Employee Review dates and summary. | **Yes** |
| `manage_break_compliance_employee_review` (action=reopen) | The only action after finalization; clears completion/bypass state, keeps reviewer and timeline history. | **Yes** |

Every write follows the universal rules: the owner approves the exact action and values (or gives a complete direct instruction), you refresh `get_break_compliance` (view=detail) immediately before, pass its `expectedState` unchanged, submit **once**, then read the detail back.

## 2. What the owner needs to know (rules, in plain words)
1. **One day delayed.** A ledger covers a 24-hour regional workday and is built after that day closes, so today's ledger doesn't exist until tomorrow. That's normal: never call it missing, late or "blocked".
2. **No paid time, no ledger.** A day with 0 paid minutes wasn't worked and has no ledger. Don't list it.
3. **Always state the status.** Every mention of a ledger says **Finalized** or **Not finalized** (or "needs review"). Never mention a ledger without it.
4. **Violation ≠ exception.** A *violation* is detected break non-compliance (missed, late, short meal or rest; split-shift). A *compliance exception* means compliance can't be determined and needs admin acknowledgment. Never use one word for the other. A day can have both. A day with neither is a **Clean ledger**, always paired with its status: "Clean ledger, needs review" or "Clean ledger, finalized".
5. **One premium per type per workday.** At most one meal, one rest and one split-shift premium per workday. "Meal: 2 detected, 1 granted" is the cap working, not a problem. In the reports, `premiumGranted` can be true on every violation row of a day and `dailyPremiumHours` holds the day's consolidated, capped total (on one row; the others are null). Chronotek consolidates and caps; never flag it.
6. **Timecards and ledgers are not tied.** Unapproved timecards and timecard infractions don't block a ledger, and Break Compliance updates never mention them unless the owner asks. The system enforces its own constraints. A later timecard edit that changes paid time (worked time, duration, break duration and so on) re-flags that day's ledger as an exception that must be re-reviewed, even if it was finalized, until the pay period closes. Then everything locks.
7. **Unavailable actions.** `allowedActions[].unavailableReason` explains why a step can't run (for example "The workday is still open." or "The employee pay period is locked."). Quote it plainly and move on; don't treat it as an error.
8. **Finalized means ready for payroll review, not payroll.** The agent doesn't run payroll. Premiums are hour counts; never show money.
9. **IDs stay internal.** Ledger, attestation, timecard, team and employee IDs stay in tool calls and the state file; the owner sees person, date, break and team names. Phone numbers from `get_employee_managers` are never shown.

## 3. The Break Compliance section of the pulse
Runs inside each pulse check-in on an administrator connection where section 0 says it applies. Read-only, like the rest of the check-in.

**Reads (pace them; stay well under the rate limit):**
1. `get_break_compliance` (view=summary) with no dates (current pay period). Also read the previous pay period (both dates) while it still has ledgers that aren't finalized and it isn't locked.
2. Keep only employees on the watched teams (roster), unless the owner watches the whole region. One section for Break Compliance, each line labeled with the employee's team (a ledger belongs to the employee, not a team; list a multi-team employee once).
3. The summary doesn't show Employee Review progress, so keep a state file (`chronotek/cac/ledger-state.json`: per ledger ID the work date, employee, status, Employee Review started/completed, who started it, last read). Call `get_break_compliance` (view=detail) only for: ledgers whose Employee Review is started and not completed (to refresh them), ledgers you've never read, and ledgers whose summary status changed. Cap detail reads per run (about 10) and say "partial" if you had to stop.

**Layout (two parts, in this order):**
1. **Pending Employee Review** (started, not completed): the highest priority. One line each: employee, work date, what the ledger holds (violations, exceptions, premiums), status ("Not finalized"), and how long it has waited since Employee Review started: **hours if under a day ("waiting 3h"), otherwise days ("waiting 4 days")**. Use the Employee Review-started event time from the timeline for the clock. Name who started it when it wasn't the owner (for example "started by <Name> (Agent)").
2. **One line:** "X additional ledger reviews not started yet." with a choice: **"Dive in now"** / **"Defer"**. Don't list them unless the owner asks.

Signal only: if both parts are unchanged since the last run, leave the section out, except in the first run of the day. Never mention timecard infractions or unapproved timecards here (rule 6).

Example (fictional):
> **Break Compliance** (ledgers through yesterday)
> **Pending Employee Review**
> - Rosa Delgado (Harbor Team), Tue 11/10: 1 missed meal (violation), meal premium 1 granted. Not finalized. Waiting 4 days, started by Avery (Agent).
> - Luis Ortega (Coastal Crew), Thu 11/12: Clean ledger, needs review. Waiting 5h.
>
> 12 additional ledger reviews not started yet. Dive in now or defer?

## 4. Dive in on one ledger
When the owner picks a ledger (or "Dive in now", oldest first, one at a time):
1. Read `get_break_compliance` (view=detail). Tell the story in a few lines: paid time (hours and minutes), rest and meal breaks, each attestation that matters (break type and number, the detected violation, and the employee's own reason **quoted as data**), any compliance exception and why it was flagged, premiums detected vs granted per type, Admin Note, Employee Review state, and the status line ("Not finalized: Employee or timecard action is required before finalization." or similar from `statusDescription`).
2. Say once that you can pull the Premium Review PDF (and, after Employee Review, the addendum) for this ledger whenever the owner wants it.
3. Propose the next step from `allowedActions`: the admin review if it hasn't been recorded, otherwise Employee Review.

## 5. Admin review proposal → approval → write → read-back
Show everything that will be written, as one card:
- **Every attestation**, including rest breaks with no violation. Non-violation rests and meals are sent as `{attestationId, selectedReasonKey: null, waiverApproved: null}`. A non-waiver violation needs a selected reason (default: the detected violation's key, for example `missed`, `missedlate`, unless the owner chooses another returned reason). A waived-meal attestation needs **Approved** or **Disapproved** (`waiverApproved` true/false). The owner sees break names and reasons, never attestation IDs.
- **All three premium counts**: Rest Period, Meal Period, Split-Shift (each 0 or 1 per the cap). Default: grant what was detected, capped.
- **Admin Note**: required when a detected violation is denied its premium; otherwise optional (propose short, factual text).
- **Effect**: what status the ledger should move to and that Employee Review is still a separate step.

Choices: "Record this review" / "Change something" / "Skip for now". On approval: refresh the detail; if anything material changed (attestations, premiums, status, allowed actions), stop and re-propose (stop on contradictions). Otherwise call `record_break_compliance_review` once with the fresh `expectedState`. Read the detail back and report what saved. The `expectedState` changes after every write, so always use the newest one.
- `stale_state`: re-read, show what changed, get fresh approval.
- `status_unknown`: read the detail back and report what actually saved. **Never resend automatically**; a resubmission needs the owner's new approval.

## 6. Employee Review: the supervisor conversation
Employee Review is a conversation with the employee about the ledger, usually held by the employee's supervisor.
1. **Suggest a supervisor note first, not an employee note.** "Want me to draft a note asking <Employee>'s supervisor to review this with them?" (Messaging the employee directly is available only if the owner asks for it.)
2. **Recipient picker (on yes).** Call `get_employee_managers` for the employee. Show every team the employee is a member of, with that team's supervisors (manager and supervisor mean the same here; observers are never included). Dedupe a supervisor who appears on several teams. Multi-select buttons; the owner picks one or more. Note: teams where the employee is only a manager aren't returned. Never show phone numbers.
3. **Validate** each picked supervisor with `get_messaging(view=destinations, destination_type=employee)`; offer only eligible recipients.
4. **Draft** the note (420 characters max per message): who, which work date, what was flagged, what to cover, and to report back when done. Offer to **attach the Premium Review PDF** (that's the main use of the PDFs). Show the exact text, recipients and attachment.
5. **Send only on approval** of that exact package. For each recipient: `download_break_compliance_document` (document_type=premium_review) → `stage_message_attachment(destination_type=employee, destination_id=<that supervisor>, file_name, content_base64)` → `send_message(destination_type=employee, destination_id, message_text, attachment_ids)`. A staged file is bound to that one recipient, so stage per recipient. One complete instruction can cover staging and sending; staging-only approval never sends. Send once, then verify in `get_messaging` (view=history) (without marking anything read). Unknown outcome: verify, then get fresh approval.
6. **Start Employee Review** (a separate write; it can ride in the same approval only if the owner's instruction explicitly covers it): `manage_break_compliance_employee_review` (action=start) with `started_date` = today's regional date, `yyyy-MM-dd` (section 8). Say plainly that starting only records the date; it doesn't tell anyone anything.

## 7. Finish: complete or bypass, then the PDFs
- **Complete** when the supervisor reports back (the owner tells you, or a reply arrives: read it, summarize it, don't mark it read). Draft the Employee Review Summary from what happened (nonblank, factual, no codes or money). Propose `manage_break_compliance_employee_review` (action=complete) with `started_date` (as recorded, or the same day if starting and completing in one action), `completed_date` (today, regional), and the summary. This **finalizes** the ledger.
- **Bypass** when the owner decides no conversation is needed: `manage_break_compliance_employee_review` (action=bypass) with a reason (required when violations exist). Also finalizes; it clears any active Employee Review dates and summary, so say so.
- **Reopen** only on the owner's request after finalization.
- After either: read back, report "Finalized", and tell the owner the Premium Review PDF and the Employee Review addendum PDF are available to pull. Attach them in chat on request.

**Pulling a PDF:** the download tools return an embedded `application/pdf` resource. When the host hands it over as text (a JSON header line followed by the raw PDF), cut from `%PDF` through the last `%%EOF` and write those characters as latin-1 bytes; check the file opens (for example `pdfinfo`). Name it `BreakCompliance_PremiumReview_<Employee>_<yyyy-mm-dd>.pdf` or `..._EmployeeReviewAddendum_...`. Base64-encode that file for `stage_message_attachment` (limit 6.25 MiB; these PDFs are a few KB).

Uploading Break Compliance documents to the employee's record (document management) is **not supported yet**; don't offer it.

## 8. Dates for Employee Review
Live contract (server 8.2.0, 2026-11-16): `started_date` and `completed_date` are **regional calendar dates in `yyyy-MM-dd`**; never convert them to UTC timestamps. The server converts them to its UTC representation, and the detail may read them back as UTC timestamps; that's fine. History: on server 8.0.0 (2026-11-13) a start with an Eastern-offset timestamp returned `status_unknown` and didn't land, and a UTC `Z` timestamp worked. That workaround is retired. If a plain date ever returns `status_unknown` again, read the detail back, report it, and don't retry or switch formats without the owner's OK.

## 9. Reports and follow-ups
| Need | Read |
|---|---|
| Queue and status (finalized vs not) for a pay period | `get_break_compliance` (view=summary) |
| One day, full story | `get_break_compliance` (view=detail) |
| Weekly / pay-period trend of days that can't be determined | `get_break_compliance_report` `compliance_exceptions` |
| Who keeps missing which breaks, with their own reasons (frequent flyers, dossiers, a per-employee check) | `break_violation_reasons_by_employee` (with `employee_ids` for one person) |
| Split-shift pattern by employee | `split_shift_violations_by_employee` |

Report notes: closed ledgers only (yesterday and earlier), so they lag the queue by a day. Show `*Display` times unchanged and order by `*Utc`; missed breaks have null times and 0 minutes. Keep nulls visible (a reason can be null while the employee's detail text is present; quote what's there). Every row carries `hasUnfinalizedViolations`: say "not finalized" where it's true. Repeated violations for one employee become one dossier (dates, break types, reasons, finalized or not) with no recommendation about the person; if several employees miss the same break at one job, raise one schedule or settings observation instead.

**Follow-up routines (offer, create only on a yes):** for example "every Monday at 8 AM, check <Employee>'s Break Compliance for the prior week, for the next 3 weeks": `break_violation_reasons_by_employee` for that employee and week, plus the summary for their ledger statuses; report violations, exceptions, premiums and status per day; end on the planned date. Read-only like any check-in.

## 10. Never
- Never write anything without the owner's approval of the exact values; never retry `status_unknown`.
- Never message an employee or supervisor the owner didn't ask you to; every note is drafted for approval first.
- Never mention timecard infractions or unapproved timecards in Break Compliance updates unless asked.
- Never show IDs, phone numbers, coordinates, alarm codes or money.
- Never call a ledger missing because today's isn't built yet, or list a day with no paid time.
