import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, assetUrl } from "../../src/api";
import { useAuth } from "../../src/auth";
import { useCart } from "../../src/cart";
import { familyLabel, productSubtitle, shortDate, timeLeft } from "../../src/format";
import { colors, fonts, space } from "../../src/theme";
import type { Product, ProductExtras, Review } from "../../src/types";
import { Button, Divider, ErrorState, Loading, Price, ProductCard, Stars, T } from "../../src/ui";

export default function ProductScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { add } = useCart();
  const { signedIn } = useAuth();
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [page, setPage] = useState(0);

  const detail = useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const data = await api<{ product: Product; reviews: Review[] }>(`/products/${slug}`, { auth: false });
      // Same "recently viewed" history the website keeps (signed-in shoppers only)
      if (signedIn) api("/account/view-history", { method: "POST", body: { productId: data.product.id } }).catch(() => {});
      return data;
    }
  });
  const extras = useQuery({
    queryKey: ["product-extras", slug],
    queryFn: () => api<ProductExtras>(`/products/${slug}/extras`, { auth: false })
  });

  if (detail.isLoading) return <Loading />;
  if (detail.error || !detail.data) {
    return <ErrorState message={(detail.error as Error)?.message || "Product not found"} onRetry={() => detail.refetch()} />;
  }

  const { product, reviews } = detail.data;
  const images = extras.data?.images.length
    ? extras.data.images
    : [{ id: "main", url: product.imageUrl || "", alt: product.imageAlt }];
  const soldOut = product.availableQuantity <= 0;
  const maxQty = Math.min(20, Math.max(1, product.availableQuantity));
  const cardWidth = (width - space(5) * 2 - space(4)) / 2;

  const addToBag = async () => {
    setAdding(true);
    try {
      await add(product.id, qty);
      Alert.alert("Added to bag", `${product.name} × ${qty}`, [
        { text: "Keep shopping", style: "cancel" },
        { text: "View bag", onPress: () => router.push("/bag") }
      ]);
    } catch (error) {
      Alert.alert("Couldn't add to bag", (error as Error).message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Stack.Screen options={{ title: product.name }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <FlatList
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(img) => String(img.id)}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <Image
              source={assetUrl(item.url)}
              style={{ width, height: width * 1.1, backgroundColor: colors.cream }}
              contentFit="cover"
              transition={200}
              accessibilityLabel={item.alt || product.name}
            />
          )}
        />
        {images.length > 1 ? (
          <View style={s.dots}>
            {images.map((img, i) => <View key={img.id} style={[s.dot, i === page && { backgroundColor: colors.plum }]} />)}
          </View>
        ) : null}

        <View style={{ padding: space(5) }}>
          <T variant="eyebrow" style={{ color: colors.gold }}>{familyLabel(product.scentFamily)}</T>
          <T variant="title" style={{ marginTop: space(1) }}>{product.name}</T>
          <T variant="muted">{productSubtitle(product)}</T>
          {product.reviewCount > 0 ? (
            <View style={{ marginTop: space(2) }}><Stars rating={product.averageRating} count={product.reviewCount} size={14} /></View>
          ) : null}
          <View style={{ marginTop: space(4) }}>
            <Price pricePaise={product.pricePaise} compareAtPricePaise={product.compareAtPricePaise} size={22} />
            <T variant="small" style={{ marginTop: 2 }}>Inclusive of all taxes</T>
          </View>

          {extras.data?.deal ? (
            <View style={s.deal}>
              <Text style={s.dealText}>{extras.data.deal.title} · {timeLeft(extras.data.deal.endsAt)}</Text>
            </View>
          ) : null}

          {extras.data && extras.data.variants.length > 1 ? (
            <View style={{ marginTop: space(5) }}>
              <T variant="eyebrow">Size</T>
              <View style={[s.row, { marginTop: space(2), flexWrap: "wrap" }]}>
                {extras.data.variants.map((v) => {
                  const active = v.slug === product.slug;
                  return (
                    <Pressable
                      key={v.id}
                      onPress={() => !active && router.replace({ pathname: "/product/[slug]", params: { slug: v.slug } })}
                      style={[s.size, active && s.sizeActive, v.availableQuantity <= 0 && { opacity: 0.5 }]}
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={[s.sizeText, active && { color: colors.cream }]}>{v.sizeMl} ml</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {product.shortDescription ? <T style={{ marginTop: space(5) }}>{product.shortDescription}</T> : null}
          {product.description ? <T variant="muted" style={{ marginTop: space(3) }}>{product.description}</T> : null}

          {!soldOut ? (
            <View style={[s.row, { marginTop: space(5) }]}>
              <T variant="eyebrow" style={{ marginRight: space(4) }}>Quantity</T>
              <Pressable onPress={() => setQty(Math.max(1, qty - 1))} style={s.step} accessibilityLabel="Less">
                <Text style={s.stepText}>−</Text>
              </Pressable>
              <Text style={s.qty}>{qty}</Text>
              <Pressable onPress={() => setQty(Math.min(maxQty, qty + 1))} style={s.step} accessibilityLabel="More">
                <Text style={s.stepText}>+</Text>
              </Pressable>
              {product.availableQuantity <= 5 ? (
                <T variant="small" style={{ marginLeft: space(3), color: colors.err }}>Only {product.availableQuantity} left</T>
              ) : null}
            </View>
          ) : null}

          <Divider />
          <T variant="heading">Reviews</T>
          {extras.data?.reviewSummary.total ? (
            <View style={[s.row, { marginTop: space(2) }]}>
              <Text style={s.avg}>{extras.data.reviewSummary.average.toFixed(1)}</Text>
              <View style={{ marginLeft: space(3) }}>
                <Stars rating={extras.data.reviewSummary.average} size={16} />
                <T variant="small">{extras.data.reviewSummary.total} review{extras.data.reviewSummary.total === 1 ? "" : "s"}</T>
              </View>
            </View>
          ) : null}
          {reviews.length === 0 ? <T variant="muted" style={{ marginTop: space(2) }}>No reviews yet.</T> : null}
          {reviews.slice(0, 6).map((r) => (
            <View key={r.id} style={s.review}>
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <Stars rating={r.rating} />
                <T variant="small">{r.reviewerName} · {shortDate(r.createdAt)}</T>
              </View>
              {r.reviewText ? <T style={{ marginTop: space(1) }}>{r.reviewText}</T> : null}
            </View>
          ))}

          {extras.data?.similar.length ? (
            <>
              <Divider />
              <T variant="heading">You may also like</T>
              <View style={s.grid}>
                {extras.data.similar.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} width={cardWidth} />)}
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>

      <View style={[s.bar, { paddingBottom: insets.bottom + space(3) }]}>
        <Button
          label={soldOut ? "Sold out" : "Add to bag"}
          icon={soldOut ? undefined : "bag-add-outline"}
          onPress={addToBag}
          loading={adding}
          disabled={soldOut}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  dots: { flexDirection: "row", justifyContent: "center", marginTop: space(3) },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.line, marginHorizontal: 3 },
  deal: { backgroundColor: colors.wine, paddingHorizontal: space(3), paddingVertical: space(2), marginTop: space(3), alignSelf: "flex-start" },
  dealText: { color: colors.cream, fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 0.6 },
  size: { borderWidth: 1, borderColor: colors.ink, paddingHorizontal: space(4), paddingVertical: space(2), marginRight: space(2), marginBottom: space(2) },
  sizeActive: { backgroundColor: colors.plum, borderColor: colors.plum },
  sizeText: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink },
  step: { width: 38, height: 38, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
  stepText: { fontSize: 20, color: colors.ink, fontFamily: fonts.sans },
  qty: { width: 40, textAlign: "center", fontFamily: fonts.sansBold, fontSize: 16, color: colors.ink },
  avg: { fontFamily: fonts.serif, fontSize: 44, color: colors.plum },
  review: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: space(3) },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: space(4) },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space(5), paddingTop: space(3), backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line }
});
