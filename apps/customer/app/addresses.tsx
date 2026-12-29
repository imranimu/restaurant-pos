import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { EmptyState, Field, PrimaryButton } from "../src/components/ui";
import { api, firstError } from "../src/lib/api";
import { useStore } from "../src/lib/store";
import { colors, radius } from "../src/lib/theme";
import type { Address } from "../src/lib/types";

export default function AddressesScreen() {
  const router = useRouter();
  const { user } = useStore();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("Home");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      setAddresses(await api.addresses());
      setError(null);
    } catch (err) {
      setError(firstError(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const save = async () => {
    if (!line1.trim() || !postcode.trim()) {
      Alert.alert("Address incomplete", "Please enter the address line and postcode.");
      return;
    }
    setBusy(true);
    try {
      await api.createAddress({
        label: label.trim() || "Home",
        line1: line1.trim(),
        city: city.trim() || null,
        postcode: postcode.trim().toUpperCase(),
        is_default: addresses.length === 0,
      });
      setLine1("");
      setCity("");
      setPostcode("");
      setShowForm(false);
      await load();
    } catch (err) {
      Alert.alert("Could not save address", firstError(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = (address: Address) => {
    Alert.alert("Delete address?", `${address.label} — ${address.line1}`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.deleteAddress(address.id);
            await load();
          } catch (err) {
            Alert.alert("Could not delete", firstError(err));
          }
        },
      },
    ]);
  };

  if (!user) {
    return (
      <View style={[styles.screen, styles.content]}>
        <EmptyState
          icon="location-outline"
          title="Sign in for your address book"
        />
        <PrimaryButton title="Sign in" onPress={() => router.push("/auth")} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.gold} />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading && addresses.length === 0 ? (
          <ActivityIndicator size="large" color={colors.gold} style={styles.spinner} />
        ) : error ? (
          <EmptyState icon="cloud-offline-outline" title="Could not load addresses" text={error} />
        ) : addresses.length === 0 && !showForm ? (
          <EmptyState
            icon="location-outline"
            title="No saved addresses"
            text="Save your home address for faster checkout."
          />
        ) : (
          addresses.map((address) => (
            <View key={address.id} style={styles.card}>
              <Ionicons name="location" size={22} color={colors.gold} />
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>
                  {address.label}
                  {address.is_default ? "  ·  Default" : ""}
                </Text>
                <Text style={styles.cardMeta}>
                  {address.line1}
                  {address.line2 ? `, ${address.line2}` : ""}
                  {address.city ? `, ${address.city}` : ""} {address.postcode}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={`Delete ${address.label}`}
                onPress={() => remove(address)}
                style={styles.deleteBtn}
              >
                <Ionicons name="trash-outline" size={19} color={colors.danger} />
              </Pressable>
            </View>
          ))
        )}

        {showForm ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>New address</Text>
            <Field label="Label" value={label} onChangeText={setLabel} placeholder="Home" autoCapitalize="words" />
            <Field label="Address line" value={line1} onChangeText={setLine1} placeholder="1 Demo Street" autoCapitalize="words" />
            <Field label="City" value={city} onChangeText={setCity} placeholder="London" autoCapitalize="words" />
            <Field
              label="Postcode"
              value={postcode}
              onChangeText={setPostcode}
              placeholder="E1 1AA"
              autoCapitalize="characters"
            />
            <PrimaryButton title="Save address" icon="save-outline" loading={busy} onPress={save} />
            <Pressable onPress={() => setShowForm(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <PrimaryButton
            title="Add an address"
            icon="add-circle-outline"
            onPress={() => setShowForm(true)}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 44 },
  spinner: { marginVertical: 50 },
  card: {
    flexDirection: "row", alignItems: "center", gap: 13,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    padding: 16, marginBottom: 12, backgroundColor: colors.surfaceSoft,
  },
  cardText: { flex: 1, gap: 3 },
  cardTitle: { color: colors.cream, fontSize: 16, fontWeight: "800" },
  cardMeta: { color: colors.muted, fontSize: 13.5, lineHeight: 19 },
  deleteBtn: { padding: 8 },
  form: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg,
    padding: 18, backgroundColor: colors.surfaceSoft, marginTop: 6,
  },
  formTitle: { color: colors.cream, fontSize: 18, fontWeight: "800", marginBottom: 16 },
  cancelBtn: { alignItems: "center", paddingVertical: 14 },
  cancelText: { color: colors.muted, fontWeight: "700", fontSize: 15 },
});
