---
name: Financial entry types
overview: Add category/type fields to expenses, income, and worker payments, plus a WhatsApp notify button on worker payment rows.
todos:
  - id: db-migration
    content: Add migration 5 with ALTER TABLE for category (expenses), paymentMode (income, worker_payments)
    status: pending
  - id: model-updates
    content: Add category to SiteExpense, paymentMode to SiteIncome and WorkerPayment models
    status: pending
  - id: constants-file
    content: Create src/constants/financial.ts with EXPENSE_CATEGORIES and PAYMENT_MODES arrays
    status: pending
  - id: repo-updates
    content: Update INSERT statements in SiteExpenseRepository, SiteIncomeRepository, WorkerPaymentRepository
    status: pending
  - id: expense-modal-chips
    content: Add category chip selector to SiteExpenseModal and update onSave payload
    status: pending
  - id: income-modal-chips
    content: Add paymentMode chip selector to SiteIncomeModal and update onSave payload
    status: pending
  - id: payment-modal-chips
    content: Add paymentMode chip selector to WorkerPaymentModal and update onSave payload
    status: pending
  - id: transaction-row-badge
    content: Add optional badge prop to TransactionRow for displaying category/mode
    status: pending
  - id: site-detail-wire
    content: Wire new fields in SiteDetailScreen handlers and pass badge to TransactionRow
    status: pending
  - id: worker-detail-wire
    content: Wire paymentMode in WorkerDetailScreen and add WhatsApp notify button per payment row
    status: pending
isProject: false
---

# Financial Entry Types and WhatsApp Payment Notify

## Summary

Three enhancements to financial modals and display:

1. Expense category (Vendor / Worker / Travel / Material / Other)
2. Income payment mode (Cash / Cheque / Transfer / UPI / Other)
3. Worker payment mode (same options) + WhatsApp notify button per payment row

All three follow the same pattern: new DB column, model update, repository update, modal chip selector, and display in `TransactionRow`.

---

## 1. Database Migration (Migration 5)

Add three new nullable TEXT columns via `ALTER TABLE` in a new `runMigration5` in `[src/db/migrations.ts](src/db/migrations.ts)`:

```sql
ALTER TABLE site_expenses ADD COLUMN category TEXT;
ALTER TABLE site_income ADD COLUMN paymentMode TEXT;
ALTER TABLE worker_payments ADD COLUMN paymentMode TEXT;
```

All nullable so existing rows are unaffected. Register migration 5 in `runMigrations`.

---

## 2. Model Updates

- `[src/models/siteExpense.ts](src/models/siteExpense.ts)` -- add `category?: string | null`
- `[src/models/siteIncome.ts](src/models/siteIncome.ts)` -- add `paymentMode?: string | null`
- `[src/models/workerPayment.ts](src/models/workerPayment.ts)` -- add `paymentMode?: string | null`

Define constant arrays for the allowed values (used in modals and display):

```typescript
const EXPENSE_CATEGORIES = [
  "Vendor",
  "Worker",
  "Travel",
  "Material",
  "Other",
] as const;
const PAYMENT_MODES = ["Cash", "Cheque", "Transfer", "UPI", "Other"] as const;
```

These can live in a new shared file `src/constants/financial.ts` or inline in each model file.

---

## 3. Repository Updates

- `[src/repositories/SiteExpenseRepository.ts](src/repositories/SiteExpenseRepository.ts)` -- add `category` to the `create` INSERT statement (10th column/param)
- `[src/repositories/SiteIncomeRepository.ts](src/repositories/SiteIncomeRepository.ts)` -- add `paymentMode` to the `create` INSERT statement
- `[src/repositories/WorkerPaymentRepository.ts](src/repositories/WorkerPaymentRepository.ts)` -- add `paymentMode` to the `create` INSERT statement

The `update` methods already use dynamic field building so they will pick up the new fields automatically.

---

## 4. Modal UI Updates (Chip Selectors)

### 4a. SiteExpenseModal (`[src/components/domain/sites/SiteExpenseModal.tsx](src/components/domain/sites/SiteExpenseModal.tsx)`)

- Add `category` state (default `null`)
- Render a row of `AppChip` components for each expense category
- Label: "Category (optional)"
- Pass `category` through `onSave` payload

### 4b. SiteIncomeModal (`[src/components/domain/sites/SiteIncomeModal.tsx](src/components/domain/sites/SiteIncomeModal.tsx)`)

- Add `paymentMode` state (default `null`)
- Render a row of `AppChip` components for each payment mode
- Label: "Payment mode (optional)"
- Pass `paymentMode` through `onSave` payload

### 4c. WorkerPaymentModal (`[src/components/domain/workers/WorkerPaymentModal.tsx](src/components/domain/workers/WorkerPaymentModal.tsx)`)

- Add `paymentMode` state (default `null`)
- Render a row of `AppChip` components for each payment mode
- Label: "Payment mode (optional)"
- Pass `paymentMode` through `onSave` payload

---

## 5. TransactionRow Display Update

`[src/components/ui/TransactionRow.tsx](src/components/ui/TransactionRow.tsx)`

- Add optional `badge?: string | null` prop
- Render as a small secondary text label below the description (e.g., "Cash" or "Vendor") when present
- This keeps the component generic -- each caller passes the relevant label

---

## 6. Screen / Caller Updates

### 6a. SiteDetailScreen (`[src/screens/Sites/SiteDetailScreen.tsx](src/screens/Sites/SiteDetailScreen.tsx)`)

- Update `handleAddIncome` and `handleAddExpense` to accept and persist the new fields
- Pass `category`/`paymentMode` as the `badge` prop to `TransactionRow`

### 6b. WorkerDetailScreen (`[src/screens/Workers/WorkerDetailScreen.tsx](src/screens/Workers/WorkerDetailScreen.tsx)`)

- Update `handleSavePayment` to accept and persist `paymentMode`
- Pass `paymentMode` as the `badge` prop to `TransactionRow`
- Add a WhatsApp icon button on each payment row; tapping it opens WhatsApp with a pre-filled message:
  > "Hi [Worker Name], payment of Rs [amount] has been made on [date] via [mode]."
  > Uses `Linking.openURL` with `https://wa.me/{phone}?text={encodedMessage}`

---

## File Change Summary

- `src/db/migrations.ts` -- new migration 5
- `src/models/siteExpense.ts` -- add `category`
- `src/models/siteIncome.ts` -- add `paymentMode`
- `src/models/workerPayment.ts` -- add `paymentMode`
- `src/constants/financial.ts` -- new file with shared constants
- `src/repositories/SiteExpenseRepository.ts` -- update INSERT
- `src/repositories/SiteIncomeRepository.ts` -- update INSERT
- `src/repositories/WorkerPaymentRepository.ts` -- update INSERT
- `src/components/domain/sites/SiteExpenseModal.tsx` -- category chips
- `src/components/domain/sites/SiteIncomeModal.tsx` -- payment mode chips
- `src/components/domain/workers/WorkerPaymentModal.tsx` -- payment mode chips
- `src/components/ui/TransactionRow.tsx` -- badge prop
- `src/screens/Sites/SiteDetailScreen.tsx` -- wire new fields + badge display
- `src/screens/Workers/WorkerDetailScreen.tsx` -- wire new fields + WhatsApp notify button
