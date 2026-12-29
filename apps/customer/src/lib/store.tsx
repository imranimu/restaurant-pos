import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from "react";
import {
  api, DEFAULT_API_BASE, firstError, setApiBase, setAuthToken,
} from "./api";
import { cartCount, cartSubtotal } from "./logic";
import type {
  CartLine, MenuChapter, Offer, Order, Restaurant, SetMeal, User,
} from "./types";

const CART_KEY = "shahi-handi-cart-v1";
const SERVER_KEY = "shahi-handi-api-base";
const TOKEN_KEY = "shahi-handi-token";

interface Store {
  ready: boolean;
  serverUrl: string;
  saveServerUrl: (url: string) => Promise<void>;
  restaurant: Restaurant | null;
  chapters: MenuChapter[];
  setMeals: SetMeal[];
  offers: Offer[];
  loading: boolean;
  loadError: string | null;
  reload: () => Promise<void>;
  cart: CartLine[];
  addLine: (line: CartLine) => void;
  replaceLine: (oldKey: string, line: CartLine) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
  subtotal: number;
  count: number;
  offerCode: string;
  setOfferCode: (code: string) => void;
  appliedOffer: Offer | null;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  lastOrder: Order | null;
  setLastOrder: (order: Order | null) => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore outside StoreProvider");
  return ctx;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [serverUrl, setServerUrl] = useState(DEFAULT_API_BASE);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [chapters, setChapters] = useState<MenuChapter[]>([]);
  const [setMeals, setSetMeals] = useState<SetMeal[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [offerCode, setOfferCode] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const cartLoaded = useRef(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [rest, menu, meals, offerList] = await Promise.all([
        api.restaurant(),
        api.menu(),
        api.setMeals(),
        api.offers(),
      ]);
      setRestaurant(rest);
      setChapters(menu.chapters || []);
      setSetMeals(meals || []);
      setOffers(offerList || []);
      setLoadError(null);
    } catch (err) {
      setLoadError(firstError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Restore server URL, cart and session, then load menu data.
  useEffect(() => {
    (async () => {
      try {
        const [savedServer, savedCart, token] = await Promise.all([
          AsyncStorage.getItem(SERVER_KEY),
          AsyncStorage.getItem(CART_KEY),
          SecureStore.getItemAsync(TOKEN_KEY),
        ]);
        if (savedServer) {
          setServerUrl(savedServer);
          setApiBase(savedServer);
        }
        if (savedCart) {
          try {
            const parsed = JSON.parse(savedCart);
            if (Array.isArray(parsed)) setCart(parsed);
          } catch {
            // corrupted cart storage: start empty
          }
        }
        cartLoaded.current = true;
        if (token) {
          setAuthToken(token);
          try {
            setUser(await api.me());
          } catch {
            setAuthToken(null);
            await SecureStore.deleteItemAsync(TOKEN_KEY);
          }
        }
      } finally {
        setReady(true);
        reload();
      }
    })();
  }, [reload]);

  useEffect(() => {
    if (!cartLoaded.current) return;
    AsyncStorage.setItem(CART_KEY, JSON.stringify(cart)).catch(() => {});
  }, [cart]);

  const saveServerUrl = useCallback(
    async (url: string) => {
      setServerUrl(url);
      setApiBase(url);
      await AsyncStorage.setItem(SERVER_KEY, url);
      await reload();
    },
    [reload]
  );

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

  const replaceLine = useCallback((oldKey: string, line: CartLine) => {
    setCart((prev) => {
      const without = prev.filter((l) => l.key !== oldKey);
      const existing = without.find((l) => l.key === line.key);
      if (existing) {
        return without.map((l) =>
          l.key === line.key ? { ...l, quantity: l.quantity + line.quantity } : l
        );
      }
      return [...without, line];
    });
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

  const clearCart = useCallback(() => {
    setCart([]);
    setOfferCode("");
  }, []);

  const applySession = useCallback(async (token: string, nextUser: User) => {
    setAuthToken(token);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login({ email: email.trim(), password });
      await applySession(res.token, res.user);
    },
    [applySession]
  );

  const register = useCallback(
    async (name: string, email: string, phone: string, password: string) => {
      const res = await api.register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        password_confirmation: password,
      });
      await applySession(res.token, res.user);
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // token may already be invalid; local logout still applies
    }
    setAuthToken(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setUser(null);
  }, []);

  const appliedOffer = useMemo(() => {
    const code = offerCode.trim().toUpperCase();
    if (!code) return null;
    return offers.find((o) => o.code.toUpperCase() === code && o.is_active) || null;
  }, [offerCode, offers]);

  const value: Store = {
    ready,
    serverUrl,
    saveServerUrl,
    restaurant,
    chapters,
    setMeals,
    offers,
    loading,
    loadError,
    reload,
    cart,
    addLine,
    replaceLine,
    setQuantity,
    removeLine,
    clearCart,
    subtotal: cartSubtotal(cart),
    count: cartCount(cart),
    offerCode,
    setOfferCode,
    appliedOffer,
    user,
    login,
    register,
    logout,
    lastOrder,
    setLastOrder,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
