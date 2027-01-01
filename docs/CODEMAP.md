# Code map: where things are and how to move around

For humans and coding agents. Read this first, then [README.md](../README.md) (features, design system, billing rules). Paths are relative to `daily-wage-management/`. Alias `@/` = `src/`.

## 30-second orientation

Offline Expo app (SDK 58, RN 0.88, TypeScript). One SQLite file on the phone, no server. Data flows one way:

```
Screen (src/screens)  ->  Service / util (src/services, src/utils)  ->  Repository (src/repositories)  ->  SQLite (src/db)
   UI components (src/components) are used by screens; repositories hold ALL SQL.
```

- Entry: `index.ts` (registers the app and the widget task) -> `App.tsx` (migrations, PIN gate, onboarding, reminders, notification taps, widget refresh) -> `src/navigation/RootNavigator.tsx` (tabs, stacks, deep-link config).
- State: almost none global. Screens load from repositories in `useFocusEffect`. `src/store/appStore.ts` (Zustand) only seeds site types and holds the current month.
- Money helpers are pure and tested: `src/utils/billMath.ts`, `owed.ts`, `formatters.ts` (`round2`, `formatMoney`).

## Where is what

| I want to... | Look in |
| --- | --- |
| Add/rename a route or tab | `src/constants/routes.ts`, then `src/navigation/RootNavigator.tsx` |
| Change the tab bar | `src/navigation/AppTabBar.tsx`, height in `src/theme/layout.ts` (`TAB_BAR_HEIGHT`) |
| Change a screen | `src/screens/<Area>/<Name>Screen.tsx` (biggest: `Sites/SiteDetailScreen`, `Attendance/AttendanceScreen`, `Workers/WorkerDetailScreen`) |
| Reuse UI | `src/components/{ui,layout,overlay,feedback}` (generic), `src/components/domain/*` (feature modals/rows). Table of components: README |
| Change colours, spacing, type | `src/theme/theme.ts` (light + dark tokens), read via `useAppTheme()` |
| Change SQL / a query | `src/repositories/<Table>Repository.ts` (one per table; `common.ts` has helpers) |
| Change the schema | `src/db/migrations.ts`: append `runMigrationN`, add it to the end of `MIGRATIONS`. Never edit an old migration. New tables also go in `runInitialSchema` (`CREATE TABLE IF NOT EXISTS`) |
| Change bill maths/status | `src/utils/billMath.ts` (tests: `src/__tests__/billing.test.ts`) |
| Change the bill PDF | `src/utils/billPdf.ts` (HTML), `src/services/BillPdfService.ts` (print + share + save) |
| Change a worker/site summary | `src/services/contracting/*SummaryBuilder.ts` |
| Change Insights numbers | `src/services/analytics/InsightsDataBuilder.ts`, UI in `src/screens/Insights` |
| Change Home numbers | `src/screens/Home/HomeScreen.tsx` (+ `HomeQuickAdd.tsx`); the widget repeats the same formulas in `src/services/SummaryService.ts` |
| Backup / restore | `src/services/BackupService.ts`, `src/repositories/BackupRepository.ts`, shape in `src/models/backup.ts` |
| PIN lock | `src/services/PinLockService.ts`, `src/screens/Auth/PinLockScreen.tsx` |
| Reminders (notifications) | `src/services/ReminderService.ts`, date logic `src/utils/reminders.ts`, UI `src/screens/Settings/RemindersSection.tsx` |
| Home-screen widget | `src/widget/SummaryWidget.tsx` (layout), `src/widget/widgetTask.tsx` (handler + `refreshWidget`), plugin config in `app.json` |
| Deep links | `linking` in `RootNavigator.tsx`; scheme `contractorflow` in `app.json` |
| App icon / splash | `assets/*.png`, `app.json` (`icon`, `android.adaptiveIcon`, `expo-splash-screen` plugin) |
| Settings stored as key/value | `MetaRepository` (`meta` table). Keys: `ownerName`, `pinEnabled`, `pinCode`, `pinFailedAttempts`, `pinLockedUntil`, `billStarterChosen`, `lastBackupAt`, `reminder_settings` |

