import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, View,
} from "react-native";
import { Field, PrimaryButton } from "../src/components/ui";
import { firstError } from "../src/lib/api";
import { useStore } from "../src/lib/store";
import { colors } from "../src/lib/theme";

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ redirect?: string }>();
  const { login, register } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: Record<string, string> = {};
    if (mode === "register" && !name.trim()) next.name = "Please enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Enter a valid email address.";
    if (password.length < (mode === "register" ? 8 : 1)) {
      next.password =
        mode === "register"
          ? "Password must be at least 8 characters."
          : "Please enter your password.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    setFormError(null);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, phone, password);
      if (params.redirect === "checkout") router.replace("/checkout");
      else router.back();
    } catch (err) {
      setFormError(firstError(err));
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
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>
          {mode === "login" ? "Welcome back" : "Create your account"}
        </Text>
        <Text style={styles.subtitle}>
          Your table stays saved while you sign in.
        </Text>

        <View style={styles.toggle}>
          {(["login", "register"] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => { setMode(m); setFormError(null); }}
              style={[styles.toggleBtn, mode === m && styles.toggleActive]}
            >
              <Text style={[styles.toggleText, mode === m && styles.toggleTextActive]}>
                {m === "login" ? "Sign in" : "Register"}
              </Text>
            </Pressable>
          ))}
        </View>

        {mode === "register" && (
          <>
            <Field
              label="Full name"
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoCapitalize="words"
              autoComplete="name"
              error={errors.name}
            />
            <Field
              label="Phone (optional)"
              value={phone}
              onChangeText={setPhone}
              placeholder="07…"
              keyboardType="phone-pad"
              autoComplete="tel"
            />
          </>
        )}
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.co.uk"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          error={errors.password}
          onSubmitEditing={submit}
          returnKeyType="go"
        />

        {!!formError && <Text style={styles.formError}>{formError}</Text>}

        <PrimaryButton
          title={mode === "login" ? "Sign in" : "Create account"}
          icon="log-in-outline"
          loading={busy}
          onPress={submit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 44 },
  title: { color: colors.cream, fontSize: 27, fontWeight: "900" },
  subtitle: { color: colors.muted, fontSize: 14.5, marginTop: 5, marginBottom: 22 },
  toggle: {
    flexDirection: "row", borderWidth: 1, borderColor: colors.line,
    borderRadius: 999, padding: 4, marginBottom: 22,
    backgroundColor: colors.surfaceSoft,
  },
  toggleBtn: {
    flex: 1, borderRadius: 999, paddingVertical: 11, alignItems: "center",
  },
  toggleActive: { backgroundColor: colors.gold },
  toggleText: { color: colors.muted, fontWeight: "800", fontSize: 15 },
  toggleTextActive: { color: colors.bgDeep },
  formError: { color: colors.danger, fontSize: 14, marginBottom: 14, lineHeight: 20 },
});
