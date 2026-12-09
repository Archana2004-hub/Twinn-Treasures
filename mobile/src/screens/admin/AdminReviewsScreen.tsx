import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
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
import { Review } from '../../types';

export function AdminReviewsScreen() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      const res = await apiClient.get<{
        reviews: Review[];
        averageRating: number;
      }>('/reviews');
      setReviews(res.data.reviews || []);
      setAverageRating(res.data.averageRating || 0);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err, 'Failed to load reviews'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReviews();
    }, [loadReviews])
  );

  const confirmDelete = (review: Review) => {
    Alert.alert(
      'Delete Review',
      `Delete review by "${review.userName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.delete(`/reviews/${review._id}`);
              setReviews((prev) => prev.filter((r) => r._id !== review._id));
            } catch (err) {
              Alert.alert('Delete Failed', extractErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  const renderReview = ({ item }: { item: Review }) => (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.userName}>{item.userName}</Text>
          <Text style={styles.date}>
            {new Date(item.createdAt).toLocaleString()}
          </Text>
        </View>

        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((s) => (
            <Ionicons
              key={s}
              name={s <= item.rating ? 'star' : 'star-outline'}
              size={14}
              color={s <= item.rating ? '#F59E0B' : COLORS.textMuted}
            />
          ))}
        </View>

        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => confirmDelete(item)}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
        </TouchableOpacity>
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
      <View style={styles.header}>
        <Text style={styles.title}>Customer Reviews</Text>
        <Text style={styles.sub}>
          {reviews.length} review(s) • Average {reviews.length > 0 ? `${averageRating} ★` : '—'}
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item._id}
          renderItem={renderReview}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadReviews();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubble-outline" size={46} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No customer reviews yet.</Text>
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
  header: {
    backgroundColor: COLORS.blushBg,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 8,
    ...CARD_SHADOW,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  sub: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
    ...CARD_SHADOW,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  date: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  starRow: {
    flexDirection: 'row',
    gap: 2,
  },
  deleteBtn: {
    backgroundColor: COLORS.dangerBg,
    padding: 8,
    borderRadius: 10,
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
    paddingTop: 70,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});
