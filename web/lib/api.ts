import type {
  Address, MenuChapter, Offer, Order, Restaurant, SetMeal, User,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
export const RESTAURANT_SLUG =
  process.env.NEXT_PUBLIC_RESTAURANT_SLUG || "shahi-handi";

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;
  constructor(message: string, status: number, errors: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

const TOKEN_KEY = "restaurant-pos-token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      "Could not reach the restaurant server. Is the backend running?",
      0
    );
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
  restaurant: () => request<Restaurant>(`/restaurants/${RESTAURANT_SLUG}`),
  menu: () =>
    request<{ restaurant: { id: number; name: string; slug: string }; chapters: MenuChapter[] }>(
      `/restaurants/${RESTAURANT_SLUG}/menu`
    ),
  setMeals: () => request<SetMeal[]>(`/restaurants/${RESTAURANT_SLUG}/set-meals`),
  offers: () => request<Offer[]>(`/restaurants/${RESTAURANT_SLUG}/offers`),

  register: (payload: {
    name: string; email: string; phone?: string;
    password: string; password_confirmation: string;
  }) =>
    request<{ user: User; token: string }>("/auth/register", {
      method: "POST", body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: User; token: string }>("/auth/login", {
      method: "POST", body: JSON.stringify(payload),
    }),
  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
  me: () => request<User>("/auth/me"),

  addresses: () => request<Address[]>("/addresses"),
  createAddress: (payload: Partial<Address>) =>
    request<Address>("/addresses", { method: "POST", body: JSON.stringify(payload) }),
  deleteAddress: (id: number) =>
    request<{ message: string }>(`/addresses/${id}`, { method: "DELETE" }),

  createOrder: (payload: Record<string, unknown>) =>
    request<Order>("/orders", { method: "POST", body: JSON.stringify(payload) }),
  myOrders: () =>
    request<{ data: Order[]; current_page: number; last_page: number }>("/orders"),
  order: (id: number) => request<Order>(`/orders/${id}`),
  payDemo: (id: number, brand: string, last4: string) =>
    request<Order>(`/orders/${id}/pay-demo`, {
      method: "POST", body: JSON.stringify({ brand, last4 }),
    }),
};

export function firstError(err: unknown): string {
  if (err instanceof ApiError) {
    const first = Object.values(err.errors)[0]?.[0];
    return first || err.message;
  }
  return "Something went wrong. Please try again.";
}
