import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Switch, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, OrderCard, SummaryCard } from "../../src/components/ui";
import { api, firstError } from "../../src/lib/api";
import { money, newAssignmentIds, todayISO } from "../../src/lib/logic";
import { useStore } from "../../src/lib/store";
import { colors, radius } from "../../src/lib/theme";
import type { Assignment, DaySummary } from "../../src/lib/types";

export default function TodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, refreshProfile, setAvailability } = useStore();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [newIds, setNewIds] = useState<number[]>([]);
  const [toggling, setToggling] = useState(false);
  const knownIds = useRef<number[] | null>(null);
  const online = !!profile?.delivery_man.is_available;

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [orders, history] = await Promise.all([
        api.activeOrders(),
        api.history(todayISO()),
      ]);
      const list = orders.data || [];
      const ids = list.map((a) => a.id);
      if (knownIds.current !== null) {
        const fresh = newAssignmentIds(knownIds.current, ids);
        if (fresh.length) setNewIds((prev) => [...new Set([...prev, ...fresh])]);
      }
      knownIds.current = ids;
      setAssignments(list);
      setSummary(history.summary);
      setError("");
    } catch (err) {
      setError(firstError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      refreshProfile().catch(() => undefined);
    }, [load, refreshProfile])
  );

  // Poll for new assignments while online.
  useEffect(() => {
    if (!online) return;
    const timer = setInterval(() => load(), 20000);
    return () => clearInterval(timer);
  }, [online, load]);

  const toggleOnline = async (value: boolean) => {
    setToggling(true);
    try {
      await setAvailability(value);
      if (value) load();
    } catch (err) {
      setError(firstError(err));
    } finally {
      setToggling(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          tintColor={colors.goldBright}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.hello}>
        {profile ? `Hello, ${profile.user.name.split(" ")[0]}` : "Today"}
      </Text>
      <Text style={styles.sub}>
        {profile?.restaurant?.name || "Your restaurant"} · assigned deliveries
      </Text>

      <View style={[styles.onlineBox, online ? styles.onlineOn : styles.onlineOff]}>
        <View style={styles.onlineText}>
          <View style={styles.onlineTitleRow}>
            <View style={[styles.dot, { backgroundColor: online ? colors.success : colors.danger }]} />
            <Text style={styles.onlineTitle}>{online ? "You are online" : "You are offline"}</Text>
          </View>
          <Text style={styles.onlineSub}>
            {online
              ? "New assignments will appear here automatically."
              : "Go online when you are ready to receive deliveries."}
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

      <View style={styles.summaryRow}>
        <SummaryCard label="Active" value={String(assignments.length)} icon="bicycle-outline" />
        <SummaryCard label="Delivered today" value={String(summary?.deliveries ?? 0)} icon="checkmark-done-outline" />
        <SummaryCard label="Cash collected" value={money(summary?.cash_collected ?? 0)} icon="cash-outline" />
      </View>

      {!!error && (
        <EmptyState
          icon="cloud-offline-outline"
          title="Cannot reach the server"
          text={error}
          actionTitle="Server Settings"
          onAction={() => router.push("/server-settings")}
        />
      )}

      {!error && loading && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.goldBright} size="large" />
          <Text style={styles.loadingText}>Loading your deliveries…</Text>
        </View>
      )}

      {!error && !loading && assignments.length === 0 && (
        <EmptyState
          icon="bicycle-outline"
          title={online ? "No active deliveries" : "You are offline"}
          text={
            online
              ? "When the restaurant assigns an order to you, it will appear here."
              : "Switch online above, then ask the restaurant to assign an order to you."
          }
        />
      )}

      {!error && assignments.map((assignment) => (
        <OrderCard
          key={assignment.id}
          assignment={assignment}
          isNew={newIds.includes(assignment.id)}
          onPress={() => {
            setNewIds((prev) => prev.filter((id) => id !== assignment.id));
            if (assignment.order) router.push(`/order/${assignment.order.id}`);
          }}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingBottom: 36 },
  hello: { color: colors.cream, fontSize: 27, fontWeight: "900" },
  sub: { color: colors.muted, fontSize: 14.5, marginTop: 4, marginBottom: 18 },
  onlineBox: {
    flexDirection: "row", alignItems: "center", gap: 14,
    borderWidth: 1, borderRadius: radius.lg, padding: 16, marginBottom: 14,
  },
  onlineOn: { borderColor: colors.success, backgroundColor: "rgba(143,214,168,0.08)" },
  onlineOff: { borderColor: colors.danger, backgroundColor: "rgba(255,157,138,0.07)" },
  onlineText: { flex: 1 },
  onlineTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 11, height: 11, borderRadius: 6 },
  onlineTitle: { color: colors.cream, fontSize: 17, fontWeight: "900" },
  onlineSub: { color: colors.muted, fontSize: 13.5, lineHeight: 19, marginTop: 5 },
  summaryRow: { flexDirection: "row", gap: 10, marginBottom: 18 },
  loading: { alignItems: "center", paddingVertical: 44, gap: 12 },
  loadingText: { color: colors.muted, fontSize: 14.5 },
});
