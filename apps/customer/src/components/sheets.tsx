import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  cartKey, itemUnitPrice, money, setMealUnitPrice, validateSelection,
} from "../lib/logic";
import { colors, radius } from "../lib/theme";
import type { CartLine, MenuItem, SetMeal } from "../lib/types";
import { DishImage, Field, PrimaryButton, QtyStepper, Sheet } from "./ui";

function ChoiceRow({
  name, delta, selected, onPress,
}: {
  name: string;
  delta: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <Ionicons
        name={selected ? "checkmark-circle" : "ellipse-outline"}
        size={21}
        color={selected ? colors.goldBright : colors.faint}
      />
      <Text style={[styles.choiceName, selected && styles.choiceNameSelected]}>
        {name}
      </Text>
      <Text style={styles.choiceDelta}>
        {delta === 0 ? "Included" : delta > 0 ? `+${money(delta)}` : `−${money(-delta)}`}
      </Text>
    </Pressable>
  );
}

function toggleInGroup(
  selected: number[],
  groupChildIds: number[],
  id: number,
  maxSelect: number
): number[] {
  if (selected.includes(id)) {
    // Radio groups (max 1) keep the choice; multi groups can deselect.
    return maxSelect === 1 ? selected : selected.filter((s) => s !== id);
  }
  if (maxSelect === 1) {
    return [...selected.filter((s) => !groupChildIds.includes(s)), id];
  }
  const inGroup = selected.filter((s) => groupChildIds.includes(s)).length;
  if (inGroup >= maxSelect) return selected;
  return [...selected, id];
}

export function DishOptionsSheet({
  item, initialLine, onClose, onConfirm,
}: {
  item: MenuItem | null;
  initialLine?: CartLine | null;
  onClose: () => void;
  onConfirm: (line: CartLine, replacingKey: string | null) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!item) return;
    if (initialLine) {
      setSelected(initialLine.option_ids);
      setQuantity(initialLine.quantity);
      setNote(initialLine.note);
    } else {
      const defaults: number[] = [];
      for (const group of item.option_groups || []) {
        for (const option of group.options) {
          if (option.is_default && option.is_available) defaults.push(option.id);
        }
      }
      setSelected(defaults);
      setQuantity(1);
      setNote("");
    }
  }, [item, initialLine]);

  const unit = useMemo(
    () => (item ? itemUnitPrice(item, selected) : 0),
    [item, selected]
  );
  const validation = useMemo(
    () =>
      item
        ? validateSelection(item.option_groups || [], selected, "options")
        : { ok: false, missing: [] as string[] },
    [item, selected]
  );

  if (!item) return null;

  const confirm = () => {
    const labels = (item.option_groups || []).flatMap((group) =>
      group.options
        .filter((o) => selected.includes(o.id))
        .map((o) => ({
          group: group.name,
          name: o.name,
          price_delta: Number(o.price_delta) || 0,
        }))
    );
    onConfirm(
      {
        key: cartKey("item", item.id, selected, [], note),
        kind: "item",
        menu_item_id: item.id,
        set_meal_id: null,
        name: item.name,
        slug: item.slug,
        image_url: item.image_url,
        unit_price: unit,
        quantity,
        option_ids: selected,
        choice_ids: [],
        option_labels: labels,
        note: note.trim(),
      },
      initialLine ? initialLine.key : null
    );
  };

  return (
    <Sheet
      visible={!!item}
      onClose={onClose}
      title={item.name}
      footer={
        <PrimaryButton
          title={
            validation.ok
              ? `${initialLine ? "Update" : "Add to order"} · ${money(unit * quantity)}`
              : `Choose ${validation.missing[0] || "options"}`
          }
          icon="bag-add-outline"
          disabled={!validation.ok}
          onPress={confirm}
        />
      }
    >
      <View style={styles.heroRow}>
        <DishImage slug={item.slug} imageUrl={item.image_url} size={84} />
        <View style={styles.heroText}>
          {!!item.description && (
            <Text style={styles.description}>{item.description}</Text>
          )}
          <Text style={styles.basePrice}>{money(item.price)}</Text>
        </View>
      </View>

      {(item.option_groups || []).map((group) => (
        <View key={group.id} style={styles.group}>
          <Text style={styles.groupTitle}>
            {group.name}
            {group.min_select > 0 ? (
              <Text style={styles.required}>  · required</Text>
            ) : (
              <Text style={styles.optional}>  · optional</Text>
            )}
          </Text>
          {group.options
            .filter((o) => o.is_available)
            .map((option) => (
              <ChoiceRow
                key={option.id}
                name={option.name}
                delta={Number(option.price_delta) || 0}
                selected={selected.includes(option.id)}
                onPress={() =>
                  setSelected((prev) =>
                    toggleInGroup(
                      prev,
                      group.options.map((o) => o.id),
                      option.id,
                      group.max_select
                    )
                  )
                }
              />
            ))}
        </View>
      ))}

      <Field
        label="Special instructions (optional)"
        placeholder="e.g. Less oil, extra spicy…"
        value={note}
        onChangeText={setNote}
        multiline
      />
      <View style={styles.qtyRow}>
        <Text style={styles.qtyLabel}>Quantity</Text>
        <QtyStepper quantity={quantity} onChange={(q) => setQuantity(Math.max(1, q))} />
      </View>
    </Sheet>
  );
}

