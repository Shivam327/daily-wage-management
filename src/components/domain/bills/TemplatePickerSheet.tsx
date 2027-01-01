import { AppIcon, AppModal, AppText, ListItem, SheetScaffold } from "@/components";
import { BillTemplateRepository, type BillTemplateWithItems } from "@/repositories";
import { useAppTheme } from "@/theme";
import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

interface Props {
  visible: boolean;
  onClose: () => void;
  onBlank: () => void;
  onTemplate: (template: BillTemplateWithItems) => void;
}

// Seeded templates have this id prefix; anything else was saved by the user.
const isStarter = (t: BillTemplateWithItems): boolean => t.id.startsWith("bill-template-");

// "Add section" chooser: blank section or a template, in two fold-open groups so the list stays short.

export const TemplatePickerSheet: React.FC<Props> = ({ visible, onClose, onBlank, onTemplate }) => {
  const { theme } = useAppTheme();
  const [templates, setTemplates] = useState<BillTemplateWithItems[]>([]);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!visible) return;
    BillTemplateRepository.list()
      .then((list) => {
        setTemplates(list);
        // Your own templates first; starter ones open only when you have none of your own.
        setOpen({ mine: true, starter: !list.some((t) => !isStarter(t)) });
      })
      .catch(() => setTemplates([]));
  }, [visible]);

  const groups = [
    { key: "mine", title: "My templates", rows: templates.filter((t) => !isStarter(t)) },
    { key: "starter", title: "Starter rooms", rows: templates.filter(isStarter) },
  ].filter((g) => g.rows.length > 0);

  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold title="Add section" onClose={onClose}>
        <View style={{ rowGap: theme.spacing.sm, paddingBottom: theme.spacing.md }}>
          <ListItem title="Blank section" subtitle="Name it and add items yourself" chevron onPress={onBlank} />
          {groups.length === 0 ? (
            <AppText variant="body" tone="secondary" style={{ paddingHorizontal: theme.spacing.lg }}>
              No templates yet. Use &quot;Save as template&quot; on a section to create one.
            </AppText>
          ) : (
            groups.map((g) => (
              <View key={g.key}>
                <Pressable
                  onPress={() => setOpen((o) => ({ ...o, [g.key]: !o[g.key] }))}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.title}, ${g.rows.length}, ${open[g.key] ? "expanded" : "collapsed"}`}
                  style={{ minHeight: 44, flexDirection: "row", alignItems: "center", columnGap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg }}
                >
                  <View style={{ transform: [{ rotate: open[g.key] ? "90deg" : "0deg" }] }}>
                    <AppIcon name="forward" size={18} color={theme.colors.textSecondary} />
                  </View>
                  <AppText variant="body" weight="semibold" style={{ flex: 1 }}>
                    {g.title}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {g.rows.length}
                  </AppText>
                </Pressable>
                {open[g.key] ? (
                  <View style={{ rowGap: theme.spacing.sm }}>
                    {g.rows.map((t) => (
                      <ListItem
                        key={t.id}
                        title={t.name}
                        subtitle={`${t.items.length} items, quantities start empty`}
                        chevron
                        onPress={() => onTemplate(t)}
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>
      </SheetScaffold>
    </AppModal>
  );
};
