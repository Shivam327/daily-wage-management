---
name: Attendance UX and Fixes
overview: "Fix 7 issues: multi-select attendance marking, attendance history on both Attendance and Site Detail screens, visible WhatsApp button, site picker in worker payment, Site Detail alignment/tabs, site list cleanup, and workers-on-site display."
todos:
  - id: fix-header-overflow
    content: Fix AppHeader sideRight width so 3 rightActions icons (edit/phone/WhatsApp) are visible
    status: in_progress
  - id: attendance-multiselect
    content: Add multi-select checkboxes + bulk mark buttons to Attendance screen and AttendanceRow
    status: pending
  - id: attendance-history
    content: Add current-month attendance history section on Attendance screen grouped by date
    status: pending
  - id: site-attendance-tab
    content: Add Attendance tab to Site Detail showing attendance history with month navigation
    status: pending
  - id: site-workers-tab
    content: Add Workers tab to Site Detail showing distinct workers who worked at this site
    status: pending
  - id: payment-site-picker
    content: Add optional site picker to WorkerPaymentModal with chips
    status: pending
  - id: site-detail-alignment
    content: Center tab chips and align Add income/expense buttons on Site Detail
    status: pending
  - id: site-list-cleanup
    content: Remove 'No contract' text from Sites list when contractAmount is null
    status: pending
isProject: false
---

# Attendance UX, History, and Screen Fixes

## 1. Fix AppHeader -- rightActions overflow

The `sideRight` in [src/components/layout/AppHeader.tsx](src/components/layout/AppHeader.tsx) has `width: 40` which clips 3 action icons (edit + phone + WhatsApp). This is why WhatsApp is invisible on Worker Detail.

- Change `sideRight` from `width: 40` to `minWidth: 40` so it auto-sizes when multiple actions are present.
- This fixes both Worker Detail (3 icons) and Site Detail (2 icons).

## 2. Attendance -- multi-select bulk marking

File: [src/screens/Attendance/AttendanceScreen.tsx](src/screens/Attendance/AttendanceScreen.tsx)
File: [src/components/domain/attendance/AttendanceRow.tsx](src/components/domain/attendance/AttendanceRow.tsx)

Current UX: Every active worker is listed, each with P/H/A toggles. This doesn't scale.

**New UX:**

- Add a `selectedWorkerIds: Set<string>` state to track which workers are checked.
- Each `AttendanceRow` gets a left checkbox (tappable) in addition to the avatar.
- Add a top-bar row with "Select All" / "Deselect All" toggle + a count label ("5 / 12 selected").
- Add "Mark selected as" row with 3 buttons: Present, Half-day, Absent -- when tapped, all selected workers get that status.
- The individual P/H/A toggles on each row stay for fine-tuning.
- This lets the user quickly check the 8 workers who showed up, tap "Present", done.

### AttendanceRow changes

- Add `isSelected: boolean` and `onToggleSelect: () => void` props.
- Render a small checkbox circle on the far left (filled when selected, empty when not).

## 3. Attendance history -- current month on Attendance screen

File: [src/screens/Attendance/AttendanceScreen.tsx](src/screens/Attendance/AttendanceScreen.tsx)

Add a new `AppSectionCard title="This month history"` below the summary section that shows:

- A grouped list by date (most recent first) for the selected site.
- Each date row shows: formatted date, count of present/half/absent workers.
- Tapping a date row expands inline (or is already expanded) to show each worker name + their status chip for that day.
- Data from `AttendanceRepository.listBySiteAndMonth(selectedSiteId, getCurrentMonth())`.

## 4. Site Detail -- new "Attendance" tab with full history

File: [src/screens/Sites/SiteDetailScreen.tsx](src/screens/Sites/SiteDetailScreen.tsx)

- Add `"attendance"` to the `SiteTab` union: `type SiteTab = "income" | "expenses" | "payments" | "attendance"`.
- Add a 4th `AppChip label="Attendance"` in the tabs row.
- When active, fetch attendance via `AttendanceRepository.listBySiteAndMonth(siteId, month)` (already exists, returns worker name + wage).
- Display grouped by date: each date header shows the date + present/half/absent counts, followed by worker rows with status chips.
- Add a month nav (prev/next arrows like the Attendance screen date picker) so the user can browse months.

## 5. Site Detail -- "Workers" tab showing workers who worked at this site

File: [src/screens/Sites/SiteDetailScreen.tsx](src/screens/Sites/SiteDetailScreen.tsx)

- Add `"workers"` to `SiteTab`: `type SiteTab = "income" | "expenses" | "payments" | "attendance" | "workers"`.
- Add a 5th `AppChip label="Workers"`.
- Query: `SELECT DISTINCT w.id, w.name, w.phone, w.dailyWage FROM workers w JOIN attendance a ON a.workerId = w.id WHERE a.siteId = ?` -- add a `listWorkersBySite(siteId)` method in `AttendanceRepository`.
- Display each worker as a compact row (avatar + name + phone + daily wage) similar to the workers list card.

## 6. Worker Payment Modal -- optional site picker

File: [src/components/domain/workers/WorkerPaymentModal.tsx](src/components/domain/workers/WorkerPaymentModal.tsx)

- Add `sites` prop: `sites?: Site[]` (optional array of sites to pick from).
- Load sites in `WorkerDetailScreen` and pass them to `WorkerPaymentModal`.
- Add a "Site (optional)" section with `AppChip` buttons for each site + a "None" chip (default selected).
- The selected site id is stored in local state and passed to `onSave` as `siteId`.

## 7. Site Detail -- tab/button alignment fixes

File: [src/screens/Sites/SiteDetailScreen.tsx](src/screens/Sites/SiteDetailScreen.tsx)

- **Center tabs**: Change `styles.tabs` to add `justifyContent: "center"`.
- **Align Add button**: Change `styles.actions` to `alignItems: "center"` so the Add income/expense button is centered under the tabs, or alternatively use `flexDirection: "row"` with `justifyContent: "center"`.

## 8. Site list -- remove "No contract" text

File: [src/screens/Sites/SitesListScreen.tsx](src/screens/Sites/SitesListScreen.tsx)

In the `rightSection` of each list card, change:

```tsx
{
  item.contractAmount ? `Rs ${item.contractAmount}` : "No contract";
}
```

to only show the amount when it exists:

```tsx
{
  item.contractAmount ? `Rs ${item.contractAmount}` : "";
}
```

Or hide the `AppText` entirely when `contractAmount` is null/0 so the status chip shifts up cleanly.

## Files changed summary

- **Modified**: `AppHeader.tsx` (sideRight width fix), `AttendanceScreen.tsx` (multi-select + history), `AttendanceRow.tsx` (checkbox prop), `SiteDetailScreen.tsx` (attendance tab, workers tab, alignment), `WorkerPaymentModal.tsx` (site picker), `WorkerDetailScreen.tsx` (pass sites to payment modal), `SitesListScreen.tsx` (remove "No contract"), `AttendanceRepository.ts` (new query for workers-by-site)
