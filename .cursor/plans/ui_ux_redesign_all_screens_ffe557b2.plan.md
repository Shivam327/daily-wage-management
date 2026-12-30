---
name: UI/UX Redesign All Screens
overview: Redesign all five main screens (Home, Attendance, Workers, Worker Detail, Site Detail) from "data stacked up" plain text into a polished, card-based layout with stat tiles, action buttons, proper list rows, visual indicators, and consistent spacing.
todos:
  - id: stat-tile
    content: Create StatTile, ProgressBar, TransactionRow reusable components and avatar color utility
    status: completed
  - id: home-redesign
    content: Redesign HomeScreen with stat tiles, greeting, quick-action icon buttons, useFocusEffect
    status: completed
  - id: attendance-redesign
    content: "Redesign AttendanceScreen: date nav arrows, improved AttendanceRow with avatar + colored status chips, stat summary, sticky save"
    status: completed
  - id: workers-list-redesign
    content: "Redesign WorkersListScreen: avatar, status pill, forward chevron, status filter chips"
    status: completed
  - id: worker-detail-redesign
    content: "Redesign WorkerDetailScreen: edit/call/WhatsApp header actions, stat tiles for monthly summary, edit flow via WorkerFormModal, WorkerRepository.update"
    status: completed
  - id: sites-list-redesign
    content: "Redesign SitesListScreen: location icon, status chip, contract amount, forward chevron, status filter chips"
    status: completed
  - id: site-detail-redesign
    content: "Redesign SiteDetailScreen: edit/phone header actions, contract + stat tiles, client info row, improved entry rows, edit flow via SiteFormModal, SiteRepository.update"
    status: completed
  - id: format-dates-dividers
    content: Apply formatted dates and dividers everywhere, consistent empty states across all lists
    status: completed
isProject: false
---

# UI/UX Redesign -- All Main Screens

The core problem: every screen dumps data as plain `AppText variant="body"` lines inside `AppSectionCard` blocks. No visual hierarchy, no icons, no color coding, no action affordances. This plan addresses all five areas the user raised.

---

## 1. New shared component: `StatTile`

Create [src/components/ui/StatTile.tsx](src/components/ui/StatTile.tsx) -- a small reusable card for dashboard-style numbers.

```tsx
interface StatTileProps {
  label: string;
  value: string;
  icon: AppIconName;
  tint?: string; // optional color override
}
```

Renders as a compact card with the icon on the left, value (large, bold) and label (caption, secondary) stacked on the right. Used across Home, Worker Detail, Site Detail, and Attendance summary.

### New shared component: `ProgressBar`

Create [src/components/ui/ProgressBar.tsx](src/components/ui/ProgressBar.tsx) -- a horizontal bar showing progress toward a goal.

```tsx
interface ProgressBarProps {
  current: number;
  goal: number;
  label?: string; // e.g. "Income collected"
  formatValue?: (n: number) => string; // default "Rs X"
  tint?: string; // bar fill color, defaults to theme.colors.primary
}
```

Renders a thin rounded bar (height ~8px) with a filled portion proportional to `current / goal`. Below the bar: left-aligned "Rs 50,000 / Rs 2,00,000" and right-aligned percentage. Used on SiteDetailScreen (income vs contract amount) and HomeScreen (optional monthly income goal).

### New shared component: `TransactionRow`

Create [src/components/ui/TransactionRow.tsx](src/components/ui/TransactionRow.tsx) -- a styled row for income, expense, and payment entries with visual type distinction.

```tsx
type TransactionType = "income" | "expense" | "payment";
interface TransactionRowProps {
  type: TransactionType;
  amount: number;
  date: string;
  description?: string | null;
}
```

Each row has:

- A **4px colored left border strip** (green for income, red for expense, orange for payment).
- A **subtle tinted background** (e.g., `success + "0D"` for income, `error + "0D"` for expense, `warning + "0D"` for payment -- ~5% opacity).
- Amount displayed bold on the left, formatted date on the right, description (if present) as caption below.
- Used in SiteDetailScreen entries and WorkerDetailScreen payment list.

### Section dividers

All `AppSectionCard` blocks that contain multiple rows (attendance rows, payment rows, entry rows) will use a 1px `theme.colors.border` horizontal line between items instead of relying on card margins for separation. This creates cleaner visual grouping.

