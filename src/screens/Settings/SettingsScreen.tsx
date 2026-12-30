import {
  AppButton,
  AppContentContainer,
  AppScreen,
  AppText,
  ConfirmModal,
  FormField,
  FormSheet,
  ListItem,
  ScreenHeader,
  SegmentedControl,
  showError,
  showSuccess,
} from "@/components";
import { type ThemePreference } from "@/models";
import { BackupRepository, SettingsRepository } from "@/repositories";
import { BackupService, OwnerProfileService, PinLockService } from "@/services";
import { useAppStore } from "@/store/appStore";
import { useAppTheme } from "@/theme";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import * as DocumentPicker from "expo-document-picker";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { RowGroup, RowIcon } from "./RowGroup";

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
  const [pinSheetOpen, setPinSheetOpen] = React.useState(false);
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
      return false;
    }
    if (trimmedPin !== trimmedConfirm) {
      const err = "PIN and confirmation do not match.";
      setPinError(err);
      showError(err);
      return false;
    }
    if (!/^\d{4,6}$/.test(trimmedPin)) {
      const err = "PIN must be 4 to 6 digits.";
      setPinError(err);
      showError(err);
      return false;
    }

    try {
      await PinLockService.setPin(trimmedPin);
      setPinEnabled(true);
      setPinInput("");
      setConfirmPinInput("");
      showSuccess("PIN updated.");
      return true;
    } catch {
      showError("Could not save PIN.");
      return false;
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

  const closePinSheet = () => {
    setPinSheetOpen(false);
    setPinInput("");
    setConfirmPinInput("");
    setPinError(null);
  };

  return (
    <AppScreen scroll>
      <ScreenHeader title="Settings" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoiding}
      >
        <AppContentContainer>
          <RowGroup title="Profile">
            <View style={{ padding: theme.spacing.lg, rowGap: theme.spacing.md }}>
              <FormField
                label="Your name"
                inputProps={{
                  value: ownerName,
                  onChangeText: setOwnerName,
                  placeholder: "Enter your name",
                }}
              />
              <AppButton
                title="Save name"
                onPress={onSaveName}
                disabled={savingName}
                size="lg"
                fullWidth
              />
            </View>
          </RowGroup>

          <RowGroup title="Appearance">
            <View style={{ padding: theme.spacing.lg }}>
              <SegmentedControl
                options={[
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                  { value: "system", label: "System" },
                ]}
                value={themePreference}
                onChange={(v) => onSelectTheme(v as ThemePreference)}
              />
            </View>
          </RowGroup>

          <RowGroup
            title="Security"
            note="When PIN lock is on, the app asks for your PIN every time it opens."
          >
            <ListItem
              leading={<RowIcon name="lock" />}
              title="PIN lock"
              subtitle={pinEnabled ? "On" : "Off"}
              value={
                <Switch
                  value={pinEnabled}
                  accessibilityLabel="PIN lock"
                  onValueChange={(value) => {
                    if (value) setPinSheetOpen(true);
                    else onDisablePin();
                  }}
                />
              }
            />
            {pinEnabled ? (
              <ListItem
                title="Change PIN"
                subtitle="Pick a new 4 to 6 digit PIN"
                chevron
                onPress={() => setPinSheetOpen(true)}
              />
            ) : null}
          </RowGroup>

          <RowGroup
            title="Backup"
            note="Restoring replaces everything on this phone with the backup file."
          >
            <ListItem
              leading={<RowIcon name="export" />}
              title="Back up my data"
              subtitle="Save a copy as a file you can keep safe"
              chevron
              onPress={onExportJsonBackup}
            />
            <ListItem
              leading={<RowIcon name="import" />}
              title="Restore from backup"
              subtitle="Load a backup file you saved earlier"
              chevron
              onPress={onImportJsonBackup}
            />
          </RowGroup>

          <RowGroup title="About">
            <ListItem
              title="About this app"
              chevron
              onPress={() => navigation.navigate("About")}
            />
          </RowGroup>

          <RowGroup
            title="Danger zone"
            note="Deletes all workers, sites, attendance, incomes, expenses and payments on this phone. This cannot be undone."
          >
            <Pressable
              onPress={() => setClearDataModalVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Clear all data"
              style={[styles.dangerRow, { paddingHorizontal: theme.spacing.lg }]}
            >
              <AppText variant="body" weight="semibold" tone="error">
                Clear all data
              </AppText>
            </Pressable>
          </RowGroup>

          <FormSheet
            visible={pinSheetOpen}
            title={pinEnabled ? "Change PIN" : "Set a PIN"}
            onClose={closePinSheet}
            onSave={async () => {
              if (await onSetPin()) closePinSheet();
            }}
            saveLabel="Save PIN"
            errorText={pinError ?? undefined}
          >
            <View style={{ padding: theme.spacing.lg, rowGap: theme.spacing.md }}>
              <FormField
                label="New PIN"
                helperText="4 to 6 digits"
                inputProps={{
                  value: pinInput,
                  onChangeText: setPinInput,
                  keyboardType: "number-pad",
                  secureTextEntry: true,
                  maxLength: 6,
                }}
              />
              <FormField
                label="Confirm PIN"
                inputProps={{
                  value: confirmPinInput,
                  onChangeText: setConfirmPinInput,
                  keyboardType: "number-pad",
                  secureTextEntry: true,
                  maxLength: 6,
                }}
              />
            </View>
          </FormSheet>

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
  keyboardAvoiding: { flex: 1 },
  dangerRow: { minHeight: 44, justifyContent: "center", alignItems: "center" },
});
