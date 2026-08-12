import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import Avatar from './Avatar';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';

function PulseRing({ delay, color }: { delay: number; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 2000, easing: Easing.out(Easing.quad), useNativeDriver: true }),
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
        position: 'absolute',
        width: 140, height: 140, borderRadius: 70, borderWidth: 2, borderColor: color,
        opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.7, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.1] }) }],
      }}
    />
  );
}

export default function CallOverlay() {
  const t = useTheme();
  const store = useStore();
  const call = store.call;
  const [, tick] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  if (!call) return null;
  const prof = store.users[call.peer];

  const dur = call.startedAt ? Math.floor((Date.now() - call.startedAt) / 1000) : 0;
  const durText = `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`;

  const statusText =
    call.status === 'ringing-out' ? 'Calling across the galaxy…'
    : call.status === 'ringing-in' ? 'Incoming transmission'
    : call.status === 'connecting' ? 'Opening audio wormhole…'
    : call.status === 'active' ? (call.mediaReady ? `🟢 Live · ${durText}` : `Connected · ${durText}`)
    : call.endReason === 'declined' ? 'Call declined'
    : call.endReason === 'busy' ? 'Line busy'
    : call.endReason === 'no-answer' ? 'No answer'
    : 'Call ended';

  return (
    <View style={styles.wrap}>
      <LinearGradient colors={['#0B0E2Aee', '#040612fa']} style={StyleSheet.absoluteFill} />
      <View style={styles.center}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          {(call.status === 'ringing-in' || call.status === 'ringing-out' || call.status === 'active') && (
            <>
              <PulseRing delay={0} color={t.accent} />
              <PulseRing delay={700} color={t.accent2} />
            </>
          )}
          <Avatar profile={prof} size={140} />
        </View>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 26 }}>{prof?.name || '@' + call.peer}</Text>
        <Text style={{ color: '#8B93C7', fontSize: 14, marginTop: 6 }}>@{call.peer}</Text>
        <Text style={{ color: call.status === 'active' ? '#34D399' : '#A5AEE0', fontSize: 15, fontWeight: '700', marginTop: 16 }}>
          {statusText}
        </Text>

        {call.status === 'active' && !call.mediaReady && !!call.mediaNote && (
          <View style={styles.noteBox}>
            <Ionicons name="information-circle" size={16} color="#FBBF24" />
            <Text style={styles.noteText}>{call.mediaNote}</Text>
          </View>
        )}
      </View>

      <View style={styles.controls}>
        {call.status === 'ringing-in' ? (
          <>
            <Pressable onPress={store.declineCall} style={[styles.bigBtn, { backgroundColor: '#EF4444', shadowColor: '#EF4444' }]}>
              <Ionicons name="close" size={30} color="#fff" />
            </Pressable>
            <Pressable onPress={store.acceptCall} style={[styles.bigBtn, { backgroundColor: '#22C55E', shadowColor: '#22C55E' }]}>
              <Ionicons name="call" size={28} color="#fff" />
            </Pressable>
          </>
        ) : call.status === 'ended' ? null : (
          <>
            {call.status === 'active' && (
              <Pressable onPress={store.toggleMute} style={[styles.bigBtn, { backgroundColor: call.muted ? '#FBBF24' : 'rgba(255,255,255,0.12)', shadowColor: '#000' }]}>
                <Ionicons name={call.muted ? 'mic-off' : 'mic'} size={26} color="#fff" />
              </Pressable>
            )}
            <Pressable onPress={store.hangup} style={[styles.bigBtn, { backgroundColor: '#EF4444', shadowColor: '#EF4444' }]}>
              <Ionicons name="call" size={28} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1000 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 34 },
  noteBox: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 22,
    backgroundColor: 'rgba(251,191,36,0.10)', borderColor: 'rgba(251,191,36,0.35)', borderWidth: 1,
    borderRadius: 14, padding: 12, maxWidth: 420,
  },
  noteText: { color: '#E8D9A0', fontSize: 12.5, lineHeight: 18, flex: 1 },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 34, paddingBottom: 60 },
  bigBtn: {
    width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
});
