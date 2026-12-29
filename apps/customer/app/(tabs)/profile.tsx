import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert, Pressable, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PrimaryButton } from "../../src/components/ui";
import { useStore } from "../../src/lib/store";
import { colors, radius } from "../../src/lib/theme";

function Row({
  icon, title, subtitle, onPress, danger,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.goldBright} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, danger && styles.rowDanger]}>{title}</Text>
        {!!subtitle && (
          <Text style={styles.rowSubtitle} numberOfLines={1}>{subtitle}</Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout, serverUrl, restaurant } = useStore();
  const [loggingOut, setLoggingOut] = useState(false);

  const confirmLogout = () => {
    Alert.alert("Sign out?", "Your table will stay saved on this phone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          setLoggingOut(true);
          await logout();
          setLoggingOut(false);
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 14, paddingBottom: 36 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Profile</Text>

      {user ? (
        <View style={styles.accountCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user.name.trim().charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.accountText}>
            <Text style={styles.accountName}>{user.name}</Text>
            <Text style={styles.accountMeta}>{user.email}</Text>
            {!!user.phone && <Text style={styles.accountMeta}>{user.phone}</Text>}
          </View>
        </View>
      ) : (
        <View style={styles.guestCard}>
          <Text style={styles.guestTitle}>You are browsing as a guest</Text>
          <Text style={styles.guestText}>
            Sign in to order, track your sealed box and save addresses.
          </Text>
          <PrimaryButton
            title="Sign in or create account"
            icon="log-in-outline"
            onPress={() => router.push("/auth")}
          />
        </View>
      )}

      <View style={styles.group}>
        {user && (
          <>
            <Row
              icon="receipt-outline"
              title="My orders"
              subtitle="History and live tracking"
              onPress={() => router.push("/(tabs)/orders")}
            />
            <Row
              icon="location-outline"
              title="Address book"
              subtitle="Saved delivery addresses"
              onPress={() => router.push("/addresses")}
            />
          </>
        )}
        <Row
          icon="settings-outline"
          title="Server Settings"
          subtitle={serverUrl}
          onPress={() => router.push("/server-settings")}
        />
        <Row
          icon="restaurant-outline"
          title={restaurant?.name || "Restaurant"}
          subtitle={restaurant?.address || restaurant?.phone || "Menu book ordering"}
          onPress={() => router.push("/(tabs)")}
        />
      </View>

      {user && (
        <View style={styles.group}>
          <Row
            icon="log-out-outline"
            title={loggingOut ? "Signing out…" : "Sign out"}
            onPress={confirmLogout}
            danger
          />
        </View>
      )}

      <Text style={styles.version}>Shahi Handi customer app · Phase 3</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18 },
  title: { color: colors.cream, fontSize: 28, fontWeight: "900", marginBottom: 20 },
  accountCard: {
    flexDirection: "row", alignItems: "center", gap: 15,
    backgroundColor: colors.paper, borderRadius: radius.lg,
    padding: 18, marginBottom: 20,
  },
  avatar: {
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: colors.bg, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: colors.gold,
  },
  avatarText: { color: colors.goldBright, fontSize: 24, fontWeight: "900" },
  accountText: { flex: 1, gap: 2 },
  accountName: { color: colors.ink, fontSize: 19, fontWeight: "900" },
  accountMeta: { color: "#5b6a61", fontSize: 14 },
  guestCard: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    padding: 18, marginBottom: 20, gap: 10, backgroundColor: colors.surfaceSoft,
  },
  guestTitle: { color: colors.cream, fontSize: 18, fontWeight: "800" },
  guestText: { color: colors.muted, fontSize: 14.5, lineHeight: 20, marginBottom: 6 },
  group: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    overflow: "hidden", marginBottom: 16, backgroundColor: colors.surfaceSoft,
  },
  row: {
    flexDirection: "row", alignItems: "center", gap: 13,
    paddingHorizontal: 16, paddingVertical: 15,
    borderBottomWidth: 1, borderBottomColor: "rgba(201,164,92,0.16)",
  },
  rowIcon: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: "rgba(201,164,92,0.14)",
    alignItems: "center", justifyContent: "center",
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { color: colors.cream, fontSize: 15.5, fontWeight: "700" },
  rowDanger: { color: colors.danger },
  rowSubtitle: { color: colors.muted, fontSize: 12.5 },
  version: { color: colors.faint, fontSize: 12.5, textAlign: "center", marginTop: 8 },
});
