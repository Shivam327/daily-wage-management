---
name: SevaFlow Hardening Improvements
overview: A comprehensive audit and improvement plan for SevaFlow covering calculation bugs, data integrity, error handling, data refresh, loading states, validation, type safety, theme consistency, and UX polish across the React Native / Expo app.
todos:
  - id: fix-site-detail-time-range-bug
    content: "BUG: SiteDetailScreen mixes all-time income/expenses with current-month worker payments/profit. Align all summary tiles to a single time range (selected month) with a month selector."
    status: completed
  - id: fix-home-attendance-double-count
    content: "BUG: HomeScreen today attendance double-counts workers at multiple sites. Use AttendanceRepository.getDailySummary(today) instead of per-site loop."
    status: completed
  - id: fix-today-date-utc
    content: "BUG: getTodayDateString() uses UTC date. Near midnight in IST (UTC+5:30), today shows as yesterday. Use local date instead."
    status: completed
  - id: remove-unused-store-state
    content: "Clean up appStore: contractingSummary, monthSiteIncome, monthSiteExpenses, monthWorkerPayments, addWorker, addSite, addSiteIncome, addSiteExpense, addWorkerPayment are never consumed. Remove or wire up."
    status: pending
  - id: fix-duplicate-data-logic
    content: HomeScreen duplicates the exact same totals logic as appStore.loadContractingData. Consolidate into one source of truth.
    status: pending
  - id: fix-modal-form-reset
    content: WorkerPaymentModal, SiteIncomeModal, SiteExpenseModal do not reset form fields on Cancel or re-open. Add reset on visible change.
    status: completed
  - id: fix-date-validation-modals
    content: Payment/Income/Expense modals have no date format validation. Invalid text produces bad month values via date.slice(0,7). Add YYYY-MM-DD validation.
    status: completed
  - id: fix-duplicate-phone-check
    content: WorkerFormModal create flow has no duplicate phone check. Import flow checks via getByPhone but Add Worker does not. Add duplicate phone check before create.
    status: completed
  - id: fix-attendance-save-race
    content: AttendanceScreen handleSaveAttendance has no isSaving guard. Double-tap triggers duplicate Promise.all upserts. Add isSaving state.
    status: completed
  - id: fix-site-type-error-handling
    content: "SiteTypesScreen: duplicate name causes raw SQL error; deleting type used by a site fails with no user message. Add try/catch and pre-check."
    status: completed
  - id: fix-import-wage-inconsistency
    content: ImportWorkersFromContacts allows dailyWage=0 while WorkerFormModal requires >0. Align validation.
    status: completed
  - id: fix-worker-payment-site-query
    content: SiteSummaryBuilder fetches ALL payments via listBySite then filters by month in JS. Add WorkerPaymentRepository.listBySiteAndMonth and use it.
    status: completed
  - id: fix-n-plus-1-home-attendance
    content: HomeScreen runs one attendance query per active site (N+1). Replace with existing getDailySummary(today) which does it in one query.
    status: completed
  - id: fix-insights-net-label
    content: InsightsDataBuilder buildSiteIncomeVsExpenseBreakdown shows Net = income - expense (no labor). Clarify label or include worker payments.
    status: completed
  - id: fix-duplicate-import-attendance
    content: AttendanceScreen had duplicate AttendanceRow import -- already fixed by user.
    status: completed
  - id: fix-double-load-attendance
    content: AttendanceScreen loadScreenData runs from both useFocusEffect and useEffect causing double load on mount. Remove one.
    status: completed
  - id: remove-dead-code
    content: AttendanceRepository.getSiteDailyLaborCost is defined but never called. Remove dead code.
    status: completed
  - id: add-update-key-allowlist
    content: WorkerRepository.update, SiteRepository.update build SQL from Object.entries(updates) without validating keys. Add column allowlist.
    status: completed
  - id: add-missing-indexes
    content: Add indexes on month column for site_income, site_expenses, worker_payments tables for queries that filter by month alone.
    status: completed
  - id: error-boundary
    content: Create global ErrorBoundary component and wrap RootNavigator in App.tsx
    status: completed
  - id: screen-error-handling
    content: Add try/catch + showError() to HomeScreen, InsightsScreen, SiteTypesScreen, SettingsScreen, SiteDetailScreen date parsing
    status: completed
  - id: loading-states
    content: Add isLoading + ActivityIndicator to all list/detail screens (Home, Workers, Sites, Attendance, Insights, SiteTypes, WorkerDetail, SiteDetail)
    status: completed
  - id: pull-to-refresh
    content: Add RefreshControl to all scrollable screens
    status: completed
  - id: nav-param-validation
    content: Validate route.params in WorkerDetailScreen and SiteDetailScreen with early return
    status: completed
  - id: theme-consistency
    content: Migrate SearchableSelect, SortSelector, FilterChip, SummaryBox, YearMonthSelector, MonthSelector, ConfirmModal, PinLockScreen, InsightsScreen from utils/theme to useAppTheme()
    status: completed
  - id: wire-validation-utils
    content: Use validation.ts helpers in all form modals; add field-level errors via AppInput error prop
    status: completed
  - id: type-safety
    content: Replace any with proper AppTheme type in AppButton and AppChip
    status: completed
  - id: formatter-consistency
    content: Use formatMoney() in TransactionRow; deduplicate formatMonthLabel across date.ts and formatters.ts
    status: completed
  - id: component-fixes
    content: Fix InfoModal empty cancel button; SummaryBox use AppText; improve date input UX
    status: completed
  - id: data-refresh
    content: Add useFocusEffect to InsightsScreen and SiteTypesScreen
    status: completed
  - id: code-organization
    content: Create src/hooks/, add route name constants, debounce search inputs
    status: completed
