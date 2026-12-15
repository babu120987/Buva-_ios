import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, API_BASE } from "../../src/api";
import { colors, fonts, space } from "../../src/theme";
import type { Banner, Category, Product } from "../../src/types";
import { Button, ErrorState, Loading, ProductCard, T } from "../../src/ui";

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardWidth = (width - space(5) * 2 - space(4)) / 2;

  const featured = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => api<{ products: Product[] }>("/products?featured=true&limit=8", { auth: false })
  });
  const deals = useQuery({
    queryKey: ["products", "deals"],
    queryFn: () => api<{ products: Product[] }>("/products?onDeal=true&limit=6", { auth: false })
  });
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<{ categories: Category[] }>("/categories", { auth: false })
  });
  const banners = useQuery({
    queryKey: ["banners", "home"],
    queryFn: () => api<{ banners: Banner[] }>("/banners?placement=home", { auth: false })
  });

  const refreshing = featured.isRefetching || deals.isRefetching;
  const onRefresh = () => { featured.refetch(); deals.refetch(); categories.refetch(); banners.refetch(); };

  if (featured.isLoading) return <Loading />;
  if (featured.error) return <ErrorState message={(featured.error as Error).message} onRetry={onRefresh} />;

  const banner = banners.data?.banners[0];

  return (
    <ScrollView
      style={{ backgroundColor: colors.paper }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.plum} />}
    >
      <View style={[s.hero, { paddingTop: insets.top + space(5) }]}>
        <Image source={`${API_BASE}/img/buva/campaign-hero.webp`} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(36,18,26,0.55)" }]} />
        <Text style={s.logo}>BUVA</Text>
        <View style={{ marginTop: "auto" }}>
          <Text style={s.eyebrow}>Perfumes from Chennai</Text>
          <Text style={s.heroTitle}>
            Scent, <Text style={{ fontFamily: fonts.serifItalic, color: colors.goldSoft }}>slowly</Text> made.
          </Text>
          <Button label="Shop all perfumes" kind="gold" onPress={() => router.push("/shop")} style={{ alignSelf: "flex-start" }} />
        </View>
      </View>

      {banner ? (
        <View style={s.banner}>
          <Text style={s.bannerText}>{banner.title}{banner.subtitle ? ` — ${banner.subtitle}` : ""}</Text>
        </View>
      ) : null}

      <View style={s.section}>
        <T variant="eyebrow">Shop by family</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space(3) }}>
          {(categories.data?.categories || []).map((c) => (
            <Pressable
              key={c.slug}
              onPress={() => router.push({ pathname: "/shop", params: { family: c.slug } })}
              style={s.chip}
            >
              <Text style={s.chipText}>{c.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {deals.data?.products.length ? (
        <View style={s.section}>
          <T variant="heading">Deals ending soon</T>
          <View style={s.grid}>
            {deals.data.products.map((p) => <ProductCard key={p.id} product={p} width={cardWidth} />)}
          </View>
        </View>
      ) : null}

      <View style={s.section}>
        <T variant="heading">Bestsellers</T>
        <View style={s.grid}>
          {(featured.data?.products || []).map((p) => <ProductCard key={p.id} product={p} width={cardWidth} />)}
        </View>
        <Button label="View all" kind="line" onPress={() => router.push("/shop")} />
      </View>
      <View style={{ height: space(10) }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  hero: { height: 460, paddingHorizontal: space(5), paddingBottom: space(8), backgroundColor: colors.plumDeep, overflow: "hidden" },
  logo: { fontFamily: fonts.serif, fontSize: 30, letterSpacing: 9, color: colors.cream, textAlign: "center" },
  eyebrow: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 3, textTransform: "uppercase", color: colors.goldSoft, marginBottom: space(3) },
  heroTitle: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 50, color: colors.cream, marginBottom: space(6) },
  banner: { backgroundColor: colors.gold, paddingVertical: space(3), paddingHorizontal: space(4) },
  bannerText: { color: colors.plumDeep, fontFamily: fonts.sansBold, fontSize: 13, textAlign: "center" },
  section: { paddingHorizontal: space(5), paddingTop: space(8) },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: space(4) },
  chip: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: space(5), paddingVertical: space(3), marginRight: space(2), borderRadius: 40 },
  chipText: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.plum }
});
