import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  Switch,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { API_URL } from '../../config/api';
import {
  apiClient,
  extractErrorMessage,
  TOKEN_STORAGE_KEY,
} from '../../services/apiClient';
import { COLORS, PRODUCT_CATEGORIES } from '../../theme/theme';
import { ProductVariant } from '../../types';
import { AdminProductsStackParamList } from './AdminProductsScreen';

type Props = NativeStackScreenProps<AdminProductsStackParamList, 'AdminProductForm'>;

const SELECTABLE_CATEGORIES = PRODUCT_CATEGORIES.filter((c) => c !== 'All');

interface EditableVariantRow {
  _id?: string;
  option: string;
  size: string;
  price: string;
  stock: string;
  isAvailable: boolean;
}

const PRESET_ROSE_BOUQUET: EditableVariantRow[] = [
  { option: 'Red Rose', size: '1 Rose', price: '49', stock: '30', isAvailable: true },
  { option: 'Red Rose', size: '3 Roses', price: '100', stock: '25', isAvailable: true },
  { option: 'Red Rose', size: '5 Roses', price: '150', stock: '20', isAvailable: true },
  { option: 'Red Rose', size: '10 Roses', price: '350', stock: '15', isAvailable: true },
  { option: 'White Rose', size: '1 Rose', price: '49', stock: '25', isAvailable: true },
  { option: 'White Rose', size: '3 Roses', price: '100', stock: '20', isAvailable: true },
  { option: 'White Rose', size: '5 Roses', price: '150', stock: '15', isAvailable: true },
  { option: 'White Rose', size: '10 Roses', price: '350', stock: '12', isAvailable: true },
  { option: 'Yellow Rose', size: '1 Rose', price: '49', stock: '25', isAvailable: true },
  { option: 'Yellow Rose', size: '3 Roses', price: '100', stock: '20', isAvailable: true },
  { option: 'Yellow Rose', size: '5 Roses', price: '150', stock: '15', isAvailable: true },
  { option: 'Yellow Rose', size: '10 Roses', price: '350', stock: '12', isAvailable: true },
];

const PRESET_CARDS: EditableVariantRow[] = [
  { option: 'Mini Card', size: 'Standard', price: '49', stock: '40', isAvailable: true },
  { option: 'Only Text', size: 'Standard', price: '89', stock: '30', isAvailable: true },
  {
    option: 'Custom Photo or Sticker + Text',
    size: 'Standard',
    price: '120',
    stock: '25',
    isAvailable: true,
  },
  {
    option: 'Photo + Sticker + Text',
    size: 'Standard',
    price: '170',
    stock: '20',
    isAvailable: true,
  },
];

const PRESET_FRAMES: EditableVariantRow[] = [
  { option: 'Standard Frame', size: '6x8', price: '200', stock: '20', isAvailable: true },
  { option: 'Standard Frame', size: '12x8', price: '2500', stock: '10', isAvailable: true },
  { option: 'Standard Frame', size: '12x18', price: '600', stock: '15', isAvailable: true },
  { option: 'Standard Frame', size: '14x20', price: '950', stock: '12', isAvailable: true },
  { option: 'Standard Frame', size: '16x24', price: '1500', stock: '8', isAvailable: true },
  { option: 'Standard Frame', size: '20x30', price: '1900', stock: '6', isAvailable: true },
  { option: 'Standard Frame', size: '24x36', price: '2500', stock: '5', isAvailable: true },
];

function uploadMultipartWithXHR(
  url: string,
  method: 'POST' | 'PUT',
  token: string | null,
  formData: FormData
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    xhr.timeout = 30000;

    xhr.onload = () => {
      let parsed: { message?: string } = {};
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        // ignore JSON parse failure
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed);
      } else {
        reject(new Error(parsed.message || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading image.'));
    xhr.ontimeout = () => reject(new Error('Image upload timed out.'));
    xhr.send(formData);
  });
}

