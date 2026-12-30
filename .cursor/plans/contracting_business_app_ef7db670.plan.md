---
name: Contracting Business App
overview: Fork SevaFlow into a contracting/electrical wiring business management app on the `feat/daily-wage-management` branch, replacing the donation domain (Donors, Occasions, Pledges, Payments) with a contracting domain (Sites, Workers, Attendance, Income, Expenses, Worker Payments) while reusing 100% of the shared infrastructure (UI components, theme, DB layer, store pattern, PIN lock, navigation shell).
todos:
  - id: phase-1-foundation
    content: "Phase 1 - Foundation: Create new models (Worker, Site, SiteType master, Attendance, SiteIncome, SiteExpense, WorkerPayment), new DB schema in migrations.ts (including site_types table with predefined defaults), new repositories, update Zustand store, update navigation shell with 5 new tabs"
    status: completed
  - id: phase-2-workers
    content: "Phase 2 - Workers Module: WorkersListScreen, WorkerDetailScreen, WorkerFormModal, WorkerRepository CRUD, worker search/filter"
    status: completed
  - id: phase-3-sites
    content: "Phase 3 - Sites Module: SitesListScreen, SiteDetailScreen, SiteFormModal, SiteIncomeModal, SiteExpenseModal, site summary builder (income vs expenses vs labor cost)"
    status: completed
  - id: phase-4-attendance
    content: "Phase 4 - Attendance Module: AttendanceScreen with site selector + date picker, worker rows with present/absent/half-day toggles, daily summary, attendance history views"
    status: completed
  - id: phase-5-worker-payments
    content: "Phase 5 - Worker Payments: WorkerPaymentModal, calculate owed amount (attendance-based earnings minus payments), payment history per worker and per site"
    status: completed
  - id: phase-6-dashboard
    content: "Phase 6 - Home Dashboard: Today's attendance summary, monthly income/expense/labor overview, recent activity, quick action buttons"
    status: completed
  - id: phase-7-polish
    content: "Phase 7 - Polish: Update export/CSV for new entities, update backup/restore, update branding (app name, onboarding), insights/reports for contracting data"
    status: completed
isProject: false
---

# Contracting Business App (Fork of SevaFlow)

## Feasibility: What Can Be Reused

The existing SevaFlow app is a **great foundation**. About 60-70% of the code is reusable infrastructure:

- **100% reusable**: All UI primitives (`src/components/ui/`, `layout/`, `overlay/`, `feedback/`), theme system, PIN lock, onboarding pattern, database layer (`src/db/database.ts`), utils (date, formatMoney), export pattern
- **Pattern reusable**: Repository pattern, Zustand store pattern, service layer pattern, navigation structure, screen layouts
- **Needs replacement**: Domain models, migrations, repositories, screens, domain components, store state, services

## New Domain Model

Replace the seva domain with a contracting domain:

```mermaid
erDiagram
    Site ||--o{ SiteIncome : receives
    Site ||--o{ SiteExpense : incurs
    Site ||--o{ Attendance : tracks
    Site ||--o{ WorkerPayment : "pays from"
    Worker ||--o{ Attendance : attends
    Worker ||--o{ WorkerPayment : "gets paid"
```

| Seva Entity     | Contracting Entity | Mapping                                                                       |
| --------------- | ------------------ | ----------------------------------------------------------------------------- |
| Occasion        | **Site**           | Name, dates, status, target/contract amount + client info, address, site type |
| Donor           | **Worker**         | Name, phone, status + dailyWage (no skill field)                              |
| _(new)_         | **SiteType**       | Configurable master: predefined defaults + user-managed from Settings         |
| Pledge          | _(removed)_        | No equivalent needed                                                          |
| PaymentRecord   | _(removed)_        | Replaced by SiteIncome                                                        |
| OccasionExpense | **SiteExpense**    | Nearly identical                                                              |
| _(new)_         | **SiteIncome**     | Money received from client per site                                           |
| _(new)_         | **Attendance**     | Daily per-worker per-site: present / absent / half_day                        |
| _(new)_         | **WorkerPayment**  | Payments made to workers                                                      |

## New Database Schema

New tables in [src/db/migrations.ts](src/db/migrations.ts) (replace existing tables):

- **site_types** (master) - `id, name, isDefault, createdAt, updatedAt` -- Seeded with: Interior, Wiring, Building, Renovation, Maintenance, Other. User can add/edit/delete custom types from Settings.
- **workers** - `id, name, phone, dailyWage, notes, status, createdAt, updatedAt` (no skill field)
- **sites** - `id, name, description, clientName, clientPhone, address, siteTypeId (FK to site_types), status (active/completed/on_hold), startDate, endDate, contractAmount, createdAt, updatedAt`
- **attendance** - `id, workerId, siteId, date, status (present/absent/half_day), createdAt, updatedAt` with unique index on `(workerId, siteId, date)`
- **site_income** - `id, siteId, amount, date, month, description, createdAt, updatedAt`
- **site_expenses** - `id, siteId, amount, date, month, description, createdAt, updatedAt`
- **worker_payments** - `id, workerId, siteId (optional), amount, date, month, description, createdAt, updatedAt`
- **app_settings** / **meta** / **audit_log** - Keep as-is

## Navigation Structure

5-tab layout (same pattern as current, in [src/navigation/RootNavigator.tsx](src/navigation/RootNavigator.tsx)):

