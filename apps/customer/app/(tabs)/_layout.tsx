import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated, Pressable, StyleSheet, Text, View,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../src/lib/store";
import { colors } from "../../src/lib/theme";

const TABS: {
  name: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { name: "index", label: "Menu", icon: "book-outline", activeIcon: "book" },
  { name: "cart", label: "Table", icon: "restaurant-outline", activeIcon: "restaurant" },
  { name: "orders", label: "Orders", icon: "receipt-outline", activeIcon: "receipt" },
  { name: "profile", label: "Profile", icon: "person-outline", activeIcon: "person" },
];

function TabBar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { count } = useStore();
  const [barWidth, setBarWidth] = React.useState(0);
  const indicator = useRef(new Animated.Value(state.index)).current;

  useEffect(() => {
    Animated.spring(indicator, {
      toValue: state.index,
      useNativeDriver: true,
      damping: 18,
      stiffness: 220,
      mass: 0.9,
    }).start();
  }, [state.index, indicator]);

  const tabWidth = barWidth / TABS.length;
  const translateX = indicator.interpolate({
    inputRange: TABS.map((_, i) => i),
    outputRange: TABS.map((_, i) => i * tabWidth + 10),
  });

  const onLayout = (e: LayoutChangeEvent) =>
    setBarWidth(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}
    >
      {barWidth > 0 && (
        <Animated.View
          style={[
            styles.indicator,
            { width: tabWidth - 20, transform: [{ translateX }] },
          ]}
        />
      )}
      {state.routes.map((route: any, index: number) => {
        const tab = TABS[index];
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={tab.label}
            onPress={() => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={styles.tab}
          >
            <View>
              <Ionicons
                name={focused ? tab.activeIcon : tab.icon}
                size={23}
                color={focused ? colors.goldBright : colors.muted}
              />
              {tab.name === "cart" && count > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{count}</Text>
                </View>
              )}
            </View>
            <Text
              numberOfLines={1}
              style={[styles.label, focused && styles.labelActive]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Menu" }} />
      <Tabs.Screen name="cart" options={{ title: "Table" }} />
      <Tabs.Screen name="orders" options={{ title: "Orders" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: "rgba(4,26,20,0.97)",
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 10,
    paddingHorizontal: 4,
  },
  indicator: {
    position: "absolute",
    top: 6,
    left: 0,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(201,164,92,0.16)",
    borderWidth: 1,
    borderColor: "rgba(201,164,92,0.4)",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 4,
    minHeight: 52,
  },
  label: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  labelActive: { color: colors.goldBright, fontWeight: "800" },
  badge: {
    position: "absolute", top: -6, right: -12,
    minWidth: 19, height: 19, borderRadius: 10,
    backgroundColor: colors.gold,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 5,
  },
  badgeText: { color: colors.bgDeep, fontSize: 11, fontWeight: "900" },
});
