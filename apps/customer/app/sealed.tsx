import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { EmptyState, GhostButton, PrimaryButton } from "../src/components/ui";
import { money } from "../src/lib/logic";
import { STATUS_LABEL } from "../src/lib/status";
import { useStore } from "../src/lib/store";
import { colors, radius } from "../src/lib/theme";

export default function SealedScreen() {
  const router = useRouter();
  const { lastOrder, restaurant } = useStore();

  if (!lastOrder) {
    return (
      <View style={[styles.screen, styles.content]}>
        <EmptyState icon="cube-outline" title="No sealed order yet" />
        <PrimaryButton title="Open the menu" onPress={() => router.push("/(tabs)")} />
      </View>
    );
  }

  const payment = lastOrder.payments?.[lastOrder.payments.length - 1];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.box}>
        <Ionicons name="flame" size={54} color={colors.gold} />
        <Text style={styles.boxBrand}>{restaurant?.name || "Shahi Handi"}</Text>
        <Text style={styles.boxSub}>SEALED WITH CARE</Text>
        <View style={styles.seal}>
          <Ionicons name="checkmark" size={26} color="#fff" />
        </View>
      </View>

      <Text style={styles.title}>Sealed.</Text>
      <Text style={styles.subtitle}>
        Order {lastOrder.order_number} is{" "}
        {(STATUS_LABEL[lastOrder.status] || lastOrder.status).toLowerCase()}.
        {lastOrder.type === "delivery"
          ? " We will bring it to you."
          : " We will have it ready for pickup."}
      </Text>

      <View style={styles.receipt}>
        {(lastOrder.items || []).map((item) => (
          <View key={item.id} style={styles.lineRow}>
            <Text style={styles.lineName}>
              {item.quantity} × {item.name_snapshot}
            </Text>
            <Text style={styles.lineTotal}>{money(item.line_total)}</Text>
          </View>
        ))}
        <View style={styles.totalBlock}>
          <View style={styles.lineRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>{money(lastOrder.subtotal)}</Text>
          </View>
          {Number(lastOrder.discount) > 0 && (
            <View style={styles.lineRow}>
              <Text style={styles.totalLabel}>Discount</Text>
              <Text style={[styles.totalValue, styles.discount]}>
                −{money(lastOrder.discount)}
              </Text>
            </View>
          )}
          <View style={styles.lineRow}>
            <Text style={styles.totalLabel}>Delivery</Text>
            <Text style={styles.totalValue}>{money(lastOrder.delivery_fee)}</Text>
          </View>
          <View style={[styles.lineRow, styles.grandRow]}>
            <Text style={styles.grandLabel}>Total</Text>
            <Text style={styles.grandValue}>{money(lastOrder.total)}</Text>
          </View>
          <Text style={styles.paymentLine}>
            {lastOrder.payment_status === "paid" && payment
              ? `Paid by ${payment.brand || "card"} •••• ${payment.last4 || ""}`
              : lastOrder.payment_method === "cash"
                ? "Cash on delivery / pickup"
                : "Payment pending"}
          </Text>
        </View>
        <View style={styles.stamp}>
          <Text style={styles.stampText}>ON ITS WAY</Text>
        </View>
      </View>

      <View style={styles.buttons}>
        <PrimaryButton
          title="Track my order"
          icon="location-outline"
          onPress={() => router.push(`/order/${lastOrder.id}`)}
        />
        <GhostButton
          title="Start a new order"
          icon="book-outline"
          onPress={() => router.push("/(tabs)")}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48 },
  box: {
    backgroundColor: "#101418", borderRadius: radius.lg,
    borderWidth: 1.5, borderColor: colors.gold,
    alignItems: "center", paddingVertical: 34, marginBottom: 24,
  },
  boxBrand: { color: colors.goldBright, fontSize: 26, fontWeight: "900", marginTop: 10 },
  boxSub: { color: colors.muted, fontSize: 11.5, letterSpacing: 3, marginTop: 5 },
  seal: {
    position: "absolute", bottom: -22, width: 52, height: 52, borderRadius: 26,
    backgroundColor: "#8c2f22", alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#c0563f",
  },
  title: { color: colors.cream, fontSize: 32, fontWeight: "900", marginTop: 14 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 6, marginBottom: 20 },
  receipt: {
    backgroundColor: colors.paper, borderRadius: radius.lg,
    padding: 18, marginBottom: 22, gap: 8, overflow: "hidden",
  },
  lineRow: { flexDirection: "row", justifyContent: "space-between", gap: 14 },
  lineName: { color: colors.ink, fontSize: 14.5, flex: 1 },
  lineTotal: { color: colors.ink, fontSize: 14.5, fontWeight: "700" },
  totalBlock: {
    borderTopWidth: 1, borderTopColor: "rgba(34,48,42,0.18)",
    paddingTop: 10, marginTop: 6, gap: 7,
  },
  totalLabel: { color: "#5b6a61", fontSize: 14.5 },
  totalValue: { color: colors.ink, fontSize: 14.5, fontWeight: "700" },
  discount: { color: "#1e7a46" },
  grandRow: { marginTop: 4 },
  grandLabel: { color: colors.ink, fontSize: 16.5, fontWeight: "900" },
  grandValue: { color: colors.ink, fontSize: 17.5, fontWeight: "900" },
  paymentLine: { color: "#7a5b17", fontSize: 13.5, fontWeight: "700", marginTop: 4 },
  stamp: {
    alignSelf: "flex-start", marginTop: 14,
    borderWidth: 2.5, borderColor: "#b3402a", borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 6,
    transform: [{ rotate: "-6deg" }],
  },
  stampText: { color: "#b3402a", fontWeight: "900", letterSpacing: 2, fontSize: 15 },
  buttons: { gap: 12 },
});
