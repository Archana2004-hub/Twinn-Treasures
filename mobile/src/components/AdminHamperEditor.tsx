import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/theme';
import { EditableAddonRow } from './AdminBouquetEditor';

export interface EditableHamperGroup {
  _id?: string;
  name: string;
  basePrice: string;
  customExtraPrice: string;
  isAvailable: boolean;
  items: EditableAddonRow[];
}

export const DEFAULT_HAMPER_GROUPS: EditableHamperGroup[] = [
  {
    name: 'Girls',
    basePrice: '99',
    customExtraPrice: '0',
    isAvailable: true,
    items: [
      { name: 'Scrunchies & Hair Clip', price: '60', isAvailable: true },
      { name: 'Scented Jar Candle', price: '150', isAvailable: true },
      { name: 'Earrings / Jewellery', price: '180', isAvailable: true },
      { name: 'Chocolates Pack', price: '120', isAvailable: true },
      { name: 'Cute Keychain', price: '80', isAvailable: true },
      { name: 'Mini Greeting Card', price: '49', isAvailable: true },
      { name: 'Soft Teddy Plush', price: '220', isAvailable: true },
    ],
  },
  {
    name: 'Boys',
    basePrice: '99',
    customExtraPrice: '0',
    isAvailable: true,
    items: [
      { name: 'Leather Wallet', price: '350', isAvailable: true },
      { name: 'Signature Perfume / Deo', price: '299', isAvailable: true },
      { name: 'Wristwatch / Bracelet', price: '399', isAvailable: true },
      { name: 'Chocolates Pack', price: '120', isAvailable: true },
      { name: 'Metal Keychain', price: '80', isAvailable: true },
      { name: 'Sunglasses', price: '250', isAvailable: true },
      { name: 'Mini Greeting Card', price: '49', isAvailable: true },
    ],
  },
];

export const DEFAULT_CHOCOLATE_BOX_GROUPS: EditableHamperGroup[] = [
  {
    name: 'Classic Gift Box',
    basePrice: '60',
    customExtraPrice: '0',
    isAvailable: true,
    items: [
      { name: 'KitKat', price: '30', isAvailable: true },
      { name: 'Munch', price: '20', isAvailable: true },
      { name: 'Dairy Milk Silk', price: '120', isAvailable: true },
      { name: '5 Star', price: '25', isAvailable: true },
      { name: 'Perk', price: '20', isAvailable: true },
      { name: 'Snickers', price: '50', isAvailable: true },
      { name: 'Milky Bar', price: '25', isAvailable: true },
      { name: 'Kinder Joy', price: '60', isAvailable: true },
      { name: 'Ferrero Rocher (3 pcs)', price: '180', isAvailable: true },
    ],
  },
  {
    name: 'Heart Luxury Box',
    basePrice: '120',
    customExtraPrice: '0',
    isAvailable: true,
    items: [
      { name: 'KitKat', price: '30', isAvailable: true },
      { name: 'Munch', price: '20', isAvailable: true },
      { name: 'Dairy Milk Silk', price: '120', isAvailable: true },
      { name: '5 Star', price: '25', isAvailable: true },
      { name: 'Perk', price: '20', isAvailable: true },
      { name: 'Snickers', price: '50', isAvailable: true },
      { name: 'Milky Bar', price: '25', isAvailable: true },
      { name: 'Kinder Joy', price: '60', isAvailable: true },
      { name: 'Ferrero Rocher (3 pcs)', price: '180', isAvailable: true },
    ],
  },
];

interface Props {
  allowCustomOption: boolean;
  setAllowCustomOption: (val: boolean) => void;
  groups: EditableHamperGroup[];
  setGroups: React.Dispatch<React.SetStateAction<EditableHamperGroup[]>>;
  onLoadPreset: () => void;
  onLoadChocolatePreset: () => void;
}