export function SetMealSheet({
  meal, initialLine, onClose, onConfirm,
}: {
  meal: SetMeal | null;
  initialLine?: CartLine | null;
  onClose: () => void;
  onConfirm: (line: CartLine, replacingKey: string | null) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!meal) return;
    if (initialLine) {
      setSelected(initialLine.choice_ids);
      setQuantity(initialLine.quantity);
    } else {
      setSelected([]);
      setQuantity(1);
    }
  }, [meal, initialLine]);

  const unit = useMemo(
    () => (meal ? setMealUnitPrice(meal, selected) : 0),
    [meal, selected]
  );
  const validation = useMemo(
    () =>
      meal
        ? validateSelection(meal.groups || [], selected, "choices")
        : { ok: false, missing: [] as string[] },
    [meal, selected]
  );

  if (!meal) return null;

  const saving =
    meal.compare_at_price != null
      ? Number(meal.compare_at_price) - Number(meal.price)
      : meal.saving;

  const confirm = () => {
    const labels = (meal.groups || []).flatMap((group) =>
      group.choices
        .filter((c) => selected.includes(c.id))
        .map((c) => ({
          group: group.name,
          name: c.name,
          price_delta: Number(c.price_delta) || 0,
        }))
    );
    onConfirm(
      {
        key: cartKey("set_meal", meal.id, [], selected, ""),
        kind: "set_meal",
        menu_item_id: null,
        set_meal_id: meal.id,
        name: meal.name,
        slug: "set-meal",
        image_url: meal.image_url,
        unit_price: unit,
        quantity,
        option_ids: [],
        choice_ids: selected,
        option_labels: labels,
        note: "",
      },
      initialLine ? initialLine.key : null
    );
  };

  return (
    <Sheet
      visible={!!meal}
      onClose={onClose}
      title={meal.name}
      footer={
        <PrimaryButton
          title={
            validation.ok
              ? `${initialLine ? "Update set meal" : "Add set meal"} · ${money(unit * quantity)}`
              : `Choose ${validation.missing[0] || "your set"}`
          }
          icon="bag-add-outline"
          disabled={!validation.ok}
          onPress={confirm}
        />
      }
    >
      <View style={styles.heroRow}>
        <DishImage slug="mutton-dum-biryani" imageUrl={meal.image_url} size={84} />
        <View style={styles.heroText}>
          {!!meal.description && (
            <Text style={styles.description}>{meal.description}</Text>
          )}
          <Text style={styles.basePrice}>
            {money(meal.price)}
            {saving != null && saving > 0 ? (
              <Text style={styles.saving}>  Save {money(saving)}</Text>
            ) : null}
          </Text>
        </View>
      </View>

      {(meal.groups || []).map((group) => (
        <View key={group.id} style={styles.group}>
          <Text style={styles.groupTitle}>
            {group.name}
            <Text style={styles.required}>  · choose {group.min_select || 1}</Text>
          </Text>
          {group.choices
            .filter((c) => c.is_available)
            .map((choice) => (
              <ChoiceRow
                key={choice.id}
                name={choice.name}
                delta={Number(choice.price_delta) || 0}
                selected={selected.includes(choice.id)}
                onPress={() =>
                  setSelected((prev) =>
                    toggleInGroup(
                      prev,
                      group.choices.map((c) => c.id),
                      choice.id,
                      group.max_select
                    )
                  )
                }
              />
            ))}
        </View>
      ))}

      <View style={styles.qtyRow}>
        <Text style={styles.qtyLabel}>Quantity</Text>
        <QtyStepper quantity={quantity} onChange={(q) => setQuantity(Math.max(1, q))} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: "row", gap: 16, alignItems: "center", marginBottom: 18 },
  heroText: { flex: 1, gap: 6 },
  description: { color: colors.muted, fontSize: 14.5, lineHeight: 20 },
  basePrice: { color: colors.goldBright, fontSize: 19, fontWeight: "800" },
  saving: { color: colors.success, fontSize: 14, fontWeight: "700" },
  group: { marginBottom: 18 },
  groupTitle: { color: colors.cream, fontSize: 16, fontWeight: "800", marginBottom: 10 },
  required: { color: colors.gold, fontSize: 12.5, fontWeight: "700" },
  optional: { color: colors.faint, fontSize: 12.5, fontWeight: "600" },
  choice: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.md,
    paddingHorizontal: 14, paddingVertical: 13, marginBottom: 9,
    backgroundColor: colors.surfaceSoft,
  },
  choiceSelected: {
    borderColor: colors.gold,
    backgroundColor: "rgba(201,164,92,0.14)",
  },
  choiceName: { color: colors.cream, fontSize: 15, flex: 1 },
  choiceNameSelected: { fontWeight: "700" },
  choiceDelta: { color: colors.muted, fontSize: 13.5, fontWeight: "600" },
  qtyRow: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", paddingVertical: 6,
  },
  qtyLabel: { color: colors.cream, fontSize: 16, fontWeight: "700" },
});