export function AdminProductFormScreen({ route, navigation }: Props) {
  const editingProduct = route.params?.product;
  const isEditing = Boolean(editingProduct);

  const [name, setName] = useState(editingProduct?.name || '');
  const [description, setDescription] = useState(editingProduct?.description || '');
  const [price, setPrice] = useState(
    editingProduct ? String(editingProduct.price) : ''
  );
  const [stock, setStock] = useState(
    editingProduct ? String(editingProduct.stock) : '20'
  );
  const [category, setCategory] = useState(
    editingProduct?.category || 'Photo Frames'
  );
  const [brand, setBrand] = useState(editingProduct?.brand || 'Twinn Treasures');
  const [packInfo, setPackInfo] = useState(
    editingProduct?.packInfo || 'Gift Boxed'
  );
  const [isCustomizable, setIsCustomizable] = useState(
    editingProduct?.isCustomizable ?? true
  );
  const [isAvailable, setIsAvailable] = useState(
    editingProduct ? editingProduct.isAvailable : true
  );
  const [hasVariants, setHasVariants] = useState(
    editingProduct?.hasVariants ?? false
  );
  const [variants, setVariants] = useState<EditableVariantRow[]>(
    editingProduct?.variants?.length
      ? editingProduct.variants.map((v: ProductVariant) => ({
          _id: v._id,
          option: v.option || '',
          size: v.size || '',
          price: String(v.price ?? ''),
          stock: String(v.stock ?? '10'),
          isAvailable: v.isAvailable !== false,
        }))
      : [{ option: '', size: '', price: '', stock: '10', isAvailable: true }]
  );

  const [imageUrl, setImageUrl] = useState(editingProduct?.imageUrl || '');
  const [pickedAsset, setPickedAsset] = useState<ImagePicker.ImagePickerAsset | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Needed', 'Please allow photo library access.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets.length > 0) {
      setPickedAsset(result.assets[0]);
    }
  };

  const updateVariantRow = (
    idx: number,
    patch: Partial<EditableVariantRow>
  ) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      { option: '', size: '', price: '', stock: '10', isAvailable: true },
    ]);
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!name.trim() || !description.trim()) {
      Alert.alert('Validation Error', 'Item name and description are required.');
      return;
    }

    if (!pickedAsset && !imageUrl.trim()) {
      Alert.alert('Validation Error', 'Please upload an image or provide an image URL.');
      return;
    }

    let formattedVariants: ProductVariant[] = [];
    if (hasVariants) {
      if (variants.length === 0) {
        Alert.alert('Validation Error', 'Add at least one Option / Size rate row.');
        return;
      }
      for (let i = 0; i < variants.length; i += 1) {
        const row = variants[i];
        const rowPrice = Number(row.price.trim());
        const rowStock = Number(row.stock.trim() || '0');
        if (!row.option.trim() && !row.size.trim()) {
          Alert.alert(
            'Validation Error',
            `Variant row #${i + 1} needs an Option or Size.`
          );
          return;
        }
        if (!row.price.trim() || Number.isNaN(rowPrice) || rowPrice < 0) {
          Alert.alert(
            'Validation Error',
            `Enter a valid rate (₹) for row #${i + 1}.`
          );
          return;
        }
        formattedVariants.push({
          ...(row._id ? { _id: row._id } : {}),
          option: row.option.trim(),
          size: row.size.trim(),
          price: rowPrice,
          stock: Number.isNaN(rowStock) || rowStock < 0 ? 0 : rowStock,
          isAvailable: row.isAvailable,
        });
      }
    } else {
      const numPrice = Number(price.trim());
      const numStock = Number(stock.trim());
      if (!price.trim() || Number.isNaN(numPrice) || numPrice < 0) {
        Alert.alert('Validation Error', 'Enter a valid non-negative price in ₹.');
        return;
      }
      if (!stock.trim() || Number.isNaN(numStock) || numStock < 0) {
        Alert.alert('Validation Error', 'Enter a valid non-negative stock quantity.');
        return;
      }
    }

    try {
      setSaving(true);
      const endpoint = isEditing ? `/products/${editingProduct!._id}` : '/products';

      if (pickedAsset) {
        const formData = new FormData();
        formData.append('name', name.trim());
        formData.append('description', description.trim());
        formData.append('price', hasVariants ? '0' : String(Number(price.trim())));
        formData.append('stock', hasVariants ? '0' : String(Number(stock.trim())));
        formData.append('category', category);
        formData.append('brand', brand.trim() || 'Twinn Treasures');
        formData.append('packInfo', packInfo.trim() || 'Gift Boxed');
        formData.append('isCustomizable', String(isCustomizable));
        formData.append('isAvailable', String(isAvailable));
        formData.append('hasVariants', String(hasVariants));
        formData.append('variants', JSON.stringify(formattedVariants));

        const filename = pickedAsset.fileName || `gift-${Date.now()}.jpg`;
        const mimeType = pickedAsset.mimeType || 'image/jpeg';

        if (Platform.OS === 'web') {
          const blobRes = await fetch(pickedAsset.uri);
          const blob = await blobRes.blob();
          formData.append('image', blob, filename);
        } else {
          formData.append('image', {
            uri: pickedAsset.uri,
            name: filename,
            type: mimeType,
          } as unknown as Blob);
        }

        const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        await uploadMultipartWithXHR(
          `${API_URL}${endpoint}`,
          isEditing ? 'PUT' : 'POST',
          token,
          formData
        );
      } else {
        const payload = {
          name: name.trim(),
          description: description.trim(),
          price: hasVariants ? 0 : Number(price.trim()),
          stock: hasVariants ? 0 : Number(stock.trim()),
          category,
          brand: brand.trim() || 'Twinn Treasures',
          packInfo: packInfo.trim() || 'Gift Boxed',
          isCustomizable,
          isAvailable,
          hasVariants,
          variants: formattedVariants,
          imageUrl: imageUrl.trim(),
        };

        if (isEditing) {
          await apiClient.put(endpoint, payload);
        } else {
          await apiClient.post(endpoint, payload);
        }
      }

      Alert.alert(
        'Saved',
        isEditing ? 'Gift item updated.' : 'New gift item added.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert('Save Failed', extractErrorMessage(err, 'Could not save gift item'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.imageSection}>
          {pickedAsset || imageUrl ? (
            <Image
              source={{ uri: pickedAsset ? pickedAsset.uri : imageUrl }}
              style={styles.preview}
            />
          ) : (
            <View style={styles.previewPlaceholder}>
              <Ionicons name="image-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.placeholderText}>No image selected</Text>
            </View>
          )}
          <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
            <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
            <Text style={styles.uploadBtnText}>Pick Gift Photo</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Image URL (or use Pick Gift Photo above)</Text>
          <TextInput
            style={styles.input}
            value={imageUrl}
            onChangeText={setImageUrl}
            placeholder="https://..."
            autoCapitalize="none"
          />

          <Text style={styles.label}>Item Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Custom Photo Frame / Fresh Rose Bouquet"
          />

          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe gift quality, wrapping, and customization..."
            multiline
          />

          <Text style={styles.label}>Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRow}
          >
            {SELECTABLE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.catText, active && styles.catTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Brand / Studio</Text>
              <TextInput style={styles.input} value={brand} onChangeText={setBrand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Pack / Note</Text>
              <TextInput
                style={styles.input}
                value={packInfo}
                onChangeText={setPackInfo}
              />
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Allow Customer Custom Text Note</Text>
            <Switch
              value={isCustomizable}
              onValueChange={setIsCustomizable}
              trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
              thumbColor={isCustomizable ? COLORS.primary : '#64748B'}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Item Available in Store</Text>
            <Switch
              value={isAvailable}
              onValueChange={setIsAvailable}
              trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
              thumbColor={isAvailable ? COLORS.primary : '#64748B'}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Option & Size Rate Matrix</Text>
              <Text style={styles.subHint}>
                Enable to set different rates & availability per option/color/size
              </Text>
            </View>
            <Switch
              value={hasVariants}
              onValueChange={setHasVariants}
              trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
              thumbColor={hasVariants ? COLORS.primary : '#64748B'}
            />
          </View>

          {!hasVariants ? (
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Price (₹) *</Text>
                <TextInput
                  style={styles.input}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="numeric"
                  placeholder="499"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Stock *</Text>
                <TextInput
                  style={styles.input}
                  value={stock}
                  onChangeText={setStock}
                  keyboardType="numeric"
                  placeholder="20"
                />
              </View>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>Quick Rate Templates:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catRow}
              >
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setVariants(PRESET_ROSE_BOUQUET)}
                >
                  <Text style={styles.presetText}>Rose Bouquet (R/W/Y)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setVariants(PRESET_CARDS)}
                >
                  <Text style={styles.presetText}>Cards (4 Types)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setVariants(PRESET_FRAMES)}
                >
                  <Text style={styles.presetText}>Photo Frames (7 Sizes)</Text>
                </TouchableOpacity>
              </ScrollView>

              {variants.map((row, idx) => (
                <View key={`var-${idx}`} style={styles.variantBox}>
                  <View style={styles.varHeader}>
                    <Text style={styles.varIndex}>Variant #{idx + 1}</Text>
                    <View style={styles.varHeaderRight}>
                      <Text style={styles.varAvailText}>
                        {row.isAvailable ? 'Available' : 'Off'}
                      </Text>
                      <Switch
                        value={row.isAvailable}
                        onValueChange={(val) =>
                          updateVariantRow(idx, { isAvailable: val })
                        }
                        trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
                        thumbColor={row.isAvailable ? COLORS.primary : '#64748B'}
                      />
                      {variants.length > 1 ? (
                        <TouchableOpacity onPress={() => removeVariantRow(idx)}>
                          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Option / Color</Text>
                      <TextInput
                        style={styles.input}
                        value={row.option}
                        onChangeText={(val) => updateVariantRow(idx, { option: val })}
                        placeholder="e.g. Red Rose / Mini Card"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Size / Count</Text>
                      <TextInput
                        style={styles.input}
                        value={row.size}
                        onChangeText={(val) => updateVariantRow(idx, { size: val })}
                        placeholder="e.g. 5 Roses / 12x18"
                      />
                    </View>
                  </View>

                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Rate (₹) *</Text>
                      <TextInput
                        style={styles.input}
                        value={row.price}
                        onChangeText={(val) => updateVariantRow(idx, { price: val })}
                        keyboardType="numeric"
                        placeholder="200"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Stock</Text>
                      <TextInput
                        style={styles.input}
                        value={row.stock}
                        onChangeText={(val) => updateVariantRow(idx, { stock: val })}
                        keyboardType="numeric"
                        placeholder="15"
                      />
                    </View>
                  </View>
                </View>
              ))}

              <TouchableOpacity style={styles.addRowBtn} onPress={addVariantRow}>
                <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
                <Text style={styles.addRowText}>Add Option / Size Row</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveText}>
              {isEditing ? 'Update Gift Item' : 'Save & Publish Gift Item'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  imageSection: {
    alignItems: 'center',
    gap: 10,
  },
  preview: {
    width: 150,
    height: 150,
    borderRadius: 16,
    backgroundColor: COLORS.inputBg,
  },
  previewPlaceholder: {
    width: 150,
    height: 150,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    gap: 6,
  },
  placeholderText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  uploadBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  subHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.text,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  catRow: {
    gap: 8,
    paddingVertical: 4,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  catChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  catTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 2,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  presetBtn: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  variantBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 8,
  },
  varHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  varIndex: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  varHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  varAvailText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 11,
  },
  addRowText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
