import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CARD_SHADOW, COLORS } from '../theme/theme';
import { ProductGalleryImage } from '../types';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface Props {
  mainImageUrl: string;
  galleryImages?: ProductGalleryImage[];
  selectedTags?: string[];
}

export function ProductImageSlider({
  mainImageUrl,
  galleryImages = [],
  selectedTags = [],
}: Props) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideWidth, setSlideWidth] = useState(SCREEN_WIDTH);
  const isDraggingRef = useRef(false);

  const slides: ProductGalleryImage[] = useMemo(() => {
    const seen = new Set<string>();
    const list: ProductGalleryImage[] = [];

    for (const img of galleryImages) {
      const url = (img?.url || '').trim();
      if (url && !seen.has(url)) {
        seen.add(url);
        list.push({ url, optionTag: (img.optionTag || '').trim() });
      }
    }

    if (mainImageUrl && !seen.has(mainImageUrl.trim())) {
      list.unshift({ url: mainImageUrl.trim(), optionTag: '' });
    } else if (list.length === 0 && mainImageUrl) {
      list.push({ url: mainImageUrl.trim(), optionTag: '' });
    }

    return list;
  }, [mainImageUrl, galleryImages]);

  const goToSlide = (index: number) => {
    const safeIdx = Math.max(0, Math.min(slides.length - 1, index));
    setActiveIndex(safeIdx);
    scrollRef.current?.scrollTo({
      x: safeIdx * slideWidth,
      animated: true,
    });
  };

  // Slide automatically when the user picks an option whose name matches a photo's optionTag
  const tagsKey = selectedTags
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .join('|');

  useEffect(() => {
    if (slides.length <= 1 || !tagsKey) return;
    const normalizedTags = tagsKey.split('|');

    for (const tag of normalizedTags) {
      const matchIndex = slides.findIndex((slide) => {
        const slideTag = (slide.optionTag || '').trim().toLowerCase();
        if (!slideTag) return false;
        return slideTag === tag || slideTag.includes(tag) || tag.includes(slideTag);
      });
      if (matchIndex !== -1) {
        goToSlide(matchIndex);
        return;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagsKey, slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % slides.length;
        scrollRef.current?.scrollTo({
          x: next * slideWidth,
          animated: true,
        });
        return next;
      });
    }, 3200);
    return () => clearInterval(timer);
  }, [slides.length, slideWidth]);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    isDraggingRef.current = false;
    const idx = Math.round(e.nativeEvent.contentOffset.x / (slideWidth || SCREEN_WIDTH));
    if (!Number.isNaN(idx)) {
      setActiveIndex(Math.max(0, Math.min(slides.length - 1, idx)));
    }
  };

  if (slides.length === 0) return null;

  return (
    <View
      style={styles.heroWrap}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - slideWidth) > 1) {
          setSlideWidth(w);
        }
      }}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onScrollEndDrag={() => {
          isDraggingRef.current = false;
        }}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
      >
        {slides.map((slide, idx) => (
          <View
            key={`${slide.url}-${idx}`}
            style={[styles.slideItem, { width: slideWidth }]}
          >
            <Image source={{ uri: slide.url }} style={styles.heroImage} />
            {slide.optionTag ? (
              <View style={styles.tagBadge}>
                <Ionicons name="sparkles" size={11} color="#FFFFFF" />
                <Text style={styles.tagText}>{slide.optionTag}</Text>
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>

      {slides.length > 1 ? (
        <>
          {activeIndex > 0 ? (
            <TouchableOpacity
              style={[styles.arrowBtn, styles.arrowLeft]}
              onPress={() => goToSlide(activeIndex - 1)}
            >
              <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
          {activeIndex < slides.length - 1 ? (
            <TouchableOpacity
              style={[styles.arrowBtn, styles.arrowRight]}
              onPress={() => goToSlide(activeIndex + 1)}
            >
              <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}

          <View style={styles.dotsRow}>
            {slides.map((_, idx) => (
              <TouchableOpacity
                key={`dot-${idx}`}
                onPress={() => goToSlide(idx)}
                style={[styles.dot, idx === activeIndex && styles.dotActive]}
              />
            ))}
          </View>
          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {activeIndex + 1} / {slides.length}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    backgroundColor: COLORS.inputBg,
    position: 'relative',
    ...CARD_SHADOW,
  },
  slideItem: {
    width: SCREEN_WIDTH,
    height: 290,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  tagBadge: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(90, 45, 20, 0.85)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  arrowBtn: {
    position: 'absolute',
    top: '44%',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(63, 31, 16, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowLeft: { left: 10 },
  arrowRight: { right: 10 },
  dotsRow: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  dotActive: {
    width: 20,
    backgroundColor: COLORS.primary,
  },
  counterBadge: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
