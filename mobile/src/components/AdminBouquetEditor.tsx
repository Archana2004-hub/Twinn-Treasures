import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/theme';

export interface EditableBouquetType {
  _id?: string;
  name: string;
  perRosePrice: string;
  photoExtraPrice: string;
  chocolateExtraPrice: string;
  customBasePrice: string;
  minRoses: string;
  maxRoses: string;
  isAvailable: boolean;
}

export interface EditableBouquetColor {
  _id?: string;
  name: string;
  isAvailable: boolean;
}

export interface EditableAddonRow {
  _id?: string;
  name: string;
  price: string;
  isAvailable: boolean;
}

export const DEFAULT_BOUQUET_TYPES: EditableBouquetType[] = [
  {
    name: 'Natural',
    perRosePrice: '30',
    photoExtraPrice: '100',
    chocolateExtraPrice: '120',
    customBasePrice: '50',
    minRoses: '1',
    maxRoses: '50',
    isAvailable: true,
  },
  {
    name: 'Artificial',
    perRosePrice: '25',
    photoExtraPrice: '90',
    chocolateExtraPrice: '110',
    customBasePrice: '50',
    minRoses: '1',
    maxRoses: '50',
    isAvailable: true,
  },
];

export const DEFAULT_BOUQUET_COLORS: EditableBouquetColor[] = [
  { name: 'Red Rose', isAvailable: true },
  { name: 'White Rose', isAvailable: true },
  { name: 'Yellow Rose', isAvailable: true },
  { name: 'Pink Rose', isAvailable: true },
];

export const DEFAULT_BOUQUET_CUSTOM_ITEMS: EditableAddonRow[] = [
  { name: 'Polaroid Photo Print', price: '60', isAvailable: true },
  { name: 'Greeting Mini Card', price: '49', isAvailable: true },
  { name: 'Dairy Milk / Chocolates', price: '120', isAvailable: true },
  { name: 'Fairy Lights', price: '80', isAvailable: true },
  { name: 'Teddy Keychain', price: '110', isAvailable: true },
];

interface Props {
  types: EditableBouquetType[];
  setTypes: React.Dispatch<React.SetStateAction<EditableBouquetType[]>>;
  colors: EditableBouquetColor[];
  setColors: React.Dispatch<React.SetStateAction<EditableBouquetColor[]>>;
  customItems: EditableAddonRow[];
  setCustomItems: React.Dispatch<React.SetStateAction<EditableAddonRow[]>>;
  onLoadPreset: () => void;
}

export function AdminBouquetEditor({
  types,
  setTypes,
  colors,
  setColors,
  customItems,
  setCustomItems,
  onLoadPreset,
}: Props) {
  const updateType = (idx: number, patch: Partial<EditableBouquetType>) => {
    setTypes((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const updateColor = (idx: number, patch: Partial<EditableBouquetColor>) => {
    setColors((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const updateCustomItem = (idx: number, patch: Partial<EditableAddonRow>) => {
    setCustomItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  return (
    <View style={styles.wrap}>
      <TouchableOpacity style={styles.presetBtn} onPress={onLoadPreset}>
        <Ionicons name="sparkles-outline" size={15} color={COLORS.primaryDark} />
        <Text style={styles.presetText}>Load Default Natural &amp; Artificial Bouquet</Text>
      </TouchableOpacity>

      <Text style={styles.subTitle}>Bouquet Types &amp; Dynamic Rates</Text>
      {types.map((t, idx) => (
        <View key={`bt-${idx}`} style={styles.box}>
          <View style={styles.headerRow}>
            <TextInput
              style={[styles.input, { flex: 1, fontWeight: '800' }]}
              value={t.name}
              onChangeText={(val) => updateType(idx, { name: val })}
              placeholder="Natural or Artificial"
            />
            <Switch
              value={t.isAvailable}
              onValueChange={(val) => updateType(idx, { isAvailable: val })}
              trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
              thumbColor={t.isAvailable ? COLORS.primary : '#64748B'}
            />
            {types.length > 1 ? (
              <TouchableOpacity
                onPress={() => setTypes((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Per Rose (₹)</Text>
              <TextInput
                style={styles.input}
                value={t.perRosePrice}
                onChangeText={(val) => updateType(idx, { perRosePrice: val })}
                keyboardType="numeric"
                placeholder="30"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>With Photo +₹</Text>
              <TextInput
                style={styles.input}
                value={t.photoExtraPrice}
                onChangeText={(val) => updateType(idx, { photoExtraPrice: val })}
                keyboardType="numeric"
                placeholder="100"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>With Chocolate +₹</Text>
              <TextInput
                style={styles.input}
                value={t.chocolateExtraPrice}
                onChangeText={(val) => updateType(idx, { chocolateExtraPrice: val })}
                keyboardType="numeric"
                placeholder="120"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Customized Base ₹</Text>
              <TextInput
                style={styles.input}
                value={t.customBasePrice}
                onChangeText={(val) => updateType(idx, { customBasePrice: val })}
                keyboardType="numeric"
                placeholder="50"
              />
            </View>
            <View style={{ flex: 0.7 }}>
              <Text style={styles.label}>Max Roses</Text>
              <TextInput
                style={styles.input}
                value={t.maxRoses}
                onChangeText={(val) => updateType(idx, { maxRoses: val })}
                keyboardType="numeric"
                placeholder="50"
              />
            </View>
          </View>
        </View>
      ))}

      <Text style={styles.subTitle}>Rose Colors</Text>
      {colors.map((c, idx) => (
        <View key={`bc-${idx}`} style={styles.inlineRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={c.name}
            onChangeText={(val) => updateColor(idx, { name: val })}
            placeholder="e.g. Red Rose"
          />
          <Switch
            value={c.isAvailable}
            onValueChange={(val) => updateColor(idx, { isAvailable: val })}
            trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
            thumbColor={c.isAvailable ? COLORS.primary : '#64748B'}
          />
          <TouchableOpacity
            onPress={() => setColors((prev) => prev.filter((_, i) => i !== idx))}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() =>
          setColors((prev) => [...prev, { name: '', isAvailable: true }])
        }
      >
        <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
        <Text style={styles.addBtnText}>Add Rose Color</Text>
      </TouchableOpacity>

      <Text style={styles.subTitle}>Customized Bouquet Add-on Items &amp; Rates</Text>
      {customItems.map((it, idx) => (
        <View key={`bi-${idx}`} style={styles.inlineRow}>
          <TextInput
            style={[styles.input, { flex: 1.5 }]}
            value={it.name}
            onChangeText={(val) => updateCustomItem(idx, { name: val })}
            placeholder="Item name (e.g. Polaroid Photo)"
          />
          <TextInput
            style={[styles.input, { flex: 0.7 }]}
            value={it.price}
            onChangeText={(val) => updateCustomItem(idx, { price: val })}
            keyboardType="numeric"
            placeholder="₹"
          />
          <Switch
            value={it.isAvailable}
            onValueChange={(val) => updateCustomItem(idx, { isAvailable: val })}
            trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
            thumbColor={it.isAvailable ? COLORS.primary : '#64748B'}
          />
          <TouchableOpacity
            onPress={() => setCustomItems((prev) => prev.filter((_, i) => i !== idx))}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() =>
          setCustomItems((prev) => [...prev, { name: '', price: '50', isAvailable: true }])
        }
      >
        <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
        <Text style={styles.addBtnText}>Add Custom Bouquet Item</Text>
      </TouchableOpacity>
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
  subTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text, marginTop: 4 },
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
