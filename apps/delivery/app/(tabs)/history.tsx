import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, OrderCard, SummaryCard } from "../../src/components/ui";
import { api, firstError } from "../../src/lib/api";
import { addDaysISO, formatDateLabel, money, todayISO } from "../../src/lib/logic";
import { colors, radius } from "../../src/lib/theme";
import type { Assignment, DaySummary } from "../../src/lib/types";

export default function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Always opens on today (reset on every focus).
  const [date, setDate] = useState(todayISO());
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (forDate: string, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const history = await api.history(forDate);
      setAssignments(history.assignments || []);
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
      const today = todayISO();
      setDate(today);
      load(today);
    }, [load])
  );

  const moveDay = (days: number) => {
    const next = addDaysISO(date, days);
    if (next > todayISO()) return;
    setDate(next);
    load(next);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(date, true)}
          tintColor={colors.goldBright}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Delivery history</Text>

      <View style={styles.dateBar}>
        <Pressable onPress={() => moveDay(-1)} style={styles.dayBtn} accessibilityLabel="Previous day">
          <Ionicons name="chevron-back" size={24} color={colors.goldBright} />
        </Pressable>
        <View style={styles.dateCenter}>
          <Text style={styles.dateLabel}>{formatDateLabel(date)}</Text>
          <Text style={styles.dateIso}>{date}</Text>
        </View>
        <Pressable
          onPress={() => moveDay(1)}
          disabled={date >= todayISO()}
          style={[styles.dayBtn, date >= todayISO() && styles.dayBtnDisabled]}
          accessibilityLabel="Next day"
        >
          <Ionicons name="chevron-forward" size={24} color={colors.goldBright} />
        </Pressable>
      </View>

      <View style={styles.summaryRow}>
        <SummaryCard label="Deliveries" value={String(summary?.deliveries ?? 0)} icon="checkmark-done-outline" />
        <SummaryCard label="Cash collected" value={money(summary?.cash_collected ?? 0)} icon="cash-outline" />
        <SummaryCard label="Delivery fees*" value={money(summary?.delivery_fees ?? 0)} icon="receipt-outline" />
      </View>
      <Text style={styles.feeNote}>
        *Delivery fees are the fee charged on the orders, not rider pay.
      </Text>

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
        </View>
      )}

      {!error && !loading && assignments.length === 0 && (
        <EmptyState
          icon="calendar-outline"
          title="No deliveries this day"
          text="Completed deliveries for the selected date will appear here."
        />
      )}

      {!error && assignments.map((assignment) => (
        <OrderCard
          key={assignment.id}
          assignment={assignment}
          onPress={() => assignment.order && router.push(`/order/${assignment.order.id}`)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingBottom: 36 },
  title: { color: colors.cream, fontSize: 27, fontWeight: "900", marginBottom: 16 },
  dateBar: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    backgroundColor: colors.surfaceSoft, padding: 10, marginBottom: 14,
  },
  dayBtn: {
    width: 52, height: 52, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.line, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  dayBtnDisabled: { opacity: 0.3 },
  dateCenter: { flex: 1, alignItems: "center" },
  dateLabel: { color: colors.cream, fontSize: 18, fontWeight: "900" },
  dateIso: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  summaryRow: { flexDirection: "row", gap: 10 },
  feeNote: { color: colors.faint, fontSize: 12, marginTop: 8, marginBottom: 16 },
  loading: { alignItems: "center", paddingVertical: 44 },
});
