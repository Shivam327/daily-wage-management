import {
  AppButton,
  AppIcon,
  AppInput,
  AppScreen,
  AppText,
  BottomActionBar,
  EmptyState,
  FormField,
  ListItem,
  ScreenHeader,
  showError,
  showSuccess,
  SkeletonRow,
} from "@/components";
import { WorkerRepository } from "@/repositories";
import {
  getPhoneContacts,
  normalizePhoneForMatching,
  type SimpleContact,
} from "@/services";
import { useAppTheme } from "@/theme";
import { animateListChange } from "@/utils/layoutAnimation";
import { formatPhoneDisplay } from "@/utils/formatters";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  About: undefined;
  SiteTypes: undefined;
  ImportWorkersFromContacts: undefined;
};

type Props = StackScreenProps<MoreStackParamList, "ImportWorkersFromContacts">;

interface ContactWithStatus extends SimpleContact {
  isAlreadyImported: boolean;
}

export const ImportWorkersFromContactsScreen: React.FC<Props> = ({
  navigation,
}) => {
  const { theme } = useAppTheme();
  const [contacts, setContacts] = useState<ContactWithStatus[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set<string>(),
  );
  const [filterText, setFilterText] = useState<string>("");
  const [dailyWage, setDailyWage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);

  useEffect(() => {
    loadContacts().catch(handleLoadError);
  }, []);

  const handleLoadError = (loadError: unknown): void => {
    console.error(loadError);
    if (loadError instanceof Error && loadError.message === "PERMISSION_DENIED") {
      setPermissionDenied(true);
    } else {
      setError("Could not load contacts.");
    }
    setIsLoading(false);
  };

  const loadContacts = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    setPermissionDenied(false);
    const phoneContacts: SimpleContact[] = await getPhoneContacts();
    if (phoneContacts.length === 0) {
      animateListChange();
      setContacts([]);
      setIsLoading(false);
      return;
    }
    const contactsWithStatus: ContactWithStatus[] = await Promise.all(
      phoneContacts.map(async (contact: SimpleContact) => {
        let existingWorker = await WorkerRepository.getByPhone(contact.phone);
        if (!existingWorker) {
          const normalizedPhone = normalizePhoneForMatching(contact.phone);
          existingWorker = await WorkerRepository.getByPhone(normalizedPhone);
        }
        return {
          ...contact,
          isAlreadyImported: !!existingWorker,
        };
      }),
    );
    animateListChange();
    setContacts(contactsWithStatus);
    setIsLoading(false);
  };

  const filteredContacts = useMemo((): ContactWithStatus[] => {
    const normalizedSearch = filterText.trim().toLowerCase();
    if (!normalizedSearch) {
      return contacts;
    }
    return contacts.filter((contact: ContactWithStatus) => {
      return (
        contact.name.toLowerCase().includes(normalizedSearch) ||
        contact.phone.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [contacts, filterText]);

  const toggleContactSelection = (contactId: string): void => {
    const selectedContact = contacts.find(
      (contact: ContactWithStatus) => contact.id === contactId,
    );
    if (!selectedContact || selectedContact.isAlreadyImported) {
      return;
    }
    setSelectedIds((previous: Set<string>) => {
      const next = new Set<string>(previous);
      if (next.has(contactId)) {
        next.delete(contactId);
      } else {
        next.add(contactId);
      }
      return next;
    });
  };

  const selectAllVisibleContacts = (): void => {
    const selectableIds = filteredContacts
      .filter((contact: ContactWithStatus) => !contact.isAlreadyImported)
      .map((contact: ContactWithStatus) => contact.id);
    setSelectedIds(new Set<string>(selectableIds));
  };

  const clearSelections = (): void => {
    setSelectedIds(new Set<string>());
  };

  const importSelectedContacts = async (): Promise<void> => {
    const parsedDailyWage = Number(dailyWage);
    if (selectedIds.size === 0) {
      showError("Select at least one contact.");
      return;
    }
    if (!Number.isFinite(parsedDailyWage) || parsedDailyWage <= 0) {
      showError("Daily wage must be greater than 0.");
      return;
    }
    setIsImporting(true);
    try {
      let importedCount = 0;
      let skippedCount = 0;
      for (const selectedId of selectedIds) {
        const selectedContact = contacts.find(
          (contact: ContactWithStatus) => contact.id === selectedId,
        );
        if (!selectedContact) {
          continue;
        }
        let existingWorker = await WorkerRepository.getByPhone(
          selectedContact.phone,
        );
        if (!existingWorker) {
          const normalizedPhone = normalizePhoneForMatching(
            selectedContact.phone,
          );
          existingWorker = await WorkerRepository.getByPhone(normalizedPhone);
        }
        if (existingWorker) {
          skippedCount += 1;
          continue;
        }
        const now = new Date().toISOString();
        const uniqueSuffix = Math.random().toString(36).slice(2, 8);
        await WorkerRepository.create({
          id: `worker-${Date.now()}-${uniqueSuffix}`,
          name: selectedContact.name,
          phone: selectedContact.phone,
          dailyWage: parsedDailyWage,
          notes: "Imported from contacts",
          status: "active",
          createdAt: now,
          updatedAt: now,
        });
        importedCount += 1;
      }
      showSuccess(
        `Imported ${importedCount} workers. Skipped ${skippedCount}.`,
      );
      setSelectedIds(new Set<string>());
      await loadContacts();
    } catch (importError) {
      console.error(importError);
      showError("Could not import selected contacts.");
    } finally {
      setIsImporting(false);
    }
  };

  const selectableVisible = filteredContacts.filter(
    (contact: ContactWithStatus) => !contact.isAlreadyImported,
  );
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((contact) => selectedIds.has(contact.id));
  const count = selectedIds.size;

  const Checkbox: React.FC<{ checked: boolean }> = ({ checked }) => (
    <View
      style={[
        styles.checkbox,
        {
          borderRadius: theme.radius.sm,
          borderColor: checked ? theme.colors.primary : theme.colors.border,
          backgroundColor: checked ? theme.colors.primary : "transparent",
        },
      ]}
    >
      {checked ? (
        <AppIcon name="check" size={16} color={theme.colors.onPrimary} />
      ) : null}
    </View>
  );

  const renderContact = ({
    item,
  }: {
    item: ContactWithStatus;
  }): React.ReactElement => (
    <ListItem
      title={item.name}
      subtitle={formatPhoneDisplay(item.phone)}
      leading={
        item.isAlreadyImported ? (
          <AppIcon name="check" size={24} color={theme.colors.success} />
        ) : (
          <Checkbox checked={selectedIds.has(item.id)} />
        )
      }
      status={
        item.isAlreadyImported
          ? { label: "Already a worker", tone: "neutral" }
          : undefined
      }
      statusInline
      onPress={
        item.isAlreadyImported
          ? undefined
          : () => toggleContactSelection(item.id)
      }
      accessibilityLabel={`${item.name}, ${
        item.isAlreadyImported
          ? "already a worker"
          : selectedIds.has(item.id)
            ? "selected"
            : "not selected"
      }`}
    />
  );

  return (
    <AppScreen>
      <ScreenHeader title="Import workers" onBack={() => navigation.goBack()} />
      {isLoading ? (
        <View style={{ paddingHorizontal: theme.spacing.lg }}>
          {[0, 1, 2, 3, 4].map((key) => (
            <SkeletonRow key={key} />
          ))}
        </View>
      ) : permissionDenied ? (
        <View style={styles.flex}>
          <EmptyState
            iconName="phone"
            title="Contacts permission needed"
            message="Allow access to your contacts so you can pick workers from your phone book."
            actionLabel="Grant permission"
            onActionPress={() => {
              setIsLoading(true);
              loadContacts().catch(handleLoadError);
            }}
          />
          <View
            style={{
              paddingHorizontal: theme.spacing.lg,
              alignItems: "center",
            }}
          >
            <AppButton
              title="Open settings"
              variant="ghost"
              onPress={() => {
                Linking.openSettings().catch(console.error);
              }}
            />
          </View>
        </View>
      ) : (
        <>
          <View
            style={{
              paddingHorizontal: theme.spacing.lg,
              rowGap: theme.spacing.sm,
            }}
          >
            <AppInput
              placeholder="Search by name or phone"
              accessibilityRole="search"
              accessibilityLabel="Search contacts"
              value={filterText}
              onChangeText={setFilterText}
            />
            {!!error && (
              <AppText variant="caption" tone="error">
                {error}
              </AppText>
            )}
            {selectableVisible.length > 0 && (
              <Pressable
                onPress={allVisibleSelected ? clearSelections : selectAllVisibleContacts}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allVisibleSelected }}
                style={[styles.selectAll, { columnGap: theme.spacing.md }]}
              >
                <Checkbox checked={allVisibleSelected} />
                <AppText variant="body" weight="semibold" style={styles.flex}>
                  Select all ({selectableVisible.length})
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {count} selected
                </AppText>
              </Pressable>
            )}
          </View>
          {filteredContacts.length === 0 ? (
<View style={styles.flex}>
            <EmptyState
              iconName="workers"
              title="No contacts found"
              message="Only contacts with a name and a phone number can be imported."
            />
            </View>
          ) : (
            <FlatList
              style={styles.flex}
              data={filteredContacts}
              keyExtractor={(item) => item.id}
              renderItem={renderContact}
              keyboardShouldPersistTaps="handled"
              ItemSeparatorComponent={() => (
                <View
                  style={{
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: theme.colors.border,
                  }}
                />
              )}
            />
          )}
          <View
            style={{
              backgroundColor: theme.colors.surface1,
              paddingHorizontal: theme.spacing.lg,
              paddingTop: theme.spacing.md,
            }}
          >
            <FormField
              label="Daily wage for these workers"
              prefix="₹"
              helperText="Applied to every worker you import. You can change it later."
              inputProps={{
                placeholder: "e.g. 800",
                value: dailyWage,
                onChangeText: setDailyWage,
                keyboardType: "numeric",
              }}
            />
          </View>
          <BottomActionBar
            primaryLabel={`Import ${count} ${count === 1 ? "worker" : "workers"}`}
            onPrimaryPress={importSelectedContacts}
            primaryLoading={isImporting}
            primaryDisabled={isImporting || count === 0}
          />
        </>
      )}
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  selectAll: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
  },
});
