import React from "react";
import { AppChip } from "@/components/ui/AppChip";

type TagStatus = "pending" | "partial" | "received";

type Props = {
  status: TagStatus;
};

export const Tag: React.FC<Props> = ({ status }) => {
  const tone =
    status === "received"
      ? "success"
      : status === "partial"
      ? "primary"
      : "warning";

  return (
    <AppChip
      label={status.toUpperCase()}
      variant="status"
      tone={tone}
      // Tag is display-only; no onPress
    />
  );
};
