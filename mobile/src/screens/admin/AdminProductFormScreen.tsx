import React, { useState, useCallback, useMemo } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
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
import {
  BouquetConfig,
  Category,
  HamperConfig,
  ProductGalleryImage,
  ProductVariant,
} from '../../types';
import {
  AdminBouquetEditor,
  DEFAULT_BOUQUET_COLORS,
  DEFAULT_BOUQUET_CUSTOM_ITEMS,
  DEFAULT_BOUQUET_TYPES,
  EditableAddonRow,
  EditableBouquetColor,
  EditableBouquetType,
} from '../../components/AdminBouquetEditor';
import {
  AdminHamperEditor,
  DEFAULT_CHOCOLATE_BOX_GROUPS,
  DEFAULT_HAMPER_GROUPS,
  EditableHamperGroup,
} from '../../components/AdminHamperEditor';
import { AdminProductsStackParamList } from './AdminProductsScreen';

type PricingMode = 'single' | 'variants' | 'bouquet' | 'hamper';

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
  { option: 'Mini Gift Card', size: 'Standard', price: '49', stock: '40', isAvailable: true },
  { option: 'Only Text Gift Card', size: 'Standard', price: '89', stock: '30', isAvailable: true },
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
  const initialMode: PricingMode = editingProduct?.bouquetConfig?.enabled
    ? 'bouquet'
    : editingProduct?.hamperConfig?.enabled
    ? 'hamper'
    : editingProduct?.hasVariants
    ? 'variants'
    : 'single';
  const [pricingMode, setPricingMode] = useState<PricingMode>(initialMode);
  const hasVariants = pricingMode === 'variants';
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

  const [bouquetTypes, setBouquetTypes] = useState<EditableBouquetType[]>(
    editingProduct?.bouquetConfig?.types?.length
      ? editingProduct.bouquetConfig.types.map((t) => ({
          _id: t._id,
          name: t.name,
          perRosePrice: String(t.perRosePrice ?? 30),
          photoExtraPrice: String(t.photoExtraPrice ?? 100),
          chocolateExtraPrice: String(t.chocolateExtraPrice ?? 120),
          customBasePrice: String(t.customBasePrice ?? 50),
          minRoses: String(t.minRoses ?? 1),
          maxRoses: String(t.maxRoses ?? 50),
          isAvailable: t.isAvailable !== false,
        }))
      : DEFAULT_BOUQUET_TYPES
  );
  const [bouquetColors, setBouquetColors] = useState<EditableBouquetColor[]>(
    editingProduct?.bouquetConfig?.colors?.length
      ? editingProduct.bouquetConfig.colors.map((c) => ({
          _id: c._id,
          name: c.name,
          isAvailable: c.isAvailable !== false,
        }))
      : DEFAULT_BOUQUET_COLORS
  );
  const [bouquetCustomItems, setBouquetCustomItems] = useState<EditableAddonRow[]>(
    editingProduct?.bouquetConfig?.customItems?.length
      ? editingProduct.bouquetConfig.customItems.map((it) => ({
          _id: it._id,
          name: it.name,
          price: String(it.price ?? 0),
          isAvailable: it.isAvailable !== false,
        }))
      : DEFAULT_BOUQUET_CUSTOM_ITEMS
  );

  const [hamperAllowCustom, setHamperAllowCustom] = useState<boolean>(
    editingProduct?.hamperConfig?.allowCustomOption ?? true
  );
  const [hamperGroups, setHamperGroups] = useState<EditableHamperGroup[]>(
    editingProduct?.hamperConfig?.groups?.length
      ? editingProduct.hamperConfig.groups.map((g) => ({
          _id: g._id,
          name: g.name,
          basePrice: String(g.basePrice ?? 0),
          customExtraPrice: String(g.customExtraPrice ?? 0),
          isAvailable: g.isAvailable !== false,
          items: (g.items || []).map((it) => ({
            _id: it._id,
            name: it.name,
            price: String(it.price ?? 0),
            isAvailable: it.isAvailable !== false,
          })),
        }))
      : DEFAULT_HAMPER_GROUPS
  );

  const [imageUrl, setImageUrl] = useState(editingProduct?.imageUrl || '');
  const [pickedAsset, setPickedAsset] = useState<ImagePicker.ImagePickerAsset | null>(
    null
  );
  const [galleryImages, setGalleryImages] = useState<ProductGalleryImage[]>(
    editingProduct?.images || []
  );
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [availableCategories, setAvailableCategories] = useState<string[]>(
    SELECTABLE_CATEGORIES as string[]
  );
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiClient.get<{ categories: Category[] }>('/categories', {
        params: { includeInactive: 'true' },
      });
      const names = (res.data.categories || []).map((c) => c.name).filter(Boolean);
      if (names.length > 0) {
        setAvailableCategories(names);
      }
    } catch {
      // keep fallback categories
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories])
  );

  const optionTagSuggestions = useMemo(() => {
    const tags = new Set<string>();
    if (pricingMode === 'bouquet') {
      bouquetTypes.forEach((t) => t.name.trim() && tags.add(t.name.trim()));
      bouquetColors.forEach((c) => c.name.trim() && tags.add(c.name.trim()));
      tags.add('Add Rose');
      tags.add('Rose with Photo');
      tags.add('Rose with Chocolate');
      tags.add('Customized');
    } else if (pricingMode === 'hamper') {
      hamperGroups.forEach((g) => g.name.trim() && tags.add(g.name.trim()));
    } else if (pricingMode === 'variants') {
      variants.forEach((v) => {
        if (v.option.trim() && v.option.trim() !== 'Standard Frame') tags.add(v.option.trim());
        if (v.size.trim() && v.size.trim() !== 'Standard') tags.add(v.size.trim());
      });
    }
    return Array.from(tags);
  }, [pricingMode, bouquetTypes, bouquetColors, hamperGroups, variants]);

  const addGalleryPhoto = async (replaceIndex?: number) => {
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

    if (result.canceled || result.assets.length === 0) return;

    const asset = result.assets[0];
    try {
      setUploadingGallery(true);
      const formData = new FormData();
      const filename = asset.fileName || `slide-${Date.now()}.jpg`;
      const mimeType = asset.mimeType || 'image/jpeg';

      if (Platform.OS === 'web') {
        const blobRes = await fetch(asset.uri);
        const blob = await blobRes.blob();
        formData.append('image', blob, filename);
      } else {
        formData.append('image', {
          uri: asset.uri,
          name: filename,
          type: mimeType,
        } as unknown as Blob);
      }

      const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
      const uploaded = (await uploadMultipartWithXHR(
        `${API_URL}/upload/product-image`,
        'POST',
        token,
        formData
      )) as { imageUrl?: string; imagePublicId?: string };

      if (uploaded.imageUrl) {
        if (typeof replaceIndex === 'number') {
          setGalleryImages((prev) =>
            prev.map((item, i) =>
              i === replaceIndex
                ? {
                    ...item,
                    url: uploaded.imageUrl!,
                    publicId: uploaded.imagePublicId || '',
                  }
                : item
            )
          );
        } else {
          setGalleryImages((prev) => [
            ...prev,
            {
              url: uploaded.imageUrl!,
              publicId: uploaded.imagePublicId || '',
              optionTag: '',
            },
          ]);
        }
      }
    } catch (err) {
      Alert.alert('Upload Failed', extractErrorMessage(err, 'Could not upload slide photo'));
    } finally {
      setUploadingGallery(false);
    }
  };

  const moveGallerySlideUp = (idx: number) => {
    if (idx <= 0) return;
    setGalleryImages((prev) => {
      const next = [...prev];
      const temp = next[idx - 1];
      next[idx - 1] = next[idx];
      next[idx] = temp;
      return next;
    });
  };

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

    if (!pickedAsset && !imageUrl.trim() && galleryImages.length === 0) {
      Alert.alert('Validation Error', 'Please upload an image or provide an image URL.');
      return;
    }

    let formattedVariants: ProductVariant[] = [];
    let bouquetConfigPayload: BouquetConfig = {
      enabled: false,
      types: [],
      colors: [],
      customItems: [],
    };
    let hamperConfigPayload: HamperConfig = {
      enabled: false,
      allowCustomOption: true,
      groups: [],
    };

    if (pricingMode === 'variants') {
      if (variants.length === 0) {
        Alert.alert('Validation Error', 'Add at least one Option / Card / Size rate row.');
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
    } else if (pricingMode === 'bouquet') {
      const cleanedTypes = bouquetTypes
        .filter((t) => t.name.trim())
        .map((t) => ({
          ...(t._id ? { _id: t._id } : {}),
          name: t.name.trim(),
          perRosePrice: Math.max(0, Number(t.perRosePrice) || 0),
          photoExtraPrice: Math.max(0, Number(t.photoExtraPrice) || 0),
          chocolateExtraPrice: Math.max(0, Number(t.chocolateExtraPrice) || 0),
          customBasePrice: Math.max(0, Number(t.customBasePrice) || 0),
          minRoses: Math.max(1, parseInt(t.minRoses || '1', 10) || 1),
          maxRoses: Math.max(1, parseInt(t.maxRoses || '50', 10) || 50),
          isAvailable: t.isAvailable,
        }));
      if (cleanedTypes.length === 0) {
        Alert.alert('Validation Error', 'Add at least one bouquet type (Natural/Artificial).');
        return;
      }
      const numStock = Number(stock.trim() || '50');
      if (Number.isNaN(numStock) || numStock < 0) {
        Alert.alert('Validation Error', 'Enter a valid stock quantity.');
        return;
      }
      bouquetConfigPayload = {
        enabled: true,
        types: cleanedTypes,
        colors: bouquetColors
          .filter((c) => c.name.trim())
          .map((c) => ({
            ...(c._id ? { _id: c._id } : {}),
            name: c.name.trim(),
            isAvailable: c.isAvailable,
          })),
        customItems: bouquetCustomItems
          .filter((it) => it.name.trim())
          .map((it) => ({
            ...(it._id ? { _id: it._id } : {}),
            name: it.name.trim(),
            price: Math.max(0, Number(it.price) || 0),
            isAvailable: it.isAvailable,
          })),
      };
    } else if (pricingMode === 'hamper') {
      const cleanedGroups = hamperGroups
        .filter((g) => g.name.trim())
        .map((g) => ({
          ...(g._id ? { _id: g._id } : {}),
          name: g.name.trim(),
          basePrice: Math.max(0, Number(g.basePrice) || 0),
          customExtraPrice: Math.max(0, Number(g.customExtraPrice) || 0),
          isAvailable: g.isAvailable,
          items: g.items
            .filter((it) => it.name.trim())
            .map((it) => ({
              ...(it._id ? { _id: it._id } : {}),
              name: it.name.trim(),
              price: Math.max(0, Number(it.price) || 0),
              isAvailable: it.isAvailable,
            })),
        }));
      if (cleanedGroups.length === 0) {
        Alert.alert('Validation Error', 'Add at least one hamper group (Girls/Boys).');
        return;
      }
      const numStock = Number(stock.trim() || '50');
      if (Number.isNaN(numStock) || numStock < 0) {
        Alert.alert('Validation Error', 'Enter a valid stock quantity.');
        return;
      }
      hamperConfigPayload = {
        enabled: true,
        allowCustomOption: hamperAllowCustom,
        groups: cleanedGroups,
      };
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
      const stockNum =
        pricingMode === 'variants' ? 0 : Math.max(0, Number(stock.trim() || '50'));
      const priceNum = pricingMode === 'single' ? Number(price.trim()) : 0;

      const cleanedGallery = galleryImages
        .filter((g) => (g.url || '').trim())
        .map((g) => ({
          ...(g._id ? { _id: g._id } : {}),
          url: g.url.trim(),
          publicId: g.publicId || '',
          optionTag: (g.optionTag || '').trim(),
        }));

      if (pickedAsset) {
        const formData = new FormData();
        formData.append('name', name.trim());
        formData.append('description', description.trim());
        formData.append('price', String(priceNum));
        formData.append('stock', String(stockNum));
        formData.append('category', category);
        formData.append('brand', brand.trim() || 'Twinn Treasures');
        formData.append('packInfo', packInfo.trim() || 'Gift Boxed');
        formData.append('isCustomizable', String(isCustomizable));
        formData.append('isAvailable', String(isAvailable));
        formData.append('hasVariants', String(hasVariants));
        formData.append('variants', JSON.stringify(formattedVariants));
        formData.append('bouquetConfig', JSON.stringify(bouquetConfigPayload));
        formData.append('hamperConfig', JSON.stringify(hamperConfigPayload));
        formData.append('images', JSON.stringify(cleanedGallery));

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
          price: priceNum,
          stock: stockNum,
          category,
          brand: brand.trim() || 'Twinn Treasures',
          packInfo: packInfo.trim() || 'Gift Boxed',
          isCustomizable,
          isAvailable,
          hasVariants,
          variants: formattedVariants,
          bouquetConfig: bouquetConfigPayload,
          hamperConfig: hamperConfigPayload,
          imageUrl: imageUrl.trim() || cleanedGallery[0]?.url || '',
          images: cleanedGallery,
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

          <View style={styles.catHeaderRow}>
            <Text style={styles.label}>Category</Text>
            <TouchableOpacity
              style={styles.manageCatBtn}
              onPress={() => navigation.navigate('AdminCategories')}
            >
              <Ionicons name="add-circle-outline" size={14} color={COLORS.primary} />
              <Text style={styles.manageCatText}>Add / Edit Categories</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRow}
          >
            {(availableCategories.includes(category)
              ? availableCategories
              : [category, ...availableCategories]
            ).map((cat) => {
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

        {/* Multi-Photo Option-Linked Product Slider */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Option &amp; Gallery Slides ({galleryImages.length})</Text>
          <Text style={styles.subHint}>
            Add, replace, reorder, or delete slider photos for any product (Bouquet, Gift Card, Frame, Chocolate Box, Hamper). Tag a photo to jump to it when selected!
          </Text>

          {galleryImages.map((img, gIdx) => (
            <View key={`gal-${gIdx}`} style={styles.galleryCard}>
              <View style={styles.galleryTopRow}>
                {img.url ? (
                  <Image source={{ uri: img.url }} style={styles.galleryThumb} />
                ) : (
                  <View style={[styles.galleryThumb, { alignItems: 'center', justifyContent: 'center' }]}>
                    <Ionicons name="image-outline" size={22} color={COLORS.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 6 }}>
                  <TextInput
                    style={styles.input}
                    value={img.url}
                    onChangeText={(val) =>
                      setGalleryImages((prev) =>
                        prev.map((item, i) =>
                          i === gIdx ? { ...item, url: val, publicId: '' } : item
                        )
                      )
                    }
                    placeholder="Slide Image URL (https://...)"
                    autoCapitalize="none"
                  />
                  <TextInput
                    style={styles.input}
                    value={img.optionTag || ''}
                    onChangeText={(val) =>
                      setGalleryImages((prev) =>
                        prev.map((item, i) =>
                          i === gIdx ? { ...item, optionTag: val } : item
                        )
                      )
                    }
                    placeholder="Option tag (e.g. Red Rose / Girls / Mini Gift Card)"
                  />
                </View>
              </View>

              {optionTagSuggestions.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {optionTagSuggestions.map((tag) => {
                    const active =
                      (img.optionTag || '').trim().toLowerCase() === tag.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={tag}
                        style={[styles.tagChip, active && styles.tagChipActive]}
                        onPress={() =>
                          setGalleryImages((prev) =>
                            prev.map((item, i) =>
                              i === gIdx
                                ? { ...item, optionTag: active ? '' : tag }
                                : item
                            )
                          )
                        }
                      >
                        <Text
                          style={[
                            styles.tagChipText,
                            active && styles.tagChipTextActive,
                          ]}
                        >
                          {tag}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              ) : null}

              <View style={styles.galleryActionsRow}>
                <TouchableOpacity
                  style={styles.galleryMiniBtn}
                  disabled={uploadingGallery}
                  onPress={() => addGalleryPhoto(gIdx)}
                >
                  <Ionicons name="camera-outline" size={14} color={COLORS.primaryDark} />
                  <Text style={styles.galleryMiniText}>Replace Photo</Text>
                </TouchableOpacity>

                {gIdx > 0 ? (
                  <TouchableOpacity
                    style={styles.galleryMiniBtn}
                    onPress={() => moveGallerySlideUp(gIdx)}
                  >
                    <Ionicons name="arrow-up" size={14} color={COLORS.primaryDark} />
                    <Text style={styles.galleryMiniText}>Move Up</Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={[styles.galleryMiniBtn, { borderColor: COLORS.danger }]}
                  onPress={() =>
                    setGalleryImages((prev) => prev.filter((_, i) => i !== gIdx))
                  }
                >
                  <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                  <Text style={[styles.galleryMiniText, { color: COLORS.danger }]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.addRowBtn, { flex: 1 }]}
              disabled={uploadingGallery}
              onPress={() => addGalleryPhoto()}
            >
              {uploadingGallery ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <>
                  <Ionicons name="images-outline" size={18} color={COLORS.primary} />
                  <Text style={styles.addRowText}>Upload Slide Photo</Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addRowBtn, { flex: 0.7 }]}
              onPress={() =>
                setGalleryImages((prev) => [
                  ...prev,
                  { url: '', publicId: '', optionTag: '' },
                ])
              }
            >
              <Ionicons name="link-outline" size={17} color={COLORS.primary} />
              <Text style={styles.addRowText}>Add URL</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pricing &amp; Customization Mode</Text>
          <Text style={styles.subHint}>
            Choose Single Price, Card/Frame Variants, Bouquet Builder, or Hamper Checklist
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRow}
          >
            {(
              [
                { key: 'single', label: 'Single Price' },
                { key: 'variants', label: 'Cards / Frames' },
                { key: 'bouquet', label: 'Bouquet Builder' },
                { key: 'hamper', label: 'Checklist / Choc / Hamper' },
              ] as const
            ).map((mode) => {
              const active = pricingMode === mode.key;
              return (
                <TouchableOpacity
                  key={mode.key}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => setPricingMode(mode.key)}
                >
                  <Text style={[styles.catText, active && styles.catTextActive]}>
                    {mode.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {pricingMode === 'single' ? (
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
          ) : null}

          {pricingMode === 'bouquet' ? (
            <View style={{ gap: 10 }}>
              <View>
                <Text style={styles.label}>Total Stock Quantity *</Text>
                <TextInput
                  style={styles.input}
                  value={stock}
                  onChangeText={setStock}
                  keyboardType="numeric"
                  placeholder="50"
                />
              </View>
              <AdminBouquetEditor
                types={bouquetTypes}
                setTypes={setBouquetTypes}
                colors={bouquetColors}
                setColors={setBouquetColors}
                customItems={bouquetCustomItems}
                setCustomItems={setBouquetCustomItems}
                onLoadPreset={() => {
                  setBouquetTypes(DEFAULT_BOUQUET_TYPES);
                  setBouquetColors(DEFAULT_BOUQUET_COLORS);
                  setBouquetCustomItems(DEFAULT_BOUQUET_CUSTOM_ITEMS);
                }}
              />
            </View>
          ) : null}

          {pricingMode === 'hamper' ? (
            <View style={{ gap: 10 }}>
              <View>
                <Text style={styles.label}>Total Stock Quantity *</Text>
                <TextInput
                  style={styles.input}
                  value={stock}
                  onChangeText={setStock}
                  keyboardType="numeric"
                  placeholder="50"
                />
              </View>
              <AdminHamperEditor
                allowCustomOption={hamperAllowCustom}
                setAllowCustomOption={setHamperAllowCustom}
                groups={hamperGroups}
                setGroups={setHamperGroups}
                onLoadPreset={() => setHamperGroups(DEFAULT_HAMPER_GROUPS)}
                onLoadChocolatePreset={() =>
                  setHamperGroups(DEFAULT_CHOCOLATE_BOX_GROUPS)
                }
              />
            </View>
          ) : null}

          {pricingMode === 'variants' ? (
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>Quick Rate Templates:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catRow}
              >
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setVariants(PRESET_CARDS)}
                >
                  <Text style={styles.presetText}>Gift Cards (4 Types)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setVariants(PRESET_FRAMES)}
                >
                  <Text style={styles.presetText}>Photo Frames (7 Sizes)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setVariants(PRESET_ROSE_BOUQUET)}
                >
                  <Text style={styles.presetText}>Fixed Rose Packs</Text>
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
                      <Text style={styles.label}>
                        {category === 'Cards' ? 'Card Type / Name' : 'Option / Color'}
                      </Text>
                      <TextInput
                        style={styles.input}
                        value={row.option}
                        onChangeText={(val) => updateVariantRow(idx, { option: val })}
                        placeholder={
                          category === 'Cards'
                            ? 'e.g. Birthday Card / Mini Card'
                            : 'e.g. Red Rose / Standard Frame'
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>
                        {category === 'Cards' ? 'Edition / Size' : 'Size / Count'}
                      </Text>
                      <TextInput
                        style={styles.input}
                        value={row.size}
                        onChangeText={(val) => updateVariantRow(idx, { size: val })}
                        placeholder={
                          category === 'Cards' ? 'e.g. Standard / Folding' : 'e.g. 12x18'
                        }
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
                <Text style={styles.addRowText}>
                  {category === 'Cards' ? 'Add Card Type & Rate' : 'Add Option / Size Row'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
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
  catHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  manageCatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  manageCatText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  galleryCard: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 8,
  },
  galleryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  galleryThumb: {
    width: 68,
    height: 68,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
  },
  galleryActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  galleryMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  galleryMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  tagChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tagChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tagChipTextActive: {
    color: '#FFFFFF',
  },
});
