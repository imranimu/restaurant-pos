import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, View,
} from "react-native";
import { EmptyState, Field, PrimaryButton } from "../src/components/ui";
import { api, firstError } from "../src/lib/api";
import {
  estimateDeliveryFee, estimateDiscount, money,
} from "../src/lib/logic";
import { useStore } from "../src/lib/store";
import { colors, radius } from "../src/lib/theme";
import type { Address } from "../src/lib/types";

export default function CheckoutScreen() {
  const router = useRouter();
  const {
    user, cart, restaurant, subtotal, appliedOffer, offerCode,
    clearCart, setLastOrder,
  } = useStore();

  const [type, setType] = useState<"delivery" | "pickup">("delivery");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash">("card");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [notes, setNotes] = useState("");
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [saveAddress, setSaveAddress] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      api.addresses()
        .then((list) => {
          setAddresses(list);
          const preferred = list.find((a) => a.is_default) || list[0];
          if (preferred) {
            setAddress((prev) =>
              prev || [preferred.line1, preferred.line2, preferred.city]
                .filter(Boolean).join(", ")
            );
            setPostcode((prev) => prev || preferred.postcode);
          }
        })
        .catch(() => {});
    }, [user])
  );

  const discount = estimateDiscount(appliedOffer, subtotal);
  const deliveryFee = useMemo(
    () =>
      type === "delivery"
        ? estimateDeliveryFee(
            restaurant?.delivery_zones || [],
            postcode,
            restaurant?.settings?.default_delivery_fee || 0
          )
        : 0,
    [type, restaurant, postcode]
  );
  const estimateTotal = Math.max(0, subtotal - discount) + deliveryFee;
  const minOrder = Number(restaurant?.settings?.min_order) || 0;

  const placeOrder = async () => {
    if (!restaurant) return;
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Please enter your name.";
    if (phone.replace(/\D/g, "").length < 7) next.phone = "Enter a valid phone number.";
    if (type === "delivery" && !address.trim()) next.address = "Delivery address is required.";
    if (type === "delivery" && !postcode.trim()) next.postcode = "Postcode is required.";
    setErrors(next);
    if (Object.keys(next).length) return;
    if (subtotal < minOrder) {
      Alert.alert(
        "Minimum order",
        `This restaurant's minimum order is ${money(minOrder)}.`
      );
      return;
    }

    setBusy(true);
    try {
      if (saveAddress && type === "delivery") {
        await api.createAddress({
          label: "Home",
          line1: address.trim(),
          postcode: postcode.trim().toUpperCase(),
          is_default: addresses.length === 0,
        }).catch(() => {});
      }
      const order = await api.createOrder({
        restaurant_id: restaurant.id,
        type,
        payment_method: paymentMethod,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        customer_email: user?.email,
        address: type === "delivery" ? address.trim() : undefined,
        postcode: type === "delivery" ? postcode.trim().toUpperCase() : undefined,
        notes: notes.trim() || undefined,
        offer_code: appliedOffer ? offerCode.trim().toUpperCase() : undefined,
        items: cart.map((line) => ({
          menu_item_id: line.menu_item_id || undefined,
          set_meal_id: line.set_meal_id || undefined,
          quantity: line.quantity,
          option_ids: line.option_ids.length ? line.option_ids : undefined,
          choice_ids: line.choice_ids.length ? line.choice_ids : undefined,
          note: line.note || undefined,
        })),
      });
      setLastOrder(order);
      clearCart();
      if (paymentMethod === "card") router.replace("/payment");
      else router.replace("/sealed");
    } catch (err) {
      Alert.alert("Could not place order", firstError(err));
    } finally {
      setBusy(false);
    }
  };

  if (cart.length === 0) {
    return (
      <View style={[styles.screen, styles.content]}>
        <EmptyState
          icon="restaurant-outline"
          title="Your table is empty"
          text="Add something delicious first."
        />
        <PrimaryButton title="Open the menu" onPress={() => router.push("/(tabs)")} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.screen, styles.content]}>
        <EmptyState
          icon="person-outline"
          title="Sign in to order"
          text="Your table is saved — sign in and come straight back to checkout."
        />
        <PrimaryButton
          title="Sign in or register"
          icon="log-in-outline"
          onPress={() => router.push("/auth?redirect=checkout")}
        />
      </View>
    );
  }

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
        <View style={styles.receipt}>
          {cart.map((line) => (
            <View key={line.key} style={styles.lineRow}>
              <Text style={styles.lineName}>
                {line.quantity} × {line.name}
              </Text>
              <Text style={styles.lineTotal}>
                {money(line.unit_price * line.quantity)}
              </Text>
            </View>
          ))}
          <View style={styles.totalBlock}>
            <View style={styles.lineRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{money(subtotal)}</Text>
            </View>
            {discount > 0 && (
              <View style={styles.lineRow}>
                <Text style={styles.totalLabel}>Discount</Text>
                <Text style={[styles.totalValue, styles.discount]}>
                  −{money(discount)}
                </Text>
              </View>
            )}
            <View style={styles.lineRow}>
              <Text style={styles.totalLabel}>
                {type === "delivery" ? "Delivery (estimate)" : "Pickup"}
              </Text>
              <Text style={styles.totalValue}>{money(deliveryFee)}</Text>
            </View>
            <View style={[styles.lineRow, styles.grandRow]}>
              <Text style={styles.grandLabel}>Estimated total</Text>
              <Text style={styles.grandValue}>{money(estimateTotal)}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>How would you like it?</Text>
        <View style={styles.toggle}>
          {(
            [
              { value: "delivery", label: "Bring it to me", icon: "bicycle-outline" },
              { value: "pickup", label: "I'll pick it up", icon: "bag-handle-outline" },
            ] as const
          ).map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setType(option.value)}
              style={[styles.toggleBtn, type === option.value && styles.toggleActive]}
            >
              <Ionicons
                name={option.icon}
                size={19}
                color={type === option.value ? colors.bgDeep : colors.muted}
              />
              <Text
                style={[
                  styles.toggleText,
                  type === option.value && styles.toggleTextActive,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Field label="Your name" value={name} onChangeText={setName} autoCapitalize="words" error={errors.name} />
        <Field
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="07…"
          error={errors.phone}
        />

        {type === "delivery" && (
          <>
            {addresses.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.addressRow}
              >
                {addresses.map((saved) => (
                  <Pressable
                    key={saved.id}
                    style={styles.addressChip}
                    onPress={() => {
                      setAddress(
                        [saved.line1, saved.line2, saved.city].filter(Boolean).join(", ")
                      );
                      setPostcode(saved.postcode);
                    }}
                  >
                    <Ionicons name="location-outline" size={16} color={colors.goldBright} />
                    <Text style={styles.addressChipText}>
                      {saved.label} · {saved.postcode}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <Field
              label="Delivery address"
              value={address}
              onChangeText={setAddress}
              placeholder="House, street, area"
              autoCapitalize="words"
              error={errors.address}
            />
            <Field
              label="Postcode"
              value={postcode}
              onChangeText={setPostcode}
              placeholder="E1 1AA"
              autoCapitalize="characters"
              error={errors.postcode}
            />
            <Pressable
              style={styles.checkRow}
              onPress={() => setSaveAddress((v) => !v)}
            >
              <Ionicons
                name={saveAddress ? "checkbox" : "square-outline"}
                size={22}
                color={colors.goldBright}
              />
              <Text style={styles.checkText}>Save this address for next time</Text>
            </Pressable>
          </>
        )}

        <Field
          label="Order notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Anything the kitchen should know?"
          multiline
        />

        <Text style={styles.sectionTitle}>Payment</Text>
        <View style={styles.toggle}>
          {(
            [
              { value: "card", label: "Card", icon: "card-outline" },
              { value: "cash", label: "Cash", icon: "cash-outline" },
            ] as const
          ).map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setPaymentMethod(option.value)}
              style={[
                styles.toggleBtn,
                paymentMethod === option.value && styles.toggleActive,
              ]}
            >
              <Ionicons
                name={option.icon}
                size={19}
                color={paymentMethod === option.value ? colors.bgDeep : colors.muted}
              />
              <Text
                style={[
                  styles.toggleText,
                  paymentMethod === option.value && styles.toggleTextActive,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <PrimaryButton
          title={
            paymentMethod === "card"
              ? `Continue to payment · ${money(estimateTotal)}`
              : `Send my order · ${money(estimateTotal)}`
          }
          icon="arrow-forward"
          loading={busy}
          onPress={placeOrder}
        />
        <Text style={styles.note}>
          The restaurant server confirms the final total when your order is placed.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48 },
  receipt: {
    backgroundColor: colors.paper, borderRadius: radius.lg,
    padding: 16, marginBottom: 22, gap: 8,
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
  sectionTitle: {
    color: colors.cream, fontSize: 17, fontWeight: "800", marginBottom: 12,
  },
  toggle: {
    flexDirection: "row", borderWidth: 1, borderColor: colors.line,
    borderRadius: 999, padding: 4, marginBottom: 20,
    backgroundColor: colors.surfaceSoft, gap: 4,
  },
  toggleBtn: {
    flex: 1, borderRadius: 999, paddingVertical: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
  },
  toggleActive: { backgroundColor: colors.gold },
  toggleText: { color: colors.muted, fontWeight: "800", fontSize: 14.5 },
  toggleTextActive: { color: colors.bgDeep },
  addressRow: { gap: 9, paddingBottom: 14 },
  addressChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderColor: colors.line, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 9,
    backgroundColor: colors.surfaceSoft,
  },
  addressChipText: { color: colors.cream, fontWeight: "700", fontSize: 13.5 },
  checkRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 6, marginBottom: 16,
  },
  checkText: { color: colors.cream, fontSize: 14.5 },
  note: { color: colors.faint, fontSize: 12.5, textAlign: "center", marginTop: 14 },
});
