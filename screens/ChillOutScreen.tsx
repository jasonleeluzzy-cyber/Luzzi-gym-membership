import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import { useTheme } from '../lib/theme';
import { rid } from '../lib/types';

const { width: W, height: H } = Dimensions.get('window');

const QUOTES = [
  '“We are all made of star-stuff.” — Carl Sagan',
  'Somewhere, something incredible is waiting to be known.',
  'The universe is under no obligation to make sense to you.',
  'Look up. The stars have been waiting for you.',
  'You are one small breath inside an infinite galaxy.',
  'Silence is the music of deep space.',
  'Even light takes its time getting here. So can you.',
  'Float. Drift. Breathe. Repeat.',
];

// ── floating planet ──────────────────────────────────────────────────────────
function Planet({ emoji, size, x, y, dur }: { emoji: string; size: number; x: number; y: number; dur: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.Text
      pointerEvents="none"
      style={{
        position: 'absolute', left: x, top: y, fontSize: size,
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -22] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '6deg'] }) },
        ],
        opacity: 0.92,
      }}
    >
      {emoji}
    </Animated.Text>
  );
}

// ── shooting star ─────────────────────────────────────────────────────────────
function ShootingStar({ seed }: { seed: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const [pos, setPos] = useState({ x: Math.random() * W * 0.7, y: Math.random() * H * 0.3 });
  useEffect(() => {
    let alive = true;
    const run = () => {
      if (!alive) return;
      setPos({ x: Math.random() * W * 0.7, y: Math.random() * H * 0.35 });
      v.setValue(0);
      Animated.sequence([
        Animated.delay(2500 + Math.random() * 7000 + seed * 900),
        Animated.timing(v, { toValue: 1, duration: 850, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]).start(() => run());
    };
    run();
    return () => { alive = false; };
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: pos.x, top: pos.y, width: 90, height: 2, borderRadius: 2,
        backgroundColor: '#fff',
        shadowColor: '#9BE8FF', shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
        opacity: v.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 0.9, 0.5, 0] }),
        transform: [
          { rotate: '24deg' },
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, W * 0.55] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, H * 0.24] }) },
        ],
      }}
    />
  );
}

// ── tap burst ───────────────────────────────────────────────────────────────────
const BURST_COLORS = ['#7C5CFF', '#22D3EE', '#F472B6', '#FBBF24', '#9BE8FF'];
function Burst({ x, y, onDone }: { x: number; y: number; onDone: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  const parts = useRef(
    Array.from({ length: 10 }, (_, i) => ({
      angle: (i / 10) * Math.PI * 2 + Math.random() * 0.5,
      dist: 36 + Math.random() * 46,
      size: 4 + Math.random() * 5,
      color: BURST_COLORS[i % BURST_COLORS.length],
    })),
  ).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(onDone);
  }, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y }}>
      {parts.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', width: p.size, height: p.size, borderRadius: p.size,
            backgroundColor: p.color,
            shadowColor: p.color, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 },
            opacity: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.8, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(p.angle) * p.dist] }) },
              { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(p.angle) * p.dist] }) },
              { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

// ── warp lines ─────────────────────────────────────────────────────────────────
function WarpLine({ i }: { i: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const x = useRef(Math.random() * W).current;
  const dur = useRef(380 + Math.random() * 520).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(Math.random() * 600),
        Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: x, top: -120, width: 2, height: 90, borderRadius: 2,
        backgroundColor: i % 3 === 0 ? '#9BE8FF' : '#DDE3FF',
        opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.8, 0.15] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, H + 240] }) }],
      }}
    />
  );
}

