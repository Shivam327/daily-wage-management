import { ChipGroup, FormField, FormSheet } from "@/components";
import { useAppTheme } from "@/theme";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

const SUGGESTIONS = ["Bedroom", "Hall", "Kitchen", "Bathroom", "Terrace", "Outside", "Passage"];

interface Props {
  visible: boolean;
  initialName?: string; // set when renaming
  onClose: () => void;
  onSubmit: (name: string) => void;
}

export const AreaNameSheet: React.FC<Props> = ({ visible, initialName, onClose, onSubmit }) => {
  const { theme } = useAppTheme();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (visible) {
      setName(initialName ?? "");
      setError(undefined);
    }
  }, [visible, initialName]);

  const save = (): void => {
    const trimmed = name.trim();
    if (!trimmed) return setError("Area name is required.");
    onSubmit(trimmed);
  };

  return (
    <FormSheet visible={visible} title={initialName ? "Rename area" : "Add area"} onClose={onClose} onSave={save}>
      <View style={{ rowGap: theme.spacing.md }}>
        <ChipGroup
          label="Suggestions"
          wrap
          options={SUGGESTIONS.map((s) => ({ key: s, label: s }))}
          value={SUGGESTIONS.includes(name) ? name : ""}
          onChange={setName}
        />
        <FormField
          label="Area name"
          errorText={error}
          inputProps={{ value: name, onChangeText: setName, placeholder: "e.g. Bedroom 1", autoCapitalize: "words" }}
        />
      </View>
    </FormSheet>
  );
};
