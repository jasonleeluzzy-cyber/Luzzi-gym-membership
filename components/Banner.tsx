import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';
import { BannerNotice } from '../lib/types';

interface Props {
  notice: BannerNotice;
  onPress: () => void;
  onDismiss: () => void;
}

export default function Banner({ notice, onPress, onDismiss }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(-120)).current;
  useEffect(() => {
    Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 16, stiffness: 160 }).start();
  }, [notice.id]);
  return (
    <Animated.View style={[styles.wrap, { top: insets.top + 8, transform: [{ translateY: y }] }]} pointerEvents="box-none">
      <Pressable onPress={onPress} style={[styles.card, { backgroundColor: t.mode === 'dark' ? 'rgba(20,25,64,0.97)' : '#fff', borderColor: t.accent + '66', shadowColor: t.accent }]}>
        <Text style={{ fontSize: 26 }}>{notice.emoji || '💬'}</Text>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: t.text, fontWeight: '700', fontSize: 14 }}>{notice.title}</Text>
          <Text numberOfLines={1} style={{ color: t.sub, fontSize: 13, marginTop: 1 }}>{notice.body}</Text>
        </View>
        <Pressable onPress={onDismiss} hitSlop={10}>
          <Text style={{ color: t.faint, fontSize: 16 }}>✕</Text>
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, zIndex: 999, alignItems: 'center', paddingHorizontal: 14 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    width: '100%', maxWidth: 480, borderRadius: 18, borderWidth: 1,
    paddingVertical: 12, paddingHorizontal: 14,
    shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
});
