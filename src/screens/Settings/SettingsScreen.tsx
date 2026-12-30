import {
  AppButton,
  AppContentContainer,
  AppHeader,
  AppIcon,
  AppInput,
  AppInsetDivider,
  AppScreen,
  AppSectionCard,
  AppText,
  ConfirmModal,
  showError,
  showSuccess,
} from "@/components";
import { type ThemePreference } from "@/models";
import { BackupRepository, SettingsRepository } from "@/repositories";
import { BackupService, OwnerProfileService, PinLockService } from "@/services";
import { useAppStore } from "@/store/appStore";
import { useAppTheme } from "@/theme";
import { StackScreenProps } from "@react-navigation/stack";
import * as DocumentPicker from "expo-document-picker";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Switch,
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
};

type Props = StackScreenProps<MoreStackParamList, "Settings">;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const { theme, setThemeName } = useAppTheme();

  const [ownerName, setOwnerName] = React.useState("");
  const [savingName, setSavingName] = React.useState(false);
  const [pinEnabled, setPinEnabled] = React.useState(false);
  const [pinInput, setPinInput] = React.useState("");
  const [confirmPinInput, setConfirmPinInput] = React.useState("");
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [restoreModalVisible, setRestoreModalVisible] = React.useState(false);
  const [restoreFileUri, setRestoreFileUri] = React.useState<string | null>(
    null,
  );
  const [clearDataModalVisible, setClearDataModalVisible] =
    React.useState(false);
  const [themePreference, setThemePreference] =
    React.useState<ThemePreference>("system");

  React.useEffect(() => {
    const loadData = async () => {
      try {
        const name = await OwnerProfileService.getOwnerName();
        setOwnerName(name ?? "");
        const enabled = await PinLockService.isEnabled();
        setPinEnabled(enabled);
        const settings = await SettingsRepository.getSettings();
        if (settings) {
          setThemePreference(settings.themePreference);
          setThemeName(settings.themePreference);
        }
      } catch (error) {
        console.error(error);
        showError("Could not load settings.");
      }
    };
    loadData();
  }, [setThemeName]);

  const onExportJsonBackup = async () => {
    try {
      await BackupService.exportBackupToJsonFile();
      showSuccess("Backup exported.");
    } catch {
      showError("Could not export backup.");
    }
  };

  const onImportJsonBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];

      setRestoreModalVisible(true);
      setRestoreFileUri(asset.uri);
    } catch {
      showError("Could not open backup file");
    }
  };

  const onSelectTheme = async (name: ThemePreference) => {
    setThemePreference(name);
    setThemeName(name);
    try {
      await SettingsRepository.updateSettings({ themePreference: name });
    } catch {
      // ignore failure, theme still updates in-memory
    }
  };

  const onSaveName = async () => {
    try {
      setSavingName(true);
      await OwnerProfileService.setOwnerName(ownerName);
      showSuccess("Profile updated");
    } catch {
      showError("Could not save name");
    } finally {
      setSavingName(false);
    }
  };

  const onSetPin = async () => {
    setPinError(null);
    const trimmedPin = pinInput.trim();
    const trimmedConfirm = confirmPinInput.trim();

    if (!trimmedPin || !trimmedConfirm) {
      const err = "Please enter and confirm PIN.";
      setPinError(err);
      showError(err);
      return;
    }
    if (trimmedPin !== trimmedConfirm) {
      const err = "PIN and confirmation do not match.";
      setPinError(err);
      showError(err);
      return;
    }
    if (trimmedPin.length < 4) {
      const err = "PIN must be at least 4 digits.";
      setPinError(err);
      showError(err);
      return;
    }

    try {
      await PinLockService.setPin(trimmedPin);
      setPinEnabled(true);
      setPinInput("");
      setConfirmPinInput("");
      showSuccess("PIN updated.");
    } catch {
      showError("Could not save PIN.");
    }
  };

  const onDisablePin = async () => {
    try {
      await PinLockService.clearPin();
      setPinEnabled(false);
      setPinInput("");
      setConfirmPinInput("");
      showSuccess("PIN lock disabled.");
    } catch {
      showError("Could not disable PIN.");
    }
  };

  return (
    <AppScreen scroll>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoiding}
      >
        <AppContentContainer>
          <AppHeader
            title="Settings"
            leftIconName="back"
            onLeftPress={() => navigation.goBack()}
          />
          <AppSectionCard title="Profile">
            <View style={styles.rowBetween}>
              <AppText variant="body">Your name</AppText>
            </View>
            <AppInput
              value={ownerName}
              onChangeText={setOwnerName}
              placeholder="Enter your name"
              style={styles.inputField}
            />
            <AppButton
              title="Save name"
              onPress={onSaveName}
              disabled={savingName}
              style={styles.buttonSpacing}
            />
          </AppSectionCard>

          <AppSectionCard title="Preferences">
            <AppText variant="body" style={styles.label}>
              Theme
            </AppText>
            <View style={styles.rowBetween}>
              <AppButton
                title="System"
                variant={themePreference === "system" ? "primary" : "secondary"}
                onPress={() => onSelectTheme("system")}
                style={styles.themeButton}
              />
              <AppButton
                title="Light"
                variant={themePreference === "light" ? "primary" : "secondary"}
                onPress={() => onSelectTheme("light")}
                style={styles.themeButton}
              />
              <AppButton
                title="Dark"
                variant={themePreference === "dark" ? "primary" : "secondary"}
                onPress={() => onSelectTheme("dark")}
                style={styles.themeButton}
              />
            </View>

            <AppInsetDivider inset={0} />

            <View style={styles.rowBetween}>
              <AppText variant="body">PIN lock</AppText>
              <Switch
                value={pinEnabled}
                onValueChange={(value) => {
                  if (!value) {
                    onDisablePin();
                  } else {
                    setPinEnabled(true);
                  }
                }}
              />
            </View>
            <AppText variant="caption" style={styles.hint}>
              When enabled, the app will ask for this PIN on startup.
            </AppText>
            <AppText variant="caption" style={styles.label}>
              Set / change PIN
            </AppText>
            <AppInput
              value={pinInput}
              onChangeText={setPinInput}
              placeholder="New PIN"
              keyboardType="number-pad"
              secureTextEntry
              style={styles.inputField}
            />
            <AppInput
              value={confirmPinInput}
              onChangeText={setConfirmPinInput}
              placeholder="Confirm PIN"
              keyboardType="number-pad"
              secureTextEntry
              style={styles.inputField}
            />
            {!!pinError && (
              <AppText variant="caption" style={styles.hint}>
                {pinError}
              </AppText>
            )}
            <AppButton
              title="Save PIN"
              onPress={onSetPin}
              style={styles.buttonSpacing}
            />
          </AppSectionCard>

          <AppSectionCard title="Data">
            <View style={styles.buttonRow}>
              <AppButton
                title="Export backup"
                onPress={onExportJsonBackup}
                size="md"
                style={styles.halfButton}
              />
              <AppButton
                title="Import backup"
                onPress={onImportJsonBackup}
                size="md"
                style={styles.halfButton}
              />
            </View>
            <AppText variant="caption" style={styles.hint}>
              Import will replace all local data with the backup snapshot.
            </AppText>

            <AppButton
              title="Clear all data"
              onPress={() => setClearDataModalVisible(true)}
              style={[
                styles.buttonSpacing,
                { backgroundColor: theme.colors.error },
              ]}
            />
            <AppText variant="caption" style={styles.hint}>
              This will permanently delete all local records, including workers,
              sites, attendance, incomes, expenses, and payments. This cannot be
              undone.
            </AppText>
          </AppSectionCard>

          <AppSectionCard title="About">
            <TouchableOpacity
              onPress={() => navigation.navigate("About")}
              style={styles.aboutRow}
            >
              <AppText
                variant="body"
                style={{ color: theme.colors.textPrimary }}
              >
                About this app
              </AppText>
              <AppIcon
                name="forward"
                size={20}
                color={theme.colors.textSecondary}
              />
            </TouchableOpacity>
          </AppSectionCard>

          <ConfirmModal
            visible={restoreModalVisible}
            title="Restore backup?"
            message="This will replace all local data with the selected backup file."
            confirmLabel="Restore"
            cancelLabel="Cancel"
            onConfirm={async () => {
              if (restoreFileUri) {
                try {
                  await BackupService.importBackupFromJsonFile(restoreFileUri);
                  showSuccess("Backup restored.");
                  setRestoreModalVisible(false);
                  setRestoreFileUri(null);
                } catch {
                  showError("Could not restore backup.");
                  setRestoreModalVisible(false);
                  setRestoreFileUri(null);
                }
              }
            }}
            onCancel={() => {
              setRestoreModalVisible(false);
              setRestoreFileUri(null);
            }}
            variant="destructive"
          />

          <ConfirmModal
            visible={clearDataModalVisible}
            title="Clear all data"
            message="This will permanently delete all local business data, including workers, sites, attendance, incomes, expenses, and payments. This action cannot be undone. Are you absolutely sure?"
            confirmLabel="Clear all data"
            cancelLabel="Cancel"
            onConfirm={async () => {
              try {
                await BackupRepository.clearAllData();
                const { loadContractingData } = useAppStore.getState();
                await loadContractingData();
                showSuccess("All data cleared");
                setClearDataModalVisible(false);
              } catch (e) {
                console.error("Failed to clear data:", e);
                showError("Could not clear data");
                setClearDataModalVisible(false);
              }
            }}
            onCancel={() => {
              setClearDataModalVisible(false);
            }}
            variant="destructive"
          />
        </AppContentContainer>
      </KeyboardAvoidingView>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
  },
  title: {
    marginBottom: 16,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  hint: {
    marginTop: 4,
    textAlign: "center",
  },
  label: {
    marginTop: 8,
    marginBottom: 4,
  },
  themeButton: {
    flex: 1,
    marginRight: 8,
  },
  buttonSpacing: {
    marginTop: 8,
    alignSelf: "stretch",
  },
  inputField: {
    marginTop: 4,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 8,
  },
  halfButton: {
    flex: 1,
  },
  aboutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
});
