import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle
} from "react-native";
import { assetUrl } from "./api";
import { inr, productSubtitle } from "./format";
import { colors, fonts, space } from "./theme";
import type { Product } from "./types";

export function T({ style, children, numberOfLines, variant = "body" }: {
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  variant?: "body" | "title" | "heading" | "eyebrow" | "muted" | "bold" | "small";
}) {
  return <Text numberOfLines={numberOfLines} style={[styles[variant], style]}>{children}</Text>;
}

export function Button({ label, onPress, kind = "dark", loading, disabled, icon, style }: {
  label: string;
  onPress: () => void;
  kind?: "dark" | "gold" | "line";
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
}) {
  const off = disabled || loading;
  const fg = kind === "dark" ? colors.cream : colors.plumDeep;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        kind === "dark" && { backgroundColor: colors.plum },
        kind === "gold" && { backgroundColor: colors.gold },
        kind === "line" && { borderWidth: 1, borderColor: colors.ink, backgroundColor: "transparent" },
        pressed && !off && { opacity: 0.85 },
        off && { opacity: 0.5 },
        style
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={18} color={kind === "line" ? colors.ink : fg} style={{ marginRight: 8 }} /> : null}
          <Text style={[styles.buttonText, { color: kind === "line" ? colors.ink : fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string | null }) {
  return (
    <View style={{ marginBottom: space(3) }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[styles.input, error ? { borderColor: colors.err } : null, props.style]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function Price({ pricePaise, compareAtPricePaise, size = 16 }: {
  pricePaise: number;
  compareAtPricePaise?: number | null;
  size?: number;
}) {
  const showCompare = compareAtPricePaise && compareAtPricePaise > pricePaise;
  return (
    <View style={[styles.row, { alignItems: "baseline" }]}>
      <Text style={{ fontFamily: fonts.sansBold, fontSize: size, color: colors.ink }}>{inr(pricePaise)}</Text>
      {showCompare ? (
        <>
          <Text style={styles.compare}>{inr(compareAtPricePaise)}</Text>
          <Text style={styles.off}>{Math.round((1 - pricePaise / compareAtPricePaise!) * 100)}% off</Text>
        </>
      ) : null}
    </View>
  );
}

export function Stars({ rating, count, size = 12 }: { rating: number; count?: number; size?: number }) {
  return (
    <View style={styles.row} accessibilityLabel={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          size={size}
          color={colors.gold}
          name={rating >= n ? "star" : rating >= n - 0.5 ? "star-half" : "star-outline"}
        />
      ))}
      {count !== undefined ? <Text style={[styles.small, { marginLeft: 4 }]}>({count})</Text> : null}
    </View>
  );
}

export function ProductCard({ product, width }: { product: Product; width: number }) {
  const soldOut = product.availableQuantity <= 0;
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: product.slug } })}
      style={({ pressed }) => [{ width, marginBottom: space(5) }, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${inr(product.pricePaise)}`}
    >
      <View style={[styles.cardImage, { height: width * 1.2 }]}>
        <Image
          source={assetUrl(product.imageUrl)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          accessibilityLabel={product.imageAlt || product.name}
        />
        {product.dealTitle ? <Text style={[styles.pill, { backgroundColor: colors.wine }]}>DEAL</Text> : null}
        {soldOut ? <Text style={[styles.pill, { backgroundColor: colors.muted }]}>SOLD OUT</Text> : null}
      </View>
      <T variant="eyebrow" style={{ marginTop: space(2), marginBottom: 2, color: colors.gold }}>{product.scentFamily}</T>
      <T style={styles.cardName} numberOfLines={1}>{product.name}</T>
      <T variant="small" numberOfLines={1}>{productSubtitle(product)}</T>
      {product.reviewCount > 0 ? <View style={{ marginTop: 2 }}><Stars rating={product.averageRating} count={product.reviewCount} /></View> : null}
      <View style={{ marginTop: 4 }}>
        <Price pricePaise={product.pricePaise} compareAtPricePaise={product.compareAtPricePaise} size={14} />
      </View>
    </Pressable>
  );
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.plum} />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Ionicons name="cloud-offline-outline" size={32} color={colors.muted} />
      <T variant="muted" style={{ textAlign: "center", marginVertical: space(3) }}>{message}</T>
      {onRetry ? <Button label="Try again" kind="line" onPress={onRetry} /> : null}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.line, marginVertical: space(4) }} />;
}

export function Notice({ text, tone = "info" }: { text: string; tone?: "info" | "error" | "ok" }) {
  const color = tone === "error" ? colors.err : tone === "ok" ? colors.ok : colors.plum;
  return (
    <View style={[styles.notice, { borderColor: color }]}>
      <Text style={{ color, fontFamily: fonts.sansMedium, fontSize: 13 }}>{text}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  body: { fontFamily: fonts.sans, fontSize: 15, color: colors.ink, lineHeight: 22 },
  bold: { fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.plum, lineHeight: 38 },
  heading: { fontFamily: fonts.serif, fontSize: 24, color: colors.plum, lineHeight: 30 },
  eyebrow: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 2.4, textTransform: "uppercase", color: colors.muted },
  muted: { fontFamily: fonts.sans, fontSize: 14, color: colors.muted, lineHeight: 20 },
  small: { fontFamily: fonts.sans, fontSize: 12, color: colors.muted },
  row: { flexDirection: "row", alignItems: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: space(8), backgroundColor: colors.paper },
  button: { height: 50, borderRadius: 2, paddingHorizontal: space(6), alignItems: "center", justifyContent: "center" },
  buttonText: { fontFamily: fonts.sansBold, fontSize: 13, letterSpacing: 1.6, textTransform: "uppercase" },
  label: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.muted, marginBottom: 6, letterSpacing: 0.4 },
  input: {
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: space(4),
    height: 48, fontFamily: fonts.sans, fontSize: 15, color: colors.ink
  },
  fieldError: { color: colors.err, fontSize: 12, marginTop: 4, fontFamily: fonts.sans },
  compare: { fontFamily: fonts.sans, fontSize: 13, color: colors.muted, textDecorationLine: "line-through", marginLeft: 8 },
  off: { fontFamily: fonts.sansBold, fontSize: 12, color: colors.ok, marginLeft: 6 },
  cardImage: { backgroundColor: colors.cream, overflow: "hidden" },
  cardName: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink, lineHeight: 24 },
  pill: {
    position: "absolute", top: 8, left: 8, color: colors.white, fontFamily: fonts.sansBold, fontSize: 9.5,
    letterSpacing: 1.4, paddingHorizontal: 8, paddingVertical: 3, overflow: "hidden"
  },
  notice: { borderLeftWidth: 3, backgroundColor: colors.cream, padding: space(3), marginVertical: space(2) }
});
