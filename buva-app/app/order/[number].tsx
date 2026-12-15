import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { useAuth } from "../../src/auth";
import { colors, space } from "../../src/theme";
import { Button, T } from "../../src/ui";

export default function OrderPlaced() {
  const { number, method } = useLocalSearchParams<{ number: string; method?: string }>();
  const { signedIn } = useAuth();
  return (
    <View style={{ flex: 1, padding: space(6), alignItems: "center", justifyContent: "center", backgroundColor: colors.paper }}>
      <Ionicons name="checkmark-circle" size={64} color={colors.ok} />
      <T variant="title" style={{ marginTop: space(4), textAlign: "center" }}>Thank you</T>
      <T style={{ textAlign: "center", marginTop: space(2) }}>Your order {number} is placed.</T>
      <T variant="muted" style={{ textAlign: "center", marginTop: space(2) }}>
        {method === "razorpay" ? "Payment received. " : "Please keep cash ready on delivery. "}
        We've emailed your confirmation{signedIn ? " and you can track it under Account → Orders." : "."}
      </T>
      <Button label="Continue shopping" style={{ marginTop: space(8), alignSelf: "stretch" }} onPress={() => router.replace("/")} />
      {signedIn ? <Button label="View my orders" kind="line" style={{ marginTop: space(3), alignSelf: "stretch" }} onPress={() => router.replace("/account")} /> : null}
    </View>
  );
}
