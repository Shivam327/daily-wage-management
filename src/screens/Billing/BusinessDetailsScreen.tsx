import {
  AppScreen,
  AppText,
  BottomActionBar,
  ConfirmModal,
  FormField,
  ScreenHeader,
  SectionHeader,
  showError,
  showSuccess,
} from "@/components";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BusinessDetails } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

type Props = StackScreenProps<{ BusinessDetails: undefined }, "BusinessDetails">;

const EMPTY: BusinessDetails = { businessName: "", businessPhone: "", businessAddress: "", billNote: "", ...MEASURE_DEFAULTS };

export const BusinessDetailsScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [form, setForm] = useState<BusinessDetails>(EMPTY);
  const [initial, setInitial] = useState<BusinessDetails>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);
  const allowLeave = useRef(false);

  useEffect(() => {
    BusinessDetailsService.get()
      .then((d) => {
        setForm(d);
        setInitial(d);
      })
      .catch(() => showError("Could not load business details."));
  }, []);

  const dirty = (Object.keys(form) as (keyof BusinessDetails)[]).some((k) => form[k] !== initial[k]);

  // Warn before leaving with unsaved edits (header back, hardware back, swipe).
  useEffect(
    () =>
      navigation.addListener("beforeRemove", (e) => {
        if (!dirty || allowLeave.current) return;
        e.preventDefault();
        setDiscardAction(() => () => {
          allowLeave.current = true;
          navigation.dispatch(e.data.action);
        });
      }),
    [navigation, dirty],
  );

  const set = (key: keyof BusinessDetails) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      await BusinessDetailsService.save(form);
      setInitial(form);
      showSuccess("Business details saved.");
    } catch (error) {
      console.error(error);
      showError("Could not save business details.");
    } finally {
      setSaving(false);
    }
  };

  const card = {
    borderWidth: 1.5,
    borderRadius: theme.radius.lg,
    borderColor: theme.tones.neutral.border,
    backgroundColor: theme.colors.surface1,
    padding: theme.spacing.md,
    rowGap: theme.spacing.md,
  };
  const pair = (
    label1: string,
    key1: keyof BusinessDetails,
    label2: string,
    key2: keyof BusinessDetails,
  ): React.ReactElement => (
    <View style={styles.pair}>
      <View style={styles.flex}>
        <FormField
          label={label1}
          inputProps={{ value: form[key1], onChangeText: set(key1), placeholder: MEASURE_DEFAULTS[key1 as keyof typeof MEASURE_DEFAULTS] }}
        />
      </View>
      <View style={styles.flex}>
        <FormField
          label={label2}
          inputProps={{ value: form[key2], onChangeText: set(key2), placeholder: MEASURE_DEFAULTS[key2 as keyof typeof MEASURE_DEFAULTS] }}
        />
      </View>
    </View>
  );

  return (
    <AppScreen>
      <ScreenHeader title="Business details" onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, rowGap: theme.spacing.md, paddingBottom: theme.spacing.xl * 4 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ rowGap: theme.spacing.xs }}>
          <AppText variant="caption" tone="secondary">
            How your bills start
          </AppText>
          <View style={[card, { rowGap: theme.spacing.xs }]}>
            <AppText variant="title" weight="semibold" tone={form.businessName.trim() ? "primary" : "muted"}>
              {form.businessName.trim() || "Your business name"}
            </AppText>
            {form.businessPhone.trim() ? <AppText variant="body">{form.businessPhone.trim()}</AppText> : null}
            {form.businessAddress.trim() ? (
              <AppText variant="caption" tone="secondary">
                {form.businessAddress.trim()}
              </AppText>
            ) : null}
          </View>
        </View>

        <View style={{ rowGap: theme.spacing.xs }}>
          <SectionHeader title="On your bills" />
          <View style={card}>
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
          </View>
        </View>

        <View style={{ rowGap: theme.spacing.xs }}>
          <SectionHeader title="What you measure" />
          <View style={card}>
            <AppText variant="caption" tone="secondary">
              Bills count work two ways. Rename them to match your trade. Leave a box empty to use the grey default.
            </AppText>
            {pair("Counted by", "measure1Label", "Unit", "measure1Unit")}
            {pair("Length by", "measure2Label", "Unit", "measure2Unit")}
          </View>
        </View>
      </ScrollView>
      <BottomActionBar
        aboveTabBar
        primaryLabel="Save"
        primaryDisabled={!dirty}
        primaryLoading={saving}
        onPrimaryPress={() => void save()}
      />
      <ConfirmModal
        visible={!!discardAction}
        title="Discard changes?"
        message="Your unsaved changes to business details will be lost."
        confirmLabel="Discard"
        variant="destructive"
        onCancel={() => setDiscardAction(null)}
        onConfirm={() => {
          const go = discardAction;
          setDiscardAction(null);
          go?.();
        }}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pair: { flexDirection: "row", columnGap: 12 },
});
