import Constants from "expo-constants";
import type {
  Assignment, AssignmentDetail, HistoryResponse, RiderProfile, User,
} from "./types";

export const DEFAULT_API_BASE: string =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string) ||
  "http://127.0.0.1:8000/api/v1";

export const RESTAURANT_SLUG: string =
  process.env.EXPO_PUBLIC_RESTAURANT_SLUG ||
  (Constants.expoConfig?.extra?.restaurantSlug as string) ||
  "shahi-handi";

// Runtime-configurable so a physical phone can point at the computer's
// LAN address from Server Settings without rebuilding the app.
let apiBase = DEFAULT_API_BASE;
let authToken: string | null = null;

export function setApiBase(url: string) {
  apiBase = url.replace(/\/+$/, "");
}
export function getApiBase(): string {
  return apiBase;
}
export function setAuthToken(token: string | null) {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;
  constructor(message: string, status: number, errors: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  baseOverride?: string
): Promise<T> {
  let res: Response;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    res = await fetch(`${baseOverride || apiBase}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      "Could not reach the restaurant server. Check the server address and that the backend is running.",
      0
    );
  } finally {
    clearTimeout(timer);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      body?.message || `Request failed (${res.status})`,
      res.status,
      body?.errors || {}
    );
  }
  return body.data as T;
}

export const api = {
  /** Connection test used by Server Settings. */
  ping: (base: string) =>
    request<{ name: string }>(`/restaurants/${RESTAURANT_SLUG}`, {}, base),

  login: (payload: { email: string; password: string }) =>
    request<{ user: User; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),

  me: () => request<RiderProfile>("/delivery/me"),
  setAvailability: (isAvailable: boolean) =>
    request<RiderProfile>("/delivery/availability", {
      method: "PATCH",
      body: JSON.stringify({ is_available: isAvailable }),
    }),
  activeOrders: () =>
    request<{ data: Assignment[]; current_page: number; last_page: number }>(
      "/delivery/orders"
    ),
  orderDetail: (orderId: number) =>
    request<AssignmentDetail>(`/delivery/orders/${orderId}`),
  updateStatus: (orderId: number, status: string, cashCollected?: boolean) =>
    request<Assignment>(`/delivery/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({
        status,
        ...(cashCollected !== undefined ? { cash_collected: cashCollected } : {}),
      }),
    }),
  markCashCollected: (orderId: number) =>
    request<AssignmentDetail>(`/delivery/orders/${orderId}/cash-collected`, {
      method: "POST",
    }),
  history: (date: string) =>
    request<HistoryResponse>(`/delivery/history?date=${encodeURIComponent(date)}`),
};

export function firstError(err: unknown): string {
  if (err instanceof ApiError) {
    const first = Object.values(err.errors)[0]?.[0];
    return first || err.message;
  }
  return "Something went wrong. Please try again.";
}