export function AdminHamperEditor({
  allowCustomOption,
  setAllowCustomOption,
  groups,
  setGroups,
  onLoadPreset,
  onLoadChocolatePreset,
}: Props) {
  const updateGroup = (gIdx: number, patch: Partial<EditableHamperGroup>) => {
    setGroups((prev) => prev.map((g, i) => (i === gIdx ? { ...g, ...patch } : g)));
  };

  const updateGroupItem = (
    gIdx: number,
    itemIdx: number,
    patch: Partial<EditableAddonRow>
  ) => {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === gIdx
          ? {
              ...g,
              items: g.items.map((it, j) => (j === itemIdx ? { ...it, ...patch } : it)),
            }
          : g
      )
    );
  };

  const addGroupItem = (gIdx: number) => {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === gIdx
          ? {
              ...g,
              items: [...g.items, { name: '', price: '100', isAvailable: true }],
            }
          : g
      )
    );
  };

  const removeGroupItem = (gIdx: number, itemIdx: number) => {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === gIdx
          ? { ...g, items: g.items.filter((_, j) => j !== itemIdx) }
          : g
      )
    );
  };

  return (
    <View style={styles.wrap}>
      <TouchableOpacity style={styles.presetBtn} onPress={onLoadPreset}>
        <Ionicons name="gift-outline" size={15} color={COLORS.primaryDark} />
        <Text style={styles.presetText}>Load Default Girls &amp; Boys Checklist</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.presetBtn} onPress={onLoadChocolatePreset}>
        <Ionicons name="cafe-outline" size={15} color={COLORS.primaryDark} />
        <Text style={styles.presetText}>
          Load Default Chocolate Box (KitKat, Munch...)
        </Text>
      </TouchableOpacity>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>
          Allow Customized Option in Both Girls &amp; Boys
        </Text>
        <Switch
          value={allowCustomOption}
          onValueChange={setAllowCustomOption}
          trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
          thumbColor={allowCustomOption ? COLORS.primary : '#64748B'}
        />
      </View>

      {groups.map((grp, gIdx) => (
        <View key={`hg-${gIdx}`} style={styles.box}>
          <View style={styles.headerRow}>
            <TextInput
              style={[styles.input, { flex: 1, fontWeight: '800' }]}
              value={grp.name}
              onChangeText={(val) => updateGroup(gIdx, { name: val })}
              placeholder="Girls or Boys"
            />
            <Switch
              value={grp.isAvailable}
              onValueChange={(val) => updateGroup(gIdx, { isAvailable: val })}
              trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
              thumbColor={grp.isAvailable ? COLORS.primary : '#64748B'}
            />
            {groups.length > 1 ? (
              <TouchableOpacity
                onPress={() => setGroups((prev) => prev.filter((_, i) => i !== gIdx))}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Box Base Rate (₹)</Text>
              <TextInput
                style={styles.input}
                value={grp.basePrice}
                onChangeText={(val) => updateGroup(gIdx, { basePrice: val })}
                keyboardType="numeric"
                placeholder="99"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Custom Extra (₹)</Text>
              <TextInput
                style={styles.input}
                value={grp.customExtraPrice}
                onChangeText={(val) => updateGroup(gIdx, { customExtraPrice: val })}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>
          </View>

          <Text style={styles.label}>{grp.name} Tick-Box Items &amp; Rates:</Text>
          {grp.items.map((it, itemIdx) => (
            <View key={`hgi-${gIdx}-${itemIdx}`} style={styles.inlineRow}>
              <TextInput
                style={[styles.input, { flex: 1.5 }]}
                value={it.name}
                onChangeText={(val) => updateGroupItem(gIdx, itemIdx, { name: val })}
                placeholder="Item name"
              />
              <TextInput
                style={[styles.input, { flex: 0.7 }]}
                value={it.price}
                onChangeText={(val) => updateGroupItem(gIdx, itemIdx, { price: val })}
                keyboardType="numeric"
                placeholder="₹"
              />
              <Switch
                value={it.isAvailable}
                onValueChange={(val) =>
                  updateGroupItem(gIdx, itemIdx, { isAvailable: val })
                }
                trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
                thumbColor={it.isAvailable ? COLORS.primary : '#64748B'}
              />
              <TouchableOpacity onPress={() => removeGroupItem(gIdx, itemIdx)}>
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))}

          <TouchableOpacity style={styles.addBtn} onPress={() => addGroupItem(gIdx)}>
            <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
            <Text style={styles.addBtnText}>Add Item to {grp.name || 'Group'}</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  presetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  presetText: { fontSize: 12, fontWeight: '800', color: COLORS.primaryDark },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  switchLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: COLORS.text },
  box: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 8,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 3 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    color: COLORS.text,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 9,
  },
  addBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
});
