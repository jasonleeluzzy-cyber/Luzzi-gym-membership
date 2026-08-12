import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EMOJI_CATEGORIES, STICKER_PACKS } from '../lib/emojis';
import { useTheme } from '../lib/theme';

interface Props {
  onEmoji: (e: string) => void;
  onSticker: (s: string) => void;
}

export default function EmojiStickerPicker({ onEmoji, onSticker }: Props) {
  const t = useTheme();
  const [tab, setTab] = useState<'emoji' | 'sticker'>('emoji');
  const [cat, setCat] = useState(0);
  const [pack, setPack] = useState(0);

  return (
    <View style={[styles.wrap, { backgroundColor: t.mode === 'dark' ? 'rgba(10,13,36,0.98)' : '#F6F7FF', borderColor: t.border }]}>
      <View style={styles.tabRow}>
        <Pressable onPress={() => setTab('emoji')} style={[styles.tab, tab === 'emoji' && { backgroundColor: t.accentSoft }]}>
          <Text style={{ color: tab === 'emoji' ? t.accent : t.sub, fontWeight: '700', fontSize: 13 }}>😊  Emoji</Text>
        </Pressable>
        <Pressable onPress={() => setTab('sticker')} style={[styles.tab, tab === 'sticker' && { backgroundColor: t.accentSoft }]}>
          <Text style={{ color: tab === 'sticker' ? t.accent : t.sub, fontWeight: '700', fontSize: 13 }}>🪐  Stickers</Text>
        </Pressable>
      </View>

      {tab === 'emoji' ? (
        <>
          <View style={styles.catRow}>
            {EMOJI_CATEGORIES.map((c, i) => (
              <Pressable key={c.name} onPress={() => setCat(i)} style={[styles.catBtn, i === cat && { backgroundColor: t.accentSoft, borderColor: t.accent + '55' }]}>
                <Text style={{ fontSize: 17 }}>{c.icon}</Text>
              </Pressable>
            ))}
          </View>
          <FlatList
            key={'emoji' + cat}
            data={EMOJI_CATEGORIES[cat].emojis}
            numColumns={8}
            keyExtractor={(e) => e}
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 8 }}
            renderItem={({ item }) => (
              <Pressable onPress={() => onEmoji(item)} style={styles.emojiCell}>
                <Text style={{ fontSize: 25 }}>{item}</Text>
              </Pressable>
            )}
          />
        </>
      ) : (
        <>
          <View style={styles.catRow}>
            {STICKER_PACKS.map((p, i) => (
              <Pressable key={p.name} onPress={() => setPack(i)} style={[styles.packBtn, i === pack && { backgroundColor: t.accentSoft, borderColor: t.accent + '55' }]}>
                <Text style={{ fontSize: 15 }}>{p.icon}</Text>
                <Text style={{ fontSize: 10, color: i === pack ? t.accent : t.sub, fontWeight: '700' }}>{p.name}</Text>
              </Pressable>
            ))}
          </View>
          <FlatList
            key={'pack' + pack}
            data={STICKER_PACKS[pack].stickers}
            numColumns={4}
            keyExtractor={(e) => e}
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 8 }}
            renderItem={({ item }) => (
              <Pressable onPress={() => onSticker(item)} style={[styles.stickerCell, { backgroundColor: t.card, borderColor: t.border }]}>
                <Text style={{ fontSize: 42 }}>{item}</Text>
              </Pressable>
            )}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 300, borderTopWidth: 1 },
  tabRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  catRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingVertical: 8, flexWrap: 'wrap' },
  catBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  packBtn: { paddingHorizontal: 10, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent', flexDirection: 'row', gap: 5 },
  emojiCell: { width: `${100 / 8}%` as any, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  stickerCell: { flex: 1, aspectRatio: 1, margin: 5, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
