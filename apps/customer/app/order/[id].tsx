import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { EmptyState, GhostButton } from "../../src/components/ui";
import { api, firstError } from "../../src/lib/api";
import { money } from "../../src/lib/logic";
import { STATUS_LABEL } from "../../src/lib/status";
import { colors, radius } from "../../src/lib/theme";
import type { Order } from "../../src/lib/types";

const FLOW = ["new", "accepted", "preparing", "sealed", "on_its_way", "delivered"];

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const orderRef = useRef<Order | null>(null);
  orderRef.current = order;

  const load = useCallback(async () => {
    try {
      const fresh = await api.order(Number(id));
      setOrder(fresh);
      setError(null);
    } catch (err) {
      setError(firstError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Poll while the order is still moving.
  useEffect(() => {
    const timer = setInterval(() => {
      const current = orderRef.current;
      if (current && !["delivered", "cancelled"].includes(current.status)) {
        load();
      }
    }, 20000);
    return () => clearInterval(timer);
  }, [load]);

  if (loading && !order) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.screen, styles.content]}>
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load this order"
          text={error || undefined}
        />
        <GhostButton title="Try again" icon="refresh" onPress={load} />
      </View>
    );
  }

  const currentIndex = FLOW.indexOf(order.status);
  const payment = order.payments?.[order.payments.length - 1];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.gold} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Order {order.order_number}</Text>
      <Text style={styles.meta}>
        {new Date(order.placed_at || order.created_at).toLocaleString("en-GB")}
        {"  ·  "}
        {order.type === "delivery" ? "Delivery" : "Pickup"}
      </Text>

      {order.status === "cancelled" ? (
        <View style={styles.cancelled}>
          <Ionicons name="close-circle" size={22} color={colors.danger} />
          <Text style={styles.cancelledText}>This order was cancelled.</Text>
        </View>
      ) : (
        <View style={styles.timeline}>
          {FLOW.map((status, i) => {
            const done = i <= currentIndex;
            const current = i === currentIndex;
            return (
              <View key={status} style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.timelineDot,
                      done && styles.timelineDotDone,
                      current && styles.timelineDotCurrent,
                    ]}
                  >
                    {done && (
                      <Ionicons
                        name="checkmark"
                        size={13}
                        color={current ? colors.bgDeep : colors.goldBright}
                      />
                    )}
                  </View>
                  {i < FLOW.length - 1 && (
                    <View
                      style={[
                        styles.timelineLine,
                        i < currentIndex && styles.timelineLineDone,
                      ]}
                    />
                  )}
                </View>
                <Text
                  style={[
                    styles.timelineLabel,
                    done && styles.timelineLabelDone,
                    current && styles.timelineLabelCurrent,
                  ]}
                >
                  {STATUS_LABEL[status]}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.receipt}>
        {(order.items || []).map((item) => (
          <View key={item.id} style={styles.itemBlock}>
            <View style={styles.lineRow}>
              <Text style={styles.lineName}>
                {item.quantity} × {item.name_snapshot}
              </Text>
              <Text style={styles.lineTotal}>{money(item.line_total)}</Text>
            </View>
            {!!item.options_snapshot?.length && (
              <Text style={styles.itemOptions}>
                {item.options_snapshot.map((o) => o.name).join(" · ")}
              </Text>
            )}
            {!!item.note && <Text style={styles.itemNote}>“{item.note}”</Text>}
          </View>
        ))}
        <View style={styles.totalBlock}>
          <View style={styles.lineRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>{money(order.subtotal)}</Text>
          </View>
          {Number(order.discount) > 0 && (
            <View style={styles.lineRow}>
              <Text style={styles.totalLabel}>Discount</Text>
              <Text style={[styles.totalValue, styles.discount]}>
                −{money(order.discount)}
              </Text>
            </View>
          )}
          <View style={styles.lineRow}>
            <Text style={styles.totalLabel}>Delivery</Text>
            <Text style={styles.totalValue}>{money(order.delivery_fee)}</Text>
          </View>
          <View style={[styles.lineRow, styles.grandRow]}>
            <Text style={styles.grandLabel}>Total</Text>
            <Text style={styles.grandValue}>{money(order.total)}</Text>
          </View>
          <Text style={styles.paymentLine}>
            {order.payment_status === "paid" && payment
              ? `Paid by ${payment.brand || "card"} •••• ${payment.last4 || ""}`
              : order.payment_method === "cash"
                ? "Cash on delivery / pickup"
                : "Payment pending"}
          </Text>
        </View>
      </View>

      {!!order.address && (
        <View style={styles.addressCard}>
          <Ionicons name="location-outline" size={20} color={colors.goldBright} />
          <Text style={styles.addressText}>
            {order.address}
            {order.postcode ? ` ${order.postcode}` : ""}
          </Text>
        </View>
      )}

      {!!order.status_history?.length && (
        <>
          <Text style={styles.sectionTitle}>History</Text>
          {order.status_history.map((entry) => (
            <View key={entry.id} style={styles.historyRow}>
              <Text style={styles.historyStatus}>
                {STATUS_LABEL[entry.to_status] || entry.to_status}
              </Text>
              <Text style={styles.historyTime}>
                {new Date(entry.created_at).toLocaleString("en-GB", {
                  day: "numeric", month: "short",
                  hour: "2-digit", minute: "2-digit",
                })}
              </Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: "center", justifyContent: "center" },
  content: { padding: 20, paddingBottom: 48 },
  title: { color: colors.cream, fontSize: 26, fontWeight: "900" },
  meta: { color: colors.muted, fontSize: 13.5, marginTop: 5, marginBottom: 22 },
  cancelled: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: colors.danger, borderRadius: radius.md,
    padding: 14, marginBottom: 20,
  },
  cancelledText: { color: colors.danger, fontWeight: "700", fontSize: 15 },
  timeline: { marginBottom: 24 },
  timelineRow: { flexDirection: "row", gap: 14, minHeight: 44 },
  timelineRail: { alignItems: "center", width: 28 },
  timelineDot: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 2, borderColor: colors.line,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.bg,
  },
  timelineDotDone: { borderColor: colors.gold },
  timelineDotCurrent: { backgroundColor: colors.gold, borderColor: colors.gold },
  timelineLine: {
    width: 2, flex: 1, backgroundColor: colors.line, marginVertical: 3,
  },
  timelineLineDone: { backgroundColor: colors.gold },
  timelineLabel: { color: colors.faint, fontSize: 15.5, paddingTop: 4 },
  timelineLabelDone: { color: colors.cream },
  timelineLabelCurrent: { color: colors.goldBright, fontWeight: "900" },
  receipt: {
    backgroundColor: colors.paper, borderRadius: radius.lg,
    padding: 18, marginBottom: 18, gap: 10,
  },
  itemBlock: { gap: 2 },
  lineRow: { flexDirection: "row", justifyContent: "space-between", gap: 14 },
  lineName: { color: colors.ink, fontSize: 14.5, flex: 1 },
  lineTotal: { color: colors.ink, fontSize: 14.5, fontWeight: "700" },
  itemOptions: { color: "#5b6a61", fontSize: 12.5 },
  itemNote: { color: "#7a5b17", fontSize: 12.5, fontStyle: "italic" },
  totalBlock: {
    borderTopWidth: 1, borderTopColor: "rgba(34,48,42,0.18)",
    paddingTop: 10, marginTop: 4, gap: 7,
  },
  totalLabel: { color: "#5b6a61", fontSize: 14.5 },
  totalValue: { color: colors.ink, fontSize: 14.5, fontWeight: "700" },
  discount: { color: "#1e7a46" },
  grandRow: { marginTop: 4 },
  grandLabel: { color: colors.ink, fontSize: 16.5, fontWeight: "900" },
  grandValue: { color: colors.ink, fontSize: 17.5, fontWeight: "900" },
  paymentLine: { color: "#7a5b17", fontSize: 13.5, fontWeight: "700", marginTop: 4 },
  addressCard: {
    flexDirection: "row", gap: 11, alignItems: "flex-start",
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.md,
    padding: 14, marginBottom: 20, backgroundColor: colors.surfaceSoft,
  },
  addressText: { color: colors.cream, fontSize: 14.5, lineHeight: 20, flex: 1 },
  sectionTitle: {
    color: colors.cream, fontSize: 17, fontWeight: "800", marginBottom: 12,
  },
  historyRow: {
    flexDirection: "row", justifyContent: "space-between",
    paddingVertical: 9,
    borderBottomWidth: 1, borderBottomColor: "rgba(201,164,92,0.16)",
  },
  historyStatus: { color: colors.cream, fontSize: 14.5, fontWeight: "700" },
  historyTime: { color: colors.muted, fontSize: 13.5 },
});
