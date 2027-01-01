# Contractor Flow

Offline pocket ledger for a small contractor who pays daily-wage labour: workers, sites, attendance, income, expenses and worker payments in one app. All data stays in a local SQLite database on the phone. No server, no account.

Expo SDK 58, React Native 0.88 (New Architecture), TypeScript.

## Features

- **Workers**: add by hand or import from contacts. Daily wage, month view of earned / paid / balance, statement.
- **Sites**: per-site income, expenses and labour cost with profit/loss. Contract amount optional. Custom site types.
- **Attendance**: mark who was present at which site on a day. Present at a second site the same day shows a warning.
- **Money**: record income, expenses and worker payments (mode and type). Send a WhatsApp statement or payment note.
- **Home**: month net (income - expenses - worker payments), quick add (Payment in, Add expense, Pay worker), Needs attention (draft bills, stale unpaid bills), today's attendance, Clients owe you, all-time Owed to workers.
- **Insights**: last N months of income and expenses (empty months show 0), net after wages, top workers, top sites.
- **Export**: CSV. Cells starting with `=`, `+`, `-` or `@` are prefixed with `'` so spreadsheets do not run them.
- **Backup / restore**: JSON backup shared from cache, then deleted. Restore validates the whole file first, then runs in one transaction, so a bad file leaves existing data untouched. Bills, areas, items, catalogue, templates and business details are included (PDFs are not stored, they are regenerated). Settings, owner name and PIN are not in the backup.
- **Billing**: labour bills for a site, either by **points** (fixed rate per point) or **running feet**. Rates are set per bill. Bills have sections (called areas in the code; a section can repeat N times), sub-groups, extra-work lines and reusable templates. See [Billing](#billing).
- **Reminders**: local notifications only (no server). A daily attendance reminder (time picker; skipped for a day once attendance is marked) and a weekly payday reminder (18:00, chosen weekday). Text is fixed and shows no amounts. Settings > Reminders. Attendance reminders are scheduled as a rolling 14-day window, rebuilt on app start and after attendance is saved (`ReminderService`).
- **Home-screen widget (Android)**: resizable money summary (Net this month, Clients owe you, Owed to workers) with Mark attendance and Payment in buttons. Amounts show as "Locked" while the PIN lock is on. Refreshes every 30 minutes and when the app goes to the background. Built with `react-native-android-widget` (`src/widget`, numbers from `SummaryService`); it needs a native build, not Expo Go.
- **Deep links**: scheme `contractorflow://` (`home`, `home?quickAdd=income|expense|pay`, `attendance`, `bills`). Used by reminders and the widget; a link opened while the PIN screen shows lands on Home after unlock.
- **PIN lock**: optional 4-6 digit PIN, salted SHA-256 (`expo-crypto`). After 5 wrong tries the app locks with a growing delay (30 s base, 2 h cap). Guards casual access only; not strong against someone who copies the database file.

## Screen map

Bottom tabs (custom `AppTabBar`, active-tab pill; hidden in bill detail and the bill editor), each stack is native-stack:

| Tab | Screens |
| --- | --- |
| Home | `HomeScreen` |
| Attendance | `AttendanceScreen` |
| Workers | `WorkersListScreen` -> `WorkerDetailScreen` |
| Sites | `SitesListScreen` -> `SiteDetailScreen` |
| More | `MoreHomeScreen` -> Billing (bills, catalogue, templates, business details), Insights, Export, Import workers (contacts), Site types, Settings, About |

Outside the tabs (`App.tsx`): `OnboardingScreen` (until an owner name is set) and `PinLockScreen`. Route names are in `src/constants/routes.ts`; navigator in `src/navigation/RootNavigator.tsx`.

## Design system

Tokens live in `src/theme/theme.ts` (light and dark) and `src/theme/layout.ts` (`TAB_BAR_HEIGHT`, layout helpers). Read them with `useAppTheme()`.

| Token | Values |
| --- | --- |
| Surfaces | `surface0` page, `surface1` card, `surface2` inputs/wells, `primaryDeep`, `onPrimary`, `textPrimary/Secondary/Tertiary`, `border` |
| Tones | `primary`, `success`, `warning`, `error`, `neutral`, each `{ bg, fg, border }` |
| Spacing | `xs 4, sm 8, md 12, lg 16, xl 24, xxl 32, xxxl 48` |
| Radius | `sm 8, md 12, lg 16, pill` |
| Type | 4 sizes: `display 28, title 18, body 14, caption 12` (`subtitle` is a legacy alias for 16); 2 weights: regular 400, semibold 600 |
| Elevation | `none, sm, md, lg` (tinted shadow in light, border in dark) |

### Shared components (`src/components`)

Import from the folder index, e.g. `@/components/ui`.

| Folder | Component | Use for |
| --- | --- | --- |
| `ui` | `AppText`, `AppButton`, `AppInput`, `AppIcon`, `IconButton` | text, buttons, inputs, icons (the only way to render these) |
| `ui` | `ListItem` | every list row: title, subtitle, leading, value, status pill, chevron |
| `ui` | `SummaryCard` | headline figure with up to 3 stats; `variant="hero"` for the deep-blue card |
| `ui` | `SectionHeader`, `ProfileHeader`, `Avatar` | section titles with optional action, detail-screen header, initials |
| `ui` | `Chip`, `ChipGroup`, `StatusPill`, `SegmentedControl` | filters, read-only status badges, 2-3 way switches |
| `ui` | `ListToolbar` | search + sort + status chips + filters for list screens |
| `ui` | `FilterBottomSheet`, `FilterTriggerChip`, `SortOptionList` | filter / sort sheets |
| `ui` | `FormField`, `DateField` | labelled input with helper/error text, date picker |
| `ui` | `FAB` | the single "add" action of a screen |
| `ui` | `EmptyState`, `ErrorState`, `Skeleton` (`SkeletonRow`, `SkeletonCard`), `ProgressBar` | empty / error / loading / progress |
| `layout` | `AppScreen`, `AppContentContainer`, `ScreenHeader`, `AppCard`, `AppDivider` | screen shell, header with actions, card surface |
| `layout` | `PeriodPicker` | the period control: `mode` = `month`, `year-month` or `range` |
| `layout` | `FilterBar`, `BottomActionBar` | period/sort/filter row, sticky bottom actions |
| `overlay` | `FormSheet` | add/edit forms (title, fields, sticky footer, error banner) |
| `overlay` | `SheetScaffold`, `AppModal`, `ConfirmModal` | custom sheets, base modal, destructive confirms |
| `feedback` | `AppToast`, `ErrorBoundary` | toasts (`react-native-toast-message`), crash fallback |
| `domain` | worker/site forms, payment, income, expense, `SiteTransactionModal`, `TransactionDetailModal`, `AccountStatementModal`, `AttendanceRow` | feature modals built from the pieces above |
| `charts` | `BreakdownInsights`, `MonthlyTrendInsights`, `TopListInsights` | kept on purpose but currently unused (Insights uses lists); for planned graphs |

### Rules

- Tokens only: no raw hex, no literal font sizes, no ad-hoc spacing. Add a token if one is missing.
- Touch targets at least 44pt.
- Every rupee amount goes through `formatMoney` (`src/utils/formatters.ts`).
- One period control per screen (`PeriodPicker`).
- `FAB` for add; do not add a second add button.
- Lists use `ListItem`, summaries use `SummaryCard`, forms use `FormSheet` + `FormField`.

### Adding things

- **New screen**: wrap in `AppScreen` + `ScreenHeader`, add the route to `src/constants/routes.ts`, register it in `RootNavigator.tsx` (More stack for settings-like pages), export from `src/screens/index.ts` if needed.
- **New list**: `ListToolbar` (or `FilterBar`) on top, `ListItem` rows, `EmptyState` / `SkeletonRow`, `FAB` for add.
- **New form**: `FormSheet` with `FormField`s; validate with `src/utils/validation.ts`; toast on result.

## Architecture and data

- `src/db`: SQLite connection and migrations (each migration and its version bump run in one transaction; append to `MIGRATIONS`).
- `src/repositories`: all SQL, one file per table. `src/services`: summaries, analytics, backup, PIN lock, contacts. `src/store`: Zustand. `src/utils`: dates, formatting, validation, WhatsApp, statements. `src/models`, `src/hooks`, `src/constants`.
- Only **present** attendance rows are stored; absent counts are computed (active workers minus present).
- Each attendance row stores a **wage snapshot** (`attendance.wage`). Changing a worker's wage later only affects new days. Migration 7 added the column, filled it from each worker's current wage, and deleted stored absent rows. It cannot be undone, so back up before updating a phone with real data.
- Migration 8 added the billing tables (bills, areas, items, catalogue, templates, business settings). Migration 9 added per-bill point/foot rates, area `repeatCount`, item `kind`/`feet`/`groupLabel`/`noteText`, catalogue `kind`, dropped untouched first-cut catalogue rows, and made the starter pack opt-in (`billStarterChosen` in `meta`).
- Money is rounded with `round2` (`src/utils/formatters.ts`).

## Billing

- **Where**: More > Billing (all bills, item catalogue, templates, business details) and Site detail > Bills tab (that site's bills, new bill).
- **Bill types**: points (qty x point rate) and running feet (feet x foot rate). Rates live on the bill, not the catalogue. Extra work is free-form lines. An area can repeat N times (flats, floors). Items can be grouped under sub-group labels. Templates prefill areas and items.
- **Flow**: draft (editable) -> sent (locked). To change a sent bill, duplicate it as a new version. Payments are **Site income rows tagged with the bill**, so they show in Site totals and Insights; there is no separate payments table.
- **PDF**: built with `expo-print` and shared via the share sheet. It is regenerated on every share from current data, never stored.
- **Starter pack**: on first use choose the electrical starter pack or start empty. The catalogue and templates have full create/edit/delete, so other trades can build their own. Measure labels (point, feet, etc.) are renamable.
- **Money**: bill totals use exact paise formatting (`billMath`, tested in `src/__tests__`).

## Run

```bash
npm install
npx expo start --clear   # scan the QR with Expo Go, or press a / i
npm run android          # expo run:android (native dev build)
npm run ios              # expo run:ios
npm test                 # Jest (jest-expo), tests in src/__tests__
npm run typecheck        # tsc --noEmit
npm run lint             # expo lint
```

Android emulator or USB device cannot reach Metro: run `adb reverse tcp:8081 tcp:8081`.

Expo Go is fine for most screens. Widget, notification icon, app icon and splash only show in a native build; reminders work in Expo Go but the deep-link scheme differs there (`exp://...`).

## Build

EAS builds (production AAB, internal APK): see [BUILD.md](BUILD.md). Keep `credentials/` and keystore files out of git.