---

## 2. HomeScreen redesign

File: [src/screens/Home/HomeScreen.tsx](src/screens/Home/HomeScreen.tsx)

**Current**: Three `AppSectionCard` blocks with plain `AppText` lines ("Present: 5", "Income: Rs 0").

**New layout (top to bottom)**:

- **Greeting row**: "Good morning" + date (using `formatDisplayDate`).
- **Today's Attendance** -- a horizontal row of 3 `StatTile` components:
  - Present (green tint, `attendance` icon)
  - Half-day (warning tint, `calendar` icon)
  - Absent (error tint, `workers` icon)
- **Monthly Financials** -- 2x2 grid of `StatTile`:
  - Income (green), Expenses (error), Worker Payments (warning), Net (primary bold)
- **Active Sites count** -- single `StatTile` inline.
- **Quick Actions** -- horizontal row of 3 `TouchableOpacity` icon+label buttons (not full-width `AppButton`): "Mark Attendance", "Sites", "Workers". Each renders `AppIcon` above a caption label inside a small card.
- Add `useFocusEffect` to reload data when the tab is re-focused.

---

## 3. AttendanceScreen redesign

File: [src/screens/Attendance/AttendanceScreen.tsx](src/screens/Attendance/AttendanceScreen.tsx)
File: [src/components/domain/attendance/AttendanceRow.tsx](src/components/domain/attendance/AttendanceRow.tsx)

**Current problems**: plain text date input (no formatted display), summary is stacked text, "P / H / A" chips are small and unclear.

**Changes**:

### 3a. Date selector

Replace the raw `AppInput` for the date with a row of three touchable arrows: `<` (previous day), a formatted date label ("Wed, 18 Feb 2026"), `>` (next day). This avoids needing a date picker library while still being usable.

### 3b. Site selector

Keep the existing `AppChip` row (it works well). Add an empty state message if no active sites exist.

### 3c. AttendanceRow redesign

- Add a left avatar circle (first letter of worker name, colored background using a hash of the name).
- Display worker name (semibold) and daily wage below.
- Replace "P", "H", "A" text chips with tinted icon buttons: green check circle for Present, orange half-circle for Half-day, red X circle for Absent. Use `AppChip` with `variant="status"` and appropriate `tone` for clear visual distinction.
- Add a subtle bottom divider between rows.

### 3d. Summary section

Replace stacked text with a horizontal row of 3 `StatTile` components (Present / Half-day / Absent counts) plus a bold wage cost line below them.

### 3e. Save button

Move the Save button to a sticky footer area (absolutely positioned at bottom) so it's always accessible.

---

## 4. WorkersListScreen + WorkerDetailScreen

### 4a. WorkersListScreen

File: [src/screens/Workers/WorkersListScreen.tsx](src/screens/Workers/WorkersListScreen.tsx)

**Current**: Flat cards with name, phone, daily wage. No status indicator, no avatar.

**Changes**:

- **List item redesign**: Add a left avatar circle (first letter, colored). Show name (semibold), phone (caption), and daily wage on the right side. Add a small `AppStatusPill` or `AppChip variant="status"` showing "Active" (green) or "Inactive" (grey).
- **Add a forward chevron** (`AppIcon name="forward"`) on the right edge of each card to signal tappability.
- Keep the existing search bar and Add button.
- Add filter chips at the top: "All", "Active", "Inactive" to filter by status.

### 4b. WorkerDetailScreen

File: [src/screens/Workers/WorkerDetailScreen.tsx](src/screens/Workers/WorkerDetailScreen.tsx)

**Current**: Plain text for phone, daily wage, monthly attendance/earnings. No edit, no call/WhatsApp buttons.

**Changes**:

- **Header actions**: Add three icon buttons to the `AppHeader` `rightActions` array:
  - `edit` -- opens `WorkerFormModal` pre-filled with current worker data
  - `phone` -- calls `Linking.openURL("tel:${worker.phone}")`
  - `whatsapp` -- calls `Linking.openURL("https://wa.me/${normalizedPhone}")`
- **Worker info card**: Show a larger avatar circle, name, phone (tappable to call), status pill, and daily wage in a structured two-column layout instead of stacked text.
- **Monthly summary card**: Replace text lines with a row of `StatTile` components:
  - Present Days, Half Days, Earned, Paid, Balance (highlighted red if positive owed, green if settled)
