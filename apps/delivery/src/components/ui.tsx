import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from "react-native";
import { money, paymentBadge, statusLabel, type CashOrder } from "../lib/logic";
import { colors, radius } from "../lib/theme";
import type { Assignment } from "../lib/types";

export function PrimaryButton({
  title, icon, onPress, loading, disabled, danger,
}: {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.primary,
        danger && styles.primaryDanger,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.bgDeep} />
      ) : (
        <>
          {!!icon && <Ionicons name={icon} size={21} color={colors.bgDeep} />}
          <Text style={styles.primaryText}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function GhostButton({
  title, icon, onPress, disabled,
}: {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.ghost, disabled && styles.disabled, pressed && styles.pressed,
      ]}
    >
      {!!icon && <Ionicons name={icon} size={20} color={colors.goldBright} />}
      <Text style={styles.ghostText}>{title}</Text>
    </Pressable>
  );
}

export function Field({
  label, error, ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={colors.faint}
        style={[styles.field, !!error && styles.fieldError]}
      />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

export function StatusChip({ status }: { status: string }) {
  const tone =
    status === "delivered" ? styles.chipDone
    : status === "cancelled" ? styles.chipBad
    : status === "assigned" ? styles.chipNew
    : styles.chipActive;
  return (
    <View style={[styles.chip, tone]}>
      <Text style={styles.chipText}>{statusLabel(status)}</Text>
    </View>
  );
}

export function PaymentBadge({ order }: { order: CashOrder }) {
  const collect = paymentBadge(order).startsWith("Collect cash");
  return (
    <View style={[styles.payBadge, collect ? styles.payCollect : styles.payPaid]}>
      <Ionicons
        name={collect ? "cash-outline" : "card-outline"}
        size={15}
        color={collect ? "#ffd98a" : colors.success}
      />
      <Text style={[styles.payText, collect && styles.payTextCollect]}>
        {paymentBadge(order)}
      </Text>
    </View>
  );
}

export function OrderCard({
  assignment, isNew, onPress,
}: {
  assignment: Assignment;
  isNew?: boolean;
  onPress: () => void;
}) {
  const order = assignment.order;
  if (!order) return null;
  const itemCount = (order.items || []).reduce((s, i) => s + i.quantity, 0);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, isNew && styles.cardNew, pressed && styles.pressed]}
    >
      <View style={styles.cardTop}>
        <Text style={styles.orderNo}>{order.order_number}</Text>
        <StatusChip status={assignment.status} />
      </View>
      {!!isNew && (
        <View style={styles.newBadge}>
          <Ionicons name="notifications" size={13} color={colors.bgDeep} />
          <Text style={styles.newBadgeText}>NEW ASSIGNMENT</Text>
        </View>
      )}
      <Text style={styles.customer}>{order.customer_name}</Text>
      <Text style={styles.address} numberOfLines={2}>
        {[order.address, order.postcode].filter(Boolean).join(", ")}
      </Text>
      <View style={styles.cardBottom}>
        <Text style={styles.meta}>
          {itemCount} item{itemCount === 1 ? "" : "s"} · {money(order.total)}
        </Text>
        <PaymentBadge order={order} />
      </View>
    </Pressable>
  );
}

export function EmptyState({
  icon, title, text, actionTitle, onAction,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  actionTitle?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={44} color={colors.gold} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
      {!!actionTitle && !!onAction && (
        <View style={styles.emptyAction}>
          <GhostButton title={actionTitle} onPress={onAction} />
        </View>
      )}
    </View>
  );
}

export function SummaryCard({
  label, value, icon,
}: {
  label: string; value: string; icon: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.summary}>
      <Ionicons name={icon} size={20} color={colors.goldBright} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 56, borderRadius: radius.md, backgroundColor: colors.gold,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9,
    paddingHorizontal: 18,
  },
  primaryDanger: { backgroundColor: colors.danger },
  primaryText: { color: colors.bgDeep, fontSize: 16.5, fontWeight: "900" },
  ghost: {
    minHeight: 52, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.surfaceSoft,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingHorizontal: 16,
  },
  ghostText: { color: colors.cream, fontSize: 15.5, fontWeight: "700" },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.82 },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { color: colors.muted, fontSize: 13, fontWeight: "700", marginBottom: 7 },
  field: {
    minHeight: 54, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.line, backgroundColor: "rgba(0,0,0,0.25)",
    color: colors.cream, fontSize: 16, paddingHorizontal: 15,
  },
  fieldError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: 13, marginTop: 6 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1 },
  chipNew: { backgroundColor: "rgba(227,195,126,0.18)", borderColor: colors.gold },
  chipActive: { backgroundColor: "rgba(143,214,168,0.14)", borderColor: colors.success },
  chipDone: { backgroundColor: "rgba(255,248,231,0.1)", borderColor: colors.faint },
  chipBad: { backgroundColor: "rgba(255,157,138,0.14)", borderColor: colors.danger },
  chipText: { color: colors.cream, fontSize: 12, fontWeight: "800" },
  payBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1,
  },
  payPaid: { borderColor: colors.success, backgroundColor: "rgba(143,214,168,0.1)" },
  payCollect: { borderColor: "#ffd98a", backgroundColor: "rgba(255,217,138,0.13)" },
  payText: { color: colors.success, fontSize: 12.5, fontWeight: "800" },
  payTextCollect: { color: "#ffd98a" },
  card: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    backgroundColor: colors.surface, padding: 16, marginBottom: 12,
  },
  cardNew: { borderColor: colors.goldBright, borderWidth: 2 },
  cardTop: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", gap: 10, marginBottom: 8,
  },
  orderNo: { color: colors.goldBright, fontSize: 15, fontWeight: "900", flexShrink: 1 },
  newBadge: {
    alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: colors.goldBright, borderRadius: 999,
    paddingHorizontal: 9, paddingVertical: 4, marginBottom: 8,
  },
  newBadgeText: { color: colors.bgDeep, fontSize: 11, fontWeight: "900" },
  customer: { color: colors.cream, fontSize: 18, fontWeight: "800" },
  address: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 3 },
  cardBottom: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    gap: 10, marginTop: 12, flexWrap: "wrap",
  },
  meta: { color: colors.cream, fontSize: 14, fontWeight: "700" },
  empty: { alignItems: "center", paddingVertical: 44, paddingHorizontal: 24 },
  emptyTitle: { color: colors.cream, fontSize: 19, fontWeight: "900", marginTop: 14, textAlign: "center" },
  emptyText: { color: colors.muted, fontSize: 14.5, lineHeight: 21, marginTop: 8, textAlign: "center" },
  emptyAction: { marginTop: 18, alignSelf: "stretch" },
  summary: {
    flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md,
    backgroundColor: colors.surfaceSoft, paddingVertical: 14, paddingHorizontal: 8,
    alignItems: "center", gap: 4,
  },
  summaryValue: { color: colors.cream, fontSize: 19, fontWeight: "900" },
  summaryLabel: { color: colors.muted, fontSize: 11.5, fontWeight: "700", textAlign: "center" },
});
