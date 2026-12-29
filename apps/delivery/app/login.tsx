import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Field, GhostButton, PrimaryButton } from "../src/components/ui";
import { firstError } from "../src/lib/api";
import { useStore } from "../src/lib/store";
import { colors, radius } from "../src/lib/theme";

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login, serverUrl } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      setError("Enter your rider email and password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await login(email.trim(), password);
      router.replace("/(tabs)");
    } catch (err) {
      setError(
        err instanceof Error && err.message.includes("delivery riders only")
          ? err.message
          : firstError(err)
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 28 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logo}>
          <Ionicons name="bicycle" size={38} color={colors.goldBright} />
        </View>
        <Text style={styles.title}>Shahi Handi Rider</Text>
        <Text style={styles.sub}>
          Sign in with your delivery rider account to see assigned orders.
        </Text>

        {!!error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={20} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="rider@restaurant.test"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Your password"
          secureTextEntry
          autoComplete="password"
          onSubmitEditing={submit}
          returnKeyType="go"
        />

        <PrimaryButton title="Sign in" icon="log-in-outline" loading={busy} onPress={submit} />

        <View style={styles.serverBox}>
          <Text style={styles.serverText}>Server: {serverUrl}</Text>
          <GhostButton
            title="Server Settings"
            icon="settings-outline"
            onPress={() => router.push("/server-settings")}
          />
        </View>
        <Text style={styles.note}>
          On a real phone the server must be your computer's Wi-Fi address —
          set it in Server Settings if sign-in cannot reach the backend.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 22, paddingBottom: 44 },
  logo: {
    width: 76, height: 76, borderRadius: 38, alignSelf: "center",
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
  },
  title: { color: colors.cream, fontSize: 28, fontWeight: "900", textAlign: "center" },
  sub: {
    color: colors.muted, fontSize: 15, lineHeight: 22,
    textAlign: "center", marginTop: 8, marginBottom: 26,
  },
  errorBox: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    borderWidth: 1, borderColor: colors.danger, borderRadius: radius.md,
    backgroundColor: "rgba(255,157,138,0.1)", padding: 14, marginBottom: 16,
  },
  errorText: { color: colors.cream, fontSize: 14, lineHeight: 20, flex: 1 },
  serverBox: { marginTop: 22, gap: 10 },
  serverText: { color: colors.faint, fontSize: 12.5, textAlign: "center" },
  note: { color: colors.faint, fontSize: 12.5, lineHeight: 18, textAlign: "center", marginTop: 16 },
});