isProject: false
---

# SevaFlow -- Comprehensive Hardening and Polish Plan

## Context

SevaFlow (Contractor Flow) is a React Native + Expo 54 app for contractor business management: workers, sites, attendance, payments, income/expenses, insights. It uses expo-sqlite, Zustand, React Navigation (tabs + stacks), and a custom component library.

After a full codebase audit -- including business logic, financial calculations, data creation flows, query patterns, and domain correctness -- here are all the areas that need attention.

---

## PART A: BUGS AND DOMAIN LOGIC ISSUES

These are correctness issues that produce wrong numbers or broken behavior.

---

### A1. SiteDetailScreen -- Mixed Time Ranges (BUG)

**File:** [src/screens/Sites/SiteDetailScreen.tsx](src/screens/Sites/SiteDetailScreen.tsx)

**Problem:** The summary tiles show income and expenses from **all time** (`listBySite(siteId)`) but worker payments and profit/loss come from `SiteSummaryBuilder.buildForMonth` which is **current month only**. The displayed profit is not derived from the displayed income and expenses -- they use different time ranges.

**Fix:**

- Add a month selector to the summary section (similar to the attendance tab).
- Filter `incomeRows` and `expenseRows` by the selected month using `listBySiteAndMonth(siteId, month)`.
- Ensure all four tiles (income, expenses, worker payments, profit/loss) use the same month.
- Optionally add an "All Time" toggle that switches all tiles to all-time data.

---

### A2. HomeScreen -- Today Attendance Double-Counts Workers (BUG)

**File:** [src/screens/Home/HomeScreen.tsx](src/screens/Home/HomeScreen.tsx) lines ~114-127

**Problem:** The today attendance section loops over `activeSites` and calls `listBySiteAndDate(site.id, today)` per site. A worker marked at 2 sites on the same day is counted twice. This is an N+1 query AND a logical bug.

**Fix:** Replace the per-site loop with the existing `AttendanceRepository.getDailySummary(todayDate)` which runs a single query and returns `{ present, halfDay, absent, totalCost }` already aggregated. This fixes both the double-count and the N+1 performance issue.

---

