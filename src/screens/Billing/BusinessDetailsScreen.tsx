import { AppButton, AppContentContainer, AppScreen, FormField, ScreenHeader, showError, showSuccess } from "@/components";
import { BusinessDetailsService, type BusinessDetails } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

type Props = StackScreenProps<{ BusinessDetails: undefined }, "BusinessDetails">;

const EMPTY: BusinessDetails = { businessName: "", businessPhone: "", businessAddress: "", billNote: "", measure1Label: "Points", measure1Unit: "pts", measure2Label: "Running ft", measure2Unit: "ft" };

export const BusinessDetailsScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [form, setForm] = useState<BusinessDetails>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    BusinessDetailsService.get().then(setForm).catch(() => showError("Could not load business details."));
  }, []);

  const set = (key: keyof BusinessDetails) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      await BusinessDetailsService.save(form);
      showSuccess("Business details saved.");
    } catch (error) {
      console.error(error);
      showError("Could not save business details.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen scroll>
      <ScreenHeader title="Business details" onBack={() => navigation.goBack()} />
      <AppContentContainer>
        <View style={{ rowGap: theme.spacing.md }}>
          <FormField
            label="Business name"
            helperText="Shown at the top of every bill PDF"
            inputProps={{ value: form.businessName, onChangeText: set("businessName"), placeholder: "e.g. Shree Electricals" }}
          />
          <FormField
            label="Phone"
            inputProps={{ value: form.businessPhone, onChangeText: set("businessPhone"), keyboardType: "phone-pad" }}
          />
          <FormField
            label="Address"
            inputProps={{ value: form.businessAddress, onChangeText: set("businessAddress"), multiline: true }}
          />
          <FormField
            label="Bill note"
            helperText="A short terms or thank-you line at the bottom of the bill"
            inputProps={{ value: form.billNote, onChangeText: set("billNote"), multiline: true }}
          />
          <FormField
            label="First measure name"
            helperText="e.g. Points/pts, Running ft/ft or Taps/nos, Pipe ft/ft"
            inputProps={{ value: form.measure1Label, onChangeText: set("measure1Label") }}
          />
          <FormField label="First measure unit" inputProps={{ value: form.measure1Unit, onChangeText: set("measure1Unit") }} />
          <FormField label="Second measure name" inputProps={{ value: form.measure2Label, onChangeText: set("measure2Label") }} />
          <FormField label="Second measure unit" inputProps={{ value: form.measure2Unit, onChangeText: set("measure2Unit") }} />
          <AppButton title="Save" size="lg" fullWidth loading={saving} onPress={() => void save()} />
        </View>
      </AppContentContainer>
    </AppScreen>
  );
};
