import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, View,
} from "react-native";
import { PaymentCard } from "../src/components/PaymentCard";
import { EmptyState, Field, PrimaryButton } from "../src/components/ui";
import { api, firstError } from "../src/lib/api";
import {
  cardBrand, expiryValid, formatCardNumber, formatExpiry, luhnValid, money,
} from "../src/lib/logic";
import { useStore } from "../src/lib/store";
import { colors, radius } from "../src/lib/theme";

export default function PaymentScreen() {
  const router = useRouter();
  const { lastOrder, setLastOrder } = useStore();
  const [number, setNumber] = useState("");
  const [holder, setHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [cvcFocused, setCvcFocused] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const remaskTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Secure view: revealing the number auto re-masks after 5 seconds.
  useEffect(() => {
    if (remaskTimer.current) clearTimeout(remaskTimer.current);
    if (revealed) {
      remaskTimer.current = setTimeout(() => setRevealed(false), 5000);
    }
    return () => {
      if (remaskTimer.current) clearTimeout(remaskTimer.current);
    };
  }, [revealed]);

  if (!lastOrder) {
    return (
      <View style={[styles.screen, styles.content]}>
        <EmptyState
          icon="card-outline"
          title="No order awaiting payment"
          text="Place an order first, then pay here."
        />
        <PrimaryButton title="Open the menu" onPress={() => router.push("/(tabs)")} />
      </View>
    );
  }

  const digits = number.replace(/\D/g, "");
  const brand = cardBrand(digits);

  const pay = async () => {
    const next: Record<string, string> = {};
    if (!luhnValid(digits)) next.number = "Enter a valid card number.";
    if (!holder.trim()) next.holder = "Enter the name on the card.";
    if (!expiryValid(expiry)) next.expiry = "Enter a future expiry (MM/YY).";
    if (!/^\d{3,4}$/.test(cvc)) next.cvc = "Enter the 3–4 digit CVC.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      // Only brand + last 4 ever leave the phone.
      const order = await api.payDemo(
        lastOrder.id,
        brand || "Card",
        digits.slice(-4)
      );
      setLastOrder(order);
      setNumber("");
      setCvc("");
      router.replace("/sealed");
    } catch (err) {
      Alert.alert("Payment could not be confirmed", firstError(err));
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
        <View style={styles.secureBanner}>
          <Ionicons name="lock-closed" size={18} color={colors.success} />
          <Text style={styles.secureText}>
            Secure checkout — card details are encrypted in transit and never
            stored. Demo payment: no real money is taken.
          </Text>
        </View>

        <Text style={styles.orderLine}>
          Order {lastOrder.order_number} · {money(lastOrder.total)}
        </Text>

        <PaymentCard
          number={digits}
          holder={holder}
          expiry={expiry}
          cvc={cvc}
          revealed={revealed}
          onToggleReveal={() => setRevealed((v) => !v)}
          showBack={cvcFocused}
        />

        <Field
          label="Card number"
          value={formatCardNumber(digits)}
          onChangeText={(v) => setNumber(v.replace(/\D/g, "").slice(0, 19))}
          placeholder="4242 4242 4242 4242"
          keyboardType="number-pad"
          autoComplete="cc-number"
          error={errors.number}
        />
        <Field
          label="Name on card"
          value={holder}
          onChangeText={setHolder}
          placeholder="YOUR NAME"
          autoCapitalize="characters"
          autoComplete="cc-name"
          error={errors.holder}
        />
        <View style={styles.row}>
          <View style={styles.rowField}>
            <Field
              label="Expiry"
              value={expiry}
              onChangeText={(v) => setExpiry(formatExpiry(v))}
              placeholder="MM/YY"
              keyboardType="number-pad"
              autoComplete="cc-exp"
              error={errors.expiry}
            />
          </View>
          <View style={styles.rowField}>
            <Field
              label="CVC"
              value={cvc}
              onChangeText={(v) => setCvc(v.replace(/\D/g, "").slice(0, 4))}
              placeholder="•••"
              keyboardType="number-pad"
              secureTextEntry
              autoComplete="cc-csc"
              error={errors.cvc}
              onFocus={() => {
                setCvcFocused(true);
                setRevealed(false);
              }}
              onBlur={() => setCvcFocused(false)}
            />
          </View>
        </View>

        <PrimaryButton
          title={`Pay ${money(lastOrder.total)}`}
          icon="lock-closed-outline"
          loading={busy}
          onPress={pay}
        />
        <Text style={styles.note}>
          Test card 4242 4242 4242 4242 with any future expiry and CVC.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48 },
  secureBanner: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    borderWidth: 1, borderColor: "rgba(143,214,168,0.45)",
    backgroundColor: "rgba(143,214,168,0.09)",
    borderRadius: radius.md, padding: 14, marginBottom: 18,
  },
  secureText: { color: colors.cream, fontSize: 13.5, lineHeight: 19, flex: 1 },
  orderLine: {
    color: colors.muted, fontSize: 14.5, fontWeight: "700", marginBottom: 14,
  },
  row: { flexDirection: "row", gap: 14 },
  rowField: { flex: 1 },
  note: { color: colors.faint, fontSize: 12.5, textAlign: "center", marginTop: 14 },
});