### A3. Today Date Uses UTC -- Wrong Near Midnight (BUG)

**File:** `getTodayDateString()` (used in AttendanceScreen and elsewhere)

**Problem:** `new Date().toISOString().slice(0, 10)` returns the UTC date. In India (UTC+5:30), between midnight and 5:30 AM local time, "today" shows as yesterday.

**Fix:** Use `format(new Date(), "yyyy-MM-dd")` from date-fns (which uses local time) instead of `toISOString().slice(0, 10)`.

---

### A4. Insights "Net" Label Misleading

**File:** [src/services/analytics/InsightsDataBuilder.ts](src/services/analytics/InsightsDataBuilder.ts)

**Problem:** `buildSiteIncomeVsExpenseBreakdown` computes `net = siteIncomeTotal - siteExpenseTotal` without subtracting worker payments. The label says "Net" but it is income minus expense only. Users may expect labor to be included.

**Fix:** Either rename the label to "Income vs Expense" or include worker payments in the net calculation to match how profit is calculated elsewhere (`profit = income - expenses - workerPayments`).

---

### A5. Worker `owedAmount` Can Be Negative Without Explanation

**File:** [src/screens/Workers/WorkerDetailScreen.tsx](src/screens/Workers/WorkerDetailScreen.tsx)

**Problem:** `owedAmount = earnedAmount - monthlyPaidAmount`. If a worker is overpaid (paid more than earned), the balance goes negative. The UI shows it in green (success color) but the label "Balance" does not indicate overpayment.

**Fix:** When `owedAmount < 0`, display an "Overpaid by X" label instead of a negative balance.

---

## PART B: DATA CREATION AND MUTATION ISSUES

---

### B1. Modal Forms Do Not Reset on Cancel or Re-open

**Files:**

- [src/components/domain/workers/WorkerPaymentModal.tsx](src/components/domain/workers/WorkerPaymentModal.tsx)
- [src/components/domain/sites/SiteIncomeModal.tsx](src/components/domain/sites/SiteIncomeModal.tsx)
- [src/components/domain/sites/SiteExpenseModal.tsx](src/components/domain/sites/SiteExpenseModal.tsx)

**Problem:** These modals only clear fields on successful save. If the user opens the modal, types something, cancels, and reopens, the previous values persist. The date field is initialized once with `new Date()` and never reset -- so reopening the modal days later still shows the old date.

**Fix:** Add a `useEffect` tied to `visible` that resets all fields (amount, date, description, paymentMode, category) to defaults when the modal opens.

---

### B2. No Date Format Validation in Financial Modals

**Files:** WorkerPaymentModal, SiteIncomeModal, SiteExpenseModal

**Problem:** Date is a free-text input with no format validation. If a user types `"2025/02/18"` or `"abc"`, the `month` field is computed as `date.slice(0, 7)` which produces `"2025/02"` or `"abc"` -- corrupting the month filter for all queries.

**Fix:** Add a `validateDateFormat` function that checks for `YYYY-MM-DD` pattern and valid date. Call it in `handleSave`. Better yet, replace the text input with a date picker component.

---

### B3. No Duplicate Phone Check When Adding Workers

**File:** [src/components/domain/workers/WorkerFormModal.tsx](src/components/domain/workers/WorkerFormModal.tsx) / [src/screens/Workers/WorkersListScreen.tsx](src/screens/Workers/WorkersListScreen.tsx)

**Problem:** The Import flow checks `getByPhone` before creating, but the Add Worker flow does not. Two workers can be created with the same phone number.

**Fix:** In `handleSave` for create mode, call `WorkerRepository.getByPhone(phone)` first. If a worker exists, show an error: "A worker with this phone already exists."

---

### B4. Attendance Save Has No Double-Tap Guard

**File:** [src/screens/Attendance/AttendanceScreen.tsx](src/screens/Attendance/AttendanceScreen.tsx)

