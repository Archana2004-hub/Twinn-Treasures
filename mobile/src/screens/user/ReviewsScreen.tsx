import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { CARD_SHADOW, COLORS } from '../../theme/theme';
import { Product, Review } from '../../types';

export function ReviewsScreen() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [rating, setRating] = useState(5);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [revRes, prodRes] = await Promise.all([
        apiClient.get<{
          reviews: Review[];
          totalReviews: number;
          averageRating: number;
        }>('/reviews'),
        apiClient.get<{ products: Product[] }>('/products'),
      ]);
      setReviews(revRes.data.reviews || []);
      setAverageRating(revRes.data.averageRating || 0);
      setProducts(prodRes.data.products || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err, 'Failed to load reviews'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSubmitReview = async () => {
    if (comment.trim().length < 2) {
      Alert.alert('Write a Review', 'Please enter a short review comment.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiClient.post<{ review: Review }>('/reviews', {
        rating,
        comment: comment.trim(),
        productId: selectedProductId || null,
      });
      setComment('');
      setRating(5);
      setSelectedProductId('');
      setReviews((prev) => [res.data.review, ...prev]);
      await loadData();
      Alert.alert('Thank You!', 'Your review has been posted.');
    } catch (err) {
      Alert.alert('Submit Failed', extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.heroHeader}>
        <Text style={styles.title}>Customer Reviews</Text>
        <View style={styles.ratingSummaryRow}>
          <View style={styles.avgPill}>
            <Ionicons name="star" size={16} color="#F59E0B" />
            <Text style={styles.avgText}>
              {reviews.length > 0 ? `${averageRating} / 5` : 'New'}
            </Text>
          </View>
          <Text style={styles.totalText}>
            {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Write a Review</Text>

        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Ionicons
                name={star <= rating ? 'star' : 'star-outline'}
                size={28}
                color={star <= rating ? '#F59E0B' : COLORS.textMuted}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Gift Item (Optional)</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.prodRow}
        >
          <TouchableOpacity
            style={[
              styles.prodChip,
              selectedProductId === '' && styles.prodChipActive,
            ]}
            onPress={() => setSelectedProductId('')}
          >
            <Text
              style={[
                styles.prodChipText,
                selectedProductId === '' && styles.prodChipTextActive,
              ]}
            >
              Overall Store
            </Text>
          </TouchableOpacity>
          {products.map((p) => {
            const active = selectedProductId === p._id;
            return (
              <TouchableOpacity
                key={p._id}
                style={[styles.prodChip, active && styles.prodChipActive]}
                onPress={() => setSelectedProductId(p._id)}
              >
                <Text
                  style={[
                    styles.prodChipText,
                    active && styles.prodChipTextActive,
                  ]}
                >
                  {p.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TextInput
          style={styles.input}
          value={comment}
          onChangeText={setComment}
          placeholder="Share your feedback about our bouquets, cards, or frames..."
          placeholderTextColor={COLORS.textMuted}
          multiline
        />

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmitReview}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>Post Review</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.feedHeading}>What Customers Say</Text>
    </View>
  );

  const renderReview = ({ item }: { item: Review }) => (
    <View style={styles.reviewCard}>
      <View style={styles.reviewTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(item.userName || 'C').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.reviewerName}>{item.userName}</Text>
          <Text style={styles.reviewDate}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.starsMini}>
          {[1, 2, 3, 4, 5].map((s) => (
            <Ionicons
              key={s}
              name={s <= item.rating ? 'star' : 'star-outline'}
              size={14}
              color={s <= item.rating ? '#F59E0B' : COLORS.textMuted}
            />
          ))}
        </View>
      </View>

      {item.productName ? (
        <View style={styles.giftTag}>
          <Ionicons name="gift-outline" size={12} color={COLORS.primary} />
          <Text style={styles.giftTagText}>{item.productName}</Text>
        </View>
      ) : null}

      <Text style={styles.comment}>{item.comment}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item._id}
          renderItem={renderReview}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubble-ellipses-outline" size={44} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>
                No reviews yet. Be the first to review Twinn Treasures!
              </Text>
            </View>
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
  listContent: {
    paddingBottom: 28,
  },
  headerBlock: {
    gap: 14,
    marginBottom: 10,
  },
  heroHeader: {
    backgroundColor: COLORS.blushBg,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 8,
    ...CARD_SHADOW,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  ratingSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avgPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  avgText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  totalText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  formCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
    ...CARD_SHADOW,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  starRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  prodRow: {
    gap: 8,
    paddingVertical: 2,
  },
  prodChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  prodChipActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  prodChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  prodChipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  feedHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    paddingHorizontal: 16,
  },
  reviewCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
    ...CARD_SHADOW,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  reviewerName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  reviewDate: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  starsMini: {
    flexDirection: 'row',
    gap: 2,
  },
  giftTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  giftTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  comment: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  emptyBox: {
    alignItems: 'center',
    padding: 32,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
