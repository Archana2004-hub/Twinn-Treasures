import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient } from '../../services/apiClient';
import { useCart } from '../../context/CartContext';
import { SupportCard } from '../../components/SupportBar';
import { ProductImageSlider } from '../../components/ProductImageSlider';
import {
  BouquetBuilderSection,
  BouquetStyle,
} from '../../components/BouquetBuilderSection';
import { HamperBuilderSection } from '../../components/HamperBuilderSection';
import { CARD_SHADOW, COLORS } from '../../theme/theme';
import {
  BouquetTypeConfig,
  BuilderConfigSelection,
  HamperGroupConfig,
  ProductVariant,
  Review,
} from '../../types';
import { ShopStackParamList } from './ShopScreen';

type Props = NativeStackScreenProps<ShopStackParamList, 'ProductDetail'>;

function getColorSwatch(optionName: string): string | null {
  const lower = optionName.toLowerCase();
  if (lower.includes('red')) return '#DC2626';
  if (lower.includes('white')) return '#FFFFFF';
  if (lower.includes('yellow')) return '#FACC15';
  if (lower.includes('pink')) return '#EC4899';
  if (lower.includes('gold')) return '#D4AF37';
  if (lower.includes('black')) return '#1F2937';
  if (lower.includes('teak') || lower.includes('wood')) return '#8B5A2B';
  return null;
}

