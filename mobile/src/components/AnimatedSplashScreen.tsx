import React, { useEffect, useRef } from 'react';
import {
  View,
  Image,
  Animated,
  Easing,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const RING_BOX = Math.min(SCREEN_W * 0.72, SCREEN_H * 0.45, 340);

const SPLASH_COLORS = {
  bg1: '#FFF6EE',
  bgMid: '#FBE6DF',
  bg2: '#F7D9D4',
  brown: '#5A2D14',
  gold: '#C9A063',
  pink: '#E8A7B3',
  petal: '#F3C1C8',
};

const SPARKLES = [
  { left: '6%', top: '14%', delay: 1100, size: 22 },
  { right: '5%', top: '26%', delay: 1450, size: 20 },
  { left: '16%', bottom: '18%', delay: 1750, size: 18 },
  { right: '15%', bottom: '10%', delay: 1300, size: 22 },
];

const HEARTS = Array.from({ length: 8 }, (_, idx) => ({
  id: idx,
  leftPct: 10 + ((idx * 11) % 80),
  driftX: (idx % 2 === 0 ? 1 : -1) * (14 + (idx % 3) * 10),
  delay: 1100 + idx * 320,
  duration: 3000 + (idx % 3) * 500,
}));

const PETALS = Array.from({ length: 10 }, (_, idx) => ({
  id: idx,
  leftPct: 5 + ((idx * 9.5) % 90),
  driftX: (idx % 2 === 0 ? 1 : -1) * (24 + (idx % 4) * 12),
  delay: 600 + idx * 350,
  duration: 3800 + (idx % 3) * 600,
}));

interface AnimatedSplashScreenProps {
  onFinish: () => void;
}

export function AnimatedSplashScreen({ onFinish }: AnimatedSplashScreenProps) {
  const ringDashOffset = useRef(new Animated.Value(314)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const logoRotate = useRef(new Animated.Value(-6)).current;
  const breatheScale = useRef(new Animated.Value(1)).current;
  const shineTranslate = useRef(new Animated.Value(-RING_BOX)).current;
  const tagOpacity = useRef(new Animated.Value(0)).current;
  const splashFadeOut = useRef(new Animated.Value(1)).current;

  const sparkleAnims = useRef(SPARKLES.map(() => new Animated.Value(0))).current;
  const heartAnims = useRef(HEARTS.map(() => new Animated.Value(0))).current;
  const petalAnims = useRef(PETALS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const ringAnim = Animated.timing(ringDashOffset, {
      toValue: 0,
      duration: 1350,
      delay: 100,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    });

    const revealAnim = Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 850,
        delay: 450,
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 1300,
        delay: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoRotate, {
        toValue: 0,
        duration: 1300,
        delay: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    const shineAnim = Animated.loop(
      Animated.sequence([
        Animated.delay(1650),
        Animated.timing(shineTranslate, {
          toValue: RING_BOX * 1.4,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shineTranslate, {
          toValue: -RING_BOX,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 2 }
    );

    const breatheAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheScale, {
          toValue: 1.03,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breatheScale, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const tagAnim = Animated.timing(tagOpacity, {
      toValue: 1,
      duration: 800,
      delay: 1850,
      useNativeDriver: true,
    });

    const sparkleLoops = sparkleAnims.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(SPARKLES[i].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 950,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
    );

    const heartLoops = heartAnims.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(HEARTS[i].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: HEARTS[i].duration,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      )
    );

    const petalLoops = petalAnims.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(PETALS[i].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: PETALS[i].duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      )
    );

    ringAnim.start();
    revealAnim.start(() => breatheAnim.start());
    shineAnim.start();
    tagAnim.start();
    sparkleLoops.forEach((l) => l.start());
    heartLoops.forEach((l) => l.start());
    petalLoops.forEach((l) => l.start());

    const timer = setTimeout(() => {
      Animated.timing(splashFadeOut, {
        toValue: 0,
        duration: 650,
        useNativeDriver: true,
      }).start(() => {
        onFinish();
      });
    }, 3900);

    return () => {
      clearTimeout(timer);
      ringAnim.stop();
      revealAnim.stop();
      breatheAnim.stop();
      shineAnim.stop();
      tagAnim.stop();
      sparkleLoops.forEach((l) => l.stop());
      heartLoops.forEach((l) => l.stop());
      petalLoops.forEach((l) => l.stop());
    };
  }, [
    breatheScale,
    heartAnims,
    logoOpacity,
    logoRotate,
    logoScale,
    onFinish,
    petalAnims,
    ringDashOffset,
    shineTranslate,
    sparkleAnims,
    splashFadeOut,
    tagOpacity,
  ]);

  const rotateStr = logoRotate.interpolate({
    inputRange: [-6, 0],
    outputRange: ['-6deg', '0deg'],
  });

  return (
    <View style={styles.container}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="bgGrad" cx="50%" cy="45%" rx="65%" ry="65%">
            <Stop offset="0%" stopColor={SPLASH_COLORS.bg1} />
            <Stop offset="60%" stopColor={SPLASH_COLORS.bgMid} />
            <Stop offset="100%" stopColor={SPLASH_COLORS.bg2} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bgGrad)" />
      </Svg>

      <Animated.View
        style={[
          styles.splashLayer,
          {
            opacity: splashFadeOut,
            transform: [
              {
                scale: splashFadeOut.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1.06, 1],
                }),
              },
            ],
          },
        ]}
      >
        {PETALS.map((petal, idx) => {
          const anim = petalAnims[idx];
          const translateY = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [-30, SCREEN_H + 40],
          });
          const translateX = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, petal.driftX],
          });
          const opacity = anim.interpolate({
            inputRange: [0, 0.12, 0.85, 1],
            outputRange: [0, 0.85, 0.75, 0],
          });
          const spin = anim.interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', '420deg'],
          });

          return (
            <Animated.View
              key={`petal-${petal.id}`}
              style={[
                styles.petal,
                {
                  left: `${petal.leftPct}%`,
                  opacity,
                  transform: [{ translateY }, { translateX }, { rotate: spin }],
                },
              ]}
            />
          );
        })}

        {HEARTS.map((heart, idx) => {
          const anim = heartAnims[idx];
          const translateY = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -SCREEN_H * 0.65],
          });
          const translateX = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, heart.driftX],
          });
          const opacity = anim.interpolate({
            inputRange: [0, 0.15, 0.8, 1],
            outputRange: [0, 0.9, 0.6, 0],
          });
          const scale = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.6, 1.15],
          });

          return (
            <Animated.Text
              key={`heart-${heart.id}`}
              style={[
                styles.heart,
                {
                  left: `${heart.leftPct}%`,
                  opacity,
                  transform: [{ translateY }, { translateX }, { scale }],
                },
              ]}
            >
              ♥
            </Animated.Text>
          );
        })}

        <View style={[styles.ringWrap, { width: RING_BOX, height: RING_BOX }]}>
          <Svg
            style={styles.ringSvg}
            width={RING_BOX * 1.08}
            height={RING_BOX * 1.08}
            viewBox="0 0 108 108"
          >
            <AnimatedCircle
              cx="54"
              cy="54"
              r="50"
              fill="none"
              stroke={SPLASH_COLORS.gold}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="314"
              strokeDashoffset={ringDashOffset}
              rotation="-90"
              origin="54, 54"
            />
          </Svg>

          <Animated.View
            style={[
              styles.logoCircle,
              {
                width: RING_BOX,
                height: RING_BOX,
                borderRadius: RING_BOX / 2,
                opacity: logoOpacity,
                transform: [
                  { scale: Animated.multiply(logoScale, breatheScale) },
                  { rotate: rotateStr },
                ],
              },
            ]}
          >
            <Image
              source={require('../../assets/logo.jpg')}
              style={styles.logoImage}
              resizeMode="cover"
            />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.shineBar,
                {
                  transform: [
                    { translateX: shineTranslate },
                    { skewX: '-14deg' },
                  ],
                },
              ]}
            />
          </Animated.View>

          {SPARKLES.map((sp, idx) => {
            const anim = sparkleAnims[idx];
            const scale = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.4, 1.2],
            });
            const spin = anim.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', '25deg'],
            });
            return (
              <Animated.Text
                key={`sp-${idx}`}
                style={[
                  styles.sparkle,
                  {
                    fontSize: sp.size,
                    left: sp.left as number | undefined,
                    right: sp.right as number | undefined,
                    top: sp.top as number | undefined,
                    bottom: sp.bottom as number | undefined,
                    opacity: anim,
                    transform: [{ scale }, { rotate: spin }],
                  },
                ]}
              >
                ✦
              </Animated.Text>
            );
          })}
        </View>

        <Animated.Text style={[styles.tagline, { opacity: tagOpacity }]}>
          Create • Gift • Spread Happiness
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SPLASH_COLORS.bg1,
  },
  splashLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    position: 'absolute',
  },
  logoCircle: {
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: SPLASH_COLORS.gold,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 10,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  shineBar: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    width: 64,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  sparkle: {
    position: 'absolute',
    color: SPLASH_COLORS.gold,
    fontWeight: '700',
  },
  heart: {
    position: 'absolute',
    bottom: '8%',
    color: SPLASH_COLORS.pink,
    fontSize: 20,
  },
  petal: {
    position: 'absolute',
    top: 0,
    width: 12,
    height: 16,
    backgroundColor: SPLASH_COLORS.petal,
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  tagline: {
    marginTop: 28,
    fontSize: 20,
    fontWeight: '700',
    fontStyle: 'italic',
    color: SPLASH_COLORS.brown,
    letterSpacing: 0.5,
  },
});
