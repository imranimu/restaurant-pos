import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { Field, GhostButton, PrimaryButton } from "../src/components/ui";
import { api, firstError } from "../src/lib/api";
import { normaliseApiBase } from "../src/lib/logic";
import { useStore } from "../src/lib/store";
import { colors, radius } from "../src/lib/theme";

export default function ServerSettingsScreen() {
  const router = useRouter();
  const { serverUrl, saveServerUrl } = useStore();
  const [value, setValue] = useState(serverUrl);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  const normalised = normaliseApiBase(value);

  const test = async () => {
    if (!normalised) {
      setStatus({ ok: false, text: "That address does not look right. Example: http://192.168.1.10:8000/api/v1" });
      return;
    }
    setTesting(true);
    setStatus(null);
    try {
      const restaurant = await api.ping(normalised);
      setStatus({
        ok: true,
        text: `Connected — ${restaurant.name} answered from ${normalised}`,
      });
    } catch (err) {
      setStatus({ ok: false, text: firstError(err) });
    } finally {
      setTesting(false);
    }
  };

  const save = async () => {
    if (!normalised) {
      setStatus({ ok: false, text: "Enter a valid server address first." });
      return;
    }
    setSaving(true);
    try {
      await saveServerUrl(normalised);
      setValue(normalised);
      setStatus({ ok: true, text: "Saved. The menu has been refreshed from this server." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Restaurant server</Text>
        <Text style={styles.text}>
          On a real phone, <Text style={styles.bold}>127.0.0.1</Text> points at
          the phone itself — use your computer's Wi-Fi address instead.
        </Text>

        <View style={styles.steps}>
          <Text style={styles.step}>1. Start the backend so other devices can reach it:</Text>
          <Text style={styles.code}>php artisan serve --host=0.0.0.0 --port=8000</Text>
          <Text style={styles.step}>2. Keep phone and computer on the same Wi-Fi.</Text>
          <Text style={styles.step}>
            3. Enter your computer's LAN address below, e.g.
            http://192.168.1.10:8000/api/v1
          </Text>
        </View>

        <Field
          label="API base URL"
          value={value}
          onChangeText={(v) => { setValue(v); setStatus(null); }}
          placeholder="http://192.168.1.10:8000/api/v1"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {!!normalised && normalised !== value.trim() && (
          <Text style={styles.normalised}>Will save as: {normalised}</Text>
        )}

        {!!status && (
          <View style={[styles.status, status.ok ? styles.statusOk : styles.statusBad]}>
            <Ionicons
              name={status.ok ? "checkmark-circle" : "alert-circle"}
              size={20}
              color={status.ok ? colors.success : colors.danger}
            />
            <Text style={styles.statusText}>{status.text}</Text>
          </View>
        )}

        <View style={styles.buttons}>
          <GhostButton title="Test connection" icon="pulse-outline" onPress={test} />
          <PrimaryButton
            title="Save server"
            icon="save-outline"
            loading={saving || testing}
            onPress={save}
          />
          <GhostButton title="Back to menu" icon="book-outline" onPress={() => router.push("/(tabs)")} />
        </View>

        <Text style={styles.note}>
          Current server: {serverUrl}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 44 },
  title: { color: colors.cream, fontSize: 25, fontWeight: "900", marginBottom: 10 },
  text: { color: colors.muted, fontSize: 14.5, lineHeight: 21, marginBottom: 16 },
  bold: { color: colors.cream, fontWeight: "800" },
  steps: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    padding: 16, marginBottom: 20, backgroundColor: colors.surfaceSoft, gap: 8,
  },
  step: { color: colors.cream, fontSize: 14, lineHeight: 20 },
  code: {
    color: colors.goldBright, fontSize: 13.5, fontWeight: "700",
    backgroundColor: "rgba(0,0,0,0.35)", borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, overflow: "hidden",
  },
  normalised: { color: colors.faint, fontSize: 12.5, marginTop: -8, marginBottom: 14 },
  status: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    borderWidth: 1, borderRadius: radius.md, padding: 14, marginBottom: 16,
  },
  statusOk: { borderColor: colors.success, backgroundColor: "rgba(143,214,168,0.1)" },
  statusBad: { borderColor: colors.danger, backgroundColor: "rgba(255,157,138,0.1)" },
  statusText: { color: colors.cream, fontSize: 14, lineHeight: 20, flex: 1 },
  buttons: { gap: 12 },
  note: { color: colors.faint, fontSize: 12.5, marginTop: 18, textAlign: "center" },
});
