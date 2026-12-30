import React from "react";
import { ConfirmModal } from "@/components/overlay/ConfirmModal";

type Props = {
  visible: boolean;
  title: string;
  message: string;
  okLabel?: string;
  onOk: () => void;
};

export const InfoModal: React.FC<Props> = ({
  visible,
  title,
  message,
  okLabel = "OK",
  onOk,
}) => {
  return (
    <ConfirmModal
      visible={visible}
      title={title}
      message={message}
      confirmLabel={okLabel}
      cancelLabel=""
      onConfirm={onOk}
      onCancel={onOk}
      variant="default"
    />
  );
};
