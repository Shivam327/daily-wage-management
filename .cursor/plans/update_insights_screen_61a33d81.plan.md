---
name: Update Insights Screen
overview: "Rewrite the Insights screen and its data builder to query the new contracting domain tables (site_income, site_expenses, worker_payments, attendance) and show contracting-relevant analytics with tabs: Overview, By Site, By Worker."
todos:
  - id: rewrite-insights-data-builder
    content: Rewrite src/services/analytics/InsightsDataBuilder.ts with new contracting builder functions (monthly income/expense/payment series, top sites, top workers, per-site and per-worker breakdowns)
    status: completed
  - id: rewrite-insights-screen
    content: Rewrite src/screens/Insights/InsightsScreen.tsx with 3 contracting tabs (Overview, By Site, By Worker) using the new data builder functions and existing chart components
    status: completed
isProject: false
---

# Update Insights for Contracting Domain

## Problem

`[src/screens/Insights/InsightsScreen.tsx](src/screens/Insights/InsightsScreen.tsx)` and `[src/services/analytics/InsightsDataBuilder.ts](src/services/analytics/InsightsDataBuilder.ts)` still reference the old seva domain (`DonorRepository`, `OccasionRepository`, `PaymentRepository`, `PledgeRepository`). They show empty data because the new contracting DB has no seva-era records.

## What stays the same

All three chart components are fully generic and reusable as-is:

- `MonthlyTrendInsights` -- takes `MonthlyValue[]` (label, monthKey, value)
- `TopListInsights` -- takes `NamedValue[]` (label, value) with ranking bars
- `BreakdownInsights` -- takes `NamedValue[]` with percentage bars

## Changes

### 1. Rewrite `src/services/analytics/InsightsDataBuilder.ts`

Replace all old builder functions with new contracting-specific ones:

- `buildMonthlyIncomeSeries(incomes, rangeMonths)` -- aggregates `SiteIncome[]` by month
- `buildMonthlyExpenseSeries(expenses, rangeMonths)` -- aggregates `SiteExpense[]` by month
- `buildMonthlyWorkerPaymentSeries(payments, rangeMonths)` -- aggregates `WorkerPayment[]` by month
- `buildTopSitesByIncome(incomes, sites, limit)` -- returns `NamedValue[]` of top sites by income
- `buildTopSitesByExpense(expenses, sites, limit)` -- returns `NamedValue[]` of top sites by expense
- `buildTopWorkersByAttendance(attendanceRows, workers, limit)` -- counts present + half_day per worker
- `buildTopWorkersByPayments(payments, workers, limit)` -- returns `NamedValue[]` of top workers by total paid
- `buildSiteIncomeVsExpenseBreakdown(incomes, expenses, siteId)` -- for a single site, by-month comparison
- `buildWorkerAttendanceBreakdown(attendanceRows, workerId)` -- for a single worker, by-month summary

All functions return `MonthlyValue[]` or `NamedValue[]` so chart components work without changes.

### 2. Rewrite `src/screens/Insights/InsightsScreen.tsx`

Replace the old 3-tab layout with a new 3-tab layout:

**Tab: Overview**

- Monthly income trend (last 6 months)
- Monthly expense trend (last 6 months)
- Top 5 sites by income
- Top 5 workers by attendance days

**Tab: By Site**

- Picker to select a site (list all sites)
- Monthly income trend for selected site
- Income vs expense breakdown for selected site
- Worker payments breakdown for selected site

**Tab: By Worker**

- Picker to select a worker (list all workers)
- Monthly attendance summary for selected worker (days as values)
- Payment history trend for selected worker
- Site breakdown for selected worker (which sites they were paid from)

Data fetching uses the existing repositories:

- `SiteIncomeRepository.listAll()`
- `SiteExpenseRepository.listAll()`
- `WorkerPaymentRepository.listAll()`
- `SiteRepository.list()`
- `WorkerRepository.list()`
- `executeSql` for a simple attendance query (all rows)

No navigation or routing changes needed -- `InsightsScreen` is already registered in the More stack.
