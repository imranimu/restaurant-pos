import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated, Pressable, StyleSheet, Text, View, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../src/lib/store";
import { colors } from "../../src/lib/theme";

const TABS = [
  { name: "index", label: "Today", icon: "bicycle-outline" as const },
  { name: "history", label: "History", icon: "calendar-outline" as const },
  { name: "profile", label: "Profile", icon: "person-outline" as const },
];

function TabBar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tabWidth = (width - 8) / TABS.length;
  const anim = useRef(new Animated.Value(state.index)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: state.index, useNativeDriver: true, friction: 9, tension: 90,
    }).start();
  }, [state.index, anim]);

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <Animated.View
        style={[
          styles.indicator,
          {
            width: tabWidth - 12,
            transform: [{
              translateX: anim.interpolate({
                inputRange: TABS.map((_, i) => i),
                outputRange: TABS.map((_, i) => 4 + i * tabWidth + 6),
              }),
            }],
          },
        ]}
      />
      {state.routes.map((route: any, index: number) => {
        const tab = TABS.find((t) => t.name === route.name) || TABS[0];
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            onPress={() => {
              const event = navigation.emit({
                type: "tabPress", target: route.key, canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
            }}
            style={styles.tab}
          >
            <Ionicons
              name={tab.icon} size={23}
              color={focused ? colors.goldBright : colors.muted}
            />
            <Text numberOfLines={1} style={[styles.label, focused && styles.labelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { ready, profile } = useStore();
  const router = useRouter();

  useEffect(() => {
    if (ready && !profile) router.replace("/login");
  }, [ready, profile, router]);

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: "Today" }} />
      <Tabs.Screen name="history" options={{ title: "History" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row", backgroundColor: "rgba(4,26,20,0.97)",
    borderTopWidth: 1, borderTopColor: colors.line,
    paddingTop: 10, paddingHorizontal: 4,
  },
  indicator: {
    position: "absolute", top: 6, left: 0, height: 52, borderRadius: 16,
    backgroundColor: "rgba(201,164,92,0.16)",
    borderWidth: 1, borderColor: "rgba(201,164,92,0.4)",
  },
  tab: {
    flex: 1, alignItems: "center", justifyContent: "center",
    gap: 3, paddingVertical: 4, minHeight: 52,
  },
  label: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  labelActive: { color: colors.goldBright, fontWeight: "800" },
});
