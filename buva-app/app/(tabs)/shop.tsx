import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { api, assetUrl } from "../../src/api";
import { inr } from "../../src/format";
import { colors, fonts, space } from "../../src/theme";
import type { Category, Product } from "../../src/types";
import { ErrorState, Loading, ProductCard, T } from "../../src/ui";

const SORTS = [
  { key: "featured", label: "Featured" },
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Price: low to high" },
  { key: "price_desc", label: "Price: high to low" },
  { key: "rating", label: "Top rated" }
] as const;

type Suggest = { products: { slug: string; name: string; sizeMl: number | null; pricePaise: number; imageUrl: string | null }[] };

const useDebounced = (value: string, ms = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
};

export default function Shop() {
  const params = useLocalSearchParams<{ family?: string }>();
  const { width } = useWindowDimensions();
  const cardWidth = (width - space(5) * 2 - space(4)) / 2;

  const [family, setFamily] = useState<string | null>(params.family || null);
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("featured");
  const [inStock, setInStock] = useState(false);
  const [onDeal, setOnDeal] = useState(false);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const search = useDebounced(query.trim());

  useEffect(() => { if (params.family) setFamily(params.family); }, [params.family]);

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<{ categories: Category[] }>("/categories", { auth: false })
  });

  const qs = new URLSearchParams({ sort, limit: "100" });
  if (family) qs.set("family", family);
  if (search) qs.set("q", search);
  if (inStock) qs.set("inStock", "true");
  if (onDeal) qs.set("onDeal", "true");

  const products = useQuery({
    queryKey: ["products", qs.toString()],
    queryFn: () => api<{ products: Product[] }>(`/products?${qs.toString()}`, { auth: false })
  });

  const suggest = useQuery({
    queryKey: ["suggest", search],
    enabled: focused && search.length >= 2,
    queryFn: () => api<Suggest>(`/search/suggest?q=${encodeURIComponent(search)}`, { auth: false })
  });

  const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]} accessibilityState={{ selected: active }}>
      <Text style={[s.chipText, active && { color: colors.cream }]}>{label}</Text>
    </Pressable>
  );

  const header = (
    <View>
      <View style={s.searchWrap}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder="Search jasmine, oud, vetiver…"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={s.search}
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {focused && suggest.data?.products.length ? (
        <View style={s.suggest}>
          {suggest.data.products.map((p) => (
            <Pressable
              key={p.slug}
              style={s.suggestRow}
              onPress={() => router.push({ pathname: "/product/[slug]", params: { slug: p.slug } })}
            >
              <Image source={assetUrl(p.imageUrl)} style={s.suggestImg} />
              <Text style={[s.chipText, { flex: 1 }]} numberOfLines={1}>{p.name}{p.sizeMl ? ` · ${p.sizeMl} ml` : ""}</Text>
              <Text style={s.suggestPrice}>{inr(p.pricePaise)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space(3) }}>
        <Chip label="All" active={!family} onPress={() => setFamily(null)} />
        {(categories.data?.categories || []).map((c) => (
          <Chip key={c.slug} label={c.name} active={family === c.slug} onPress={() => setFamily(c.slug)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space(2) }}>
        <Chip label="In stock" active={inStock} onPress={() => setInStock(!inStock)} />
        <Chip label="On deal" active={onDeal} onPress={() => setOnDeal(!onDeal)} />
        {SORTS.map((o) => <Chip key={o.key} label={o.label} active={sort === o.key} onPress={() => setSort(o.key)} />)}
      </ScrollView>
      <T variant="small" style={{ marginTop: space(3), marginBottom: space(3) }}>
        {products.data ? `${products.data.products.length} perfume${products.data.products.length === 1 ? "" : "s"}` : " "}
      </T>
    </View>
  );

  return (
    <FlatList
      data={products.data?.products || []}
      keyExtractor={(p) => p.id}
      numColumns={2}
      columnWrapperStyle={{ justifyContent: "space-between" }}
      contentContainerStyle={{ paddingHorizontal: space(5), paddingTop: space(2), paddingBottom: space(10) }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
      ListEmptyComponent={
        products.isLoading ? <Loading /> :
        products.error ? <ErrorState message={(products.error as Error).message} onRetry={() => products.refetch()} /> :
        <T variant="muted" style={{ textAlign: "center", marginTop: space(8) }}>No perfumes match. Try another search or filter.</T>
      }
    />
  );
}

const s = StyleSheet.create({
  searchWrap: {
    flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white,
    borderRadius: 40, paddingHorizontal: space(4), height: 46
  },
  search: { flex: 1, marginLeft: space(2), fontFamily: fonts.sans, fontSize: 15, color: colors.ink },
  suggest: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, marginTop: space(2) },
  suggestRow: { flexDirection: "row", alignItems: "center", padding: space(2), borderBottomWidth: 1, borderBottomColor: colors.line },
  suggestImg: { width: 36, height: 36, backgroundColor: colors.cream, marginRight: space(3) },
  suggestPrice: { fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink, marginLeft: space(2) },
  chip: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: space(4), paddingVertical: space(2), marginRight: space(2), borderRadius: 40 },
  chipActive: { backgroundColor: colors.plum, borderColor: colors.plum },
  chipText: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.plum }
});
