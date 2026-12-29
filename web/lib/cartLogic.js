// Pure cart / pricing logic shared by the UI and node tests.
// Money here is a client-side estimate only; the Laravel API recalculates
// every total server-side and its response is what the customer is shown.

export function money(value) {
  const n = Number(value) || 0;
  return "£" + n.toFixed(2);
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

/** Unit price of a menu item with selected option ids. */
export function itemUnitPrice(item, optionIds) {
  let unit = Number(item.price) || 0;
  const ids = new Set(optionIds || []);
  for (const group of item.option_groups || []) {
    for (const option of group.options || []) {
      if (ids.has(option.id)) unit += Number(option.price_delta) || 0;
    }
  }
  return round2(unit);
}

/** Unit price of a set meal with selected choice ids. */
export function setMealUnitPrice(meal, choiceIds) {
  let unit = Number(meal.price) || 0;
  const ids = new Set(choiceIds || []);
  for (const group of meal.groups || []) {
    for (const choice of group.choices || []) {
      if (ids.has(choice.id)) unit += Number(choice.price_delta) || 0;
    }
  }
  return round2(unit);
}

/**
 * Validate a selection against min/max rules.
 * groups: [{id|name, min_select, max_select, options|choices:[{id}]}]
 * Returns { ok, missing: [groupName...] }.
 */
export function validateSelection(groups, selectedIds, childrenKey) {
  const ids = new Set(selectedIds || []);
  const missing = [];
  for (const group of groups || []) {
    const children = group[childrenKey] || [];
    const count = children.filter((c) => ids.has(c.id)).length;
    if (count < (group.min_select || 0) || count > (group.max_select || 99)) {
      missing.push(group.name);
    }
  }
  return { ok: missing.length === 0, missing };
}

export function cartKey(kind, id, optionIds, choiceIds, note) {
  const parts = [
    kind,
    id,
    [...(optionIds || [])].sort((a, b) => a - b).join("."),
    [...(choiceIds || [])].sort((a, b) => a - b).join("."),
    (note || "").trim().toLowerCase(),
  ];
  return parts.join("|");
}

export function cartSubtotal(lines) {
  return round2(
    (lines || []).reduce((sum, l) => sum + l.unit_price * l.quantity, 0)
  );
}

export function cartCount(lines) {
  return (lines || []).reduce((sum, l) => sum + l.quantity, 0);
}

/** Estimate delivery fee from zones by postcode prefix (server decides). */
export function estimateDeliveryFee(zones, postcode, defaultFee) {
  const prefix = (postcode || "").trim().toUpperCase().split(/\s+/)[0];
  const zone = (zones || []).find(
    (z) => z.is_active && z.postcode_prefix.toUpperCase() === prefix
  );
  if (zone) return round2(Number(zone.fee) || 0);
  return round2(Number(defaultFee) || 0);
}

export function estimateDiscount(offer, subtotal) {
  if (!offer) return 0;
  if (subtotal < (Number(offer.min_order) || 0)) return 0;
  const value = Number(offer.discount_value) || 0;
  const discount =
    offer.discount_type === "percent" ? (subtotal * value) / 100 : value;
  return round2(Math.min(discount, subtotal));
}

/** Card brand from first digits, for the payment card view. */
export function cardBrand(digits) {
  const d = (digits || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("4")) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "Amex";
  if (/^6(011|5)/.test(d)) return "Discover";
  return null;
}

export function luhnValid(digits) {
  const d = (digits || "").replace(/\D/g, "");
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = Number(d[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}
