import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useAuth } from "../src/auth";
import { colors, space } from "../src/theme";
import { Button, Field, Notice, T } from "../src/ui";

export default function Login() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!identifier.trim() || password.length < 8) {
      setError("Enter your email or phone, and a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(identifier.trim(), password);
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
        <T variant="title" style={{ marginBottom: space(1) }}>Welcome back</T>
        <T variant="muted" style={{ marginBottom: space(6) }}>Use the same account as buva.shop.</T>
        {error ? <Notice tone="error" text={error} /> : null}
        <Field label="Email or phone" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoComplete="username" keyboardType="email-address" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" onSubmitEditing={submit} />
        <Button label="Sign in" onPress={submit} loading={busy} style={{ marginTop: space(2) }} />
        <Button label="New here? Create an account" kind="line" onPress={() => router.replace("/register")} style={{ marginTop: space(3) }} />
        <T variant="small" style={{ marginTop: space(5), textAlign: "center" }}>
          Signed up with Google on the website? Google sign-in is coming to the app soon.
        </T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
