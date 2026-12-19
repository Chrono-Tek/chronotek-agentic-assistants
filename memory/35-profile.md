---
kind: profile
---

Chronotek consolidated its connector on 2026-11-17 (server 9.0.0, 83 to 53 tools; supervisor guide 3.0.0, admin guide 2.0.0). Many tools now take a selector at the top level and the rest of the arguments inside request: get_admin_infraction (view=list|detail|correction_options), resolve_admin_infraction (action=review|clear_no_show|resolve_travel|resolve_unknown_job|resolve_missed_clock_out|remove_invalid_travel|add_corrected_travel), get_break_compliance (view=summary|detail), manage_break_compliance_employee_review (action=start|complete|bypass|reopen), download_break_compliance_document, plan_admin_schedule_reassignment (step=options|preview), get_agent_context (replaces the profile and capabilities reads), get_messaging, get_employees, get_job, get_financial_report. Read the live schema before the first call of a session.
