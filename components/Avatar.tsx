import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { UserProfile } from '../lib/types';
import { useTheme } from '../lib/theme';

interface Props {
  profile?: UserProfile | null;
  emoji?: string;
  color?: string;
  size?: number;
  online?: boolean;
  showDot?: boolean;
}

export default function Avatar({ profile, emoji, color, size = 46, online, showDot }: Props) {
  const t = useTheme();
  const e = emoji || profile?.avatarEmoji || '👽';
  const c = color || profile?.avatarColor || '#7C5CFF';
  const photo = profile?.photo;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size, height: size, borderRadius: size / 2,
          backgroundColor: c + '33',
          borderWidth: 1.5, borderColor: c + '88',
          alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
          shadowColor: c, shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
        }}
      >
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: size, height: size }} contentFit="cover" />
        ) : (
          <Text style={{ fontSize: size * 0.5 }}>{e}</Text>
        )}
      </View>
      {showDot && (
        <View
          style={{
            position: 'absolute', right: -1, bottom: -1,
            width: size * 0.3, height: size * 0.3, borderRadius: size * 0.15,
            backgroundColor: online ? '#34D399' : '#5A6194',
            borderWidth: 2, borderColor: t.bg,
          }}
        />
      )}
    </View>
  );
}
