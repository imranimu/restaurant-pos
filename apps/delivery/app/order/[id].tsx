import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator, Alert, Linking, Platform, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, View,
} from "react-native";
import {
  EmptyState, GhostButton, PaymentBadge, PrimaryButton, StatusChip,
} from "../../src/components/ui";
import { api, firstError } from "../../src/lib/api";
import {
  cashToCollect, isCod, mapsUrl, money, nextAction, statusLabel, telUrl,
} from "../../src/lib/logic";
import { colors, radius } from "../../src/lib/theme";
import type { AssignmentDetail } from "../../src/lib/types";

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const router = useRouter();
  const [detail, setDetail] = useState<AssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      setDetail(await api.orderDetail(orderId));
      setError("");
    } catch (err) {
      setError(firstError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const order = detail?.order;
  const assignmentStatus = detail?.assignment.status || "";
  const action = nextAction(assignmentStatus);
  const due = order ? cashToCollect(order) : 0;

  const runStatus = async (status: string, cashCollected?: boolean) => {
    setBusy(true);
    try {
      await api.updateStatus(orderId, status, cashCollected);
      await load();
      if (status === "delivered") {
        Alert.alert("Delivered", "This delivery is complete. It is now in your History.");
      }
    } catch (err) {
      Alert.alert("Could not update", firstError(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmAction = () => {
    if (!action || !order) return;
    if (action.status === "delivered" && isCod(order) && due > 0) {
      Alert.alert(
        "Collect cash",
        `Collect ${money(due)} cash from the customer, then confirm delivery.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delivered, cash pending",
            onPress: () => runStatus("delivered", false),
          },
          {
            text: `Cash collected ${money(due)}`,
            onPress: () => runStatus("delivered", true),
          },
        ]
      );
      return;
    }
    Alert.alert(action.label + "?", "The restaurant and customer will see this status.", [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm", onPress: () => runStatus(action.status) },
    ]);
  };

  const collectCash = () => {
    if (!order) return;
    Alert.alert("Cash collected?", `Confirm you received ${money(due)} from the customer.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Cash collected",
        onPress: async () => {
          setBusy(true);
          try {
            setDetail(await api.markCashCollected(orderId));
          } catch (err) {
            Alert.alert("Could not update", firstError(err));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  if (loading && !detail) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.goldBright} size="large" />
      </View>
    );
  }

  if (error && !detail) {
    return (
      <View style={[styles.screen, styles.centerPad]}>
        <EmptyState
          icon="cloud-offline-outline"
          title="Cannot load this delivery"
          text={error}
          actionTitle="Server Settings"
          onAction={() => router.push("/server-settings")}
        />
      </View>
    );
  }

  if (!order || !detail) return null;
  const restaurant = order.restaurant;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          tintColor={colors.goldBright}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <Text style={styles.orderNo}>{order.order_number}</Text>
        <StatusChip status={assignmentStatus} />
      </View>
      <View style={styles.badgeRow}>
        <PaymentBadge order={order} />
        <Text style={styles.total}>{money(order.total)}</Text>
      </View>

      {/* Pickup */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          <Ionicons name="restaurant-outline" size={17} color={colors.goldBright} />  Pickup
        </Text>
        <Text style={styles.big}>{restaurant?.name || "Restaurant"}</Text>
        <Text style={styles.text}>
          {[restaurant?.address, restaurant?.postcode].filter(Boolean).join(", ")}
        </Text>
        {!!restaurant?.phone && (
          <Pressable
            style={styles.linkRow}
            onPress={() => Linking.openURL(telUrl(restaurant.phone || ""))}
          >
            <Ionicons name="call-outline" size={18} color={colors.goldBright} />
            <Text style={styles.linkText}>{restaurant.phone}</Text>
          </Pressable>
        )}
      </View>

      {/* Customer */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          <Ionicons name="person-outline" size={17} color={colors.goldBright} />  Customer
        </Text>
        <Text style={styles.big}>{order.customer_name}</Text>
        <Pressable
          style={styles.linkRow}
          onPress={() => Linking.openURL(telUrl(order.customer_phone))}
        >
          <Ionicons name="call" size={18} color={colors.goldBright} />
          <Text style={styles.linkText}>Call {order.customer_phone}</Text>
        </Pressable>
        <Text style={[styles.text, styles.address]}>
          {[order.address, order.postcode].filter(Boolean).join(", ")}
        </Text>
        {!!order.notes && (
          <View style={styles.noteBox}>
            <Ionicons name="chatbox-ellipses-outline" size={17} color={colors.goldBright} />
            <Text style={styles.noteText}>{order.notes}</Text>
          </View>
        )}
        {!!order.address && (
          <View style={styles.mapsBtn}>
            <GhostButton
              title="Open in Maps"
              icon="navigate-outline"
              onPress={() =>
                Linking.openURL(mapsUrl(order.address || "", order.postcode, Platform.OS))
              }
            />
          </View>
        )}
      </View>

      {/* Items */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          <Ionicons name="bag-handle-outline" size={17} color={colors.goldBright} />  Items
        </Text>
        {(order.items || []).map((item) => {
          const labels = (item.options && item.options.length
            ? item.options.map((o) => `${o.group_name}: ${o.option_name}`)
            : (item.options_snapshot || []).map((o) => `${o.group}: ${o.name}`));
          return (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemMain}>
                <Text style={styles.itemName}>
                  {item.quantity} × {item.name_snapshot}
                  {item.set_meal_id ? "  (Set meal)" : ""}
                </Text>
                {labels.map((label) => (
                  <Text key={label} style={styles.itemOption}>· {label}</Text>
                ))}
                {!!item.note && <Text style={styles.itemNote}>Note: {item.note}</Text>}
              </View>
              <Text style={styles.itemPrice}>{money(item.line_total)}</Text>
            </View>
          );
        })}
        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>{money(order.subtotal)}</Text>
          </View>
          {Number(order.discount) > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Discount</Text>
              <Text style={styles.totalValue}>−{money(order.discount)}</Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Delivery fee</Text>
            <Text style={styles.totalValue}>{money(order.delivery_fee)}</Text>
          </View>
          <View style={[styles.totalRow, styles.grandRow]}>
            <Text style={styles.grandLabel}>Order total</Text>
            <Text style={styles.grandValue}>{money(order.total)}</Text>
          </View>
          {isCod(order) && (
            <Text style={styles.cashLine}>
              {due > 0
                ? `Collect ${money(due)} cash at the door.`
                : "Cash already collected."}
            </Text>
          )}
        </View>
      </View>

      {/* Progress */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Progress</Text>
        {["assigned", "picked_up", "on_its_way", "delivered"].map((step) => {
          const orderSteps = ["assigned", "picked_up", "on_its_way", "delivered"];
          const done = orderSteps.indexOf(assignmentStatus) >= orderSteps.indexOf(step)
            && assignmentStatus !== "cancelled";
          return (
            <View key={step} style={styles.stepRow}>
              <Ionicons
                name={done ? "checkmark-circle" : "ellipse-outline"}
                size={21}
                color={done ? colors.success : colors.faint}
              />
              <Text style={[styles.stepText, done && styles.stepDone]}>
                {statusLabel(step)}
              </Text>
            </View>
          );
        })}
      </View>

      {!!action && (
        <PrimaryButton
          title={action.label}
          icon={action.status === "delivered" ? "checkmark-done-outline" : "bicycle-outline"}
          loading={busy}
          onPress={confirmAction}
        />
      )}
      {isCod(order) && due > 0 && assignmentStatus !== "cancelled" && (
        <View style={styles.cashBtn}>
          <GhostButton
            title={`Mark cash collected ${money(due)}`}
            icon="cash-outline"
            disabled={busy}
            onPress={collectCash}
          />
        </View>
      )}
      {assignmentStatus === "delivered" && (
        <Text style={styles.doneNote}>This delivery is complete.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1, backgroundColor: colors.bg,
    alignItems: "center", justifyContent: "center",
  },
  centerPad: { justifyContent: "center", padding: 18 },
  content: { padding: 18, paddingBottom: 40 },
  topRow: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", gap: 10,
  },
  orderNo: { color: colors.cream, fontSize: 23, fontWeight: "900", flexShrink: 1 },
  badgeRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginTop: 10, marginBottom: 16,
  },
  total: { color: colors.goldBright, fontSize: 20, fontWeight: "900" },
  card: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    backgroundColor: colors.surface, padding: 16, marginBottom: 14,
  },
  cardTitle: { color: colors.goldBright, fontSize: 14, fontWeight: "900", marginBottom: 10 },
  big: { color: colors.cream, fontSize: 19, fontWeight: "800" },
  text: { color: colors.muted, fontSize: 14.5, lineHeight: 21, marginTop: 4 },
  address: { color: colors.cream, fontSize: 16, lineHeight: 23, marginTop: 10 },
  linkRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    minHeight: 48, marginTop: 6,
  },
  linkText: { color: colors.goldBright, fontSize: 16, fontWeight: "800" },
  noteBox: {
    flexDirection: "row", gap: 9, alignItems: "flex-start",
    backgroundColor: "rgba(227,195,126,0.1)", borderWidth: 1,
    borderColor: colors.line, borderRadius: radius.md, padding: 12, marginTop: 12,
  },
  noteText: { color: colors.cream, fontSize: 14.5, lineHeight: 21, flex: 1 },
  mapsBtn: { marginTop: 12 },
  itemRow: {
    flexDirection: "row", gap: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: colors.line,
  },
  itemMain: { flex: 1 },
  itemName: { color: colors.cream, fontSize: 15.5, fontWeight: "700", lineHeight: 21 },
  itemOption: { color: colors.muted, fontSize: 13.5, lineHeight: 19, marginTop: 2 },
  itemNote: { color: colors.goldBright, fontSize: 13.5, marginTop: 3 },
  itemPrice: { color: colors.cream, fontSize: 15, fontWeight: "800" },
  totals: { marginTop: 12, gap: 7 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  totalLabel: { color: colors.muted, fontSize: 14 },
  totalValue: { color: colors.cream, fontSize: 14, fontWeight: "700" },
  grandRow: {
    borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, marginTop: 3,
  },
  grandLabel: { color: colors.cream, fontSize: 16, fontWeight: "900" },
  grandValue: { color: colors.goldBright, fontSize: 17, fontWeight: "900" },
  cashLine: { color: "#ffd98a", fontSize: 14, fontWeight: "800", marginTop: 6 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 },
  stepText: { color: colors.faint, fontSize: 15, fontWeight: "600" },
  stepDone: { color: colors.cream, fontWeight: "800" },
  cashBtn: { marginTop: 12 },
  doneNote: {
    color: colors.success, fontSize: 15, fontWeight: "800",
    textAlign: "center", marginTop: 8,
  },
});
