import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { API_BASE } from "../../src/api";
import { useAuth } from "../../src/auth";
import { inr, orderStatusLabel, shortDate } from "../../src/format";
import { colors, fonts, space } from "../../src/theme";
import { Button, Divider, Loading, T } from "../../src/ui";

export default function AccountScreen() {
  const { ready, signedIn, account, accountLoading, logout, refreshAccount } = useAuth();

  useFocusEffect(useCallback(() => { if (signedIn) refreshAccount(); }, [signedIn]));

  if (!ready || accountLoading) return <Loading />;

  if (!signedIn || !account) {
    return (
      <View style={s.signedOut}>
        <Text style={s.logo}>BUVA</Text>
        <T variant="muted" style={{ textAlign: "center", marginVertical: space(4) }}>
          Sign in to track orders, save addresses and earn BUVA points.
        </T>
        <Button label="Sign in" onPress={() => router.push("/login")} style={{ alignSelf: "stretch" }} />
        <Button label="Create account" kind="line" onPress={() => router.push("/register")} style={{ alignSelf: "stretch", marginTop: space(3) }} />
        <Links />
      </View>
    );
  }

  const { customer, orders, addresses } = account;
  const address = addresses.find((a) => a.isDefault) || addresses[0];

  return (
    <ScrollView
      contentContainerStyle={{ padding: space(5), paddingBottom: space(12) }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refreshAccount} tintColor={colors.plum} />}
    >
      <T variant="eyebrow">Signed in as</T>
      <T variant="title">{customer.fullName}</T>
      <T variant="muted">{customer.email}{customer.phone ? ` · ${customer.phone}` : ""}</T>

      {address ? (
        <View style={s.card}>
          <T variant="eyebrow">Default address</T>
          <T style={{ marginTop: space(1) }}>
            {address.recipientName}, {address.line1}{address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.state} {address.postalCode}
          </T>
        </View>
      ) : null}

      <Divider />
      <T variant="heading">Orders</T>
      {orders.length === 0 ? <T variant="muted" style={{ marginTop: space(2) }}>No orders yet.</T> : null}
      {orders.map((o) => (
        <Pressable
          key={o.id}
          style={s.order}
          disabled={!o.trackingUrl}
          onPress={() => o.trackingUrl && Linking.openURL(o.trackingUrl)}
        >
          <View style={{ flex: 1 }}>
            <Text style={s.orderNo}>{o.orderNumber}</Text>
            <T variant="small">{shortDate(o.createdAt)} · {o.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"}{o.paymentStatus === "pending" ? " (awaiting payment)" : ""}</T>
            {o.courierName || o.trackingNumber ? (
              <T variant="small">{[o.courierName, o.trackingNumber].filter(Boolean).join(" · ")}{o.trackingUrl ? " — tap to track" : ""}</T>
            ) : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.amount}>{inr(o.totalPaise)}</Text>
            <Text style={[s.status, o.status === "cancelled" && { color: colors.err }, o.status === "delivered" && { color: colors.ok }]}>
              {orderStatusLabel(o.status)}
            </Text>
          </View>
        </Pressable>
      ))}

      <Divider />
      <Links />
      <Button
        label="Sign out"
        kind="line"
        style={{ marginTop: space(6) }}
        onPress={() => Alert.alert("Sign out?", undefined, [
          { text: "Cancel", style: "cancel" },
          { text: "Sign out", style: "destructive", onPress: logout }
        ])}
      />
    </ScrollView>
  );
}

function Links() {
  const open = (path: string) => Linking.openURL(`${API_BASE}${path}`);
  return (
    <View style={{ marginTop: space(6), alignSelf: "stretch" }}>
      {[
        { label: "Invoices, returns & wishlist on buva.shop", icon: "globe-outline" as const, path: "/" },
        { label: "Contact BUVA", icon: "chatbubble-ellipses-outline" as const, path: "/#contact" }
      ].map((l) => (
        <Pressable key={l.label} onPress={() => open(l.path)} style={s.link}>
          <Ionicons name={l.icon} size={18} color={colors.plum} />
          <Text style={s.linkText}>{l.label}</Text>
          <Ionicons name="open-outline" size={14} color={colors.muted} />
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  signedOut: { flex: 1, alignItems: "center", justifyContent: "center", padding: space(8) },
  logo: { fontFamily: fonts.serif, fontSize: 40, letterSpacing: 12, color: colors.plum },
  card: { backgroundColor: colors.cream, padding: space(4), marginTop: space(4) },
  order: { flexDirection: "row", paddingVertical: space(3), borderBottomWidth: 1, borderBottomColor: colors.line },
  orderNo: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink },
  amount: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink },
  status: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.gold, marginTop: 2 },
  link: { flexDirection: "row", alignItems: "center", paddingVertical: space(3) },
  linkText: { flex: 1, marginLeft: space(3), fontFamily: fonts.sansMedium, fontSize: 14, color: colors.plum }
});
