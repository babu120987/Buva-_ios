import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { api, assetUrl } from "../../src/api";
import { useAuth } from "../../src/auth";
import { useCart } from "../../src/cart";
import { inr, productSubtitle } from "../../src/format";
import { colors, fonts, space } from "../../src/theme";
import type { Quote, StoreCoupon } from "../../src/types";
import { Button, Divider, Field, Loading, Notice, T } from "../../src/ui";

export default function Bag() {
  const { cart, loading, setQuantity, remove, refresh } = useCart();
  const { signedIn } = useAuth();
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const token = cart?.sessionToken;
  const itemsKey = cart?.items.map((i) => `${i.productId}:${i.quantity}`).join(",");

  const quote = useQuery({
    queryKey: ["quote", token, itemsKey, couponCode, signedIn],
    enabled: !!token && !!cart?.items.length,
    queryFn: () => api<{ quote: Quote }>(`/carts/${token}/quote`, { method: "POST", body: { couponCode } })
  });
  const coupons = useQuery({
    queryKey: ["coupons", token, itemsKey],
    enabled: !!token && !!cart?.items.length,
    queryFn: () => api<{ coupons: StoreCoupon[] }>(`/coupons/available?sessionToken=${token}`, { auth: false })
  });

  const change = async (productId: string, quantity: number) => {
    setBusy(productId);
    try {
      if (quantity <= 0) await remove(productId);
      else await setQuantity(productId, quantity);
    } catch (error) {
      Alert.alert("Couldn't update bag", (error as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Loading />;

  if (!cart || cart.items.length === 0) {
    return (
      <View style={s.empty}>
        <T variant="heading">Your bag is empty</T>
        <T variant="muted" style={{ textAlign: "center", marginVertical: space(3) }}>Find a scent you'll keep coming back to.</T>
        <Button label="Shop perfumes" onPress={() => router.push("/shop")} />
      </View>
    );
  }

  const q = quote.data?.quote;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: space(5), paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.plum} />}
        keyboardShouldPersistTaps="handled"
      >
        {cart.items.map((item) => (
          <View key={item.productId} style={s.item}>
            <Pressable onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: item.slug } })}>
              <Image source={assetUrl(item.imageUrl)} style={s.thumb} contentFit="cover" />
            </Pressable>
            <View style={{ flex: 1, marginLeft: space(3) }}>
              <Text style={s.name}>{item.name}</Text>
              <T variant="small">{productSubtitle(item)}</T>
              <View style={[s.row, { marginTop: space(2) }]}>
                <Pressable style={s.step} onPress={() => change(item.productId, item.quantity - 1)} disabled={busy === item.productId} accessibilityLabel="Less">
                  <Text style={s.stepText}>−</Text>
                </Pressable>
                <Text style={s.qty}>{item.quantity}</Text>
                <Pressable
                  style={s.step}
                  onPress={() => change(item.productId, item.quantity + 1)}
                  disabled={busy === item.productId || item.quantity >= Math.min(20, item.availableQuantity)}
                  accessibilityLabel="More"
                >
                  <Text style={s.stepText}>+</Text>
                </Pressable>
                <Pressable onPress={() => change(item.productId, 0)} style={{ marginLeft: "auto" }}>
                  <Text style={s.remove}>Remove</Text>
                </Pressable>
              </View>
            </View>
            <Text style={s.line}>{inr(item.lineTotalPaise)}</Text>
          </View>
        ))}

        {q?.comboNudge ? <Notice text={`Add ${q.comboNudge.needed} more to unlock “${q.comboNudge.title}”`} /> : null}
        {q && q.shippingPaise > 0 ? (
          <Notice text={`Add ${inr(q.freeShippingFromPaise - q.subtotalPaise)} more for free delivery`} />
        ) : null}

        <Divider />
        <T variant="eyebrow">Coupon</T>
        {coupons.data?.coupons.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space(2) }}>
            {coupons.data.coupons.map((c) => (
              <Pressable
                key={c.code}
                onPress={() => { if (c.eligible) { setCouponCode(c.code); setCouponInput(c.code); } }}
                style={[s.coupon, couponCode === c.code && { borderColor: colors.gold, backgroundColor: colors.cream }, !c.eligible && { opacity: 0.55 }]}
              >
                <Text style={s.couponCode}>{c.code}</Text>
                <Text style={s.couponLabel}>{c.label}</Text>
                {!c.eligible ? <Text style={s.couponSmall}>Add {inr(c.shortfallPaise)} more</Text> : null}
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <View style={[s.row, { marginTop: space(3), alignItems: "flex-start" }]}>
          <View style={{ flex: 1, marginRight: space(2) }}>
            <Field
              label="Have a code?"
              value={couponInput}
              onChangeText={(t) => setCouponInput(t.toUpperCase())}
              autoCapitalize="characters"
              placeholder="WELCOME10"
              error={couponCode && q?.couponError ? q.couponError : null}
            />
          </View>
          <Button
            label={couponCode && couponCode === couponInput.trim() ? "Remove" : "Apply"}
            kind="line"
            style={{ marginTop: 22, height: 48 }}
            onPress={() => {
              if (couponCode && couponCode === couponInput.trim()) { setCouponCode(null); setCouponInput(""); }
              else setCouponCode(couponInput.trim() || null);
            }}
          />
        </View>

        <Divider />
        <Row label="Subtotal" value={inr(q?.subtotalPaise ?? cart.subtotalPaise)} />
        {q?.couponDiscountPaise ? <Row label={`Coupon ${q.couponCode}`} value={`− ${inr(q.couponDiscountPaise)}`} good /> : null}
        {q?.comboDiscountPaise ? <Row label={q.comboTitle || "Combo offer"} value={`− ${inr(q.comboDiscountPaise)}`} good /> : null}
        {q ? <Row label="Delivery" value={q.shippingPaise ? inr(q.shippingPaise) : "Free"} /> : null}
        {q?.notes.map((n) => <T key={n} variant="small" style={{ marginTop: space(1) }}>{n}</T>)}
        <View style={[s.row, { justifyContent: "space-between", marginTop: space(3) }]}>
          <T variant="bold">Total</T>
          <Text style={s.total}>{q ? inr(q.totalPaise) : "…"}</Text>
        </View>
        {q && q.pointsToEarn > 0 ? <T variant="small" style={{ marginTop: space(1) }}>You'll earn {q.pointsToEarn} BUVA points</T> : null}
      </ScrollView>

      <View style={s.bar}>
        <Button
          label="Checkout"
          icon="lock-closed-outline"
          onPress={() => router.push({ pathname: "/checkout", params: couponCode ? { coupon: couponCode } : {} })}
        />
      </View>
    </View>
  );
}

function Row({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <View style={[s.row, { justifyContent: "space-between", marginTop: space(2) }]}>
      <T variant="muted">{label}</T>
      <Text style={[s.rowValue, good && { color: colors.ok }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: space(8) },
  item: { flexDirection: "row", paddingBottom: space(4), marginBottom: space(4), borderBottomWidth: 1, borderBottomColor: colors.line },
  thumb: { width: 76, height: 92, backgroundColor: colors.cream },
  name: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink },
  line: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink, marginLeft: space(2) },
  step: { width: 32, height: 32, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
  stepText: { fontSize: 18, color: colors.ink },
  qty: { width: 34, textAlign: "center", fontFamily: fonts.sansBold, color: colors.ink },
  remove: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.muted, textDecorationLine: "underline" },
  coupon: { borderWidth: 1, borderStyle: "dashed", borderColor: colors.line, padding: space(3), marginRight: space(2), minWidth: 120, backgroundColor: colors.white },
  couponCode: { fontFamily: fonts.sansBold, fontSize: 13, letterSpacing: 1.2, color: colors.plum },
  couponLabel: { fontFamily: fonts.sans, fontSize: 12, color: colors.ink, marginTop: 2 },
  couponSmall: { fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 2 },
  rowValue: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink },
  total: { fontFamily: fonts.sansBold, fontSize: 20, color: colors.ink },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, padding: space(4), backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line }
});
