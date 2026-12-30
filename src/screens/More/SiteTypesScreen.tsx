import {
  AppButton,
  AppCard,
  AppContentContainer,
  AppHeader,
  AppInput,
  AppScreen,
  AppText,
  showError,
  showSuccess,
} from "@/components";
import type { SiteType } from "@/models";
import { SiteRepository, SiteTypeRepository } from "@/repositories";
import { animateListChange } from "@/utils/layoutAnimation";
import { useFocusEffect } from "@react-navigation/native";
import { StackScreenProps } from "@react-navigation/stack";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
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
};

type Props = StackScreenProps<MoreStackParamList, "SiteTypes">;

export const SiteTypesScreen: React.FC<Props> = ({ navigation }) => {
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

  return (
    <AppScreen>
      <AppContentContainer>
        <AppHeader
          title="Site types"
          leftIconName="back"
          onLeftPress={() => navigation.goBack()}
        />
        <View style={styles.createRow}>
          <AppInput
            placeholder="New site type"
            value={newTypeName}
            onChangeText={setNewTypeName}
            style={styles.input}
          />
          <AppButton title="Add" size="sm" onPress={handleAddType} />
        </View>
        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" />
          </View>
        ) : (
          <FlatList
            data={siteTypes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => {
                  handleRefresh().catch((error) => {
                    console.error(error);
                    showError("Could not refresh site types.");
                  });
                }}
              />
            }
            renderItem={({ item }) => (
              <AppCard style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.main}>
                    <AppText variant="body" weight="semibold">
                      {item.name}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {item.isDefault ? "Default type" : "Custom type"}
                    </AppText>
                  </View>
                  {!item.isDefault && (
                    <AppButton
                      title="Delete"
                      variant="danger"
                      size="sm"
                      onPress={() => handleDeleteType(item)}
                    />
                  )}
                </View>
              </AppCard>
            )}
          />
        )}
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  createRow: {
    marginTop: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
  },
  card: {
    marginBottom: 10,
  },
  listContent: {
    paddingBottom: 20,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  main: {
    flex: 1,
    marginRight: 10,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
