import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GhostButton } from "../../src/components/ui";
import { firstError } from "../../src/lib/api";
import { useStore } from "../../src/lib/store";
import { colors, radius } from "../../src/lib/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, serverUrl, logout, refreshProfile, setAvailability } = useStore();
  const [toggling, setToggling] = useState(false);
  const online = !!profile?.delivery_man.is_available;

  useFocusEffect(
    useCallback(() => {
      refreshProfile().catch(() => undefined);
    }, [refreshProfile])
  );

  const toggleOnline = async (value: boolean) => {
    setToggling(true);
    try {
      await setAvailability(value);
    } catch (err) {
      Alert.alert("Could not update", firstError(err));
    } finally {
      setToggling(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert("Sign out?", "You will stop receiving delivery assignments in this app.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const rows: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }[] = [
    { icon: "person-outline", label: "Rider", value: profile?.user.name || "—" },
    { icon: "mail-outline", label: "Email", value: profile?.user.email || "—" },
    { icon: "call-outline", label: "Phone", value: profile?.user.phone || "—" },
    { icon: "restaurant-outline", label: "Restaurant", value: profile?.restaurant?.name || "—" },
    { icon: "bicycle-outline", label: "Vehicle", value: profile?.delivery_man.vehicle || "—" },
    { icon: "server-outline", label: "Server", value: serverUrl },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Profile</Text>

      <View style={styles.onlineBox}>
        <View style={styles.onlineText}>
          <Text style={styles.onlineTitle}>{online ? "Online" : "Offline"}</Text>
          <Text style={styles.onlineSub}>
            {online ? "Ready to receive deliveries." : "Not receiving new deliveries."}
          </Text>
        </View>
        {toggling ? (
          <ActivityIndicator color={colors.goldBright} />
        ) : (
          <Switch
            value={online}
            onValueChange={toggleOnline}
            trackColor={{ false: "#5a3a34", true: "#1f6b4a" }}
            thumbColor={online ? colors.success : colors.danger}
          />
        )}
      </View>

      <View style={styles.card}>
        {rows.map((row, i) => (
          <View key={row.label} style={[styles.row, i > 0 && styles.rowBorder]}>
            <Ionicons name={row.icon} size={20} color={colors.goldBright} />
            <Text style={styles.rowLabel}>{row.label}</Text>
            <Text style={styles.rowValue} numberOfLines={2}>{row.value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.buttons}>
        <GhostButton
          title="Server Settings"
          icon="settings-outline"
          onPress={() => router.push("/server-settings")}
        />
        <GhostButton title="Sign out" icon="log-out-outline" onPress={confirmLogout} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingBottom: 36 },
  title: { color: colors.cream, fontSize: 27, fontWeight: "900", marginBottom: 16 },
  onlineBox: {
    flexDirection: "row", alignItems: "center", gap: 14,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    backgroundColor: colors.surfaceSoft, padding: 16, marginBottom: 14,
  },
  onlineText: { flex: 1 },
  onlineTitle: { color: colors.cream, fontSize: 17, fontWeight: "900" },
  onlineSub: { color: colors.muted, fontSize: 13.5, marginTop: 4 },
  card: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    backgroundColor: colors.surface, paddingHorizontal: 16, marginBottom: 16,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 15 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  rowLabel: { color: colors.muted, fontSize: 14, fontWeight: "700", width: 92 },
  rowValue: { color: colors.cream, fontSize: 14.5, fontWeight: "600", flex: 1, textAlign: "right" },
  buttons: { gap: 12 },
});