export function ProductDetailScreen({ route, navigation }: Props) {
  const { product } = route.params;
  const { addToCart } = useCart();

  const isBouquet = Boolean(
    product.bouquetConfig?.enabled && (product.bouquetConfig.types?.length || 0) > 0
  );
  const isHamper = Boolean(
    product.hamperConfig?.enabled && (product.hamperConfig.groups?.length || 0) > 0
  );
  const hasVariants = Boolean(
    !isBouquet &&
      !isHamper &&
      product.hasVariants &&
      product.variants &&
      product.variants.length > 0
  );

  // Bouquet builder state
  const defaultBouquetType = useMemo(() => {
    if (!isBouquet || !product.bouquetConfig) return null;
    return (
      product.bouquetConfig.types.find((t) => t.isAvailable !== false) ||
      product.bouquetConfig.types[0] ||
      null
    );
  }, [isBouquet, product.bouquetConfig]);

  const initialColorQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    if (!isBouquet || !product.bouquetConfig?.colors?.length) return map;
    for (const c of product.bouquetConfig.colors) {
      map[c.name] = 0;
    }
    const firstAvail =
      product.bouquetConfig.colors.find((c) => c.isAvailable !== false) ||
      product.bouquetConfig.colors[0];
    if (firstAvail) {
      map[firstAvail.name] = Math.max(1, defaultBouquetType?.minRoses || 1);
    }
    return map;
  }, [isBouquet, product.bouquetConfig, defaultBouquetType]);

  const [bouquetType, setBouquetType] = useState<string>(defaultBouquetType?.name || 'Natural');
  const [bouquetStyle, setBouquetStyle] = useState<BouquetStyle>('Add Rose');
  const [colorQuantities, setColorQuantities] = useState<Record<string, number>>(
    initialColorQuantities
  );
  const [fallbackRoseCount, setFallbackRoseCount] = useState<number>(
    defaultBouquetType?.minRoses || 1
  );
  const [bouquetAddons, setBouquetAddons] = useState<string[]>([]);

  // Hamper / Chocolate Box builder state
  const defaultHamperGroup = useMemo(() => {
    if (!isHamper || !product.hamperConfig) return null;
    return (
      product.hamperConfig.groups.find((g) => g.isAvailable !== false) ||
      product.hamperConfig.groups[0] ||
      null
    );
  }, [isHamper, product.hamperConfig]);

  const [hamperGroup, setHamperGroup] = useState<string>(defaultHamperGroup?.name || 'Girls');
  const [hamperItemQuantities, setHamperItemQuantities] = useState<Record<string, number>>({});
  const [hamperCustomized, setHamperCustomized] = useState<boolean>(false);
  const [lastSelectedTag, setLastSelectedTag] = useState<string>('');

  const uniqueOptions = useMemo(() => {
    if (!hasVariants) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const v of product.variants) {
      const opt = (v.option || '').trim();
      if (opt && !seen.has(opt)) {
        seen.add(opt);
        list.push(opt);
      }
    }
    return list;
  }, [hasVariants, product.variants]);

  const initialVariant: ProductVariant | null = useMemo(() => {
    if (!hasVariants) return null;
    return (
      product.variants.find((v) => v.isAvailable !== false && v.stock > 0) ||
      product.variants[0] ||
      null
    );
  }, [hasVariants, product.variants]);

  const [selectedOption, setSelectedOption] = useState<string>(
    initialVariant?.option || ''
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    initialVariant?.size || ''
  );
  const [customNote, setCustomNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [productReviews, setProductReviews] = useState<Review[]>([]);

  useEffect(() => {
    apiClient
      .get<{ reviews: Review[] }>('/reviews', { params: { productId: product._id } })
      .then((res) => setProductReviews(res.data.reviews || []))
      .catch(() => {});
  }, [product._id]);

  const sizesForOption = useMemo(() => {
    if (!hasVariants) return [];
    const matching = selectedOption
      ? product.variants.filter((v) => (v.option || '').trim() === selectedOption)
      : product.variants;
    const seen = new Set<string>();
    const list: ProductVariant[] = [];
    for (const v of matching) {
      const sz = (v.size || '').trim();
      if (sz && !seen.has(sz)) {
        seen.add(sz);
        list.push(v);
      }
    }
    return list;
  }, [hasVariants, product.variants, selectedOption]);

  const selectedVariant: ProductVariant | null = useMemo(() => {
    if (!hasVariants) return null;
    return (
      product.variants.find(
        (v) =>
          (v.option || '').trim() === selectedOption &&
          (v.size || '').trim() === selectedSize
      ) ||
      product.variants.find((v) => (v.option || '').trim() === selectedOption) ||
      product.variants[0] ||
      null
    );
  }, [hasVariants, product.variants, selectedOption, selectedSize]);

  const activeBouquetTypeObj = useMemo(() => {
    if (!isBouquet || !product.bouquetConfig) return null;
    return (
      product.bouquetConfig.types.find((t) => t.name === bouquetType) ||
      product.bouquetConfig.types[0] ||
      null
    );
  }, [isBouquet, product.bouquetConfig, bouquetType]);

  const activeHamperGroupObj = useMemo(() => {
    if (!isHamper || !product.hamperConfig) return null;
    return (
      product.hamperConfig.groups.find((g) => g.name === hamperGroup) ||
      product.hamperConfig.groups[0] ||
      null
    );
  }, [isHamper, product.hamperConfig, hamperGroup]);

  const bouquetHasColors = Boolean(isBouquet && product.bouquetConfig?.colors?.length);
  const effectiveRoseCount = useMemo(() => {
    if (!isBouquet) return 0;
    if (!bouquetHasColors) return fallbackRoseCount;
    return Object.values(colorQuantities).reduce(
      (sum, n) => sum + Math.max(0, Number(n) || 0),
      0
    );
  }, [isBouquet, bouquetHasColors, fallbackRoseCount, colorQuantities]);

  const bouquetPrice = useMemo(() => {
    if (!isBouquet || !activeBouquetTypeObj) return 0;
    const roseCost = effectiveRoseCount * Number(activeBouquetTypeObj.perRosePrice || 0);
    if (bouquetStyle === 'Add Rose') return roseCost;
    if (bouquetStyle === 'Rose with Photo') {
      return roseCost + Number(activeBouquetTypeObj.photoExtraPrice || 0);
    }
    if (bouquetStyle === 'Rose with Chocolate') {
      return roseCost + Number(activeBouquetTypeObj.chocolateExtraPrice || 0);
    }
    const addonsSum = (product.bouquetConfig?.customItems || [])
      .filter((it) => it.isAvailable !== false && bouquetAddons.includes(it.name))
      .reduce((sum, it) => sum + Number(it.price || 0), 0);
    return Number(activeBouquetTypeObj.customBasePrice || 0) + roseCost + addonsSum;
  }, [
    isBouquet,
    activeBouquetTypeObj,
    effectiveRoseCount,
    bouquetStyle,
    product.bouquetConfig,
    bouquetAddons,
  ]);

  const hamperPrice = useMemo(() => {
    if (!isHamper || !activeHamperGroupObj) return 0;
    const itemsSum = (activeHamperGroupObj.items || [])
      .filter((it) => it.isAvailable !== false && (hamperItemQuantities[it.name] || 0) > 0)
      .reduce(
        (sum, it) => sum + Number(it.price || 0) * (hamperItemQuantities[it.name] || 0),
        0
      );
    return (
      Number(activeHamperGroupObj.basePrice || 0) +
      itemsSum +
      (hamperCustomized ? Number(activeHamperGroupObj.customExtraPrice || 0) : 0)
    );
  }, [isHamper, activeHamperGroupObj, hamperItemQuantities, hamperCustomized]);

  const activePrice = isBouquet
    ? bouquetPrice
    : isHamper
    ? hamperPrice
    : selectedVariant
    ? selectedVariant.price
    : product.price;

  const activeStock =
    isBouquet || isHamper
      ? product.isAvailable
        ? product.stock
        : 0
      : selectedVariant
      ? product.isAvailable && selectedVariant.isAvailable !== false
        ? selectedVariant.stock
        : 0
      : product.isAvailable
      ? product.stock
      : 0;
  const outOfStock = activeStock <= 0;

  const handleSelectBouquetType = (typeObj: BouquetTypeConfig) => {
    setBouquetType(typeObj.name);
    setLastSelectedTag(typeObj.name);
    const minAllowed = bouquetStyle === 'Customized' ? 0 : Math.max(1, typeObj.minRoses || 1);
    const maxAllowed = Math.max(minAllowed || 1, typeObj.maxRoses || 50);
    setFallbackRoseCount((prev) => Math.min(maxAllowed, Math.max(minAllowed, prev)));
  };

  const handleSelectBouquetStyle = (style: BouquetStyle) => {
    setBouquetStyle(style);
    setLastSelectedTag(style);
    const minAllowed = style === 'Customized' ? 0 : Math.max(1, activeBouquetTypeObj?.minRoses || 1);
    setFallbackRoseCount((prev) => Math.max(minAllowed, prev));
    if (style !== 'Customized' && bouquetHasColors && effectiveRoseCount === 0) {
      const firstAvail =
        product.bouquetConfig?.colors?.find((c) => c.isAvailable !== false) ||
        product.bouquetConfig?.colors?.[0];
      if (firstAvail) {
        setColorQuantities((prev) => ({ ...prev, [firstAvail.name]: minAllowed || 1 }));
      }
    }
  };

  const handleChangeColorQty = (colorName: string, nextQty: number) => {
    const safeQty = Math.max(0, nextQty);
    setColorQuantities((prev) => ({ ...prev, [colorName]: safeQty }));
    if (safeQty > 0) {
      setLastSelectedTag(colorName);
    }
  };

  const handleToggleBouquetAddon = (addonName: string) => {
    setLastSelectedTag(addonName);
    setBouquetAddons((prev) =>
      prev.includes(addonName) ? prev.filter((a) => a !== addonName) : [...prev, addonName]
    );
  };

  const handleSelectHamperGroup = (groupObj: HamperGroupConfig) => {
    setHamperGroup(groupObj.name);
    setLastSelectedTag(groupObj.name);
    setHamperItemQuantities({});
  };

  const handleChangeHamperItemQty = (itemName: string, nextQty: number) => {
    const safeQty = Math.max(0, Math.min(50, nextQty));
    setHamperItemQuantities((prev) => ({ ...prev, [itemName]: safeQty }));
    if (safeQty > 0) {
      setLastSelectedTag(itemName);
    }
  };

  const isOptionAvailable = (opt: string): boolean => {
    return product.variants.some(
      (v) =>
        (v.option || '').trim() === opt &&
        v.isAvailable !== false &&
        v.stock > 0
    );
  };

  const handleSelectOption = (opt: string) => {
    setSelectedOption(opt);
    setLastSelectedTag(opt);
    const matching = product.variants.filter((v) => (v.option || '').trim() === opt);
    const keepCurrentSize = matching.find(
      (v) => (v.size || '').trim() === selectedSize && v.isAvailable !== false && v.stock > 0
    );
    const fallback =
      keepCurrentSize ||
      matching.find((v) => v.isAvailable !== false && v.stock > 0) ||
      matching[0];
    if (fallback) {
      setSelectedSize((fallback.size || '').trim());
    }
    setQuantity(1);
  };

  const handleSelectSize = (sz: string) => {
    setSelectedSize(sz);
    setLastSelectedTag(sz);
    setQuantity(1);
  };

  const activeRoseColors = useMemo(
    () =>
      Object.entries(colorQuantities)
        .filter(([, q]) => q > 0)
        .map(([name, qty]) => ({ name, quantity: qty })),
    [colorQuantities]
  );

  const sliderSelectedTags = useMemo(() => {
    if (isBouquet) {
      return [
        lastSelectedTag,
        activeRoseColors[0]?.name || '',
        bouquetStyle,
        bouquetType,
      ].filter(Boolean);
    }
    if (isHamper) {
      return [lastSelectedTag, hamperGroup].filter(Boolean);
    }
    return [lastSelectedTag, selectedSize, selectedOption].filter(Boolean);
  }, [
    isBouquet,
    isHamper,
    lastSelectedTag,
    activeRoseColors,
    bouquetStyle,
    bouquetType,
    hamperGroup,
    selectedSize,
    selectedOption,
  ]);

  const isCardSimpleVariants =
    product.category === 'Cards' &&
    hasVariants &&
    uniqueOptions.every(
      (opt) => product.variants.filter((v) => (v.option || '').trim() === opt).length === 1
    );

  const showOptionsSection =
    !isCardSimpleVariants &&
    (uniqueOptions.length > 1 ||
      (uniqueOptions.length === 1 && uniqueOptions[0] !== 'Standard Frame'));

  const showSizesSection =
    !isCardSimpleVariants &&
    (sizesForOption.length > 1 ||
      (sizesForOption.length === 1 && sizesForOption[0].size !== 'Standard'));

  const handleAdd = async () => {
    if (outOfStock) return;
    if (
      isBouquet &&
      bouquetStyle !== 'Customized' &&
      effectiveRoseCount < Math.max(1, activeBouquetTypeObj?.minRoses || 1)
    ) {
      Alert.alert(
        'Select Roses',
        `Please add at least ${activeBouquetTypeObj?.minRoses || 1} rose(s).`
      );
      return;
    }

    const selectedHamperEntries = Object.entries(hamperItemQuantities)
      .filter(([, q]) => q > 0)
      .map(([name, quantity]) => ({ name, price: 0, quantity }));

    if (isHamper && selectedHamperEntries.length === 0 && !hamperCustomized) {
      Alert.alert(
        'Select Items',
        'Please tick at least one item or enable the Customized option.'
      );
      return;
    }

    let builderConfig: BuilderConfigSelection | null = null;
    if (isBouquet) {
      builderConfig = {
        mode: 'bouquet',
        bouquetType,
        bouquetStyle,
        roseColor: activeRoseColors.map((c) => `${c.quantity} ${c.name}`).join(', '),
        roseCount: effectiveRoseCount,
        colorQuantities: activeRoseColors,
        selectedAddons:
          bouquetStyle === 'Customized'
            ? bouquetAddons.map((name) => ({ name, price: 0, quantity: 1 }))
            : [],
      };
    } else if (isHamper) {
      builderConfig = {
        mode: 'hamper',
        hamperGroup,
        isCustomized: hamperCustomized,
        selectedAddons: selectedHamperEntries,
      };
    }

    try {
      setAdding(true);
      await addToCart({
        productId: product._id,
        variantId: selectedVariant?._id || null,
        selectedOption: selectedVariant?.option || selectedOption,
        selectedSize: selectedVariant?.size || selectedSize,
        customNote: customNote.trim(),
        builderConfig,
        quantity,
      });

      const totalHamperCount = selectedHamperEntries.reduce((s, e) => s + e.quantity, 0);
      const variantLabel = isBouquet
        ? `${bouquetType} • ${bouquetStyle} (${effectiveRoseCount} roses)`
        : isHamper
        ? `${hamperGroup} (${totalHamperCount} items${hamperCustomized ? ' + Custom' : ''})`
        : [
            selectedVariant?.option,
            selectedVariant?.size && selectedVariant.size !== 'Standard'
              ? selectedVariant.size
              : '',
          ]
            .filter(Boolean)
            .join(' • ');

      Alert.alert(
        'Added to Gift Bag',
        `${quantity} x ${product.name}${variantLabel ? ` (${variantLabel})` : ''} added at ₹${activePrice.toFixed(2)} each.`,
        [
          { text: 'Keep Browsing', onPress: () => navigation.goBack() },
          { text: 'Stay Here' },
        ]
      );
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to add to bag');
    } finally {
      setAdding(false);
    }
  };

  return (
    <View style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <ProductImageSlider
          mainImageUrl={product.imageUrl}
          galleryImages={product.images}
          selectedTags={sliderSelectedTags}
        />

        <View style={styles.content}>
          <View style={styles.badges}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{product.category}</Text>
            </View>
            {product.isCustomizable ? (
              <View style={styles.customBadge}>
                <Ionicons name="sparkles" size={11} color={COLORS.warning} />
                <Text style={styles.customText}>Handmade &amp; Custom</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.meta}>
            {product.brand} • {product.packInfo}
          </Text>

          <View style={styles.priceCard}>
            <View>
              <Text style={styles.rateCaption}>Selected Rate</Text>
              <Text style={styles.price}>₹{activePrice.toFixed(2)}</Text>
            </View>
            <View
              style={[
                styles.stockPill,
                { backgroundColor: outOfStock ? COLORS.dangerBg : COLORS.successBg },
              ]}
            >
              <Text
                style={[
                  styles.stockText,
                  { color: outOfStock ? COLORS.danger : COLORS.success },
                ]}
              >
                {outOfStock ? 'Unavailable' : `${activeStock} in stock`}
              </Text>
            </View>
          </View>

          {isBouquet && product.bouquetConfig ? (
            <BouquetBuilderSection
              config={product.bouquetConfig}
              bouquetType={bouquetType}
              onSelectType={handleSelectBouquetType}
              bouquetStyle={bouquetStyle}
              onSelectStyle={handleSelectBouquetStyle}
              colorQuantities={colorQuantities}
              onChangeColorQty={handleChangeColorQty}
              fallbackRoseCount={fallbackRoseCount}
              onChangeFallbackRoseCount={setFallbackRoseCount}
              selectedAddons={bouquetAddons}
              onToggleAddon={handleToggleBouquetAddon}
            />
          ) : null}

          {isHamper && product.hamperConfig ? (
            <HamperBuilderSection
              config={product.hamperConfig}
              hamperGroup={hamperGroup}
              onSelectGroup={handleSelectHamperGroup}
              itemQuantities={hamperItemQuantities}
              onChangeItemQty={handleChangeHamperItemQty}
              isCustomized={hamperCustomized}
              onToggleCustomized={() => setHamperCustomized((v) => !v)}
            />
          ) : null}

          {isCardSimpleVariants ? (
            <View style={styles.selectorCard}>
              <Text style={styles.selectorLabel}>Choose Card Type &amp; Rate</Text>
              <View style={styles.chipWrap}>
                {product.variants.map((variant) => {
                  const active = selectedOption === (variant.option || '').trim();
                  const avail = variant.isAvailable !== false && variant.stock > 0;
                  return (
                    <TouchableOpacity
                      key={`${variant._id || variant.option}`}
                      style={[
                        styles.sizeCard,
                        { minWidth: '47%', alignItems: 'flex-start' },
                        active && styles.sizeCardActive,
                        !avail && styles.optionChipUnavailable,
                      ]}
                      onPress={() => {
                        const opt = (variant.option || '').trim();
                        setSelectedOption(opt);
                        setSelectedSize((variant.size || '').trim());
                        setLastSelectedTag(opt);
                        setQuantity(1);
                      }}
                    >
                      <Text
                        style={[
                          styles.sizeTitle,
                          active && styles.sizeTitleActive,
                          !avail && styles.optionChipTextUnavailable,
                        ]}
                      >
                        {variant.option}
                      </Text>
                      <Text
                        style={[
                          styles.sizePrice,
                          active && styles.sizePriceActive,
                        ]}
                      >
                        {avail
                          ? `₹${variant.price}${variant.size && variant.size !== 'Standard' ? ` • ${variant.size}` : ''}`
                          : 'Unavailable'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}

          {showOptionsSection ? (
            <View style={styles.selectorCard}>
              <Text style={styles.selectorLabel}>Choose Option / Color</Text>
              <View style={styles.chipWrap}>
                {uniqueOptions.map((opt) => {
                  const active = selectedOption === opt;
                  const avail = isOptionAvailable(opt);
                  const swatch = getColorSwatch(opt);
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[
                        styles.optionChip,
                        active && styles.optionChipActive,
                        !avail && styles.optionChipUnavailable,
                      ]}
                      onPress={() => handleSelectOption(opt)}
                    >
                      {swatch ? (
                        <View
                          style={[
                            styles.swatchDot,
                            { backgroundColor: swatch },
                          ]}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.optionChipText,
                          active && styles.optionChipTextActive,
                          !avail && styles.optionChipTextUnavailable,
                        ]}
                      >
                        {opt}
                        {!avail ? ' (Unavailable)' : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}

          {showSizesSection ? (
            <View style={styles.selectorCard}>
              <Text style={styles.selectorLabel}>Choose Size / Count</Text>
              <View style={styles.chipWrap}>
                {sizesForOption.map((variant) => {
                  const sz = (variant.size || '').trim();
                  const active = selectedSize === sz;
                  const avail = variant.isAvailable !== false && variant.stock > 0;
                  return (
                    <TouchableOpacity
                      key={`${variant._id || sz}`}
                      style={[
                        styles.sizeCard,
                        active && styles.sizeCardActive,
                        !avail && styles.optionChipUnavailable,
                      ]}
                      onPress={() => handleSelectSize(sz)}
                    >
                      <Text
                        style={[
                          styles.sizeTitle,
                          active && styles.sizeTitleActive,
                          !avail && styles.optionChipTextUnavailable,
                        ]}
                      >
                        {sz}
                      </Text>
                      <Text
                        style={[
                          styles.sizePrice,
                          active && styles.sizePriceActive,
                        ]}
                      >
                        {avail ? `₹${variant.price}` : 'Unavailable'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}

          {(product.isCustomizable ||
            (isBouquet && bouquetStyle === 'Customized') ||
            (isHamper && hamperCustomized)) ? (
            <View style={styles.selectorCard}>
              <Text style={styles.selectorLabel}>
                {isHamper && hamperCustomized
                  ? 'Customized Hamper Items & Note'
                  : isBouquet && bouquetStyle === 'Customized'
                  ? 'Customized Bouquet Request / Note'
                  : 'Personalize Note / Text / Sticker Details (Optional)'}
              </Text>
              <TextInput
                style={styles.noteInput}
                value={customNote}
                onChangeText={setCustomNote}
                placeholder={
                  isHamper && hamperCustomized
                    ? 'Write extra items, favorite colors, or custom theme details...'
                    : 'Write a name, card message, photo note, or customization request...'
                }
                placeholderTextColor={COLORS.textMuted}
                multiline
              />
            </View>
          ) : null}

          <View style={styles.codBox}>
            <Ionicons name="cash-outline" size={18} color={COLORS.primaryDark} />
            <Text style={styles.codText}>Pay with Cash on Delivery (COD)</Text>
          </View>

          <Text style={styles.sectionTitle}>About This Creation</Text>
          <Text style={styles.description}>{product.description}</Text>

          <View style={styles.reviewsBox}>
            <View style={styles.reviewsHeader}>
              <Text style={styles.sectionTitle}>
                Customer Reviews ({productReviews.length})
              </Text>
              <TouchableOpacity
                onPress={() =>
                  (navigation.getParent() as { navigate: (name: string) => void } | undefined)?.navigate('Reviews')
                }
              >
                <Text style={styles.writeReviewLink}>Write / View All ★</Text>
              </TouchableOpacity>
            </View>
            {productReviews.length === 0 ? (
              <Text style={styles.noReviewsText}>
                No reviews for this item yet — tap "Write / View All ★" to add yours!
              </Text>
            ) : (
              productReviews.slice(0, 3).map((rev) => (
                <View key={rev._id} style={styles.miniReview}>
                  <View style={styles.miniRevTop}>
                    <Text style={styles.miniRevUser}>{rev.userName}</Text>
                    <Text style={styles.miniRevStars}>{'★'.repeat(rev.rating)}</Text>
                  </View>
                  <Text style={styles.miniRevComment}>{rev.comment}</Text>
                </View>
              ))
            )}
          </View>

          <SupportCard
            whatsappMessage={`Hello Twinn Treasures, I want to enquire about "${product.name}"${selectedVariant ? ` (${selectedVariant.option} ${selectedVariant.size})` : ''} - ₹${activePrice.toFixed(2)}.`}
          />
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.stepper}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={outOfStock}
          >
            <Ionicons name="remove" size={18} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.qtyText}>{quantity}</Text>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setQuantity((q) => Math.min(activeStock || 1, q + 1))}
            disabled={outOfStock}
          >
            <Ionicons name="add" size={18} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
          disabled={outOfStock || adding}
          onPress={handleAdd}
        >
          {adding ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.addBtnText}>
              {outOfStock
                ? 'Unavailable'
                : `Add to Bag • ₹${(activePrice * quantity).toFixed(2)}`}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    paddingBottom: 24,
  },
  content: {
    padding: 18,
    gap: 12,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  categoryText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  customBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accentGoldBg,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  customText: {
    color: COLORS.warning,
    fontSize: 11,
    fontWeight: '800',
  },
  name: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
  },
  meta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  priceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    ...CARD_SHADOW,
  },
  rateCaption: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  price: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  stockPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stockText: {
    fontSize: 12,
    fontWeight: '800',
  },
  selectorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  selectorLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  optionChipActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  optionChipUnavailable: {
    backgroundColor: COLORS.inputBg,
    borderColor: COLORS.border,
    opacity: 0.6,
  },
  swatchDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  optionChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  optionChipTextActive: {
    color: '#FFFFFF',
  },
  optionChipTextUnavailable: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  sizeCard: {
    minWidth: 90,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center',
  },
  sizeCardActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  sizeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  sizeTitleActive: {
    color: COLORS.primaryDark,
  },
  sizePrice: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sizePriceActive: {
    color: COLORS.primary,
  },
  noteInput: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 56,
    textAlignVertical: 'top',
  },
  codBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accentGoldBg,
    borderRadius: 14,
    padding: 12,
  },
  codText: {
    color: COLORS.primaryDark,
    fontWeight: '800',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  reviewsBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
    marginTop: 4,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  writeReviewLink: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  noReviewsText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  miniReview: {
    borderTopWidth: 1,
    borderTopColor: COLORS.inputBg,
    paddingTop: 8,
    gap: 3,
  },
  miniRevTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  miniRevUser: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  miniRevStars: {
    fontSize: 12,
    color: '#F59E0B',
  },
  miniRevComment: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 14,
    marginTop: 6,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...CARD_SHADOW,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
  },
  stepBtn: {
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  qtyText: {
    minWidth: 26,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  addBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
