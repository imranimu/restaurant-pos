"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from "react";
import { api, getToken, setToken } from "@/lib/api";
import type {
  CartLine, MenuChapter, Offer, Restaurant, SetMeal, User,
} from "@/lib/types";

export type LoadState = "loading" | "ready" | "offline";

interface StoreValue {
  loadState: LoadState;
  loadError: string;
  reload: () => void;
  restaurant: Restaurant | null;
  chapters: MenuChapter[];
  setMeals: SetMeal[];
  offers: Offer[];
  user: User | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (p: {
    name: string; email: string; phone?: string;
    password: string; password_confirmation: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  cart: CartLine[];
  addLine: (line: CartLine) => void;
  updateLine: (key: string, patch: Partial<CartLine>) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
  toast: string;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);
const CART_KEY = "restaurant-pos-cart";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("");
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [chapters, setChapters] = useState<MenuChapter[]>([]);
  const [setMeals, setSetMeals] = useState<SetMeal[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }, []);

  const load = useCallback(async () => {
    setLoadState("loading");
    setLoadError("");
    try {
      const [profile, menu, meals, offerList] = await Promise.all([
        api.restaurant(), api.menu(), api.setMeals(), api.offers(),
      ]);
      setRestaurant(profile);
      setChapters(menu.chapters || []);
      setSetMeals(meals || []);
      setOffers(offerList || []);
      setLoadState("ready");
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not load the menu."
      );
      setLoadState("offline");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Restore cart + session
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_KEY);
      if (saved) setCart(JSON.parse(saved));
    } catch { /* ignore corrupt cart */ }
    if (getToken()) {
      api.me()
        .then(setUser)
        .catch(() => { setToken(null); setUser(null); })
        .finally(() => setAuthReady(true));
    } else {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch { /* storage unavailable */ }
  }, [cart]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (p: Parameters<StoreValue["register"]>[0]) => {
      const res = await api.register(p);
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try { await api.logout(); } catch { /* token may already be gone */ }
    setToken(null);
    setUser(null);
  }, []);

  const addLine = useCallback((line: CartLine) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.key === line.key);
      if (existing) {
        return prev.map((l) =>
          l.key === line.key ? { ...l, quantity: l.quantity + line.quantity } : l
        );
      }
      return [...prev, line];
    });
  }, []);

  const updateLine = useCallback((key: string, patch: Partial<CartLine>) => {
    setCart((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.key !== key)
        : prev.map((l) => (l.key === key ? { ...l, quantity } : l))
    );
  }, []);

  const removeLine = useCallback((key: string) => {
    setCart((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const value = useMemo<StoreValue>(
    () => ({
      loadState, loadError, reload: load, restaurant, chapters, setMeals,
      offers, user, authReady, login, register, logout, cart, addLine,
      updateLine, setQuantity, removeLine, clearCart, toast, showToast,
    }),
    [loadState, loadError, load, restaurant, chapters, setMeals, offers, user,
     authReady, login, register, logout, cart, addLine, updateLine,
     setQuantity, removeLine, clearCart, toast, showToast]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
