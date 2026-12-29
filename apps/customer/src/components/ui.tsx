import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform,
  Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dishImage } from "../lib/images";
import { colors, radius } from "../lib/theme";

export function DishImage({
  slug, imageUrl, size = 76, round = true,
}: {
  slug: string;
  imageUrl: string | null;
  size?: number;
  round?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const initial = (slug || "?").replace(/-/g, " ").trim().charAt(0).toUpperCase();
  return (
    <View
      style={[
        styles.dishWrap,
        {
          width: size, height: size,
          borderRadius: round ? size / 2 : radius.md,
        },
      ]}
    >
      <Text style={[styles.dishInitial, { fontSize: size * 0.36 }]}>{initial}</Text>
      {!failed && (
        <Image
          source={{ uri: dishImage(slug, imageUrl) }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          styles.dishRing,
          { borderRadius: round ? size / 2 : radius.md },
        ]}
      />
    </View>
  );
}

export function Field({
  label, error, ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.faint}
        autoCapitalize="none"
        {...props}
        style={[styles.input, error ? styles.inputError : null, props.style]}
      />
      {!!error && <Text style={styles.fieldError}>{error}</Text>}
    </View>
  );
}

export function PrimaryButton({
  title, onPress, disabled, loading, icon,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.primaryBtn,
        (disabled || loading) && styles.btnDisabled,
        pressed && !disabled && styles.btnPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.bgDeep} />
      ) : (
        <>
          {!!icon && <Ionicons name={icon} size={18} color={colors.bgDeep} />}
          <Text style={styles.primaryBtnText}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function GhostButton({
  title, onPress, icon,
}: {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.ghostBtn, pressed && styles.btnPressed]}
    >
      {!!icon && <Ionicons name={icon} size={17} color={colors.goldBright} />}
      <Text style={styles.ghostBtnText}>{title}</Text>
    </Pressable>
  );
}

export function QtyStepper({
  quantity, onChange, small,
}: {
  quantity: number;
  onChange: (q: number) => void;
  small?: boolean;
}) {
  const btn = small ? 28 : 34;
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityLabel="Decrease quantity"
        onPress={() => onChange(quantity - 1)}
        style={[styles.stepBtn, { width: btn, height: btn }]}
      >
        <Ionicons name="remove" size={16} color={colors.goldBright} />
      </Pressable>
      <Text style={styles.stepQty}>{quantity}</Text>
      <Pressable
        accessibilityLabel="Increase quantity"
        onPress={() => onChange(quantity + 1)}
        style={[styles.stepBtn, { width: btn, height: btn }]}
      >
        <Ionicons name="add" size={16} color={colors.goldBright} />
      </Pressable>
    </View>
  );
}

/** Bottom sheet with keyboard avoidance so inputs are never covered. */
export function Sheet({
  visible, onClose, title, children, footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheetKav}
        pointerEvents="box-none"
      >
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle} numberOfLines={2}>{title}</Text>
            <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.sheetClose}>
              <Ionicons name="close" size={20} color={colors.cream} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          {!!footer && <View style={styles.sheetFooter}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function OfflineState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const router = useRouter();
  return (
    <View style={styles.offline}>
      <Ionicons name="cloud-offline-outline" size={52} color={colors.gold} />
      <Text style={styles.offlineTitle}>Cannot reach the restaurant</Text>
      <Text style={styles.offlineText}>{message}</Text>
      <Text style={styles.offlineText}>
        Make sure the backend is running and this phone is on the same Wi-Fi,
        then check the server address.
      </Text>
      <View style={styles.offlineBtns}>
        <PrimaryButton title="Try again" icon="refresh" onPress={onRetry} />
        <GhostButton
          title="Server Settings"
          icon="settings-outline"
          onPress={() => router.push("/server-settings")}
        />
      </View>
    </View>
  );
}

export function EmptyState({
  icon, title, text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text?: string;
}) {
  return (
    <View style={styles.offline}>
      <Ionicons name={icon} size={48} color={colors.gold} />
      <Text style={styles.offlineTitle}>{title}</Text>
      {!!text && <Text style={styles.offlineText}>{text}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  dishWrap: {
    backgroundColor: "#14532d",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  dishInitial: { color: colors.goldBright, fontWeight: "700" },
  dishRing: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 2, borderColor: "rgba(201,164,92,0.55)",
  },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { color: colors.muted, fontSize: 13, marginBottom: 6, fontWeight: "600" },
  input: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    color: colors.cream,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 13 : 10,
    fontSize: 16,
  },
  inputError: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 12.5, marginTop: 5 },
  primaryBtn: {
    backgroundColor: colors.gold,
    borderRadius: radius.md,
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
  },
  primaryBtnText: { color: colors.bgDeep, fontSize: 16, fontWeight: "800" },
  ghostBtn: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
  },
  ghostBtnText: { color: colors.goldBright, fontSize: 15, fontWeight: "700" },
  btnDisabled: { opacity: 0.45 },
  btnPressed: { opacity: 0.82 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: {
    borderWidth: 1, borderColor: colors.line, borderRadius: 999,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceSoft,
  },
  stepQty: { color: colors.cream, fontSize: 16, fontWeight: "800", minWidth: 22, textAlign: "center" },
  sheetBackdrop: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(2,12,9,0.66)",
  },
  sheetKav: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderColor: colors.line,
    maxHeight: "92%",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: "center", width: 44, height: 5, borderRadius: 3,
    backgroundColor: colors.line, marginBottom: 12,
  },
  sheetHead: {
    flexDirection: "row", alignItems: "flex-start",
    justifyContent: "space-between", gap: 12, marginBottom: 8,
  },
  sheetTitle: { color: colors.cream, fontSize: 21, fontWeight: "800", flex: 1 },
  sheetClose: {
    width: 36, height: 36, borderRadius: 18, alignItems: "center",
    justifyContent: "center", backgroundColor: colors.surfaceSoft,
  },
  sheetScroll: { flexGrow: 0 },
  sheetBody: { paddingBottom: 16 },
  sheetFooter: { paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  offline: { alignItems: "center", paddingHorizontal: 28, paddingVertical: 44, gap: 10 },
  offlineTitle: { color: colors.cream, fontSize: 20, fontWeight: "800", textAlign: "center" },
  offlineText: { color: colors.muted, fontSize: 14.5, textAlign: "center", lineHeight: 21 },
  offlineBtns: { alignSelf: "stretch", gap: 12, marginTop: 14 },
});