**Problem:** `handleSaveAttendance` has no `isSaving` state. Double-tapping the save button triggers multiple `Promise.all` upserts. Each upsert is idempotent so data is not corrupted, but the UI flickers and multiple success toasts appear.

**Fix:** Add `isSaving` state, set true before save, false in finally. Disable the save button while `isSaving`.

---

### B5. SiteTypesScreen -- Raw SQL Errors Surface to User

**File:** [src/screens/More/SiteTypesScreen.tsx](src/screens/More/SiteTypesScreen.tsx)

**Problem:**

- `handleAddType` has no try/catch. A duplicate name violates the UNIQUE constraint and produces a raw SQL error.
- `handleDeleteType` has no try/catch. Deleting a type used by a site violates RESTRICT and produces a raw SQL error.

**Fix:** Wrap both in try/catch. For add: check if name already exists first, or catch the UNIQUE violation and show "Site type already exists." For delete: check if any sites reference the type first, or catch RESTRICT and show "Cannot delete: type is used by X sites."

---

### B6. Import Workers Allows dailyWage = 0

**File:** [src/screens/More/ImportWorkersFromContactsScreen.tsx](src/screens/More/ImportWorkersFromContactsScreen.tsx)

**Problem:** Import validates `dailyWage >= 0` but WorkerFormModal requires `dailyWage > 0`. A worker imported with wage 0 will show 0 earned everywhere.

**Fix:** Align to require `dailyWage > 0` in import flow, matching WorkerFormModal.

---

## PART C: REDUNDANT DATA AND QUERY ISSUES

---

### C1. Zustand Store Is Computed But Never Consumed

**File:** [src/store/appStore.ts](src/store/appStore.ts)

**Problem:** `loadContractingData` fetches workers, sites, siteTypes, income, expenses, payments and computes `contractingSummary` (with totalIncome, totalExpense, totalWorkerPayment, net). But **no screen reads** `contractingSummary`, `monthSiteIncome`, `monthSiteExpenses`, `monthWorkerPayments`, `workers`, `sites`, or `siteTypes` from the store. The actions `addWorker`, `addSite`, `addSiteIncome`, `addSiteExpense`, `addWorkerPayment` are also never called. The only actual usage is `loadContractingData()` called after backup restore/clear.

**Fix:** Either:

- (a) Wire HomeScreen to read from the store (remove duplicate logic), or
- (b) Remove all the unused state/actions and keep only `loadContractingData` as a post-restore refresh mechanism.

Option (a) is better long-term; option (b) is a quick cleanup.

---

### C2. HomeScreen Duplicates Store Calculation Logic

**File:** [src/screens/Home/HomeScreen.tsx](src/screens/Home/HomeScreen.tsx)

**Problem:** HomeScreen independently fetches `listByMonth` for income, expenses, payments and computes `totalIncome`, `totalExpenses`, `totalWorkerPayments`, `netAmount` -- the exact same calculation as `appStore.loadContractingData`. Two independent implementations of the same logic.

**Fix:** If keeping the store, have HomeScreen read from it. If removing the store, keep HomeScreen as the single source. Do not maintain two parallel implementations.

---

### C3. SiteSummaryBuilder Fetches All Payments Then Filters

**File:** [src/services/contracting/SiteSummaryBuilder.ts](src/services/contracting/SiteSummaryBuilder.ts)

**Problem:** `WorkerPaymentRepository.listBySite(siteId)` loads ALL payments for the site across all months. The builder then filters by `row.month === month` in JavaScript. This fetches more data than needed.

**Fix:** Add `WorkerPaymentRepository.listBySiteAndMonth(siteId, month)` method and use it in the builder.

---

### C4. AttendanceScreen Double-Loads on Mount

**File:** [src/screens/Attendance/AttendanceScreen.tsx](src/screens/Attendance/AttendanceScreen.tsx)

**Problem:** `loadScreenData` is called from both `useFocusEffect` and a `useEffect`, causing it to run twice on initial mount.

