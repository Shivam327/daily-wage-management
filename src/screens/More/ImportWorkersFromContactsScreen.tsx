import {
  AppButton,
  AppChip,
  AppContentContainer,
  AppHeader,
  AppInput,
  AppInsetDivider,
  AppScreen,
  AppSectionCard,
  AppText,
  showError,
  showSuccess,
} from "@/components";
import { WorkerRepository } from "@/repositories";
import {
  getPhoneContacts,
  normalizePhoneForMatching,
  type SimpleContact,
} from "@/services";
import { useAppTheme } from "@/theme";
import { animateListChange } from "@/utils/layoutAnimation";
import { StackScreenProps } from "@react-navigation/stack";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TouchableOpacity,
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

  useEffect(() => {
    loadContacts().catch((loadError) => {
      console.error(loadError);
      setError("Could not load contacts.");
      setIsLoading(false);
    });
  }, []);

  const loadContacts = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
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

  const renderContact = ({
    item,
  }: {
    item: ContactWithStatus;
  }): React.ReactElement => {
    const isSelected = selectedIds.has(item.id);
    const canSelect = !item.isAlreadyImported;
    return (
      <TouchableOpacity
        style={styles.contactRow}
        onPress={() => toggleContactSelection(item.id)}
        disabled={!canSelect}
      >
        <View style={styles.contactInfo}>
          <AppText variant="body" weight="semibold" numberOfLines={1}>
            {item.name}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {item.phone}
            {item.isAlreadyImported ? " · Already a worker" : ""}
          </AppText>
        </View>
        {canSelect ? (
          <AppChip
            label={isSelected ? "Selected" : "Select"}
            selected={isSelected}
            onPress={() => toggleContactSelection(item.id)}
            variant="filter"
            tone={isSelected ? "primary" : "default"}
          />
        ) : (
          <AppText variant="caption" tone="secondary">
            Imported
          </AppText>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <AppScreen>
      <AppContentContainer>
        <AppHeader
          title="Import workers"
          leftIconName="back"
          onLeftPress={() => navigation.goBack()}
        />
        {isLoading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <AppText variant="body" tone="secondary" style={styles.loadingText}>
              Loading contacts...
            </AppText>
          </View>
        ) : (
          <>
            <AppSectionCard title="Import setup">
              <AppText variant="caption" tone="secondary">
                Select contacts and set the daily wage for imported workers.
              </AppText>
              <AppInput
                placeholder="Search by name or phone"
                accessibilityRole="search"
                accessibilityLabel="Search contacts"
                value={filterText}
                onChangeText={setFilterText}
                style={styles.inputSpacing}
              />
              <AppInput
                placeholder="Daily wage for selected workers"
                value={dailyWage}
                onChangeText={setDailyWage}
                keyboardType="numeric"
                style={styles.inputSpacing}
              />
              <View style={styles.actionRow}>
                <AppButton
                  title="Select all"
                  variant="secondary"
                  onPress={selectAllVisibleContacts}
                  style={styles.actionButton}
                />
                <AppButton
                  title="Clear"
                  variant="ghost"
                  onPress={clearSelections}
                  style={styles.actionButton}
                />
              </View>
              {!!error && (
                <AppText
                  variant="caption"
                  tone="error"
                  style={styles.errorText}
                >
                  {error}
                </AppText>
              )}
              {!!selectedIds.size && (
                <AppText
                  variant="caption"
                  tone="primary"
                  style={styles.selectedCount}
                >
                  {selectedIds.size} selected
                </AppText>
              )}
            </AppSectionCard>
            <AppSectionCard title="Contacts">
              {filteredContacts.length === 0 ? (
                <AppText variant="body" tone="secondary">
                  No contacts found.
                </AppText>
              ) : (
                <FlatList
                  data={filteredContacts}
                  keyExtractor={(item) => item.id}
                  renderItem={renderContact}
                  ItemSeparatorComponent={() => <AppInsetDivider inset={0} />}
                  style={styles.contactsList}
                  contentContainerStyle={styles.contactsListContent}
                />
              )}
            </AppSectionCard>
            <View style={styles.footerAction}>
              <AppButton
                title={`Import ${selectedIds.size} selected`}
                loading={isImporting}
                onPress={importSelectedContacts}
                disabled={isImporting || selectedIds.size === 0}
                fullWidth
              />
            </View>
          </>
        )}
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 10,
  },
  inputSpacing: {
    marginTop: 10,
  },
  actionRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
  },
  selectedCount: {
    marginTop: 8,
  },
  errorText: {
    marginTop: 8,
  },
  contactsList: {
    maxHeight: 360,
  },
  contactsListContent: {
    paddingBottom: 20,
  },
  contactRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    gap: 10,
  },
  contactInfo: {
    flex: 1,
  },
  footerAction: {
    marginTop: 12,
    marginBottom: 12,
  },
});
