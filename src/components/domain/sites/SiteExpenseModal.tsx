import React from "react";
import { SiteTransactionModal } from "./SiteTransactionModal";

interface SiteExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  initialValues?: {
    amount: number;
    date: string;
    category: string | null;
    description: string | null;
  } | null;
  onSave: (payload: {
    amount: number;
    date: string;
    category: string | null;
    description: string;
  }) => Promise<void>;
}

export const SiteExpenseModal: React.FC<SiteExpenseModalProps> = ({ onSave, ...rest }) => (
  <SiteTransactionModal
    kind="expense"
    {...rest}
    onSave={({ amount, date, category, description }) =>
      onSave({ amount, date, category, description })
    }
  />
);
