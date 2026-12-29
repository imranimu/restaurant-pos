import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DishOptionsSheet, SetMealSheet } from "../../src/components/sheets";
import { DishImage, EmptyState, PrimaryButton, QtyStepper } from "../../src/components/ui";
import {
  cartKey, estimateDiscount, itemUnitPrice, money,
} from "../../src/lib/logic";
import { useStore } from "../../src/lib/store";
import { colors, radius } from "../../src/lib/theme";
import type { CartLine, MenuItem, SetMeal } from "../../src/lib/types";

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    cart, chapters, setMeals, restaurant, subtotal, count,
    setQuantity, removeLine, addLine, replaceLine,
    offerCode, setOfferCode, appliedOffer,
  } = useStore();

  const [editItem, setEditItem] = useState<MenuItem | null>(null);
  const [editMeal, setEditMeal] = useState<SetMeal | null>(null);
  const [editLine, setEditLine] = useState<CartLine | null>(null);
  const [offerMsg, setOfferMsg] = useState<string | null>(null);

  const allItems = useMemo(() => chapters.flatMap((c) => c.items), [chapters]);

  const pairings = useMemo(() => {
    const inCart = new Set(cart.map((l) => l.menu_item_id).filter(Boolean));
    const sideChapters = chapters.filter((c) =>
      /with|sweet|cold|side|dessert/i.test(c.name)
    );
    return sideChapters
      .flatMap((c) => c.items)
      .filter((item) => item.is_available && !inCart.has(item.id))
      .slice(0, 6);
  }, [chapters, cart]);

  const discount = estimateDiscount(appliedOffer, subtotal);
  const deliveryFee = Number(restaurant?.settings?.default_delivery_fee) || 0;
  const estimateTotal = Math.max(0, subtotal - discount) + (cart.length ? deliveryFee : 0);

  const quickAdd = (item: MenuItem) => {
    const defaults: number[] = [];
    for (const group of item.option_groups || []) {
      for (const option of group.options) {
        if (option.is_default && option.is_available) defaults.push(option.id);
      }
    }
    // If required groups have no defaults, open the sheet instead.
    const missingRequired = (item.option_groups || []).some(
      (g) =>
        g.min_select > 0 &&
        g.options.filter((o) => defaults.includes(o.id)).length < g.min_select
    );
    if (missingRequired) {
      setEditLine(null);
      setEditItem(item);
      return;
    }
    const labels = (item.option_groups || []).flatMap((group) =>
      group.options
        .filter((o) => defaults.includes(o.id))
        .map((o) => ({
          group: group.name,
          name: o.name,
          price_delta: Number(o.price_delta) || 0,
        }))
    );
    addLine({
      key: cartKey("item", item.id, defaults, [], ""),
      kind: "item",
      menu_item_id: item.id,
      set_meal_id: null,
      name: item.name,
      slug: item.slug,
      image_url: item.image_url,
      unit_price: itemUnitPrice(item, defaults),
      quantity: 1,
      option_ids: defaults,
      choice_ids: [],
      option_labels: labels,
      note: "",
    });
  };

  const startEdit = (line: CartLine) => {
    setEditLine(line);
    if (line.kind === "item") {
      const item = allItems.find((i) => i.id === line.menu_item_id);
      if (item) setEditItem(item);
    } else {
      const meal = setMeals.find((m) => m.id === line.set_meal_id);
      if (meal) setEditMeal(meal);
    }
  };

  const confirmLine = (line: CartLine, replacingKey: string | null) => {
    if (replacingKey) replaceLine(replacingKey, line);
    else addLine(line);
    setEditItem(null);
    setEditMeal(null);
    setEditLine(null);
  };

  // Thali bowl positions around a brass plate.
  const bowls = cart.slice(0, 8);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 14, paddingBottom: 36 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Your table</Text>
        <Text style={styles.subtitle}>
          {count === 0
            ? "Your table is empty — open the menu book and choose."
            : `${count} ${count === 1 ? "dish" : "dishes"} set on the table`}
        </Text>

        {cart.length === 0 ? (
          <>
            <EmptyState
              icon="restaurant-outline"
              title="Nothing on the table yet"
              text="Add a biryani from the menu and it will appear here."
            />
            <PrimaryButton
              title="Open the menu"
              icon="book-outline"
              onPress={() => router.push("/(tabs)")}
            />
          </>
        ) : (
          <>
            <View style={styles.thali}>
              <View style={styles.thaliInner}>
                <Ionicons name="flame-outline" size={30} color={colors.gold} />
              </View>
              {bowls.map((line, i) => {
                const angle = (i / Math.max(bowls.length, 1)) * Math.PI * 2 - Math.PI / 2;
                const radiusPx = 104;
                const x = 140 + Math.cos(angle) * radiusPx - 34;
                const y = 140 + Math.sin(angle) * radiusPx - 34;
                return (
                  <View key={line.key} style={[styles.bowl, { left: x, top: y }]}>
                    <DishImage slug={line.slug} imageUrl={line.image_url} size={68} />
                    {line.quantity > 1 && (
                      <View style={styles.bowlBadge}>
                        <Text style={styles.bowlBadgeText}>{line.quantity}</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            {pairings.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Complete the table</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.pairRow}
                >
                  {pairings.map((item) => (
                    <View key={item.id} style={styles.pairCard}>
                      <DishImage slug={item.slug} imageUrl={item.image_url} size={58} />
                      <Text style={styles.pairName} numberOfLines={2}>{item.name}</Text>
                      <Text style={styles.pairPrice}>{money(item.price)}</Text>
                      <Pressable style={styles.pairAdd} onPress={() => quickAdd(item)}>
                        <Ionicons name="add" size={16} color={colors.bgDeep} />
                        <Text style={styles.pairAddText}>Add</Text>
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              </>
            )}

            <Text style={styles.sectionTitle}>Your order</Text>
            <View style={styles.receipt}>
              {cart.map((line) => (
                <View key={line.key} style={styles.line}>
                  <DishImage slug={line.slug} imageUrl={line.image_url} size={52} />
                  <View style={styles.lineText}>
                    <Text style={styles.lineName}>{line.name}</Text>
                    {line.option_labels.length > 0 && (
                      <Text style={styles.lineOptions}>
                        {line.option_labels.map((o) => o.name).join(" · ")}
                      </Text>
                    )}
                    {!!line.note && (
                      <Text style={styles.lineNote}>“{line.note}”</Text>
                    )}
                    <View style={styles.lineActions}>
                      <Pressable onPress={() => startEdit(line)}>
                        <Text style={styles.editText}>Edit options</Text>
                      </Pressable>
                      <Pressable onPress={() => removeLine(line.key)}>
                        <Text style={styles.removeText}>Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                  <View style={styles.lineRight}>
                    <Text style={styles.lineTotal}>
                      {money(line.unit_price * line.quantity)}
                    </Text>
                    <QtyStepper
                      small
                      quantity={line.quantity}
                      onChange={(q) => setQuantity(line.key, q)}
                    />
                  </View>
                </View>
              ))}

              <View style={styles.offerRow}>
                <TextInput
                  value={offerCode}
                  onChangeText={(v) => {
                    setOfferCode(v.toUpperCase());
                    setOfferMsg(null);
                  }}
                  placeholder="Offer code (e.g. WELCOME10)"
                  placeholderTextColor="#8a7a5c"
                  autoCapitalize="characters"
                  style={styles.offerInput}
                />
                <Pressable
                  style={styles.offerBtn}
                  onPress={() =>
                    setOfferMsg(
                      appliedOffer
                        ? `${appliedOffer.title} applied.`
                        : "That code is not valid for this order."
                    )
                  }
                >
                  <Text style={styles.offerBtnText}>Apply</Text>
                </Pressable>
              </View>
              {!!offerMsg && (
                <Text style={appliedOffer ? styles.offerOk : styles.offerBad}>
                  {offerMsg}
                </Text>
              )}

              <View style={styles.totals}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Subtotal</Text>
                  <Text style={styles.totalValue}>{money(subtotal)}</Text>
                </View>
                {discount > 0 && (
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Discount</Text>
                    <Text style={[styles.totalValue, styles.discount]}>
                      −{money(discount)}
                    </Text>
                  </View>
                )}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Delivery (estimate)</Text>
                  <Text style={styles.totalValue}>{money(deliveryFee)}</Text>
                </View>
                <View style={[styles.totalRow, styles.grandRow]}>
                  <Text style={styles.grandLabel}>Estimated total</Text>
                  <Text style={styles.grandValue}>{money(estimateTotal)}</Text>
                </View>
                <Text style={styles.serverNote}>
                  Final total is confirmed by the restaurant server at checkout.
                </Text>
              </View>
            </View>

            <PrimaryButton
              title={`Order this table · ${money(estimateTotal)}`}
              icon="arrow-forward"
              onPress={() => router.push("/checkout")}
            />
          </>
        )}
      </ScrollView>

      <DishOptionsSheet
        item={editItem}
        initialLine={editLine?.kind === "item" ? editLine : null}
        onClose={() => { setEditItem(null); setEditLine(null); }}
        onConfirm={confirmLine}
      />
      <SetMealSheet
        meal={editMeal}
        initialLine={editLine?.kind === "set_meal" ? editLine : null}
        onClose={() => { setEditMeal(null); setEditLine(null); }}
        onConfirm={confirmLine}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18 },
  title: { color: colors.cream, fontSize: 28, fontWeight: "900" },
  subtitle: { color: colors.muted, fontSize: 14.5, marginTop: 4, marginBottom: 18 },
  thali: {
    alignSelf: "center", width: 280, height: 280, borderRadius: 140,
    backgroundColor: "#8a6420", borderWidth: 3, borderColor: colors.gold,
    marginBottom: 24,
    shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  thaliInner: {
    position: "absolute", left: 100, top: 100, width: 80, height: 80,
    borderRadius: 40, borderWidth: 1.5, borderColor: "rgba(255,248,231,0.55)",
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(4,26,20,0.35)",
  },
  bowl: { position: "absolute" },
  bowlBadge: {
    position: "absolute", top: -4, right: -4,
    minWidth: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.gold, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 6, borderWidth: 1.5, borderColor: colors.bgDeep,
  },
  bowlBadgeText: { color: colors.bgDeep, fontWeight: "900", fontSize: 12 },
  sectionTitle: {
    color: colors.cream, fontSize: 18, fontWeight: "800",
    marginTop: 6, marginBottom: 12,
  },
  pairRow: { gap: 12, paddingRight: 8, paddingBottom: 6, marginBottom: 16 },
  pairCard: {
    width: 128, alignItems: "center", gap: 6,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    padding: 12, backgroundColor: colors.surfaceSoft,
  },
  pairName: { color: colors.cream, fontWeight: "700", fontSize: 13.5, textAlign: "center" },
  pairPrice: { color: colors.goldBright, fontWeight: "800", fontSize: 13.5 },
  pairAdd: {
    flexDirection: "row", alignItems: "center", gap: 3,
    backgroundColor: colors.gold, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  pairAddText: { color: colors.bgDeep, fontWeight: "800", fontSize: 13 },
  receipt: {
    backgroundColor: colors.paper, borderRadius: radius.lg,
    padding: 16, marginBottom: 18,
  },
  line: {
    flexDirection: "row", gap: 12, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: "rgba(34,48,42,0.12)",
  },
  lineText: { flex: 1, gap: 3 },
  lineName: { color: colors.ink, fontWeight: "800", fontSize: 15.5 },
  lineOptions: { color: "#5b6a61", fontSize: 12.5, lineHeight: 17 },
  lineNote: { color: "#7a5b17", fontSize: 12.5, fontStyle: "italic" },
  lineActions: { flexDirection: "row", gap: 16, marginTop: 4 },
  editText: { color: "#8a6420", fontWeight: "700", fontSize: 13 },
  removeText: { color: "#b3402a", fontWeight: "700", fontSize: 13 },
  lineRight: { alignItems: "flex-end", justifyContent: "space-between", gap: 8 },
  lineTotal: { color: colors.ink, fontWeight: "900", fontSize: 15.5 },
  offerRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  offerInput: {
    flex: 1, borderWidth: 1, borderColor: "rgba(34,48,42,0.25)",
    borderRadius: radius.sm, paddingHorizontal: 13, paddingVertical: 11,
    color: colors.ink, fontSize: 15, backgroundColor: "rgba(255,255,255,0.5)",
  },
  offerBtn: {
    backgroundColor: colors.bg, borderRadius: radius.sm,
    paddingHorizontal: 18, justifyContent: "center",
  },
  offerBtnText: { color: colors.goldBright, fontWeight: "800" },
  offerOk: { color: "#1e7a46", fontSize: 13, marginTop: 8, fontWeight: "700" },
  offerBad: { color: "#b3402a", fontSize: 13, marginTop: 8, fontWeight: "700" },
  totals: { marginTop: 16, gap: 7 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  totalLabel: { color: "#5b6a61", fontSize: 14.5 },
  totalValue: { color: colors.ink, fontSize: 14.5, fontWeight: "700" },
  discount: { color: "#1e7a46" },
  grandRow: {
    borderTopWidth: 1, borderTopColor: "rgba(34,48,42,0.2)",
    paddingTop: 10, marginTop: 4,
  },
  grandLabel: { color: colors.ink, fontSize: 16.5, fontWeight: "900" },
  grandValue: { color: colors.ink, fontSize: 17.5, fontWeight: "900" },
  serverNote: { color: "#8a7a5c", fontSize: 12, marginTop: 4 },
});
