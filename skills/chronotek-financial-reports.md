---
name: chronotek-financial-reports
description: "Use this only when the owner explicitly asks for a Chronotek dollar report: overtime with wages (get_financial_report (report_type=overtime_with_wages)), job cost variance (get_financial_report (report_type=job_cost_variance)), or an employee's pay/financial detail (get_financial_report (report_type=employee_detail)). Never in check-ins, issue cards, maps or routines."
---
# Chronotek financial reports (on request only)

Labor cost, wages and rates are out of scope for routine work. Run these reports **only when the owner asks for that report in chat**. Never call them from a check-in, an issue card, a map, a scorecard or any routine, and never offer them as a routine. Never echo the `financial` block that `get_shift_detail`, `get_admin_infraction` (view=detail) or other reads now return on dollar-visible connections.

## Before running
- The tools exist only when `get_agent_context` lists them (company/region administrator with financial visibility). The role alone doesn't prove dollar access. If they're missing, say so in one line.
- Load `get_chronotek_admin_guidance` topic `financial_reports`.
- Ask with buttons: report, team(s) (always pass `filter.teamIds` for the watched teams unless the owner asks for the region), date range or week, grain.

## The reports
- `get_financial_report(report_type=overtime_with_wages, filter)`: configured employee/report-week rates and unloaded regular, overtime and total labor cost.
- `get_financial_report(report_type=job_cost_variance, filter)`: actual vs scheduled labor cost by job renewal family for the readable window. Renewal families are not the same thing as exact operational job IDs.
- `get_financial_report(report_type=employee_detail, filter)`: one employee's current authorized financial/workforce detail and the pay profile effective at the current pay-period boundary.

## Presenting
- Keep currency, rates, effective dates, report grain, date window, incomplete-data flags, nulls and warnings exactly as returned. Label rows by employee and job names, never Chronotek IDs, unless the owner asks for IDs (renewal families can share a name; tell them apart by site or dates). Follow `hasMore` before claiming totals.
- Don't infer missing rates, rebuild costs from hours, treat a current rate as historical, or join details you can't read.
- Header: company · region · team(s) · date range, plus "Operational figures; not certified payroll."
- Deliver as a chat table or, on request, a CSV. Keep it to the person who asked; never post it, message it or put it in a shared document unless they ask for that exact destination.
- **Stand-in rates.** Scheduled labor estimates for *Any Employee and *Open Schedule occurrences use the region's stand-in pay profile and base rate. They're dollar data: show them only in a requested report, labeled as scheduled estimates for work nobody is assigned to yet, never as an employee's pay. The connector has no read of the stand-in settings themselves.
- If the intent is payroll processing, explain the payroll boundary (chronotek-supervisor-guide section 9) and offer operational analysis instead.
