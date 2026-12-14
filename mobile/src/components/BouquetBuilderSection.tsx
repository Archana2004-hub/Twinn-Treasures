import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/theme';
import { BouquetConfig, BouquetTypeConfig } from '../types';

export type BouquetStyle =
  | 'Add Rose'
  | 'Rose with Photo'
  | 'Rose with Chocolate'
  | 'Customized';

const STYLES_LIST: {
  key: BouquetStyle;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}[] = [
  { key: 'Add Rose', icon: 'rose-outline', label: 'Add Rose' },
  { key: 'Rose with Photo', icon: 'image-outline', label: 'Rose + Photo' },
  { key: 'Rose with Chocolate', icon: 'gift-outline', label: 'Rose + Chocolate' },
  { key: 'Customized', icon: 'sparkles-outline', label: 'Customized' },
];

const QUICK_ROSE_COUNTS = [1, 3, 5, 10, 15, 20, 30];

function getColorSwatch(optionName: string): string | null {
  const lower = optionName.toLowerCase();
  if (lower.includes('red')) return '#DC2626';
  if (lower.includes('white')) return '#FFFFFF';
  if (lower.includes('yellow')) return '#FACC15';
  if (lower.includes('pink')) return '#EC4899';
  if (lower.includes('gold')) return '#D4AF37';
  if (lower.includes('blue')) return '#2563EB';
  return null;
}

interface Props {
  config: BouquetConfig;
  bouquetType: string;
  onSelectType: (typeObj: BouquetTypeConfig) => void;
  bouquetStyle: BouquetStyle;
  onSelectStyle: (style: BouquetStyle) => void;
  colorQuantities: Record<string, number>;
  onChangeColorQty: (colorName: string, nextQty: number) => void;
  fallbackRoseCount: number;
  onChangeFallbackRoseCount: (next: number) => void;
  selectedAddons: string[];
  onToggleAddon: (name: string) => void;
}

