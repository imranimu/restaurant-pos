import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { cardBrand, formatCardNumber, maskCardNumber } from "../lib/logic";
import { colors } from "../lib/theme";

const BRAND_STYLE: Record<string, { bg: string; label: string }> = {
  Visa: { bg: "#1a3a8f", label: "VISA" },
  Mastercard: { bg: "#3a3a3f", label: "Mastercard" },
  Amex: { bg: "#0f766e", label: "AMEX" },
  Discover: { bg: "#9a4a12", label: "Discover" },
};

export function PaymentCard({
  number, holder, expiry, cvc, revealed, onToggleReveal, showBack,
}: {
  number: string;
  holder: string;
  expiry: string;
  cvc: string;
  revealed: boolean;
  onToggleReveal: () => void;
  showBack: boolean;
}) {
  const flip = useRef(new Animated.Value(0)).current;
  const brand = cardBrand(number);
  const style = brand ? BRAND_STYLE[brand] : null;
  const digits = number.replace(/\D/g, "");

  useEffect(() => {
    Animated.timing(flip, {
      toValue: showBack ? 1 : 0,
      duration: 520,
      useNativeDriver: true,
    }).start();
  }, [showBack, flip]);

  const frontRotate = flip.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });
  const backRotate = flip.interpolate({
    inputRange: [0, 1],
    outputRange: ["180deg", "360deg"],
  });

  const displayNumber = digits
    ? revealed
      ? formatCardNumber(digits)
      : maskCardNumber(digits)
    : "•••• •••• •••• ••••";

  return (
    <View>
      <View style={styles.cardWrap}>
        <Animated.View
          style={[
            styles.card,
            { backgroundColor: style?.bg || "#123c30" },
            { transform: [{ perspective: 900 }, { rotateY: frontRotate }] },
          ]}
        >
          <View style={styles.cardTop}>
            <Ionicons name="wifi-outline" size={22} color="rgba(255,255,255,0.75)" />
            <Text style={styles.brand}>{style ? style.label : "CARD"}</Text>
          </View>
          <View style={styles.chip} />
          <Text style={styles.cardNumber} numberOfLines={1} adjustsFontSizeToFit>
            {displayNumber}
          </Text>
          <View style={styles.cardBottom}>
            <View style={styles.cardField}>
              <Text style={styles.cardLabel}>CARD HOLDER</Text>
              <Text style={styles.cardValue} numberOfLines={1}>
                {(holder || "YOUR NAME").toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.cardLabel}>EXPIRES</Text>
              <Text style={styles.cardValue}>{expiry || "MM/YY"}</Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.card,
            styles.cardBack,
            { backgroundColor: style?.bg || "#123c30" },
            { transform: [{ perspective: 900 }, { rotateY: backRotate }] },
          ]}
        >
          <View style={styles.stripe} />
          <View style={styles.signatureRow}>
            <View style={styles.signature}>
              <Text style={styles.signatureText} numberOfLines={1}>
                {(holder || "").toUpperCase()}
              </Text>
            </View>
            <View style={styles.cvcBox}>
              <Text style={styles.cvcLabel}>CVC</Text>
              <Text style={styles.cvcDots}>{"•".repeat(Math.max(3, cvc.length))}</Text>
            </View>
          </View>
          <Text style={styles.backNote}>
            Demo card view — your full number and CVC never leave this phone.
          </Text>
        </Animated.View>
      </View>

      <Pressable
        onPress={onToggleReveal}
        accessibilityLabel={revealed ? "Hide card number" : "Show card number"}
        style={styles.revealBtn}
      >
        <Ionicons
          name={revealed ? "eye-off-outline" : "eye-outline"}
          size={18}
          color={colors.goldBright}
        />
        <Text style={styles.revealText}>
          {revealed ? "Hide number" : "Show number"}
        </Text>
        <Ionicons name="lock-closed" size={13} color={colors.faint} />
        <Text style={styles.secureText}>Secure view</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrap: { height: 212 },
  card: {
    position: "absolute", top: 0, left: 0, right: 0, height: 212,
    borderRadius: 20, padding: 20, justifyContent: "space-between",
    backfaceVisibility: "hidden",
    borderWidth: 1, borderColor: "rgba(201,164,92,0.5)",
  },
  cardBack: { padding: 0, justifyContent: "flex-start" },
  cardTop: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  brand: { color: "#fff", fontSize: 19, fontWeight: "900", letterSpacing: 1 },
  chip: {
    width: 46, height: 34, borderRadius: 7,
    backgroundColor: "#d9b96a", borderWidth: 1, borderColor: "#a8873f",
  },
  cardNumber: {
    color: "#fff", fontSize: 23, fontWeight: "700", letterSpacing: 2,
  },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  cardField: { flex: 1 },
  cardLabel: { color: "rgba(255,255,255,0.6)", fontSize: 10, letterSpacing: 1.2 },
  cardValue: { color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 3 },
  stripe: { height: 44, backgroundColor: "#111", marginTop: 22 },
  signatureRow: {
    flexDirection: "row", gap: 12, paddingHorizontal: 20, marginTop: 22,
    alignItems: "stretch",
  },
  signature: {
    flex: 1, backgroundColor: "#f4ead2", borderRadius: 6,
    justifyContent: "center", paddingHorizontal: 12, minHeight: 44,
  },
  signatureText: { color: "#334155", fontStyle: "italic", fontSize: 14 },
  cvcBox: {
    backgroundColor: "#fff", borderRadius: 6, paddingHorizontal: 12,
    alignItems: "center", justifyContent: "center", minWidth: 72,
  },
  cvcLabel: { color: "#64748b", fontSize: 9, letterSpacing: 1 },
  cvcDots: { color: "#111", fontSize: 17, fontWeight: "800" },
  backNote: {
    color: "rgba(255,255,255,0.65)", fontSize: 12,
    paddingHorizontal: 20, marginTop: 18, lineHeight: 17,
  },
  revealBtn: {
    flexDirection: "row", alignItems: "center", gap: 7,
    alignSelf: "center", paddingVertical: 12, paddingHorizontal: 14,
  },
  revealText: { color: colors.goldBright, fontWeight: "700", fontSize: 14 },
  secureText: { color: colors.faint, fontSize: 12.5 },
});
