import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StoreProvider } from "../src/lib/store";
import { colors } from "../src/lib/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.cream,
            headerTitleStyle: { fontWeight: "800" },
            headerShadowVisible: false,
            headerBackTitle: "Back",
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ title: "Sign in" }} />
          <Stack.Screen name="checkout" options={{ title: "Your order" }} />
          <Stack.Screen name="payment" options={{ title: "Secure payment" }} />
          <Stack.Screen name="sealed" options={{ title: "Sealed", headerBackVisible: false }} />
          <Stack.Screen name="server-settings" options={{ title: "Server Settings" }} />
          <Stack.Screen name="addresses" options={{ title: "Address book" }} />
          <Stack.Screen name="order/[id]" options={{ title: "Order details" }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
