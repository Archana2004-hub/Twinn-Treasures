import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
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
import { useFocusEffect } from '@react-navigation/native';
import { API_URL } from '../../config/api';
import {
  apiClient,
  extractErrorMessage,
  TOKEN_STORAGE_KEY,
} from '../../services/apiClient';
import { COLORS } from '../../theme/theme';
import { Banner } from '../../types';

function uploadBannerWithXHR(
  url: string,
  token: string | null,
  formData: FormData
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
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
    xhr.onerror = () => reject(new Error('Network error while uploading slide.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out.'));
    xhr.send(formData);
  });
}

export function AdminBannersScreen() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [pickedAsset, setPickedAsset] = useState<ImagePicker.ImagePickerAsset | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const loadBanners = useCallback(async () => {
    try {
      const res = await apiClient.get<{ banners: Banner[] }>('/banners', {
        params: { includeInactive: 'true' },
      });
      setBanners(res.data.banners || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBanners();
    }, [loadBanners])
  );

  const pickSlideImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Needed', 'Allow photo library access to pick a slide image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });

    if (!result.canceled && result.assets.length > 0) {
      setPickedAsset(result.assets[0]);
    }
  };

  const handleAddSlide = async () => {
    if (!pickedAsset && !imageUrl.trim()) {
      Alert.alert('Slide Image Required', 'Pick a slide photo or paste an image URL.');
      return;
    }

    try {
      setSaving(true);
      if (pickedAsset) {
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('subtitle', subtitle.trim());
        formData.append('isActive', 'true');

        const filename = pickedAsset.fileName || `slide-${Date.now()}.jpg`;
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
        await uploadBannerWithXHR(`${API_URL}/banners`, token, formData);
      } else {
        await apiClient.post('/banners', {
          title: title.trim(),
          subtitle: subtitle.trim(),
          imageUrl: imageUrl.trim(),
          isActive: true,
        });
      }

      setTitle('');
      setSubtitle('');
      setImageUrl('');
      setPickedAsset(null);
      await loadBanners();
      Alert.alert('Added', 'Home slide added to customer Shop page.');
    } catch (err) {
      Alert.alert('Upload Failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (banner: Banner, nextVal: boolean) => {
    try {
      const res = await apiClient.put<{ banner: Banner }>(`/banners/${banner._id}`, {
        isActive: nextVal,
      });
      setBanners((prev) =>
        prev.map((b) => (b._id === banner._id ? res.data.banner : b))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const deleteBanner = (banner: Banner) => {
    Alert.alert('Delete Slide', 'Remove this slide from the customer home page?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/banners/${banner._id}`);
            setBanners((prev) => prev.filter((b) => b._id !== banner._id));
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  const renderFormHeader = () => (
    <View style={styles.formCard}>
      <Text style={styles.sectionTitle}>Add Home Slide Image</Text>
      <Text style={styles.subHint}>
        Slides appear in the banner carousel on the customer Shop screen.
      </Text>

      {pickedAsset || imageUrl ? (
        <Image
          source={{ uri: pickedAsset ? pickedAsset.uri : imageUrl }}
          style={styles.previewImg}
          resizeMode="cover"
        />
      ) : null}

      <TouchableOpacity style={styles.pickBtn} onPress={pickSlideImage}>
        <Ionicons name="images-outline" size={18} color="#FFFFFF" />
        <Text style={styles.pickBtnText}>
          {pickedAsset ? 'Change Slide Photo' : 'Pick Slide Photo (16:9)'}
        </Text>
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        value={imageUrl}
        onChangeText={setImageUrl}
        placeholder="Or paste image URL (https://...)"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="Slide Title (optional, e.g. Valentine's Special)"
      />
      <TextInput
        style={styles.input}
        value={subtitle}
        onChangeText={setSubtitle}
        placeholder="Subtitle (optional, e.g. Fresh Rose Bouquets from ₹49)"
      />

      <TouchableOpacity
        style={styles.saveBtn}
        onPress={handleAddSlide}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.saveText}>Publish Slide</Text>
        )}
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { marginTop: 10 }]}>
        Current Slides ({banners.length})
      </Text>
    </View>
  );

  const renderBanner = ({ item }: { item: Banner }) => (
    <View style={styles.bannerCard}>
      <Image source={{ uri: item.imageUrl }} style={styles.bannerThumb} />
      <View style={styles.bannerBody}>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle} numberOfLines={1}>
            {item.title || 'Untitled Slide'}
          </Text>
          {item.subtitle ? (
            <Text style={styles.bannerSub} numberOfLines={2}>
              {item.subtitle}
            </Text>
          ) : null}
        </View>

        <Switch
          value={item.isActive}
          onValueChange={(val) => toggleActive(item, val)}
          trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
          thumbColor={item.isActive ? COLORS.primary : '#64748B'}
        />

        <TouchableOpacity
          style={styles.delBtn}
          onPress={() => deleteBanner(item)}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={banners}
          keyExtractor={(item) => item._id}
          renderItem={renderBanner}
          ListHeaderComponent={renderFormHeader}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.emptyText}>No slides added yet.</Text>
          }
        />
      )}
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
  list: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  subHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  previewImg: {
    width: '100%',
    height: 140,
    borderRadius: 12,
    backgroundColor: COLORS.inputBg,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryDark,
    borderRadius: 10,
    paddingVertical: 11,
  },
  pickBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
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
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  bannerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  bannerThumb: {
    width: '100%',
    height: 120,
    backgroundColor: COLORS.inputBg,
  },
  bannerBody: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  bannerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  delBtn: {
    backgroundColor: COLORS.dangerBg,
    padding: 8,
    borderRadius: 10,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: 12,
  },
});
