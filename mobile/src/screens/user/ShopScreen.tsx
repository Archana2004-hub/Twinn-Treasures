import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Alert,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { openInstagramProfile, SHOP_INSTAGRAM_HANDLE } from '../../services/support';
import { CARD_SHADOW, COLORS, PRODUCT_CATEGORIES } from '../../theme/theme';
import { Banner, Product } from '../../types';
import { BrandLogo } from '../../components/BrandLogo';
import { SupportFloatingButtons } from '../../components/SupportBar';

export type ShopStackParamList = {
  ShopHome: undefined;
  ProductDetail: { product: Product };
};

type Props = NativeStackScreenProps<ShopStackParamList, 'ShopHome'>;

const { width: SCREEN_W } = Dimensions.get('window');
const SLIDE_WIDTH = SCREEN_W - 32;

const CATEGORY_TILES: Record<
  string,
  { icon: keyof typeof Ionicons.glyphMap; shortLabel: string }
> = {
  All: { icon: 'sparkles', shortLabel: 'All' },
  'Flower Bouquets': { icon: 'rose', shortLabel: 'Bouquets' },
  Cards: { icon: 'mail-open', shortLabel: 'Cards' },
  'Photo Frames': { icon: 'image', shortLabel: 'Frames' },
  'Personalized Gifts': { icon: 'heart', shortLabel: 'Custom' },
  'Gift Hampers': { icon: 'gift', shortLabel: 'Hampers' },
};

