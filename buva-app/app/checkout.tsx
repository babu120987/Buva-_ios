import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { api } from "../src/api";
import { useAuth } from "../src/auth";
import { useCart } from "../src/cart";
import { inr } from "../src/format";
import { colors, fonts, space } from "../src/theme";
import type { CheckoutResult, Quote } from "../src/types";
import { Button, Divider, Field, Loading, Notice, T } from "../src/ui";

type Form = {
  customerName: string; email: string; phone: string;
  line1: string; line2: string; city: string; state: string; postalCode: string;
  customerNotes: string; giftMessage: string;
};

const EMPTY: Form = { customerName: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "", customerNotes: "", giftMessage: "" };

export default function Checkout() {
  const { coupon } = useLocalSearchParams<{ coupon?: string }>();
  const { cart, reset } = useCart();
  const { signedIn, account } = useAuth();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay">("cod");
  const [giftWrap, setGiftWrap] = useState(false);
  const [usePoints, setUsePoints] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  const payments = useQuery({
    queryKey: ["payments-config"],
    queryFn: () => api<{ razorpay: { configured: boolean; keyId: string | null } }>("/payments/config", { auth: false })
  });
  const razorpayOn = !!payments.data?.razorpay.configured;
  useEffect(() => { if (razorpayOn) setPaymentMethod("razorpay"); }, [razorpayOn]);

  // Prefill from the signed-in account and its default address
  useEffect(() => {
    if (!account || prefilled) return;
    const a = account.addresses.find((x) => x.isDefault) || account.addresses[0];
    setForm((f) => ({
      ...f,
      customerName: account.customer.fullName || "",
      email: account.customer.email || "",
      phone: a?.phone || account.customer.phone || "",
      line1: a?.line1 || "", line2: a?.line2 || "", city: a?.city || "", state: a?.state || "", postalCode: a?.postalCode || ""
    }));
    if (a) setSaveAddress(false);
    setPrefilled(true);
  }, [account, prefilled]);

  const token = cart?.sessionToken;
  const quote = useQuery({
    queryKey: ["checkout-quote", token, cart?.itemCount, coupon, giftWrap, usePoints, signedIn],
    enabled: !!token,
    queryFn: () => api<{ quote: Quote; minRedeemPoints: number }>(`/carts/${token}/quote`, {
      method: "POST",
      body: { couponCode: coupon || null, giftWrap, redeemPoints: usePoints ? 1_000_000 : 0 }
    })
  });
  const q = quote.data?.quote;

  const set = (key: keyof Form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (form.customerName.trim().length < 2) e.customerName = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a valid email";
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) e.phone = "Enter a valid phone number";
    if (form.line1.trim().length < 3) e.line1 = "Enter your house / street";
    if (form.city.trim().length < 2) e.city = "Enter a city";
    if (form.state.trim().length < 2) e.state = "Enter a state";
    if (!/^[1-9][0-9]{5}$/.test(form.postalCode.trim())) e.postalCode = "6-digit PIN code";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const place = async () => {
    if (!token || !validate()) return;
    setPlacing(true);
    try {
      const result = await api<CheckoutResult>(`/carts/${token}/checkout`, {
        method: "POST",
        body: {
          customerName: form.customerName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          shippingAddress: {
            recipientName: form.customerName.trim(),
            line1: form.line1.trim(), line2: form.line2.trim() || undefined,
            city: form.city.trim(), state: form.state.trim(), postalCode: form.postalCode.trim(), countryCode: "IN"
          },
          paymentMethod,
          couponCode: coupon || undefined,
          customerNotes: form.customerNotes.trim() || undefined,
          saveAddress: signedIn && saveAddress,
          giftWrap,
          giftMessage: giftWrap ? form.giftMessage.trim() || undefined : undefined,
          redeemPoints: usePoints && q?.pointsRedeemed ? q.pointsRedeemed : 0
        }
      });
      await reset(); // the server has converted this bag into an order
      queryClient.invalidateQueries({ queryKey: ["account"] });

      if (result.payment) {
        router.replace({
          pathname: "/pay",
          params: {
            orderId: result.order.id,
            orderNumber: result.order.orderNumber,
            keyId: result.payment.keyId,
            providerOrderId: result.payment.providerOrderId,
            amountPaise: String(result.payment.amountPaise),
            name: result.order.customerName,
            email: result.order.email,
            phone: result.order.phone
          }
        });
      } else {
        router.replace({ pathname: "/order/[number]", params: { number: result.order.orderNumber, method: "cod" } });
      }
    } catch (error) {
      Alert.alert("Couldn't place your order", (error as Error).message);
    } finally {
      setPlacing(false);
    }
  };

  if (!cart) return <Loading />;
  if (!cart.items.length) {
    return <View style={{ padding: space(5) }}><Notice text="Your bag is empty." /><Button label="Back to shop" onPress={() => router.replace("/shop")} /></View>;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: space(5), paddingBottom: space(12) }} keyboardShouldPersistTaps="handled">
        {!signedIn ? (
          <Pressable onPress={() => router.push("/login")} style={s.signin}>
            <Ionicons name="person-circle-outline" size={20} color={colors.plum} />
            <Text style={s.signinText}>Sign in for saved addresses and BUVA points</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.plum} />
          </Pressable>
        ) : null}

        <T variant="heading" style={{ marginBottom: space(3) }}>Contact</T>
        <Field label="Full name" value={form.customerName} onChangeText={set("customerName")} autoComplete="name" error={errors.customerName} />
        <Field label="Email" value={form.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
        <Field label="Phone" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" error={errors.phone} />

        <T variant="heading" style={{ marginVertical: space(3) }}>Delivery address</T>
        <Field label="House / street" value={form.line1} onChangeText={set("line1")} autoComplete="street-address" error={errors.line1} />
        <Field label="Area / landmark (optional)" value={form.line2} onChangeText={set("line2")} />
        <View style={s.row}>
          <View style={{ flex: 1, marginRight: space(2) }}><Field label="City" value={form.city} onChangeText={set("city")} error={errors.city} /></View>
          <View style={{ flex: 1 }}><Field label="PIN code" value={form.postalCode} onChangeText={set("postalCode")} keyboardType="number-pad" maxLength={6} error={errors.postalCode} /></View>
        </View>
        <Field label="State" value={form.state} onChangeText={set("state")} placeholder="Tamil Nadu" error={errors.state} />
        {signedIn ? (
          <Toggle label="Save this address to my account" value={saveAddress} onChange={setSaveAddress} />
        ) : null}

        <Divider />
        <T variant="heading" style={{ marginBottom: space(3) }}>Payment</T>
        <Choice
          selected={paymentMethod === "razorpay"}
          disabled={!razorpayOn}
          title="Pay online"
          subtitle={razorpayOn ? "UPI, cards, netbanking (Razorpay)" : "Unavailable right now"}
          onPress={() => setPaymentMethod("razorpay")}
        />
        <Choice selected={paymentMethod === "cod"} title="Cash on delivery" subtitle="Pay when your order arrives" onPress={() => setPaymentMethod("cod")} />

        <Divider />
        <Toggle label={`Gift wrap${q ? ` (+${inr(q.giftWrapFeePaise)})` : ""}`} value={giftWrap} onChange={setGiftWrap} />
        {giftWrap ? <Field label="Gift message (optional)" value={form.giftMessage} onChangeText={set("giftMessage")} maxLength={200} multiline style={{ height: 80, paddingTop: 12 }} /> : null}
        {signedIn && q && q.pointsBalance > 0 ? (
          <Toggle
            label={`Use BUVA points (balance ${q.pointsBalance})`}
            value={usePoints}
            onChange={setUsePoints}
            hint={usePoints && !q.pointsRedeemed ? `You need at least ${quote.data?.minRedeemPoints} redeemable points` : undefined}
          />
        ) : null}
        <Field label="Order notes (optional)" value={form.customerNotes} onChangeText={set("customerNotes")} maxLength={500} />

        <Divider />
        {q ? (
          <>
            <Row label="Subtotal" value={inr(q.subtotalPaise)} />
            {q.couponDiscountPaise ? <Row label={`Coupon ${q.couponCode}`} value={`− ${inr(q.couponDiscountPaise)}`} good /> : null}
            {q.comboDiscountPaise ? <Row label={q.comboTitle || "Combo offer"} value={`− ${inr(q.comboDiscountPaise)}`} good /> : null}
            {q.pointsDiscountPaise ? <Row label={`${q.pointsRedeemed} BUVA points`} value={`− ${inr(q.pointsDiscountPaise)}`} good /> : null}
            {q.giftWrapPaise ? <Row label="Gift wrap" value={inr(q.giftWrapPaise)} /> : null}
            <Row label="Delivery" value={q.shippingPaise ? inr(q.shippingPaise) : "Free"} />
            {q.couponError ? <Notice tone="error" text={q.couponError} /> : null}
            <View style={[s.row, { justifyContent: "space-between", marginTop: space(3) }]}>
              <T variant="bold">To pay</T>
              <Text style={s.total}>{inr(q.totalPaise)}</Text>
            </View>
          </>
        ) : <Loading />}

        <Button
          label={paymentMethod === "razorpay" ? "Continue to payment" : "Place order"}
          icon="lock-closed-outline"
          onPress={place}
          loading={placing}
          style={{ marginTop: space(6) }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Row({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <View style={[s.row, { justifyContent: "space-between", marginTop: space(2) }]}>
      <T variant="muted">{label}</T>
      <Text style={[s.value, good && { color: colors.ok }]}>{value}</Text>
    </View>
  );
}

function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <View style={{ marginBottom: space(3) }}>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <T style={{ flex: 1 }}>{label}</T>
        <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.gold, false: colors.line }} thumbColor={colors.white} />
      </View>
      {hint ? <T variant="small">{hint}</T> : null}
    </View>
  );
}

function Choice({ selected, disabled, title, subtitle, onPress }: {
  selected: boolean; disabled?: boolean; title: string; subtitle: string; onPress: () => void;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={[s.choice, selected && { borderColor: colors.plum, backgroundColor: colors.cream }, disabled && { opacity: 0.5 }]}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
    >
      <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={20} color={colors.plum} />
      <View style={{ marginLeft: space(3), flex: 1 }}>
        <T variant="bold">{title}</T>
        <T variant="small">{subtitle}</T>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  signin: { flexDirection: "row", alignItems: "center", backgroundColor: colors.cream, padding: space(3), marginBottom: space(5) },
  signinText: { flex: 1, marginLeft: space(2), fontFamily: fonts.sansMedium, fontSize: 13, color: colors.plum },
  choice: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, padding: space(4), marginBottom: space(2) },
  value: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink },
  total: { fontFamily: fonts.sansBold, fontSize: 20, color: colors.ink }
});
