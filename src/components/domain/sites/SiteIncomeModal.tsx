import React from "react";
import { SiteTransactionModal } from "./SiteTransactionModal";

interface SiteIncomeModalProps {
  visible: boolean;
  onClose: () => void;
  initialValues?: {
    amount: number;
    date: string;
    paymentMode: string | null;
    paymentType: string | null;
    description: string | null;
    billId?: string | null;
  } | null;
  billOptions?: { key: string; label: string }[];
  defaultBillId?: string | null;
  onSave: (payload: {
    amount: number;
    date: string;
    paymentMode: string | null;
    paymentType: string | null;
    description: string;
    billId: string | null;
  }) => Promise<void>;
}

export const SiteIncomeModal: React.FC<SiteIncomeModalProps> = ({ onSave, ...rest }) => (
  <SiteTransactionModal
    kind="income"
    {...rest}
    onSave={({ amount, date, paymentMode, paymentType, description, billId }) =>
      onSave({ amount, date, paymentMode, paymentType, description, billId })
    }
  />
);