export function ShopScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [addingId, setAddingId] = useState<string | null>(null);
  const sliderRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const fetchBanners = useCallback(async () => {
    try {
      const res = await apiClient.get<{ banners: Banner[] }>('/banners');
      setBanners(res.data.banners || []);
    } catch {
      // keep existing banners
    }
  }, []);

  const fetchProducts = useCallback(
    async (queryText = search, categoryText = selectedCategory) => {
      try {
        const res = await apiClient.get<{ products: Product[] }>('/products', {
          params: {
            q: queryText.trim() || undefined,
            category: categoryText !== 'All' ? categoryText : undefined,
          },
        });
        setProducts(res.data.products || []);
      } catch (err) {
        Alert.alert('Error', extractErrorMessage(err, 'Failed to load gift catalog'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, selectedCategory]
  );

  useFocusEffect(
    useCallback(() => {
      fetchBanners();
    }, [fetchBanners])
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(search, selectedCategory);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, fetchProducts]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % banners.length;
        sliderRef.current?.scrollTo({ x: next * SLIDE_WIDTH, animated: true });
        return next;
      });
    }, 4200);
    return () => clearInterval(interval);
  }, [banners.length]);

  const handleSlideScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / SLIDE_WIDTH);
    if (!Number.isNaN(index)) {
      setActiveSlide(Math.max(0, Math.min(index, banners.length - 1)));
    }
  };

  const handleQuickAction = async (product: Product) => {
    if (product.hasVariants && product.variants?.length > 0) {
      navigation.navigate('ProductDetail', { product });
      return;
    }

    try {
      setAddingId(product._id);
      await addToCart({ productId: product._id, quantity: 1 });
      Alert.alert('Added to Bag', `${product.name} added to your gift bag.`);
    } catch (err) {
      Alert.alert('Unable to Add', err instanceof Error ? err.message : 'Try again');
    } finally {
      setAddingId(null);
    }
  };

  const renderStoreHeader = () => (
    <View style={styles.listHeader}>
      {/* Curved Blush Boutique Top Banner */}
      <View style={styles.heroHeader}>
        <View style={styles.topRow}>
          <BrandLogo size="sm" showTagline />
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.igPill} onPress={openInstagramProfile}>
              <Ionicons name="logo-instagram" size={14} color="#FFFFFF" />
              <Text style={styles.igPillText}>Insta</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.welcomeLine}>
          Hello {user?.name?.split(' ')[0] || 'Friend'}, find a thoughtful gift ✨
        </Text>

        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={COLORS.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search rose bouquets, cards, frames..."
            placeholderTextColor={COLORS.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Story-Style Category Tiles */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
      >
        {PRODUCT_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          const tile = CATEGORY_TILES[cat] || {
            icon: 'gift' as const,
            shortLabel: cat,
          };
          return (
            <TouchableOpacity
              key={cat}
              style={styles.catTile}
              onPress={() => setSelectedCategory(cat)}
            >
              <View style={[styles.catCircle, active && styles.catCircleActive]}>
                <Ionicons
                  name={tile.icon}
                  size={20}
                  color={active ? '#FFFFFF' : COLORS.primaryDark}
                />
              </View>
              <Text
                style={[styles.catLabel, active && styles.catLabelActive]}
                numberOfLines={1}
              >
                {tile.shortLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Admin-Managed Home Slide Carousel */}
      {banners.length > 0 ? (
        <View style={styles.sliderWrap}>
          <ScrollView
            ref={sliderRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleSlideScrollEnd}
            style={{ width: SLIDE_WIDTH }}
          >
            {banners.map((slide) => (
              <View key={slide._id} style={[styles.slideCard, { width: SLIDE_WIDTH }]}>
                <Image
                  source={{ uri: slide.imageUrl }}
                  style={styles.slideImage}
                  resizeMode="cover"
                />
                {slide.title || slide.subtitle ? (
                  <View style={styles.slideOverlay}>
                    {slide.title ? (
                      <Text style={styles.slideTitle} numberOfLines={1}>
                        {slide.title}
                      </Text>
                    ) : null}
                    {slide.subtitle ? (
                      <Text style={styles.slideSub} numberOfLines={1}>
                        {slide.subtitle}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ))}
          </ScrollView>

          {banners.length > 1 ? (
            <View style={styles.dotRow}>
              {banners.map((b, i) => (
                <View
                  key={b._id}
                  style={[styles.dot, i === activeSlide && styles.dotActive]}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Section Title */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeading}>
          {selectedCategory === 'All' ? 'Curated Gifts & Crafts' : selectedCategory}
        </Text>
        <Text style={styles.sectionCount}>{products.length} items</Text>
      </View>
    </View>
  );

  const renderStoreFooter = () => (
    <TouchableOpacity
      style={styles.instaFooterCard}
      activeOpacity={0.85}
      onPress={openInstagramProfile}
    >
      <View style={styles.instaIconBox}>
        <Ionicons name="logo-instagram" size={20} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.instaTitle}>Follow @{SHOP_INSTAGRAM_HANDLE}</Text>
        <Text style={styles.instaSub}>
          View our handmade bouquets, frames &amp; gift reels on Instagram
        </Text>
      </View>
      <Ionicons name="arrow-forward-circle" size={22} color={COLORS.primary} />
    </TouchableOpacity>
  );

  const renderProduct = ({ item }: { item: Product }) => {
    const outOfStock = item.stock <= 0 || !item.isAvailable;
    const hasVariants = item.hasVariants && item.variants && item.variants.length > 0;

    return (
      <TouchableOpacity
        style={styles.giftCard}
        activeOpacity={0.9}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
      >
        <View style={styles.imageFrame}>
          <Image source={{ uri: item.imageUrl }} style={styles.productImage} />
          <View style={styles.priceBadge}>
            <Text style={styles.priceBadgeText}>
              {hasVariants ? `From ₹${item.price}` : `₹${item.price}`}
            </Text>
          </View>
          {item.isCustomizable ? (
            <View style={styles.customRibbon}>
              <Ionicons name="sparkles" size={11} color="#FFFFFF" />
              <Text style={styles.customRibbonText}>Customizable</Text>
            </View>
          ) : null}
          {outOfStock ? (
            <View style={styles.outOverlay}>
              <Text style={styles.outText}>Currently Unavailable</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.catTag}>{item.category}</Text>
          <Text style={styles.productName}>{item.name}</Text>
          <Text style={styles.productDesc} numberOfLines={2}>
            {item.description}
          </Text>

          <View style={styles.cardFooter}>
            <View style={styles.metaPill}>
              <Ionicons name="pricetag-outline" size={13} color={COLORS.primaryDark} />
              <Text style={styles.metaPillText}>
                {hasVariants
                  ? `${item.variants.filter((v) => v.isAvailable !== false).length} options / sizes`
                  : item.packInfo || 'Ready to ship'}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.ctaBtn, outOfStock && styles.ctaBtnDisabled]}
              disabled={outOfStock || addingId === item._id}
              onPress={() => handleQuickAction(item)}
            >
              {addingId === item._id ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.ctaText}>
                    {hasVariants ? 'Choose Options' : 'Add to Bag'}
                  </Text>
                  <Ionicons
                    name={hasVariants ? 'arrow-forward' : 'bag-add-outline'}
                    size={14}
                    color="#FFFFFF"
                  />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          renderItem={renderProduct}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={renderStoreHeader}
          ListFooterComponent={renderStoreFooter}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchBanners();
                fetchProducts();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="gift-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No gifts match your search</Text>
              <Text style={styles.emptySub}>Try another category or keyword.</Text>
            </View>
          }
        />
      )}

      <SupportFloatingButtons />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 92,
  },
  listHeader: {
    gap: 14,
    marginBottom: 8,
  },
  heroHeader: {
    backgroundColor: COLORS.blushBg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    gap: 12,
    ...CARD_SHADOW,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  igPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#C13584',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  igPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  welcomeLine: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  catRow: {
    paddingHorizontal: 16,
    gap: 14,
  },
  catTile: {
    alignItems: 'center',
    width: 64,
    gap: 6,
  },
  catCircle: {
    width: 54,
    height: 54,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
    ...CARD_SHADOW,
  },
  catCircleActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  catLabelActive: {
    color: COLORS.primaryDark,
    fontWeight: '800',
  },
  sliderWrap: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  slideCard: {
    height: 166,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: COLORS.inputBg,
    borderWidth: 1.5,
    borderColor: COLORS.accentGold,
    ...CARD_SHADOW,
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  slideOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(90, 45, 20, 0.78)',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  slideTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  slideSub: {
    color: '#FDECEF',
    fontSize: 12,
    fontWeight: '600',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 20,
    backgroundColor: COLORS.primary,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  giftCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  imageFrame: {
    position: 'relative',
    height: 185,
    backgroundColor: COLORS.inputBg,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  priceBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.accentGold,
  },
  priceBadgeText: {
    color: '#FFF6EE',
    fontSize: 13,
    fontWeight: '800',
  },
  customRibbon: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  customRibbonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  outOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(63, 31, 16, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  cardBody: {
    padding: 15,
    gap: 6,
  },
  catTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  productDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 8,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  ctaBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  instaFooterCard: {
    marginHorizontal: 16,
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.accentGold,
    borderRadius: 20,
    padding: 14,
    ...CARD_SHADOW,
  },
  instaIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#C13584',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instaTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  instaSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: 50,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});