- **Payments list**: Replace plain cards with `TransactionRow type="payment"` (orange left border + tinted background). Each row shows amount (bold), formatted date, and description. 1px divider between rows instead of separate cards with margins.
- **Wire up edit**: Add state for `isEditModalVisible`, render `WorkerFormModal` with `worker` prop, and create `handleUpdateWorker` that calls `WorkerRepository.update()` then reloads.
- **Add WorkerRepository.update method** if it doesn't already exist.

---

## 5. SitesListScreen + SiteDetailScreen

### 5a. SitesListScreen

File: [src/screens/Sites/SitesListScreen.tsx](src/screens/Sites/SitesListScreen.tsx)

**Current**: Flat cards with name, client, type, status as plain text.

**Changes**:

- **List item redesign**: Left icon (`AppIcon name="location"` in a colored circle). Name (semibold, main line), client name and site type on second line (caption), contract amount on the right. Add a `AppChip variant="status"` showing active/completed/on_hold with appropriate tones (green/primary/warning).
- Add a forward chevron on each row.
- Add filter chips: "All", "Active", "Completed", "On Hold".

### 5b. SiteDetailScreen

File: [src/screens/Sites/SiteDetailScreen.tsx](src/screens/Sites/SiteDetailScreen.tsx)

**Current**: Summary as plain stacked text, entries as minimal cards showing only amount + date.

**Changes**:

- **Header actions**: Add `edit` icon button (to open `SiteFormModal` pre-filled) and `phone` icon (to call client).
- **Contract progress bar**: If `site.contractAmount` is set, render a `ProgressBar` showing total income collected vs contract amount (green fill). This gives an at-a-glance goal indicator.
- **Summary card redesign**: Two rows:
  - Row 1: Contract Amount (large, bold) + Status pill
  - Row 2: 2x2 `StatTile` grid -- Income (green), Expenses (red), Worker Payments (warning), Profit/Loss (primary, bold negative in red)
- **Client info row**: Show client name and phone (tappable) with `AppIcon name="phone"` beside it.
- **Entries tabs**: Keep `AppChip` tab selector. Replace plain cards with `TransactionRow` component:
  - Income rows: green left border + light green background.
  - Expense rows: red left border + light red background.
  - Payment rows: orange left border + light orange background.
  - Each row shows formatted date, bold amount, and optional description.
  - 1px divider line between rows for clean separation.
- **Wire up edit**: Same pattern as Worker detail -- add `SiteFormModal` with the `site` prop pre-filled, add `handleUpdateSite`, and reload on save.
- **Add SiteRepository.update and SiteFormModal edit support** if not present. `SiteFormModal` already accepts an optional `site` prop or needs to be extended to accept one.

---

## 6. Common UI patterns applied everywhere

- **Avatar circle helper**: Create a small utility function `getAvatarColor(name: string): string` that returns a deterministic color from a preset palette based on a hash of the name. Used in attendance rows, worker list, and worker detail.
- **Dividers between list items**: Use `AppInsetDivider` (check if it exists) or a simple `View` with `height: 1, backgroundColor: theme.colors.border` between rows inside section cards, replacing the card-per-row pattern where appropriate.
- **Formatted dates everywhere**: Replace raw ISO date strings (`"2026-02-18"`) with `formatShortDate` or `formatDisplayDate` from `src/utils/date.ts`.
- **Consistent empty states**: Each list section should show a centered icon + message when empty (e.g., `AppIcon name="workers"` + "No workers yet").

---

## Files changed summary

- **New**: `src/components/ui/StatTile.tsx`, `src/components/ui/ProgressBar.tsx`, `src/components/ui/TransactionRow.tsx`
- **Modified**: `HomeScreen.tsx`, `AttendanceScreen.tsx`, `AttendanceRow.tsx`, `WorkersListScreen.tsx`, `WorkerDetailScreen.tsx`, `SitesListScreen.tsx`, `SiteDetailScreen.tsx`, `WorkerFormModal.tsx` (edit support), `SiteFormModal.tsx` (edit support), `WorkerRepository.ts` (update method), `SiteRepository.ts` (update method), `AppIcon.tsx` (if new icon names needed)