**Fix:** Remove the `useEffect` that calls `loadScreenData` and keep only the `useFocusEffect`.

---

### C5. Dead Code: getSiteDailyLaborCost

**File:** [src/repositories/AttendanceRepository.ts](src/repositories/AttendanceRepository.ts)

**Problem:** `getSiteDailyLaborCost` is defined but never called anywhere in the codebase.

**Fix:** Remove it.

---

### C6. Duplicate `AttendanceRow` Import

**File:** [src/screens/Attendance/AttendanceScreen.tsx](src/screens/Attendance/AttendanceScreen.tsx) lines 1-2

**Problem:** `AttendanceRow` is imported twice.

**Fix:** Remove the duplicate import.

---

### C7. Duplicate `formatMonthLabel` Function

**Files:** [src/utils/date.ts](src/utils/date.ts) and [src/utils/formatters.ts](src/utils/formatters.ts)

**Problem:** `formatMonthLabel` exists in both files with different implementations (one uses date-fns, one uses native `toLocaleDateString`). Output is similar but not guaranteed identical.

**Fix:** Keep one implementation (the date-fns version in `date.ts`), remove the other, and re-export from a single source.

---

## PART D: DATA INTEGRITY AND SAFETY

---

### D1. Dynamic SQL Update Without Column Allowlist

**Files:** `WorkerRepository.update`, `SiteRepository.update`, `SiteExpenseRepository.update`

**Problem:** These methods build `SET` clauses from `Object.entries(updates)`. If a caller passes arbitrary keys, it produces invalid or dangerous SQL. No allowlist validation.

**Fix:** Define allowed columns per entity and filter `Object.entries(updates)` against the allowlist before building the SQL.

---

### D2. Missing Database Indexes for Month Queries

**File:** [src/db/migrations.ts](src/db/migrations.ts)

**Problem:** Several queries filter by `month` alone (not `siteId + month`):

- `SiteIncomeRepository.listByMonth(month)`
- `SiteExpenseRepository.listByMonth(month)`
- `WorkerPaymentRepository.listByMonth(month)`

These use indexes on `(siteId, month)` or `(workerId, month)` which are not optimal for month-only queries.

**Fix:** Add indexes: `idx_site_income_month(month)`, `idx_site_expenses_month(month)`, `idx_worker_payments_month(month)`.

---

### D3. Backup Restore Has No Payload Validation

**File:** [src/services/BackupService.ts](src/services/BackupService.ts)

**Problem:** Restore only checks `version` and `payload` existence. No validation of data shapes, required fields, referential consistency, or corrupt data. A malformed backup file could insert garbage data.

**Fix:** Add schema validation for the backup payload -- at minimum check that required fields exist on each entity and that foreign key references are internally consistent within the payload.

---

## PART E: ERROR HANDLING AND UX

---

### E1. Global Error Boundary

**Problem:** No `ErrorBoundary` exists. An uncaught JS error crashes the entire app with a white screen.

**Fix:** Create `src/components/feedback/ErrorBoundary.tsx` (class component with `componentDidCatch`). Render a fallback UI with "Restart" button. Wrap `RootNavigator` in [App.tsx](src/App.tsx).

---

### E2. Error Handling Per Screen

Screens missing try/catch or user-facing feedback:

- **HomeScreen** -- `loadDashboardData` errors only `console.error`; no toast
- **InsightsScreen** -- `loadData()` has NO try/catch at all
- **SiteTypesScreen** -- `handleAddType` and `handleDeleteType` have no try/catch
- **SettingsScreen** -- `loadData()` has no error handling
- **SiteDetailScreen** -- `handleShiftAttendanceMonth` uses `parseISO` without try/catch

**Fix:** Wrap all load/mutation functions in try/catch. Call `showError()` on failure.

---

### E3. Loading States

Most screens show no loading indicator during data fetch. Screens needing `isLoading`:

- HomeScreen, WorkerDetailScreen, SiteDetailScreen, WorkersListScreen, SitesListScreen, AttendanceScreen, InsightsScreen, SiteTypesScreen

