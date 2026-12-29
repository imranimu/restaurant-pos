import Constants from "expo-constants";
import type {
  Address, MenuChapter, Offer, Order, Restaurant, SetMeal, User,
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
    request<Restaurant>(`/restaurants/${RESTAURANT_SLUG}`, {}, base),
  restaurant: () => request<Restaurant>(`/restaurants/${RESTAURANT_SLUG}`),
  menu: () =>
    request<{
      restaurant: { id: number; name: string; slug: string };
      chapters: MenuChapter[];
    }>(`/restaurants/${RESTAURANT_SLUG}/menu`),
  setMeals: () => request<SetMeal[]>(`/restaurants/${RESTAURANT_SLUG}/set-meals`),
  offers: () => request<Offer[]>(`/restaurants/${RESTAURANT_SLUG}/offers`),

  register: (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    password_confirmation: string;
  }) =>
    request<{ user: User; token: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: User; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
  me: () => request<User>("/auth/me"),

  addresses: () => request<Address[]>("/addresses"),
  createAddress: (payload: Partial<Address>) =>
    request<Address>("/addresses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteAddress: (id: number) =>
    request<{ message: string }>(`/addresses/${id}`, { method: "DELETE" }),

  createOrder: (payload: Record<string, unknown>) =>
    request<Order>("/orders", { method: "POST", body: JSON.stringify(payload) }),
  myOrders: () =>
    request<{ data: Order[]; current_page: number; last_page: number }>("/orders"),
  order: (id: number) => request<Order>(`/orders/${id}`),
  payDemo: (id: number, brand: string, last4: string) =>
    request<Order>(`/orders/${id}/pay-demo`, {
      method: "POST",
      body: JSON.stringify({ brand, last4 }),
    }),
};

export function firstError(err: unknown): string {
  if (err instanceof ApiError) {
    const first = Object.values(err.errors)[0]?.[0];
    return first || err.message;
  }
  return "Something went wrong. Please try again.";
}
