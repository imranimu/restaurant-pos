import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, Animated, Pressable, RefreshControl, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DishOptionsSheet, SetMealSheet } from "../../src/components/sheets";
import { DishImage, EmptyState, OfflineState } from "../../src/components/ui";
import { money } from "../../src/lib/logic";
import { useStore } from "../../src/lib/store";
import { colors, radius } from "../../src/lib/theme";
import type { CartLine, MenuItem, SetMeal } from "../../src/lib/types";

type Filter = "all" | "veg" | "spicy";

export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    ready, restaurant, chapters, setMeals, offers, loading, loadError,
    reload, addLine, replaceLine, count, subtotal, setOfferCode,
  } = useStore();

  const [chapterKey, setChapterKey] = useState<string>("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [dish, setDish] = useState<MenuItem | null>(null);
  const [meal, setMeal] = useState<SetMeal | null>(null);
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fade.setValue(0.25);
    Animated.timing(fade, {
      toValue: 1, duration: 320, useNativeDriver: true,
    }).start();
  }, [chapterKey, filter, search, fade]);

  const chapterTabs = useMemo(
    () => [
      { key: "all", label: "All" },
      ...chapters.map((c) => ({ key: `chapter-${c.id}`, label: c.name })),
      { key: "set-meals", label: "Set Meals" },
      { key: "offers", label: "Offers" },
    ],
    [chapters]
  );

  const visibleItems = useMemo(() => {
    let items: MenuItem[] = [];
    if (chapterKey === "all") {
      items = chapters.flatMap((c) => c.items);
    } else if (chapterKey.startsWith("chapter-")) {
      const id = Number(chapterKey.replace("chapter-", ""));
      items = chapters.find((c) => c.id === id)?.items || [];
    }
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (!item.is_available) return false;
      if (filter === "veg" && !item.is_veg) return false;
      if (filter === "spicy" && !item.is_spicy) return false;
      if (q && !`${item.name} ${item.description || ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [chapters, chapterKey, filter, search]);

  const confirmLine = (line: CartLine, replacingKey: string | null) => {
    if (replacingKey) replaceLine(replacingKey, line);
    else addLine(line);
    setDish(null);
    setMeal(null);
  };

  if (!ready || (loading && !restaurant)) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator size="large" color={colors.gold} />
        <Text style={styles.loadingText}>Opening the menu book…</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 14, paddingBottom: count > 0 ? 110 : 32 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={reload}
            tintColor={colors.gold}
          />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.brand}>{restaurant?.name || "Shahi Handi"}</Text>
            <Text style={styles.tagline}>
              {restaurant?.tagline || "The menu book, in your pocket"}
            </Text>
          </View>
          <View style={styles.openPill}>
            <View
              style={[
                styles.dot,
                { backgroundColor: restaurant?.settings?.is_open ? colors.success : colors.danger },
              ]}
            />
            <Text style={styles.openText}>
              {restaurant?.settings?.is_open ? "Open now" : "Closed"}
            </Text>
          </View>
        </View>

        {loadError && !restaurant ? (
          <OfflineState message={loadError} onRetry={reload} />
        ) : (
          <>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={19} color={colors.faint} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search biryani, raita, gulab jamun…"
                placeholderTextColor={colors.faint}
                style={styles.searchInput}
                returnKeyType="search"
              />
              {!!search && (
                <Pressable onPress={() => setSearch("")} accessibilityLabel="Clear search">
                  <Ionicons name="close-circle" size={19} color={colors.faint} />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {chapterTabs.map((tab) => (
                <Pressable
                  key={tab.key}
                  onPress={() => setChapterKey(tab.key)}
                  style={[styles.chip, chapterKey === tab.key && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      chapterKey === tab.key && styles.chipTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.filterRow}>
              {(["all", "veg", "spicy"] as Filter[]).map((f) => (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.filterChip, filter === f && styles.filterActive]}
                >
                  <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                    {f === "all" ? "All" : f === "veg" ? "🌿 Veg" : "🌶 Spicy"}
                  </Text>
                </Pressable>
              ))}
              <Text style={styles.showing}>
                {chapterKey === "set-meals"
                  ? `${setMeals.length} set meals`
                  : chapterKey === "offers"
                    ? `${offers.length} offers`
                    : `${visibleItems.length} dishes`}
              </Text>
            </View>

            <Animated.View style={{ opacity: fade }}>
              {chapterKey === "offers" ? (
                offers.length === 0 ? (
                  <EmptyState icon="pricetag-outline" title="No offers right now" />
                ) : (
                  offers.map((offer) => (
                    <View key={offer.id} style={styles.offerCard}>
                      <Ionicons name="pricetag" size={26} color={colors.gold} />
                      <View style={styles.offerText}>
                        <Text style={styles.offerTitle}>{offer.title}</Text>
                        {!!offer.description && (
                          <Text style={styles.offerDesc}>{offer.description}</Text>
                        )}
                        <Text style={styles.offerCode}>Code: {offer.code}</Text>
                      </View>
                      <Pressable
                        style={styles.applyBtn}
                        onPress={() => {
                          setOfferCode(offer.code);
                          router.push("/(tabs)/cart");
                        }}
                      >
                        <Text style={styles.applyText}>Apply</Text>
                      </Pressable>
                    </View>
                  ))
                )
              ) : chapterKey === "set-meals" ? (
                setMeals.length === 0 ? (
                  <EmptyState icon="restaurant-outline" title="No set meals available" />
                ) : (
                  setMeals.map((m) => (
                    <Pressable key={m.id} style={styles.card} onPress={() => setMeal(m)}>
                      <DishImage slug="mutton-dum-biryani" imageUrl={m.image_url} size={82} />
                      <View style={styles.cardText}>
                        <Text style={styles.cardName}>{m.name}</Text>
                        {!!m.description && (
                          <Text style={styles.cardDesc} numberOfLines={2}>{m.description}</Text>
                        )}
                        <Text style={styles.cardPrice}>
                          {money(m.price)}
                          {m.compare_at_price != null &&
                          Number(m.compare_at_price) > Number(m.price) ? (
                            <Text style={styles.compareAt}>
                              {"  "}{money(m.compare_at_price)}
                            </Text>
                          ) : null}
                        </Text>
                      </View>
                      <View style={styles.addBtn}>
                        <Ionicons name="add" size={20} color={colors.bgDeep} />
                      </View>
                    </Pressable>
                  ))
                )
              ) : visibleItems.length === 0 ? (
                <EmptyState
                  icon="search-outline"
                  title="No dishes found"
                  text="Try another chapter or clear the search."
                />
              ) : (
                visibleItems.map((item) => (
                  <Pressable key={item.id} style={styles.card} onPress={() => setDish(item)}>
                    <DishImage slug={item.slug} imageUrl={item.image_url} size={82} />
                    <View style={styles.cardText}>
                      <Text style={styles.cardName}>{item.name}</Text>
                      {!!item.description && (
                        <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                      )}
                      <View style={styles.badgeRow}>
                        {item.is_veg && <Text style={styles.badge}>🌿 Veg</Text>}
                        {item.is_spicy && <Text style={styles.badge}>🌶 Spicy</Text>}
                      </View>
                      <Text style={styles.cardPrice}>{money(item.price)}</Text>
                    </View>
                    <View style={styles.addBtn}>
                      <Ionicons name="add" size={20} color={colors.bgDeep} />
                    </View>
                  </Pressable>
                ))
              )}
            </Animated.View>
          </>
        )}
      </ScrollView>

      {count > 0 && (
        <Pressable
          style={[styles.trayBar, { bottom: 14 }]}
          onPress={() => router.push("/(tabs)/cart")}
        >
          <Text style={styles.trayText}>
            {count} {count === 1 ? "dish" : "dishes"} on your table
          </Text>
          <Text style={styles.trayTotal}>{money(subtotal)}</Text>
          <Ionicons name="arrow-forward" size={19} color={colors.bgDeep} />
        </Pressable>
      )}

      <DishOptionsSheet
        item={dish}
        onClose={() => setDish(null)}
        onConfirm={confirmLine}
      />
      <SetMealSheet
        meal={meal}
        onClose={() => setMeal(null)}
        onConfirm={confirmLine}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: "center", justifyContent: "center", gap: 14 },
  loadingText: { color: colors.muted, fontSize: 15 },
  content: { paddingHorizontal: 18 },
  header: {
    flexDirection: "row", alignItems: "flex-start",
    justifyContent: "space-between", gap: 12, marginBottom: 16,
  },
  headerText: { flex: 1 },
  brand: { color: colors.cream, fontSize: 30, fontWeight: "900", letterSpacing: 0.3 },
  tagline: { color: colors.gold, fontSize: 14, marginTop: 3, fontStyle: "italic" },
  openPill: {
    flexDirection: "row", alignItems: "center", gap: 7,
    borderWidth: 1, borderColor: colors.line, borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 7, marginTop: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  openText: { color: colors.cream, fontSize: 12.5, fontWeight: "700" },
  searchBox: {
    flexDirection: "row", alignItems: "center", gap: 9,
    backgroundColor: colors.surfaceSoft, borderWidth: 1,
    borderColor: colors.line, borderRadius: radius.md,
    paddingHorizontal: 14, marginBottom: 14,
  },
  searchInput: { flex: 1, color: colors.cream, fontSize: 16, paddingVertical: 13 },
  chipRow: { gap: 9, paddingRight: 8, paddingBottom: 4 },
  chip: {
    borderWidth: 1, borderColor: colors.line, borderRadius: 999,
    paddingHorizontal: 16, paddingVertical: 9,
    backgroundColor: colors.surfaceSoft,
  },
  chipActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.cream, fontWeight: "700", fontSize: 14 },
  chipTextActive: { color: colors.bgDeep },
  filterRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginTop: 12, marginBottom: 16,
  },
  filterChip: {
    borderWidth: 1, borderColor: colors.line, borderRadius: 999,
    paddingHorizontal: 13, paddingVertical: 7,
  },
  filterActive: { backgroundColor: "rgba(201,164,92,0.2)", borderColor: colors.gold },
  filterText: { color: colors.muted, fontWeight: "700", fontSize: 13 },
  filterTextActive: { color: colors.goldBright },
  showing: { color: colors.faint, fontSize: 13, marginLeft: "auto" },
  card: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: colors.paper, borderRadius: radius.lg,
    padding: 14, marginBottom: 13,
  },
  cardText: { flex: 1, gap: 4 },
  cardName: { color: colors.ink, fontSize: 17, fontWeight: "800" },
  cardDesc: { color: "#5b6a61", fontSize: 13.5, lineHeight: 18 },
  badgeRow: { flexDirection: "row", gap: 10 },
  badge: { fontSize: 12, color: "#7a5b17", fontWeight: "700" },
  cardPrice: { color: "#8a6420", fontSize: 16.5, fontWeight: "900" },
  compareAt: {
    color: "#9a8a68", fontSize: 13.5, fontWeight: "600",
    textDecorationLine: "line-through",
  },
  addBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: colors.gold, alignItems: "center", justifyContent: "center",
  },
  offerCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    padding: 16, marginBottom: 13, backgroundColor: colors.surfaceSoft,
  },
  offerText: { flex: 1, gap: 3 },
  offerTitle: { color: colors.cream, fontSize: 16.5, fontWeight: "800" },
  offerDesc: { color: colors.muted, fontSize: 13.5, lineHeight: 18 },
  offerCode: { color: colors.goldBright, fontWeight: "800", fontSize: 13.5 },
  applyBtn: {
    backgroundColor: colors.gold, borderRadius: 999,
    paddingHorizontal: 16, paddingVertical: 9,
  },
  applyText: { color: colors.bgDeep, fontWeight: "800" },
  trayBar: {
    position: "absolute", left: 18, right: 18,
    backgroundColor: colors.gold, borderRadius: radius.lg,
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 18, paddingVertical: 16,
    shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  trayText: { color: colors.bgDeep, fontWeight: "800", fontSize: 15, flex: 1 },
  trayTotal: { color: colors.bgDeep, fontWeight: "900", fontSize: 16 },
});
