import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CARD_SHADOW, COLORS } from '../theme/theme';
import { Banner } from '../types';

const { width: SCREEN_W } = Dimensions.get('window');
const SLIDE_WIDTH = SCREEN_W - 32;

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const sliderRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  useEffect(() => {
    setActiveSlide(0);
    sliderRef.current?.scrollTo({ x: 0, animated: false });
  }, [banners.length]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % banners.length;
        sliderRef.current?.scrollTo({ x: next * SLIDE_WIDTH, animated: true });
        return next;
      });
    }, 4200);
    return () => clearInterval(interval);
  }, [banners.length]);

  if (!banners || banners.length === 0) {
    return null;
  }

  const handleSlideScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / SLIDE_WIDTH);
    if (!Number.isNaN(index)) {
      setActiveSlide(Math.max(0, Math.min(index, banners.length - 1)));
    }
  };

  return (
    <View style={styles.sliderWrap}>
      <ScrollView
        ref={sliderRef}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        decelerationRate="fast"
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleSlideScrollEnd}
        style={{ width: SLIDE_WIDTH }}
        contentContainerStyle={{ alignItems: 'center' }}
      >
        {banners.map((slide) => {
          const isFailed = Boolean(failedIds[slide._id]);
          return (
            <View key={slide._id} style={[styles.slideCard, { width: SLIDE_WIDTH }]}>
              {isFailed ? (
                <View style={styles.fallbackBox}>
                  <Ionicons name="gift" size={34} color={COLORS.primary} />
                  <Text style={styles.fallbackText}>
                    {slide.title || 'Twinn Treasures Gift Special'}
                  </Text>
                </View>
              ) : (
                <Image
                  source={{ uri: slide.imageUrl }}
                  style={styles.slideImage}
                  resizeMode="cover"
                  onError={() =>
                    setFailedIds((prev) => ({ ...prev, [slide._id]: true }))
                  }
                />
              )}

              {slide.title || slide.subtitle ? (
                <View style={styles.slideOverlay}>
                  {slide.title ? (
                    <Text style={styles.slideTitle} numberOfLines={1}>
                      {slide.title}
                    </Text>
                  ) : null}
                  {slide.subtitle ? (
                    <Text style={styles.slideSub} numberOfLines={1}>
                      {slide.subtitle}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      {banners.length > 1 ? (
        <View style={styles.dotRow}>
          {banners.map((b, i) => (
            <View
              key={b._id}
              style={[styles.dot, i === activeSlide && styles.dotActive]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sliderWrap: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  slideCard: {
    height: 170,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1.5,
    borderColor: COLORS.accentGold,
    ...CARD_SHADOW,
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  fallbackBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.blushBg,
  },
  fallbackText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  slideOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(90, 45, 20, 0.78)',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  slideTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  slideSub: {
    color: '#FDECEF',
    fontSize: 12,
    fontWeight: '600',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 20,
    backgroundColor: COLORS.primary,
  },
});