// ── breathing overlay ────────────────────────────────────────────────────────────
function Breathing({ onClose }: { onClose: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const [label, setLabel] = useState('Breathe in');
  useEffect(() => {
    let alive = true;
    const cycle = () => {
      if (!alive) return;
      setLabel('Breathe in');
      Animated.timing(scale, { toValue: 1.65, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start(() => {
        if (!alive) return;
        setLabel('Hold…');
        setTimeout(() => {
          if (!alive) return;
          setLabel('Breathe out');
          Animated.timing(scale, { toValue: 1, duration: 6000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start(() => cycle());
        }, 4000);
      });
    };
    cycle();
    return () => { alive = false; };
  }, []);
  return (
    <View style={styles.breatheWrap}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <Animated.View style={[styles.breatheCircle, { transform: [{ scale }] }]}>
        <View style={styles.breatheInner} />
      </Animated.View>
      <Text style={styles.breatheLabel}>{label}</Text>
      <Text style={styles.breatheHint}>4 · 4 · 6 breathing — tap anywhere to exit</Text>
    </View>
  );
}

export default function ChillOutScreen() {
  const t = useTheme();
  const [bursts, setBursts] = useState<{ id: string; x: number; y: number }[]>([]);
  const [breathing, setBreathing] = useState(false);
  const [warp, setWarp] = useState(false);
  const [qi, setQi] = useState(0);
  const qOp = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const iv = setInterval(() => {
      Animated.timing(qOp, { toValue: 0, duration: 600, useNativeDriver: true }).start(() => {
        setQi((i) => (i + 1) % QUOTES.length);
        Animated.timing(qOp, { toValue: 1, duration: 600, useNativeDriver: true }).start();
      });
    }, 9000);
    return () => clearInterval(iv);
  }, []);

  const tap = (e: any) => {
    const { locationX, locationY, pageX, pageY } = e.nativeEvent;
    const x = locationX ?? pageX;
    const y = locationY ?? pageY;
    const id = rid('b_');
    setBursts((b) => [...b.slice(-6), { id, x, y }]);
  };

  return (
    <SpaceBackground intensity={2.2}>
      <Pressable style={StyleSheet.absoluteFill} onPress={tap}>
        {/* deep space props */}
        <Planet emoji="🪐" size={64} x={W * 0.62} y={H * 0.16} dur={5200} />
        <Planet emoji="🌕" size={34} x={W * 0.12} y={H * 0.30} dur={6800} />
        <Planet emoji="🛸" size={40} x={W * 0.74} y={H * 0.48} dur={4300} />
        <Planet emoji="☄️" size={28} x={W * 0.18} y={H * 0.60} dur={7600} />
        <Planet emoji="🌍" size={30} x={W * 0.42} y={H * 0.72} dur={5900} />
        {[0, 1, 2].map((i) => <ShootingStar key={i} seed={i} />)}
        {warp && Array.from({ length: 22 }, (_, i) => <WarpLine key={i} i={i} />)}
        {bursts.map((b) => (
          <Burst key={b.id} x={b.x} y={b.y} onDone={() => setBursts((arr) => arr.filter((x) => x.id !== b.id))} />
        ))}
      </Pressable>

      <SafeAreaView style={{ flex: 1 }} pointerEvents="box-none" edges={['top']}>
        <View pointerEvents="none" style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <Text style={[styles.title, { color: t.text, textShadowColor: t.accent }]}>Nebula Lounge</Text>
          <Text style={{ color: t.accent2, fontSize: 11.5, letterSpacing: 3, fontWeight: '700', marginTop: 3 }}>
            CHILL OUT · DRIFT · BREATHE
          </Text>
          <Text style={{ color: t.faint, fontSize: 12, marginTop: 8 }}>tap anywhere to scatter stardust ✨</Text>
        </View>

        <View style={{ flex: 1 }} pointerEvents="none" />

        <Animated.View pointerEvents="none" style={{ opacity: qOp, paddingHorizontal: 30, marginBottom: 18 }}>
          <Text style={{ color: '#C9CFF6', fontSize: 14.5, fontStyle: 'italic', textAlign: 'center', lineHeight: 22 }}>
            {QUOTES[qi]}
          </Text>
        </Animated.View>

        <View style={styles.controls} pointerEvents="box-none">
          <Pressable onPress={() => setBreathing(true)} style={[styles.ctrlBtn, { backgroundColor: 'rgba(124,92,255,0.22)', borderColor: '#7C5CFF88', shadowColor: '#7C5CFF' }]}>
            <Ionicons name="heart" size={16} color="#C4B5FD" />
            <Text style={styles.ctrlText}>Breathe</Text>
          </Pressable>
          <Pressable onPress={() => setWarp((v) => !v)} style={[styles.ctrlBtn, { backgroundColor: warp ? 'rgba(34,211,238,0.3)' : 'rgba(34,211,238,0.14)', borderColor: '#22D3EE88', shadowColor: '#22D3EE' }]}>
            <Ionicons name="flash" size={16} color="#A5F3FC" />
            <Text style={styles.ctrlText}>{warp ? 'Exit warp' : 'Warp speed'}</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      {breathing && <Breathing onClose={() => setBreathing(false)} />}
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '900', letterSpacing: 1, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },
  controls: { flexDirection: 'row', gap: 12, justifyContent: 'center', paddingBottom: 104 },
  ctrlBtn: {
    flexDirection: 'row', gap: 7, alignItems: 'center', borderRadius: 999, borderWidth: 1,
    paddingHorizontal: 20, paddingVertical: 12,
    shadowOpacity: 0.6, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 6,
  },
  ctrlText: { color: '#EEF0FF', fontWeight: '800', fontSize: 13.5 },
  breatheWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(3,5,18,0.88)', alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  breatheCircle: {
    width: 150, height: 150, borderRadius: 75, borderWidth: 2, borderColor: '#7C5CFF',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#7C5CFF', shadowOpacity: 0.9, shadowRadius: 40, shadowOffset: { width: 0, height: 0 }, elevation: 12,
    backgroundColor: 'rgba(124,92,255,0.14)',
  },
  breatheInner: { width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(34,211,238,0.25)', borderWidth: 1, borderColor: '#22D3EE66' },
  breatheLabel: { color: '#EEF0FF', fontSize: 22, fontWeight: '800', marginTop: 46, letterSpacing: 1 },
  breatheHint: { color: '#8B93C7', fontSize: 12, marginTop: 10 },
});
