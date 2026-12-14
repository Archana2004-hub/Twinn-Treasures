import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/theme';
import { HamperConfig, HamperGroupConfig } from '../types';

interface Props {
  config: HamperConfig;
  hamperGroup: string;
  onSelectGroup: (group: HamperGroupConfig) => void;
  itemQuantities: Record<string, number>;
  onChangeItemQty: (name: string, nextQty: number) => void;
  isCustomized: boolean;
  onToggleCustomized: () => void;
}

export function HamperBuilderSection({
  config,
  hamperGroup,
  onSelectGroup,
  itemQuantities,
  onChangeItemQty,
  isCustomized,
  onToggleCustomized,
}: Props) {
  const activeGroup =
    config.groups.find((g) => g.name === hamperGroup) || config.groups[0];
  const isGirlsBoys = config.groups.some((g) =>
    ['girls', 'boys'].includes(g.name.trim().toLowerCase())
  );
  const totalSelectedCount = Object.values(itemQuantities).reduce(
    (s, q) => s + Math.max(0, Number(q) || 0),
    0
  );

  return (
    <View style={styles.wrap}>
      {/* Step 1: Group / Box Style */}
      <View style={styles.card}>
        <Text style={styles.label}>
          {isGirlsBoys ? '1. Choose Hamper For' : '1. Choose Box Style'}
        </Text>
        <View style={styles.groupRow}>
          {config.groups.map((grp) => {
            const active = grp.name === hamperGroup;
            const avail = grp.isAvailable !== false;
            const isGirls = grp.name.toLowerCase().includes('girl');
            return (
              <TouchableOpacity
                key={grp.name}
                disabled={!avail}
                style={[
                  styles.groupCard,
                  active && styles.groupCardActive,
                  !avail && styles.disabledCard,
                ]}
                onPress={() => onSelectGroup(grp)}
              >
                <Ionicons
                  name={isGirls ? 'flower' : 'gift'}
                  size={20}
                  color={active ? '#FFFFFF' : COLORS.primaryDark}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.groupTitle, active && styles.groupTitleActive]}>
                    {grp.name}
                  </Text>
                  <Text style={[styles.groupSub, active && styles.groupSubActive]}>
                    {avail
                      ? grp.basePrice > 0
                        ? `Gift Box ₹${grp.basePrice}`
                        : 'Pick items below'
                      : 'Unavailable'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Step 2: Tick-box checklist + per-item quantity steppers */}
      {activeGroup ? (
        <View style={styles.card}>
          <View style={styles.listHeader}>
            <Text style={styles.label}>
              2. Tick Items &amp; Count ({activeGroup.name})
            </Text>
            <Text style={styles.countBadge}>{totalSelectedCount} total</Text>
          </View>

          {activeGroup.items.length === 0 ? (
            <Text style={styles.emptyHint}>
              No preset items listed yet — tick Customized below to request your items.
            </Text>
          ) : (
            activeGroup.items.map((item) => {
              const avail = item.isAvailable !== false;
              const qty = Math.max(0, itemQuantities[item.name] || 0);
              const checked = qty > 0;
              return (
                <TouchableOpacity
                  key={item.name}
                  disabled={!avail}
                  activeOpacity={0.85}
                  style={[
                    styles.checkRow,
                    checked && styles.checkRowActive,
                    !avail && styles.disabledCard,
                  ]}
                  onPress={() => onChangeItemQty(item.name, checked ? 0 : 1)}
                >
                  <Ionicons
                    name={checked ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={checked ? COLORS.primary : COLORS.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.checkLabel, !avail && styles.strikeText]}>
                      {item.name}
                    </Text>
                    <Text style={styles.checkSub}>
                      {avail
                        ? checked
                          ? `${qty} × ₹${item.price} = ₹${qty * item.price}`
                          : `₹${item.price} each`
                        : 'Unavailable'}
                    </Text>
                  </View>

                  {avail ? (
                    checked ? (
                      <View style={styles.stepper}>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => onChangeItemQty(item.name, qty - 1)}
                        >
                          <Ionicons name="remove" size={15} color={COLORS.primaryDark} />
                        </TouchableOpacity>
                        <Text style={styles.qtyVal}>{qty}</Text>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => onChangeItemQty(item.name, Math.min(50, qty + 1))}
                        >
                          <Ionicons name="add" size={15} color={COLORS.primaryDark} />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <Text style={styles.checkPrice}>+₹{item.price}</Text>
                    )
                  ) : null}
                </TouchableOpacity>
              );
            })
          )}

          {config.allowCustomOption !== false ? (
            <TouchableOpacity
              style={[styles.customRow, isCustomized && styles.customRowActive]}
              onPress={onToggleCustomized}
            >
              <Ionicons
                name={isCustomized ? 'checkbox' : 'square-outline'}
                size={22}
                color={isCustomized ? COLORS.warning : COLORS.textMuted}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.customTitle}>
                  Customized {activeGroup.name} Option
                </Text>
                <Text style={styles.customSub}>
                  Add your own personalized gift request or custom theme note below
                </Text>
              </View>
              {activeGroup.customExtraPrice > 0 ? (
                <Text style={styles.checkPrice}>+₹{activeGroup.customExtraPrice}</Text>
              ) : (
                <Ionicons name="sparkles" size={16} color={COLORS.warning} />
              )}
            </TouchableOpacity>
          ) : null}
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
  groupRow: {
    flexDirection: 'row',
    gap: 10,
  },
  groupCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  groupCardActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  groupTitleActive: {
    color: '#FFFFFF',
  },
  groupSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  groupSubActive: {
    color: COLORS.accentGold,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  emptyHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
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
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  checkSub: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  checkPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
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
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  qtyVal: {
    minWidth: 22,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.accentGold,
    backgroundColor: COLORS.accentGoldBg,
    marginTop: 2,
  },
  customRowActive: {
    borderStyle: 'solid',
    borderColor: COLORS.warning,
  },
  customTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  customSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  disabledCard: {
    opacity: 0.5,
  },
  strikeText: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
});
