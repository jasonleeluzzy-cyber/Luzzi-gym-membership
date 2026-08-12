import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../lib/theme';

const { width: W, height: H } = Dimensions.get('window');

interface Star {
  x: number; y: number; size: number; base: number; dur: number; delay: number;
}

function makeStars(count: number): Star[] {
  const arr: Star[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() < 0.82 ? 1.5 + Math.random() * 1.5 : 3 + Math.random() * 2,
      base: 0.25 + Math.random() * 0.5,
      dur: 1800 + Math.random() * 3200,
      delay: Math.random() * 3000,
    });
  }
  return arr;
}

function Twinkle({ star, color }: { star: Star; color: string }) {
  const op = useRef(new Animated.Value(star.base)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(star.delay),
        Animated.timing(op, { toValue: 1, duration: star.dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(op, { toValue: star.base * 0.4, duration: star.dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: `${star.x}%` as any,
        top: `${star.y}%` as any,
        width: star.size,
        height: star.size,
        borderRadius: star.size,
        backgroundColor: color,
        opacity: op,
        shadowColor: color,
        shadowOpacity: 0.9,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 0 },
      }}
    />
  );
}

function Nebula({ color, size, x, y, drift }: { color: string; size: number; x: number; y: number; drift: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: 9000 + drift * 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 9000 + drift * 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, 26 * drift] });
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: [0, -18 * drift] });
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x, top: y, width: size, height: size, borderRadius: size / 2,
        backgroundColor: color,
        opacity: 0.16,
        transform: [{ translateX }, { translateY }, { scale }],
      }}
    />
  );
}

export default function SpaceBackground({ children, intensity = 1 }: { children?: React.ReactNode; intensity?: number }) {
  const t = useTheme();
  const stars = useMemo(() => makeStars(t.mode === 'dark' ? Math.round(34 * intensity) : Math.round(14 * intensity)), [t.mode]);
  return (
    <View style={styles.fill}>
      <LinearGradient colors={t.bgGrad} style={StyleSheet.absoluteFill} />
      {t.mode === 'dark' && (
        <>
          <Nebula color="#7C5CFF" size={W * 0.9} x={-W * 0.35} y={-H * 0.08} drift={1} />
          <Nebula color="#22D3EE" size={W * 0.7} x={W * 0.55} y={H * 0.28} drift={0.7} />
          <Nebula color="#F472B6" size={W * 0.8} x={-W * 0.2} y={H * 0.62} drift={1.2} />
        </>
      )}
      {stars.map((s, i) => (
        <Twinkle key={i} star={s} color={t.mode === 'dark' ? '#DDE3FF' : '#8B93C7'} />
      ))}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
});
