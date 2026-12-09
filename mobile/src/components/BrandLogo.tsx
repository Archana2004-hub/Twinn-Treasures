import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { COLORS } from '../theme/theme';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({ size = 'md', showTagline = true }: BrandLogoProps) {
  const imgSize = size === 'sm' ? 38 : size === 'lg' ? 92 : 56;
  const titleSize = size === 'sm' ? 17 : size === 'lg' ? 24 : 20;

  return (
    <View style={[styles.row, size === 'lg' && styles.col]}>
      <Image
        source={require('../../assets/logo.jpg')}
        style={[
          styles.logoImg,
          { width: imgSize, height: imgSize, borderRadius: imgSize / 2 },
        ]}
        resizeMode="cover"
      />
      <View style={size === 'lg' ? styles.centerText : undefined}>
        <Text style={[styles.title, { fontSize: titleSize }]}>Twinn Treasures</Text>
        {showTagline ? (
          <Text style={styles.tagline}>Crafts ♡ Gifts ♡ More</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  col: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
  },
  logoImg: {
    borderWidth: 2,
    borderColor: COLORS.accentGold,
    backgroundColor: '#FFFFFF',
  },
  centerText: {
    alignItems: 'center',
  },
  title: {
    fontWeight: '800',
    color: COLORS.primaryDark,
    letterSpacing: 0.3,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
});
