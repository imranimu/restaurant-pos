"use client";

import { useEffect, useMemo, useState } from "react";
import {
  cartKey, itemUnitPrice, money, setMealUnitPrice, validateSelection,
} from "@/lib/cartLogic";
import type { CartLine, MenuItem, SetMeal } from "@/lib/types";
import DishImage from "./DishImage";
import { useStore } from "./Store";

function useEscape(onClose: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);
}

function QtyStepper({
  quantity, setQuantity,
}: {
  quantity: number; setQuantity: (q: number) => void;
}) {
  return (
    <div className="qty-stepper" aria-label="Quantity">
      <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity">−</button>
      <span>{quantity}</span>
      <button type="button" onClick={() => setQuantity(Math.min(50, quantity + 1))} aria-label="Increase quantity">+</button>
    </div>
  );
}

export function ItemOptionsSheet({
  item, editing, onClose,
}: {
  item: MenuItem;
  editing?: CartLine | null;
  onClose: () => void;
}) {
  const { addLine, updateLine, removeLine, showToast } = useStore();
  useEscape(onClose);
  const groups = useMemo(() => item.option_groups || [], [item]);

  const [selected, setSelected] = useState<number[]>(() => {
    if (editing) return editing.option_ids;
    const defaults: number[] = [];
    for (const g of groups) {
      if (g.min_select >= 1) {
        const def = g.options.find((o) => o.is_default) || g.options[0];
        // Only pre-select when a real default exists; otherwise the
        // customer must choose (Add stays gated).
        if (def && g.options.some((o) => o.is_default)) defaults.push(def.id);
      }
    }
    return defaults;
  });
  const [quantity, setQuantity] = useState(editing?.quantity || 1);
  const [note, setNote] = useState(editing?.note || "");

  const validation = validateSelection(groups, selected, "options");
  const unit = itemUnitPrice(item, selected);

  function toggle(groupId: number, optionId: number, max: number) {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return;
    setSelected((prev) => {
      const inGroup = group.options.map((o) => o.id);
      if (prev.includes(optionId)) return prev.filter((id) => id !== optionId);
      if (max === 1) {
        return [...prev.filter((id) => !inGroup.includes(id)), optionId];
      }
      const count = prev.filter((id) => inGroup.includes(id)).length;
      if (count >= max) return prev;
      return [...prev, optionId];
    });
  }

  function confirm() {
    const labels = groups.flatMap((g) =>
      g.options
        .filter((o) => selected.includes(o.id))
        .map((o) => ({ group: g.name, name: o.name, price_delta: Number(o.price_delta) || 0 }))
    );
    const line: CartLine = {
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
    };
    if (editing) {
      if (editing.key === line.key) updateLine(editing.key, line);
      else { removeLine(editing.key); addLine(line); }
      showToast(`${item.name} updated`);
    } else {
      addLine(line);
      showToast(`${item.name} added to your order`);
    }
    onClose();
  }

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet" role="dialog" aria-modal="true" aria-label={`Options for ${item.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="sheet-close" onClick={onClose} aria-label="Close">×</button>
        <div className="sheet-head">
          <DishImage slug={item.slug} imageUrl={item.image_url} name={item.name} className="sheet-img" />
          <div>
            <h3>{item.name}</h3>
            {item.description && <p>{item.description}</p>}
            <p className="sheet-base-price">{money(item.price)}</p>
          </div>
        </div>

        {groups.map((group) => {
          const count = group.options.filter((o) => selected.includes(o.id)).length;
          const required = group.min_select > 0;
          return (
            <fieldset key={group.id} className="option-group">
              <legend>
                {group.name}
                <small>
                  {required
                    ? `Choose ${group.min_select === group.max_select ? group.min_select : `${group.min_select}–${group.max_select}`}`
                    : `Optional, up to ${group.max_select}`}
                  {required && count < group.min_select ? " · required" : ""}
                </small>
              </legend>
              <div className="option-list">
                {group.options.map((option) => {
                  const active = selected.includes(option.id);
                  const delta = Number(option.price_delta) || 0;
                  return (
                    <button
                      key={option.id} type="button"
                      className={`option-chip ${active ? "active" : ""}`}
                      aria-pressed={active}
                      onClick={() => toggle(group.id, option.id, group.max_select)}
                    >
                      <span>{option.name}</span>
                      {delta !== 0 && <small>{delta > 0 ? "+" : "−"}{money(Math.abs(delta))}</small>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        <label className="field">
          <span>Special instructions</span>
          <input
            value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. less oil, extra coriander" maxLength={500}
          />
        </label>

        <div className="sheet-actions">
          <QtyStepper quantity={quantity} setQuantity={setQuantity} />
          <button
            type="button" className="btn btn-gold sheet-add"
            disabled={!validation.ok} onClick={confirm}
          >
            {validation.ok
              ? `${editing ? "Update" : "Add to order"} · ${money(unit * quantity)}`
              : `Choose ${validation.missing.join(", ")}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SetMealSheet({
  meal, onClose,
}: {
  meal: SetMeal; onClose: () => void;
}) {
  const { addLine, showToast } = useStore();
  useEscape(onClose);
  const [selected, setSelected] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);

  const validation = validateSelection(meal.groups || [], selected, "choices");
  const unit = setMealUnitPrice(meal, selected);
  const saving =
    meal.saving != null
      ? Number(meal.saving)
      : meal.compare_at_price != null
        ? Number(meal.compare_at_price) - Number(meal.price)
        : null;

  function toggle(groupId: number, choiceId: number, max: number) {
    const group = (meal.groups || []).find((g) => g.id === groupId);
    if (!group) return;
    setSelected((prev) => {
      const inGroup = group.choices.map((c) => c.id);
      if (prev.includes(choiceId)) return prev.filter((id) => id !== choiceId);
      if (max === 1) return [...prev.filter((id) => !inGroup.includes(id)), choiceId];
      const count = prev.filter((id) => inGroup.includes(id)).length;
      if (count >= max) return prev;
      return [...prev, choiceId];
    });
  }

  function confirm() {
    const labels = (meal.groups || []).flatMap((g) =>
      g.choices
        .filter((c) => selected.includes(c.id))
        .map((c) => ({ group: g.name, name: c.name, price_delta: Number(c.price_delta) || 0 }))
    );
    addLine({
      key: cartKey("set_meal", meal.id, [], selected, ""),
      kind: "set_meal",
      menu_item_id: null,
      set_meal_id: meal.id,
      name: meal.name,
      slug: meal.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      image_url: meal.image_url,
      unit_price: unit,
      quantity,
      option_ids: [],
      choice_ids: selected,
      option_labels: labels,
      note: "",
    });
    showToast(`${meal.name} added to your order`);
    onClose();
  }

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet" role="dialog" aria-modal="true" aria-label={`Build ${meal.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="sheet-close" onClick={onClose} aria-label="Close">×</button>
        <div className="sheet-head">
          <DishImage slug="set-meal" imageUrl={meal.image_url} name={meal.name} className="sheet-img" />
          <div>
            <h3>{meal.name}</h3>
            {meal.description && <p>{meal.description}</p>}
            <p className="sheet-base-price">
              {money(meal.price)}
              {meal.compare_at_price != null && (
                <s>{money(meal.compare_at_price)}</s>
              )}
              {saving != null && saving > 0 && (
                <span className="saving-badge">Save {money(saving)}</span>
              )}
            </p>
          </div>
        </div>

        {(meal.groups || []).map((group) => (
          <fieldset key={group.id} className="option-group">
            <legend>
              {group.name}
              <small>
                {group.min_select > 0
                  ? `Choose ${group.min_select === group.max_select ? group.min_select : `${group.min_select}–${group.max_select}`}`
                  : `Optional, up to ${group.max_select}`}
              </small>
            </legend>
            <div className="option-list">
              {group.choices.map((choice) => {
                const active = selected.includes(choice.id);
                const delta = Number(choice.price_delta) || 0;
                return (
                  <button
                    key={choice.id} type="button"
                    className={`option-chip ${active ? "active" : ""}`}
                    aria-pressed={active}
                    onClick={() => toggle(group.id, choice.id, group.max_select)}
                  >
                    <span>{choice.name}</span>
                    {delta !== 0 && <small>{delta > 0 ? "+" : "−"}{money(Math.abs(delta))}</small>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="sheet-actions">
          <QtyStepper quantity={quantity} setQuantity={setQuantity} />
          <button
            type="button" className="btn btn-gold sheet-add"
            disabled={!validation.ok} onClick={confirm}
          >
            {validation.ok
              ? `Add set meal · ${money(unit * quantity)}`
              : `Choose ${validation.missing.join(", ")}`}
          </button>
        </div>
      </div>
    </div>
  );
}
