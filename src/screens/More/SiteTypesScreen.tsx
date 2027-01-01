import {
  AppButton,
  AppIcon,
  AppScreen,
  ConfirmModal,
  EmptyState,
  FormField,
  IconButton,
  ListItem,
  ScreenHeader,
  showError,
  showSuccess,
  SkeletonRow,
} from "@/components";
import { useAppTheme } from "@/theme";
import type { SiteType } from "@/models";
import { SiteRepository, SiteTypeRepository } from "@/repositories";
import { animateListChange } from "@/utils/layoutAnimation";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  About: undefined;
  SiteTypes: undefined;
};

type Props = StackScreenProps<MoreStackParamList, "SiteTypes">;

export const SiteTypesScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [pendingDelete, setPendingDelete] = useState<SiteType | null>(null);
  const [siteTypes, setSiteTypes] = useState<SiteType[]>([]);
  const [newTypeName, setNewTypeName] = useState("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadSiteTypes = async (): Promise<void> => {
    try {
      await SiteTypeRepository.seedDefaults();
      const loadedSiteTypes = await SiteTypeRepository.list();
      animateListChange();
      setSiteTypes(loadedSiteTypes);
    } finally {
      setIsLoading(false);
    }
  };
  const handleRefresh = async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await loadSiteTypes();
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadSiteTypes().catch((error) => {
      console.error(error);
      showError("Could not load site types.");
    });
  }, []);
  useFocusEffect(
    React.useCallback(() => {
      loadSiteTypes().catch((error) => {
        console.error(error);
        showError("Could not refresh site types.");
      });
    }, []),
  );

  const handleAddType = async (): Promise<void> => {
    const trimmedName = newTypeName.trim();
    if (!trimmedName) {
      showError("Site type name is required.");
      return;
    }
    const existingType = siteTypes.some(
      (siteType) => siteType.name.toLowerCase() === trimmedName.toLowerCase(),
    );
    if (existingType) {
      showError("Site type already exists.");
      return;
    }
    try {
      const now = new Date().toISOString();
      await SiteTypeRepository.create({
        id: `site-type-${Date.now()}`,
        name: trimmedName,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      });
      setNewTypeName("");
      await loadSiteTypes();
      showSuccess("Site type added.");
    } catch (error) {
      console.error(error);
      showError("Could not add site type.");
    }
  };

  const handleDeleteType = async (siteType: SiteType): Promise<void> => {
    if (siteType.isDefault) {
      showError("Default site types cannot be deleted.");
      return;
    }
    try {
      const sites = await SiteRepository.list();
      const sitesUsingType = sites.filter(
        (site) => site.siteTypeId === siteType.id,
      );
      if (sitesUsingType.length > 0) {
        showError(
          `Cannot delete: this type is used by ${sitesUsingType.length} site(s).`,
        );
        return;
      }
      await SiteTypeRepository.delete(siteType.id);
      await loadSiteTypes();
      showSuccess("Site type removed.");
    } catch (error) {
      console.error(error);
      showError("Could not remove site type.");
    }
  };

  const pad = { paddingHorizontal: theme.spacing.lg };

  return (
    <AppScreen>
      <ScreenHeader title="Site types" onBack={() => navigation.goBack()} />
      <View
        style={[
          pad,
          styles.createRow,
          { columnGap: theme.spacing.sm, marginBottom: theme.spacing.md },
        ]}
      >
        <FormField
          label="New site type"
          style={styles.input}
          inputProps={{
            placeholder: "e.g. Residential",
            value: newTypeName,
            onChangeText: setNewTypeName,
            returnKeyType: "done",
            onSubmitEditing: handleAddType,
          }}
        />
        <AppButton title="Add" onPress={handleAddType} style={styles.addButton} />
      </View>
      {isLoading ? (
        <View style={pad}>
          {[0, 1, 2].map((key) => (
            <SkeletonRow key={key} />
          ))}
        </View>
      ) : (
        <FlatList
          style={siteTypes.length ? [styles.card, { borderRadius: theme.radius.lg, borderColor: theme.colors.border, marginHorizontal: theme.spacing.lg }] : undefined}
          data={siteTypes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            siteTypes.length === 0 ? [pad, styles.emptyContent] : undefined,
          ]}
          ItemSeparatorComponent={() => (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: theme.colors.border,
              }}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                handleRefresh().catch((error) => {
                  console.error(error);
                  showError("Could not refresh site types.");
                });
              }}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              iconName="list"
              title="No site types yet"
              message="Site types group your sites, for example Residential or Commercial. Add one above."
            />
          }
          renderItem={({ item }) => (
            <View style={[styles.itemRow, { backgroundColor: theme.colors.surface1 }]}>
              <ListItem
                style={styles.itemMain}
                title={item.name}
                subtitle={item.isDefault ? "Cannot be deleted" : undefined}
                status={item.isDefault ? { label: "Built in", tone: "neutral" } : { label: "Added by you", tone: "primary" }}
                statusInline
              />
              {!item.isDefault && (
                <IconButton
                  icon={
                    <AppIcon
                      name="delete"
                      size={22}
                      color={theme.colors.error}
                    />
                  }
                  accessibilityLabel={`Delete ${item.name}`}
                  onPress={() => setPendingDelete(item)}
                />
              )}
            </View>
          )}
        />
      )}
      <ConfirmModal
        visible={!!pendingDelete}
        title="Delete site type?"
        message={`"${pendingDelete?.name ?? ""}" will be removed. Sites already using it block the delete.`}
        confirmLabel="Delete"
        variant="destructive"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (target) {
            handleDeleteType(target).catch(console.error);
          }
        }}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  createRow: { flexDirection: "row", alignItems: "flex-end" },
  input: { flex: 1 },
  addButton: { alignSelf: "flex-end" },
  emptyContent: { flexGrow: 1, justifyContent: "center" },
  card: { flexGrow: 0, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  itemRow: { flexDirection: "row", alignItems: "center" },
  itemMain: { flex: 1 },
});
