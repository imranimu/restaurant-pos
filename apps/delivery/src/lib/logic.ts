// Pure delivery logic (unit-tested). Money/status truth lives server-side;
// these helpers only drive the rider UI.

export function money(value: number | string | null | undefined): string {
  const n = Number(value) || 0;
  return "£" + n.toFixed(2);
}

export function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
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

// --- Assignment status flow: assigned -> picked_up -> on_its_way -> delivered ---

export type AssignmentStatus =
  | "assigned" | "picked_up" | "on_its_way" | "delivered" | "cancelled";

export const STATUS_FLOW: AssignmentStatus[] = [
  "assigned", "picked_up", "on_its_way", "delivered",
];

export function statusLabel(status: string): string {
  switch (status) {
    case "assigned": return "New assignment";
    case "picked_up": return "Picked up";
    case "on_its_way": return "On its way";
    case "delivered": return "Delivered";
    case "cancelled": return "Cancelled";
    case "new": return "New";
    case "accepted": return "Accepted";
    case "preparing": return "Preparing";
    case "sealed": return "Sealed";
    default: return status.replace(/_/g, " ");
  }
}

/** The one next action the rider can take, or null when finished. */
export function nextAction(
  status: string
): { status: AssignmentStatus; label: string } | null {
  switch (status) {
    case "assigned": return { status: "picked_up", label: "Picked up from restaurant" };
    case "picked_up": return { status: "on_its_way", label: "On its way to customer" };
    case "on_its_way": return { status: "delivered", label: "Delivered" };
    default: return null;
  }
}

export function isActiveStatus(status: string): boolean {
  return status === "assigned" || status === "picked_up" || status === "on_its_way";
}

// --- Cash on delivery ---

export interface CashOrder {
  payment_method: string;
  payment_status: string;
  total: string | number;
  cash_collected_at?: string | null;
  cash_to_collect?: string | number | null;
}

export function isCod(order: CashOrder): boolean {
  return order.payment_method === "cash";
}

export function cashToCollect(order: CashOrder): number {
  if (order.cash_to_collect !== undefined && order.cash_to_collect !== null) {
    return round2(Number(order.cash_to_collect) || 0);
  }
  if (!isCod(order) || order.cash_collected_at) return 0;
  return round2(Number(order.total) || 0);
}

export function paymentBadge(order: CashOrder): string {
  if (isCod(order)) {
    const due = cashToCollect(order);
    return due > 0 ? `Collect cash ${money(due)}` : "Cash collected";
  }
  return order.payment_status === "paid" ? "Paid by card" : "Card payment pending";
}

// --- Dates (history always opens on today) ---

export function toISODate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function formatDateLabel(iso: string, now: Date = new Date()): string {
  if (iso === todayISO(now)) return "Today";
  if (iso === addDaysISO(todayISO(now), -1)) return "Yesterday";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
}

// --- Day summary from delivered assignments (client mirror of API summary) ---

export interface SummaryAssignment {
  status: string;
  delivered_at?: string | null;
  order?: (CashOrder & { delivery_fee?: string | number }) | null;
}

export function summariseDay(assignments: SummaryAssignment[], dateISO: string) {
  const delivered = (assignments || []).filter(
    (a) => a.status === "delivered" && (a.delivered_at || "").slice(0, 10) === dateISO
  );
  const cashCollected = delivered.reduce((sum, a) => {
    const o = a.order;
    if (!o || !isCod(o) || !o.cash_collected_at) return sum;
    return sum + (Number(o.total) || 0);
  }, 0);
  const deliveryFees = delivered.reduce(
    (sum, a) => sum + (Number(a.order?.delivery_fee) || 0), 0
  );
  return {
    deliveries: delivered.length,
    cash_collected: round2(cashCollected),
    delivery_fees: round2(deliveryFees),
  };
}

/** IDs in `next` that were not in `previous` (new assignment highlight). */
export function newAssignmentIds(previous: number[], next: number[]): number[] {
  const seen = new Set(previous || []);
  return (next || []).filter((id) => !seen.has(id));
}

// --- External links ---

export function mapsUrl(address: string, postcode?: string | null, platform?: string): string {
  const query = encodeURIComponent([address, postcode].filter(Boolean).join(", "));
  if (platform === "ios") return `https://maps.apple.com/?q=${query}&dirflg=d`;
  return `https://www.google.com/maps/dir/?api=1&destination=${query}`;
}

export function telUrl(phone: string): string {
  return "tel:" + (phone || "").replace(/[^+\d]/g, "");
}
