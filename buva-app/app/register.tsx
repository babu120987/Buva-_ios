import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useAuth } from "../src/auth";
import { colors, space } from "../src/theme";
import { Button, Field, Notice, T } from "../src/ui";

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const digits = form.phone.replace(/\D/g, "");
    if (form.fullName.trim().length < 2) return setError("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Enter a valid email.");
    if (digits.length < 10 || digits.length > 15) return setError("Enter a valid phone number.");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    setError(null);
    try {
      await register({ fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: space(6) }} keyboardShouldPersistTaps="handled">
        <T variant="title" style={{ marginBottom: space(6) }}>Join BUVA</T>
        {error ? <Notice tone="error" text={error} /> : null}
        <Field label="Full name" value={form.fullName} onChangeText={set("fullName")} autoComplete="name" />
        <Field label="Email" value={form.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label="Phone" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" />
        <Field label="Password (8+ characters)" value={form.password} onChangeText={set("password")} secureTextEntry autoComplete="new-password" />
        <Button label="Create account" onPress={submit} loading={busy} style={{ marginTop: space(2) }} />
        <Button label="I already have an account" kind="line" onPress={() => router.replace("/login")} style={{ marginTop: space(3) }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
