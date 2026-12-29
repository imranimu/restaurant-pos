import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView,
  StyleSheet, Text, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, GhostButton, PrimaryButton } from "../../src/components/ui";
import { api, firstError } from "../../src/lib/api";
import { money } from "../../src/lib/logic";
import { STATUS_LABEL } from "../../src/lib/status";
import { useStore } from "../../src/lib/store";
import { colors, radius } from "../../src/lib/theme";
import type { Order } from "../../src/lib/types";

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.myOrders();
      setOrders(res.data || []);
      setError(null);
    } catch (err) {
      setError(firstError(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 14, paddingBottom: 36 },
      ]}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.gold} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>My orders</Text>
      <Text style={styles.subtitle}>Track your sealed boxes on their way.</Text>

      {!user ? (
        <>
          <EmptyState
            icon="receipt-outline"
            title="Sign in to see your orders"
            text="Your order history and live tracking live here."
          />
          <PrimaryButton
            title="Sign in"
            icon="log-in-outline"
            onPress={() => router.push("/auth")}
          />
        </>
      ) : loading && orders.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      ) : error ? (
        <>
          <EmptyState icon="cloud-offline-outline" title="Could not load orders" text={error} />
          <GhostButton title="Try again" icon="refresh" onPress={load} />
        </>
      ) : orders.length === 0 ? (
        <>
          <EmptyState
            icon="receipt-outline"
            title="No orders yet"
            text="When you order, your sealed box will appear here."
          />
          <PrimaryButton
            title="Open the menu"
            icon="book-outline"
            onPress={() => router.push("/(tabs)")}
          />
        </>
      ) : (
        orders.map((order) => (
          <Pressable
            key={order.id}
            style={styles.card}
            onPress={() => router.push(`/order/${order.id}`)}
          >
            <View style={styles.cardHead}>
              <Text style={styles.orderNumber}>Order {order.order_number}</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusText}>
                  {STATUS_LABEL[order.status] || order.status}
                </Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {new Date(order.placed_at || order.created_at).toLocaleString("en-GB", {
                day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
              })}
              {"  ·  "}
              {order.type === "delivery" ? "Delivery" : "Pickup"}
              {"  ·  "}
              {order.payment_status === "paid"
                ? "Paid"
                : order.payment_method === "cash"
                  ? "Cash"
                  : "Payment pending"}
            </Text>
            {!!order.items?.length && (
              <Text style={styles.items} numberOfLines={2}>
                {order.items
                  .map((i) => `${i.quantity} × ${i.name_snapshot}`)
                  .join(", ")}
              </Text>
            )}
            <View style={styles.cardFoot}>
              <Text style={styles.total}>{money(order.total)}</Text>
              <View style={styles.trackRow}>
                <Text style={styles.trackText}>Track</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.goldBright} />
              </View>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18 },
  center: { paddingVertical: 60, alignItems: "center" },
  title: { color: colors.cream, fontSize: 28, fontWeight: "900" },
  subtitle: { color: colors.muted, fontSize: 14.5, marginTop: 4, marginBottom: 20 },
  card: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    padding: 16, marginBottom: 13, backgroundColor: colors.surfaceSoft, gap: 7,
  },
  cardHead: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", gap: 10,
  },
  orderNumber: { color: colors.cream, fontSize: 16.5, fontWeight: "800", flex: 1 },
  statusPill: {
    backgroundColor: "rgba(201,164,92,0.18)", borderRadius: 999,
    paddingHorizontal: 11, paddingVertical: 5,
    borderWidth: 1, borderColor: colors.line,
  },
  statusText: { color: colors.goldBright, fontSize: 12, fontWeight: "800" },
  meta: { color: colors.muted, fontSize: 13 },
  items: { color: colors.cream, fontSize: 13.5, lineHeight: 19 },
  cardFoot: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginTop: 4,
  },
  total: { color: colors.goldBright, fontSize: 17, fontWeight: "900" },
  trackRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  trackText: { color: colors.goldBright, fontWeight: "800", fontSize: 14 },
});
