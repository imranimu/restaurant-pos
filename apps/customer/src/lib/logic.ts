// Pure cart / pricing / card logic. Money here is a client-side estimate
// only; the Laravel API recalculates every total server-side.

export function money(value: number | string | null | undefined): string {
  const n = Number(value) || 0;
  return "£" + n.toFixed(2);
}

export function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

type PricedChild = { id: number; price_delta: string | number };
type PricedGroup = { options?: PricedChild[]; choices?: PricedChild[] };

export function itemUnitPrice(
  item: { price: string | number; option_groups?: PricedGroup[] },
  optionIds: number[]
): number {
  let unit = Number(item.price) || 0;
  const ids = new Set(optionIds || []);
  for (const group of item.option_groups || []) {
    for (const option of group.options || []) {
      if (ids.has(option.id)) unit += Number(option.price_delta) || 0;
    }
  }
  return round2(unit);
}

export function setMealUnitPrice(
  meal: { price: string | number; groups?: PricedGroup[] },
  choiceIds: number[]
): number {
  let unit = Number(meal.price) || 0;
  const ids = new Set(choiceIds || []);
  for (const group of meal.groups || []) {
    for (const choice of group.choices || []) {
      if (ids.has(choice.id)) unit += Number(choice.price_delta) || 0;
    }
  }
  return round2(unit);
}

export interface SelectionGroup {
  name: string;
  min_select: number;
  max_select: number;
  options?: { id: number }[];
  choices?: { id: number }[];
}

export function validateSelection(
  groups: SelectionGroup[],
  selectedIds: number[],
  childrenKey: "options" | "choices"
): { ok: boolean; missing: string[] } {
  const ids = new Set(selectedIds || []);
  const missing: string[] = [];
  for (const group of groups || []) {
    const children = group[childrenKey] || [];
    const count = children.filter((c) => ids.has(c.id)).length;
    if (count < (group.min_select || 0) || count > (group.max_select || 99)) {
      missing.push(group.name);
    }
  }
  return { ok: missing.length === 0, missing };
}

export function cartKey(
  kind: string,
  id: number,
  optionIds: number[],
  choiceIds: number[],
  note: string
): string {
  return [
    kind,
    id,
    [...(optionIds || [])].sort((a, b) => a - b).join("."),
    [...(choiceIds || [])].sort((a, b) => a - b).join("."),
    (note || "").trim().toLowerCase(),
  ].join("|");
}

export function cartSubtotal(
  lines: { unit_price: number; quantity: number }[]
): number {
  return round2(
    (lines || []).reduce((sum, l) => sum + l.unit_price * l.quantity, 0)
  );
}

export function cartCount(lines: { quantity: number }[]): number {
  return (lines || []).reduce((sum, l) => sum + l.quantity, 0);
}

export function estimateDeliveryFee(
  zones: { is_active: boolean; postcode_prefix: string; fee: string | number }[],
  postcode: string,
  defaultFee: string | number
): number {
  const prefix = (postcode || "").trim().toUpperCase().split(/\s+/)[0];
  const zone = (zones || []).find(
    (z) => z.is_active && z.postcode_prefix.toUpperCase() === prefix
  );
  if (zone) return round2(Number(zone.fee) || 0);
  return round2(Number(defaultFee) || 0);
}

export function estimateDiscount(
  offer:
    | {
        discount_type: string;
        discount_value: string | number;
        min_order: string | number;
      }
    | null
    | undefined,
  subtotal: number
): number {
  if (!offer) return 0;
  if (subtotal < (Number(offer.min_order) || 0)) return 0;
  const value = Number(offer.discount_value) || 0;
  const discount =
    offer.discount_type === "percent" ? (subtotal * value) / 100 : value;
  return round2(Math.min(discount, subtotal));
}

// --- Card helpers (demo payment view; full number/CVC never leave device) ---

export function cardBrand(digits: string): string | null {
  const d = (digits || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("4")) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "Amex";
  if (/^6(011|5)/.test(d)) return "Discover";
  return null;
}

export function luhnValid(digits: string): boolean {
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

export function formatCardNumber(digits: string): string {
  const d = (digits || "").replace(/\D/g, "").slice(0, 19);
  if (cardBrand(d) === "Amex") {
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)]
      .filter(Boolean)
      .join(" ");
  }
  return d.replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** Masked display keeping only the last 4 digits (secure view). */
export function maskCardNumber(digits: string): string {
  const d = (digits || "").replace(/\D/g, "");
  if (d.length <= 4) return formatCardNumber(d);
  const masked = "•".repeat(d.length - 4) + d.slice(-4);
  if (cardBrand(d) === "Amex") {
    return [masked.slice(0, 4), masked.slice(4, 10), masked.slice(10)]
      .filter(Boolean)
      .join(" ");
  }
  return masked.replace(/(.{4})(?=.)/g, "$1 ");
}

export function formatExpiry(value: string): string {
  const d = (value || "").replace(/\D/g, "").slice(0, 4);
  if (d.length <= 2) return d;
  return d.slice(0, 2) + "/" + d.slice(2);
}

export function expiryValid(value: string): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(value || "");
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

/** Normalise a user-typed API base URL; returns null when unusable. */
export function normaliseApiBase(raw: string): string | null {
  let value = (raw || "").trim().replace(/\/+$/, "");
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = "http://" + value;
  try {
    const url = new URL(value);
    if (!url.hostname) return null;
    let path = url.pathname.replace(/\/+$/, "");
    if (!path.endsWith("/api/v1")) path = path + "/api/v1";
    return `${url.protocol}//${url.host}${path}`;
  } catch {
    return null;
  }
}
