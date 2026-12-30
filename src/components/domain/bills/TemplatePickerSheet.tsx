import { AppModal, AppText, ListItem, SheetScaffold } from "@/components";
import { BillTemplateRepository, type BillTemplateWithItems } from "@/repositories";
import { useAppTheme } from "@/theme";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

interface Props {
  visible: boolean;
  onClose: () => void;
  onBlank: () => void;
  onTemplate: (template: BillTemplateWithItems) => void;
}

// "Add area" chooser: blank area or one of the saved templates.
export const TemplatePickerSheet: React.FC<Props> = ({ visible, onClose, onBlank, onTemplate }) => {
  const { theme } = useAppTheme();
  const [templates, setTemplates] = useState<BillTemplateWithItems[]>([]);

  useEffect(() => {
    if (visible) BillTemplateRepository.list().then(setTemplates).catch(() => setTemplates([]));
  }, [visible]);

  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold title="Add area" onClose={onClose}>
        <View style={{ rowGap: theme.spacing.sm, paddingBottom: theme.spacing.md }}>
          <ListItem title="Blank area" subtitle="Name it and add items yourself" chevron onPress={onBlank} />
          <AppText variant="caption" tone="secondary" style={{ paddingHorizontal: theme.spacing.lg }}>
            From template
          </AppText>
          {templates.length === 0 ? (
            <AppText variant="body" tone="secondary" style={{ paddingHorizontal: theme.spacing.lg }}>
              No templates yet. Use "Save as template" on an area to create one.
            </AppText>
          ) : (
            templates.map((t) => (
              <ListItem
                key={t.id}
                title={t.name}
                subtitle={`${t.items.length} items, quantities start empty`}
                chevron
                onPress={() => onTemplate(t)}
              />
            ))
          )}
        </View>
      </SheetScaffold>
    </AppModal>
  );
};