**Fix:** Add `isLoading` state with `ActivityIndicator`. Set true before fetch, false in `finally`.

---

### E4. Pull-to-Refresh

No screen supports pull-to-refresh.

**Fix:** Add `RefreshControl` to all scrollable screens: Home, Workers, Sites, WorkerDetail, SiteDetail, Attendance, Insights.

---

### E5. Navigation Parameter Validation

`WorkerDetailScreen` and `SiteDetailScreen` access `route.params.workerId`/`siteId` without null checks. Missing params crash the app.

**Fix:** Validate params at top of component; `goBack()` with error toast if invalid.

---

### E6. Use Existing Validation Utilities

[src/utils/validation.ts](src/utils/validation.ts) defines validators that are **never imported**. Every modal reimplements validation inline.

**Fix:** Wire up existing validators. Add `validateDateFormat`. Use `AppInput` error prop for field-level errors.

---

## PART F: THEME, TYPES, AND CODE QUALITY

---

### F1. Theme Consistency (Dark Mode Broken)

Components using static `utils/theme.ts` instead of `useAppTheme()`: SearchableSelect, SortSelector, FilterChip, SummaryBox, YearMonthSelector, MonthSelector, ConfirmModal, PinLockScreen, InsightsScreen.

**Fix:** Migrate all to `useAppTheme()`.

---

### F2. Type Safety -- Remove `any`

`AppButton.tsx` and `AppChip.tsx` use `theme: any`. Define and export `AppTheme` type.

---

### F3. Formatter Inconsistencies

`TransactionRow` hardcodes `"Rs"` while `formatMoney()` uses `"₹"`.

**Fix:** Use `formatMoney()` everywhere.

---

### F4. Component Fixes

- **InfoModal**: `cancelLabel=""` renders empty button. Conditionally hide it.
- **SummaryBox**: Uses raw `Text` instead of `AppText`.

---

### F5. Data Refresh

- **InsightsScreen** and **SiteTypesScreen** do not use `useFocusEffect`.

**Fix:** Add `useFocusEffect` to both.

---

### F6. Code Organization

- Create `src/hooks/` directory, move `useResponsiveLayout.ts` there.
- Add route/screen name constants.
- Add debounce (200-300ms) to search inputs in WorkersListScreen and SitesListScreen.
- Use `mapRows` consistently in BackupRepository instead of accessing `rows._array` directly.
- InsightsScreen uses raw `executeSql` for attendance; switch to `AttendanceRepository`.

---

## Priority Order

**P0 -- Data Correctness Bugs (fix first):**

1. A1: SiteDetailScreen mixed time ranges
2. A2: HomeScreen today attendance double-count
3. A3: UTC date bug near midnight
4. B2: Date format validation in financial modals

**P1 -- Data Integrity:** 5. B3: Duplicate phone check on add worker 6. B4: Attendance save double-tap guard 7. B5: SiteTypesScreen raw SQL errors 8. D1: Dynamic SQL update allowlist 9. B1: Modal form reset on cancel/reopen

**P2 -- Error Handling and UX:** 10. E1: Global ErrorBoundary 11. E2: Error handling per screen 12. E3: Loading states 13. E4: Pull-to-refresh 14. E5: Navigation param validation

**P3 -- Performance and Cleanup:** 15. C1: Remove/wire unused store state 16. C2: Consolidate duplicate calculation logic 17. C3: SiteSummaryBuilder overfetching 18. C4: AttendanceScreen double-load 19. D2: Missing indexes 20. C5-C7: Dead code and duplicates

**P4 -- Polish:** 21. F1: Theme consistency 22. F2: Type safety 23. F3-F4: Formatter/component fixes 24. F5: Data refresh (useFocusEffect) 25. F6: Code organization 26. E6: Validation utilities 27. A4-A5: Label/UX clarity fixes 28. B6: Import wage validation alignment
