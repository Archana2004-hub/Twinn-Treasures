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
  roseColor: string;
  onSelectColor: (color: string) => void;
  roseCount: number;
  onChangeRoseCount: (next: number) => void;
  selectedAddons: string[];
  onToggleAddon: (name: string) => void;
}

export function BouquetBuilderSection({
  config,
  bouquetType,
  onSelectType,
  bouquetStyle,
  onSelectStyle,
  roseColor,
  onSelectColor,
  roseCount,
  onChangeRoseCount,
  selectedAddons,
  onToggleAddon,
}: Props) {
  const activeType =
    config.types.find((t) => t.name === bouquetType) || config.types[0];
  const minRoses = bouquetStyle === 'Customized' ? 0 : Math.max(1, activeType?.minRoses || 1);
  const maxRoses = Math.max(minRoses || 1, activeType?.maxRoses || 50);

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

      {/* Step 2: Rose Color */}
      {config.colors && config.colors.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.label}>2. Choose Rose Color</Text>
          <View style={styles.rowWrap}>
            {config.colors.map((c) => {
              const active = c.name === roseColor;
              const avail = c.isAvailable !== false;
              const swatch = getColorSwatch(c.name);
              return (
                <TouchableOpacity
                  key={c.name}
                  disabled={!avail}
                  style={[
                    styles.colorChip,
                    active && styles.colorChipActive,
                    !avail && styles.disabledCard,
                  ]}
                  onPress={() => onSelectColor(c.name)}
                >
                  {swatch ? (
                    <View style={[styles.swatchDot, { backgroundColor: swatch }]} />
                  ) : null}
                  <Text
                    style={[
                      styles.colorText,
                      active && styles.colorTextActive,
                      !avail && styles.strikeText,
                    ]}
                  >
                    {c.name}
                    {!avail ? ' (Off)' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Step 3: Bouquet Style */}
      <View style={styles.card}>
        <Text style={styles.label}>3. Bouquet Style</Text>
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

      {/* Step 4: Rose Count */}
      <View style={styles.card}>
        <View style={styles.countHeader}>
          <View>
            <Text style={styles.label}>4. Number of Roses</Text>
            <Text style={styles.countHint}>
              {activeType
                ? `${roseCount} × ₹${activeType.perRosePrice} = ₹${roseCount * activeType.perRosePrice}`
                : ''}
            </Text>
          </View>
          <View style={styles.stepper}>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => onChangeRoseCount(Math.max(minRoses, roseCount - 1))}
            >
              <Ionicons name="remove" size={18} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.countVal}>{roseCount}</Text>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => onChangeRoseCount(Math.min(maxRoses, roseCount + 1))}
            >
              <Ionicons name="add" size={18} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.quickRow}>
          {QUICK_ROSE_COUNTS.filter((n) => n >= minRoses && n <= maxRoses).map((n) => {
            const active = roseCount === n;
            return (
              <TouchableOpacity
                key={n}
                style={[styles.quickChip, active && styles.quickChipActive]}
                onPress={() => onChangeRoseCount(n)}
              >
                <Text style={[styles.quickChipText, active && styles.quickChipTextActive]}>
                  {n} {n === 1 ? 'Rose' : 'Roses'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Step 5: Custom Add-ons when Customized is chosen */}
      {bouquetStyle === 'Customized' &&
      config.customItems &&
      config.customItems.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.label}>5. Customize Items &amp; Add-ons</Text>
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
                <Text
                  style={[
                    styles.checkLabel,
                    !avail && styles.strikeText,
                  ]}
                >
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
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  colorChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  swatchDot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  colorText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  colorTextActive: {
    color: '#FFFFFF',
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
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 999,
    backgroundColor: COLORS.primaryLight,
  },
  stepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  countVal: {
    minWidth: 32,
    textAlign: 'center',
    fontSize: 16,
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
