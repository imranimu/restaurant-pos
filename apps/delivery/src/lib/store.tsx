import * as SecureStore from "expo-secure-store";
import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from "react";
import {
  api, DEFAULT_API_BASE, firstError, setApiBase, setAuthToken,
} from "./api";
import type { RiderProfile } from "./types";

const TOKEN_KEY = "rider_token";
const SERVER_KEY = "rider_server_url";

interface Store {
  ready: boolean;
  profile: RiderProfile | null;
  serverUrl: string;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<RiderProfile | null>;
  setAvailability: (online: boolean) => Promise<void>;
  saveServerUrl: (url: string) => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(Ctx);
  if (!store) throw new Error("useStore outside StoreProvider");
  return store;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [serverUrl, setServerUrl] = useState(DEFAULT_API_BASE);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setProfile(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const savedServer = await SecureStore.getItemAsync(SERVER_KEY);
        if (savedServer) {
          setApiBase(savedServer);
          setServerUrl(savedServer);
        }
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) {
          setAuthToken(token);
          try {
            const me = await api.me();
            if (me.user.role !== "delivery_man") {
              await clearSession();
            } else {
              setProfile(me);
            }
          } catch {
            // Keep the token when the server is simply unreachable so the
            // rider is not logged out by a Wi-Fi drop; screens show the
            // offline state with Server Settings instead.
            setProfile(null);
          }
        }
      } finally {
        setReady(true);
      }
    })();
  }, [clearSession]);

  const login = useCallback(async (email: string, password: string) => {
    const { user, token } = await api.login({ email, password });
    if (user.role !== "delivery_man") {
      // Do not keep a customer/admin session in the rider app.
      setAuthToken(token);
      await api.logout().catch(() => undefined);
      setAuthToken(null);
      throw new Error(
        "This app is for delivery riders only. Please sign in with a delivery rider account."
      );
    }
    setAuthToken(token);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    const me = await api.me();
    setProfile(me);
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => undefined);
    await clearSession();
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    try {
      const me = await api.me();
      setProfile(me);
      return me;
    } catch (err) {
      if (err && typeof err === "object" && "status" in err &&
          (err as { status: number }).status === 401) {
        await clearSession();
      }
      throw err;
    }
  }, [clearSession]);

  const setAvailability = useCallback(async (online: boolean) => {
    const me = await api.setAvailability(online);
    setProfile(me);
  }, []);

  const saveServerUrl = useCallback(async (url: string) => {
    setApiBase(url);
    setServerUrl(url);
    await SecureStore.setItemAsync(SERVER_KEY, url);
    // Re-validate the session against the new server when signed in.
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (token) {
      setAuthToken(token);
      const me = await api.me().catch(() => null);
      if (me) setProfile(me);
    }
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready, profile, serverUrl, login, logout,
      refreshProfile, setAvailability, saveServerUrl,
    }),
    [ready, profile, serverUrl, login, logout, refreshProfile, setAvailability, saveServerUrl]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { firstError };