## Data model (tables, `src/db/migrations.ts`)

`meta`, `app_settings`, `site_types`, `workers`, `sites`, `attendance`, `site_income`, `site_expenses`, `worker_payments`, `bills`, `bill_areas`, `bill_items`, `bill_catalog_items`, `bill_templates`, `bill_template_items`. Schema version = `MIGRATIONS.length` (11 now). Types for rows: `src/models`.

## Rules that are easy to break

- **Attendance**: only *present* rows are stored; absent is computed. Each row keeps a `wage` snapshot, so changing a worker's wage only affects new days.
- **Owed to a worker** = earned minus paid, all time (`utils/owed.ts`). Never negative per worker; an advance does not reduce others.
- **Bill payments are `site_income` rows tagged with the bill id.** There is no payments table. Site totals and Insights include them.
- **Net** = income - expenses - worker payments (Home, Insights, widget must agree).
- **UI says "Section", code says "area"** (`bill_areas`, `AreaNameSheet`...). Keep the code names.
- **Template ids**: starter templates `bill-template-*` (seeded), user templates `bill-tpl-*`.
- Round money with `round2`; show it with `formatMoney` (`formatBillMoney` on bills keeps paise).
- Growing lists use `SelectField`; fixed small enums use `ChipGroup`.
- Bill editable only while draft (`isBillEditable`). Sent bills change by duplicating.

## Import rules (we had 5 circular imports; now zero)

- Repositories import `@/db` and `@/utils` (`BackupRepository` also calls `BusinessDetailsService`). Services import repositories and utils. Screens import anything below them. Nothing below imports a screen.
- Inside `src/services` and `src/repositories` import the concrete file (`@/repositories/MetaRepository`), not a barrel, when the barrel would loop back.
- `SiteBillsTab` is **not** exported from `@/components` on purpose; import it from `@/components/domain/bills/SiteBillsTab`.
- Check: `npx madge --circular --extensions ts,tsx --ts-config tsconfig.json src`.

## Things that only work in a native build (not Expo Go)

Home-screen widget, app icon, splash, notification status-bar icon, the `contractorflow://` scheme (Expo Go uses `exp://...`). The widget runs headless (no React tree): `widgetTask.tsx` calls `SummaryService`, which runs migrations itself and reads the DB directly.

## Recipes

- **New screen**: file in `src/screens/<Area>/`, route in `constants/routes.ts`, register in `RootNavigator.tsx`, wrap in `AppScreen` + `ScreenHeader`. To hide the tab bar on a screen, add its route name to the check in `AppTabBar.tsx` (`getFocusedRouteNameFromRoute`).
- **New field on a table**: new migration + repository read/write + model type + `BackupRepository` (backup shape) + test. Back up before installing on a phone with real data.
- **New setting**: add a `meta` key through `MetaRepository`; wrap in a small service if it has logic.
- **New notification or deep link**: `ReminderService` (schedule) + `data.path` + a route in `linking`.

## Check before you commit

```bash
npm run typecheck      # tsc --noEmit
npm test               # Jest, src/__tests__ (pure logic + repositories/services with mocks)
npx madge --circular --extensions ts,tsx --ts-config tsconfig.json src
npx eslint <files you touched>
```

Known, older lint errors (`react-hooks/set-state-in-effect` in a few screens, `App.tsx`, `PeriodPicker`) are not from new work; do not mix fixing them with a feature.

## Tests (what exists)

`billing` / `billMigration` / `billPdf` (bill maths, migration, PDF), `home` (`workersOwed`), `services` / `utils` (monthly series, wage snapshot, restore, date helpers), `reminders` (reminder dates), `widgetNumbers` (widget formulas + PIN hide rule), `fileSave`, `perf` (SQL emitted by repositories and migrations, with the DB mocked). Put new pure logic in `src/utils` so it is testable without React.

## Conventions

Tokens only (no raw hex or font sizes); 44pt touch targets; every amount through `formatMoney`; one `PeriodPicker` per screen; `FAB` for the single add action; comments only for the why; shortcuts marked `shortcut:` or `ponytail:` with their limit.