export function BouquetBuilderSection({
  config,
  bouquetType,
  onSelectType,
  bouquetStyle,
  onSelectStyle,
  colorQuantities,
  onChangeColorQty,
  fallbackRoseCount,
  onChangeFallbackRoseCount,
  selectedAddons,
  onToggleAddon,
}: Props) {
  const activeType =
    config.types.find((t) => t.name === bouquetType) || config.types[0];
  const hasColors = Boolean(config.colors && config.colors.length > 0);
  const minTotal =
    bouquetStyle === 'Customized' ? 0 : Math.max(1, activeType?.minRoses || 1);
  const maxTotal = Math.max(minTotal || 1, activeType?.maxRoses || 50);

  const totalColorRoses = Object.values(colorQuantities).reduce(
    (sum, n) => sum + Math.max(0, Number(n) || 0),
    0
  );
  const effectiveRoseCount = hasColors ? totalColorRoses : fallbackRoseCount;

  const getStyleSublabel = (styleKey: BouquetStyle): string => {
    if (!activeType) return '';
    switch (styleKey) {
      case 'Add Rose':
        return `₹${activeType.perRosePrice}/rose`;
      case 'Rose with Photo':
        return `+₹${activeType.photoExtraPrice} photo`;
      case 'Rose with Chocolate':
        return `+₹${activeType.chocolateExtraPrice} choc`;
      case 'Customized':
        return activeType.customBasePrice > 0
          ? `Base ₹${activeType.customBasePrice}`
          : 'Pick items';
    }
  };

  return (
    <View style={styles.wrap}>
      {/* Step 1: Natural vs Artificial */}
      <View style={styles.card}>
        <Text style={styles.label}>1. Bouquet Type (Natural / Artificial)</Text>
        <View style={styles.rowWrap}>
          {config.types.map((t) => {
            const active = t.name === bouquetType;
            const avail = t.isAvailable !== false;
            return (
              <TouchableOpacity
                key={t.name}
                disabled={!avail}
                style={[
                  styles.typeCard,
                  active && styles.typeCardActive,
                  !avail && styles.disabledCard,
                ]}
                onPress={() => onSelectType(t)}
              >
                <Ionicons
                  name={t.name.toLowerCase().includes('natural') ? 'leaf' : 'flower-outline'}
                  size={18}
                  color={active ? '#FFFFFF' : COLORS.primaryDark}
                />
                <View>
                  <Text
                    style={[
                      styles.typeTitle,
                      active && styles.typeTitleActive,
                      !avail && styles.strikeText,
                    ]}
                  >
                    {t.name}
                  </Text>
                  <Text style={[styles.typeSub, active && styles.typeSubActive]}>
                    {avail ? `₹${t.perRosePrice} / rose` : 'Unavailable'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Step 2: Bouquet Style */}
      <View style={styles.card}>
        <Text style={styles.label}>2. Bouquet Style</Text>
        <View style={styles.styleGrid}>
          {STYLES_LIST.map((st) => {
            const active = bouquetStyle === st.key;
            return (
              <TouchableOpacity
                key={st.key}
                style={[styles.styleCard, active && styles.styleCardActive]}
                onPress={() => onSelectStyle(st.key)}
              >
                <Ionicons
                  name={st.icon}
                  size={18}
                  color={active ? COLORS.primary : COLORS.primaryDark}
                />
                <Text style={[styles.styleTitle, active && styles.styleTitleActive]}>
                  {st.label}
                </Text>
                <Text style={[styles.styleSub, active && styles.styleSubActive]}>
                  {getStyleSublabel(st.key)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Step 3: Per-Color Rose Quantities */}
      {hasColors ? (
        <View style={styles.card}>
          <View style={styles.countHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>3. Choose Rose Colors &amp; Quantity</Text>
              <Text style={styles.countHint}>
                Set count separately for Red, White, Yellow, Pink (Max {maxTotal} total)
              </Text>
            </View>
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>
                {effectiveRoseCount} {effectiveRoseCount === 1 ? 'Rose' : 'Roses'}
              </Text>
            </View>
          </View>

          {config.colors.map((c) => {
            const avail = c.isAvailable !== false;
            const qty = Math.max(0, colorQuantities[c.name] || 0);
            const swatch = getColorSwatch(c.name);
            const canDecrement = avail && qty > 0 && effectiveRoseCount > minTotal;
            const canIncrement = avail && effectiveRoseCount < maxTotal;
            const perRose = activeType?.perRosePrice || 0;

            return (
              <View
                key={c.name}
                style={[
                  styles.colorQtyRow,
                  qty > 0 && styles.colorQtyRowActive,
                  !avail && styles.disabledCard,
                ]}
              >
                <View style={styles.colorInfo}>
                  {swatch ? (
                    <View style={[styles.swatchDot, { backgroundColor: swatch }]} />
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.colorName,
                        !avail && styles.strikeText,
                      ]}
                    >
                      {c.name}
                      {!avail ? ' (Unavailable)' : ''}
                    </Text>
                    <Text style={styles.colorSub}>
                      {qty > 0
                        ? `${qty} × ₹${perRose} = ₹${qty * perRose}`
                        : `₹${perRose} per rose`}
                    </Text>
                  </View>
                </View>

                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    disabled={!canDecrement}
                    onPress={() => onChangeColorQty(c.name, qty - 1)}
                  >
                    <Ionicons
                      name="remove"
                      size={16}
                      color={canDecrement ? COLORS.primaryDark : COLORS.textMuted}
                    />
                  </TouchableOpacity>
                  <Text style={styles.countVal}>{qty}</Text>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    disabled={!canIncrement}
                    onPress={() => onChangeColorQty(c.name, qty + 1)}
                  >
                    <Ionicons
                      name="add"
                      size={16}
                      color={canIncrement ? COLORS.primaryDark : COLORS.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.card}>
          <View style={styles.countHeader}>
            <View>
              <Text style={styles.label}>3. Number of Roses</Text>
              <Text style={styles.countHint}>
                {activeType
                  ? `${fallbackRoseCount} × ₹${activeType.perRosePrice} = ₹${
                      fallbackRoseCount * activeType.perRosePrice
                    }`
                  : ''}
              </Text>
            </View>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  onChangeFallbackRoseCount(Math.max(minTotal, fallbackRoseCount - 1))
                }
              >
                <Ionicons name="remove" size={18} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.countVal}>{fallbackRoseCount}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() =>
                  onChangeFallbackRoseCount(Math.min(maxTotal, fallbackRoseCount + 1))
                }
              >
                <Ionicons name="add" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.quickRow}>
            {QUICK_ROSE_COUNTS.filter((n) => n >= minTotal && n <= maxTotal).map((n) => {
              const active = fallbackRoseCount === n;
              return (
                <TouchableOpacity
                  key={n}
                  style={[styles.quickChip, active && styles.quickChipActive]}
                  onPress={() => onChangeFallbackRoseCount(n)}
                >
                  <Text
                    style={[styles.quickChipText, active && styles.quickChipTextActive]}
                  >
                    {n} {n === 1 ? 'Rose' : 'Roses'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Step 4: Custom Add-ons when Customized is chosen */}
      {bouquetStyle === 'Customized' &&
      config.customItems &&
      config.customItems.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.label}>4. Customize Items &amp; Add-ons</Text>
          <Text style={styles.countHint}>
            Tick items to add to your customized bouquet:
          </Text>
          {config.customItems.map((item) => {
            const avail = item.isAvailable !== false;
            const checked = selectedAddons.includes(item.name);
            return (
              <TouchableOpacity
                key={item.name}
                disabled={!avail}
                style={[
                  styles.checkRow,
                  checked && styles.checkRowActive,
                  !avail && styles.disabledCard,
                ]}
                onPress={() => onToggleAddon(item.name)}
              >
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={21}
                  color={checked ? COLORS.primary : COLORS.textMuted}
                />
                <Text style={[styles.checkLabel, !avail && styles.strikeText]}>
                  {item.name}
                </Text>
                <Text style={styles.checkPrice}>
                  {avail ? `+₹${item.price}` : 'Off'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeCard: {
    flex: 1,
    minWidth: 135,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  typeCardActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  typeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  typeTitleActive: {
    color: '#FFFFFF',
  },
  typeSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  typeSubActive: {
    color: COLORS.accentGold,
  },
  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  styleCard: {
    width: '48.5%',
    padding: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    gap: 3,
  },
  styleCardActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  styleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  styleTitleActive: {
    color: COLORS.primaryDark,
  },
  styleSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  styleSubActive: {
    color: COLORS.primary,
  },
  countHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  countHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  totalBadge: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  totalBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  colorQtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  colorQtyRowActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  colorInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  swatchDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  colorName: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  colorSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  countVal: {
    minWidth: 26,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  quickChipActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  quickChipTextActive: {
    color: '#FFFFFF',
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  checkRowActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  checkLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  checkPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  disabledCard: {
    opacity: 0.5,
  },
  strikeText: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
});
