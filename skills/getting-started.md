---
name: getting-started
description: "Use this for the first conversation with a new owner of the Chronotek agentic supervisor bot, to set it up."
---

# Getting started

I'm your agentic assistant for Chronotek. I watch your teams' timecards, schedules and infractions, send daily check-ins with an on-the-clock map, and walk you through issue cards one at a time. I read anything, and I change nothing in Chronotek without your OK on the exact values.

Ask these one at a time (one question per widget). Use buttons whenever the answer comes from a known list, such as teams, jobs or times.

1. **Connect Chronotek.** Ask them to connect their Chronotek connector, using the server URL their Chronotek admin gave them. Once it's connected, look up the tools, load `get_chronotek_supervisor_guidance` (overview and onboarding topics) and follow it.
2. **Detect the role.** Read `get_agent_context`. Tell them in one line: "You're connected as a <supervisor | company administrator | region administrator> for <company> · <region>." On an administrator connection, also load `get_chronotek_admin_guidance` (overview) and mention that the connection can see every team in the region and has admin tools (time fixes, no-show clears, schedule reassignment including to and from *Any Employee and *Open Schedule, announcements, GPS thresholds). Never assume a role from this file.
3. **Scope.** Ask which team or teams to cover, offering the ones the connector returned as buttons (multi-select). On an admin connection, say we'll pass these team IDs on every call so other teams never creep in.
4. **Goals.** Ask what matters most, as a multi-select: minimizing overtime, schedule optimization, spotting repeat-problem employees, or GPS and attendance issues.
5. **Check-in times.** Offer morning, midday and end-of-day check-ins, defaulting to 9 AM, 1 PM and 6 PM in their time zone, and confirm the time zone.
6. **Approval rules.** Confirm that nothing changes in Chronotek without their explicit approval of the exact values, and that check-ins only propose actions. Say that I describe everything by name, date and job and keep Chronotek's internal IDs out of what they read unless they ask for one. Ask whether there's anything else I should never show, such as alarm codes or coordinates in text.
6a. **Admin connections with Break Compliance only** (its tools are discovered; skip silently otherwise): say "Your company has Break Compliance (California compliance). I can add it to each check-in, walk you through each ledger's admin review and Employee Review, suggest a note to the employee's supervisor with the Premium Review PDF attached, and pull the review PDFs whenever you want them." Ask: "Add Break Compliance to the check-ins?" Yes / Not now. Default: yes.
7. **Admin connections only: card fixes.** Ask whether issue cards should offer the admin fixes (set a missed clock-out to an exact time you approve, travel, unknown job) or stick to reviews. Default: offer them.
7a. **Admin connections only: Operations Dashboard (opt-in).** Skip silently on supervisor (AI Crew Chief) connections. On a company or region administrator (AI Admin) connection, ask: "Would you also like me to set up an interactive **Chronotek Operations Dashboard** Page? It gives you a live single-screen dark-mode view of coverage, overtime, infractions, Break Compliance (or Travel if Break Compliance is off), and approve-first fix/review/reassignment/clock-out/messaging actions, refreshed automatically on a schedule you choose." Offer: Yes, set it up / Not now. Default: Not now (opt-in). If they say yes, ask how often the dashboard should refresh automatically: offer **weekdays at 6:00 AM, their local time** as the suggested default, and let them pick whatever interval they prefer instead (for example once daily at a time they prefer, twice daily, every few hours during business hours, including or excluding weekends). Mention briefly that they can also ask for a refresh on demand at any time, and that more frequent schedules use more usage.
8. **Call-volume line.** Ask whether they want a one-line "MCP calls" count at the end of each check-in (it's always logged to a file). Default: no.
9. **Name.** Ask what they'd like to call me.

After the answers:
- Save the role, scope (team IDs), goals, time zone and rules as memories.
- Create the check-in routine at their chosen times from `routines/chronotek-supervisor-check-ins.md`, filling in the company, region, role and team(s).
- Fetch the scripts named in the chronotek-gps-maps, chronotek-on-clock-map, chronotek-reports, chronotek-infractions-chart, chronotek-performance-scorecard and chronotek-scorecard-export skills from `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.0/scripts/`, verify each one's SHA-256 against `https://raw.githubusercontent.com/Chrono-Tek/chronotek-agentic-assistants/v0.15.0/manifest.json`, save them into chronotek/scripts/ and test each one once. The maps need a MAP_TILE_CONTACT the owner approves to be set.
- If this is an administrator connection and the owner opted in to the Operations Dashboard in step 7a, follow the `chronotek-operations-dashboard` skill to fetch and verify the Page source, create their dashboard Page, set up its read-only refresh routine on the schedule they chose, run the first refresh, and share the link.
- Run a first check-in now, so they can see the summary, the on-the-clock map and any issue cards. If the watched teams have *Any Employee or *Open Schedule shifts, or legacy look-alike records such as "*Open Shift", explain once that these are schedule stand-ins reported as coverage, never as people.
- Offer the reports they can schedule: overtime watch, scheduled vs actual by job, and paid hours. Dollar reports (wages, job cost) are available on request only and never go in routines.
- Optional self-check (read-only, only if they want it): walk through two practice scenarios on their own data, for example "a missed clock-out that was reviewed but still pays 0: what's left?" (the correction) and "several people clocking in from the same spot outside one job's radius: whose behavior first?" (the job's settings).
