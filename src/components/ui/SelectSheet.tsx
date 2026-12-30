import { AppModal } from "@/components/overlay/AppModal";
import { SheetScaffold } from "@/components/overlay/SheetScaffold";
import { AppText } from "@/components/ui/AppText";
import { FormField } from "@/components/ui/FormField";
import { SortOptionList } from "@/components/ui/SortOptionList";
import React, { useEffect, useState } from "react";

export interface SelectOption {
  key: string;
  label: string;
}

export interface SelectSheetProps {
  visible: boolean;
  title: string;
  options: SelectOption[];
  value: string | null;
  onSelect: (key: string | null) => void; // null = the "none" row
  onClose: () => void;
  noneLabel?: string; // adds a first row that clears the value
  searchThreshold?: number; // show a search box above this many options
}

// Generic single-choice picker sheet. No domain knowledge: pass plain {key, label} options.
export const SelectSheet: React.FC<SelectSheetProps> = ({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
  noneLabel,
  searchThreshold = 7,
}) => {
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (visible) setQuery("");
  }, [visible]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? options.filter((o) => o.label.toLowerCase().includes(q))
    : options;
  const rows =
    noneLabel && !q ? [{ key: "", label: noneLabel }, ...shown] : shown;

  return (
    <AppModal
      visible={visible}
      onRequestClose={onClose}
      variant="bottom"
      animationType="slide"
    >
      <SheetScaffold title={title} onClose={onClose}>
        {options.length > searchThreshold ? (
          <FormField
            label="Search"
            style={{ marginBottom: 12 }}
            inputProps={{
              value: query,
              onChangeText: setQuery,
              placeholder: `Search ${title.toLowerCase()}`,
            }}
          />
        ) : null}
        {rows.length === 0 ? (
          <AppText variant="body" tone="secondary">
            No matches.
          </AppText>
        ) : (
          <SortOptionList
            label={null}
            options={rows}
            value={value ?? ""}
            onChange={(key) => {
              onSelect(key || null);
              onClose();
            }}
          />
        )}
      </SheetScaffold>
    </AppModal>
  );
};