- **Home** - Dashboard: today's attendance count, recent payments, income vs expense overview
- **Sites** - List of sites -> Site Detail (income, expenses, attendance, workers, payments summary)
- **Workers** - List of workers -> Worker Detail (attendance history, payments, site assignments)
- **Attendance** - Daily attendance screen: pick site, mark all workers present/absent/half-day with a quick toggle UI
- **More** - Settings (including Site Type master management), reports/insights, export, backup/restore

## Key Screens (New)

### Attendance Screen (core new feature)

- Select site at top
- Shows date picker (defaults to today)
- Lists all workers assigned to that site
- Each row: worker name, daily wage, toggle between Present / Half Day / Absent
- Summary at bottom: X present, Y half-day, total wage cost for the day

### Site Detail Screen (adapted from [OccasionDetailScreen](src/screens/Occasions/OccasionDetailScreen.tsx))

- Header with site name, client name, contract amount, status
- Tabs: Income | Expenses | Attendance | Workers | Payments
- Summary: total income, total expenses, total labor cost, profit/loss

### Worker Detail Screen (adapted from [DonorDetailScreen](src/screens/Donors/DonorDetailScreen.tsx))

- Worker info: name, phone, daily wage
- Attendance summary (days present, half-days, this month / all time)
- Payment history
- Earnings vs payments balance (owed amount)

### Home Dashboard

- Today's attendance summary across all active sites
- This month's income vs expenses vs labor cost
- Recent activity feed
- Quick action buttons (Mark Attendance, Add Income, Add Expense)

## Files to Create / Modify

### New Models (`src/models/`)

- `worker.ts` - Worker interface
- `site.ts` - Site interface
- `attendance.ts` - Attendance interface
- `siteIncome.ts` - SiteIncome interface
- `siteExpense.ts` - SiteExpense interface (very similar to current OccasionExpense)
- `workerPayment.ts` - WorkerPayment interface
- `siteType.ts` - SiteType interface (master entity)
- `types.ts` - Update enums: SiteStatus, AttendanceStatus, WorkerStatus

### New Repositories (`src/repositories/`)

- `SiteTypeRepository.ts` - CRUD for site type master + seed defaults
- `WorkerRepository.ts` - CRUD for workers
- `SiteRepository.ts` - CRUD for sites (based on OccasionRepository)
- `AttendanceRepository.ts` - Mark/query attendance
- `SiteIncomeRepository.ts` - CRUD for income
- `SiteExpenseRepository.ts` - CRUD for expenses (based on OccasionExpenseRepository)
- `WorkerPaymentRepository.ts` - CRUD for worker payments

### New/Modified Screens (`src/screens/`)

- `Home/HomeScreen.tsx` - Rewrite dashboard
- `Sites/SitesListScreen.tsx` - Based on OccasionsListScreen
- `Sites/SiteDetailScreen.tsx` - Based on OccasionDetailScreen
- `Workers/WorkersListScreen.tsx` - Based on DonorsListScreen
- `Workers/WorkerDetailScreen.tsx` - Based on DonorDetailScreen
- `Attendance/AttendanceScreen.tsx` - New
- `More/SiteTypesScreen.tsx` - Master management screen for site types (add/edit/delete)
- Keep: Settings, Export, About, PinLock, Onboarding (with updated branding)

### New Domain Components (`src/components/domain/`)

- `sites/SiteFormModal.tsx` - Based on OccasionFormModal
- `sites/SiteExpenseModal.tsx` - Based on OccasionExpenseModal
- `sites/SiteIncomeModal.tsx` - New
- `workers/WorkerFormModal.tsx` - Based on DonorFormModal
- `workers/WorkerPaymentModal.tsx` - New
- `attendance/AttendanceRow.tsx` - New (present/half/absent toggle per worker)

### Modified Infrastructure

- [src/db/migrations.ts](src/db/migrations.ts) - New schema
- [src/store/appStore.ts](src/store/appStore.ts) - New state shape (sites, workers, attendance, etc.)
- [src/navigation/RootNavigator.tsx](src/navigation/RootNavigator.tsx) - Updated tabs and routes
- `app.json` - Update app name and branding

### Kept As-Is (no changes needed)

- All `src/components/ui/` - AppButton, AppInput, AppText, Tag, FilterChip, etc.
- All `src/components/layout/` - AppScreen, AppHeader, AppCard, MonthSelector, etc.
- All `src/components/overlay/` - AppModal, ConfirmModal, AppBottomSheet, etc.
- All `src/components/feedback/` - AppToast, AppErrorBanner
- `src/theme/` - ThemeProvider, colors, layout
- `src/db/database.ts` - SQLite helper (change DB name only)
- `src/services/PinLockService.ts`, `src/services/BackupService.ts`
- `src/utils/date.ts`, `src/utils/formatMoney.ts`, etc.
- `src/screens/Auth/PinLockScreen.tsx`

## Implementation Order

Build in phases, each phase results in a working app:

**Phase 1**: Foundation (models, schema, repos, store, navigation shell)
**Phase 2**: Workers module (CRUD, list, detail)
**Phase 3**: Sites module (CRUD, list, detail with income/expenses)
**Phase 4**: Attendance module (daily marking, history, summaries)
**Phase 5**: Worker Payments module (record payments, balance calculation)
**Phase 6**: Home dashboard and insights/reports
**Phase 7**: Polish (export, backup/restore updates, branding)
