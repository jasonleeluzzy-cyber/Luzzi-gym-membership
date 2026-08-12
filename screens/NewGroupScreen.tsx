import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import Avatar from '../components/Avatar';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import { xalert } from '../lib/ui';

const GROUP_EMOJIS = ['🌌', '🚀', '🛸', '🪐', '👽', '☄️', '🌠', '🔥', '💀', '🎮', '⚽', '🎵', '🍕', '💪', '🤪', '👑'];

export default function NewGroupScreen({ navigation }: any) {
  const t = useTheme();
  const store = useStore();
  const me = store.session!;
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🌌');
  const [sel, setSel] = useState<Set<string>>(new Set());

  const friends = Object.values(store.users)
    .filter((u) => u.u !== me && !store.blocked.includes(u.u))
    .sort((a, b) => a.u.localeCompare(b.u));

  const toggle = (u: string) => {
    const next = new Set(sel);
    if (next.has(u)) next.delete(u); else next.add(u);
    setSel(next);
  };

  const create = () => {
    const nm = name.trim();
    if (nm.length < 2) { xalert('Name your constellation', 'Give the group a name (at least 2 characters).'); return; }
    if (!sel.size) { xalert('Lonely orbit', 'Select at least one friend to add.'); return; }
    const id = store.createGroup(nm, emoji, Array.from(sel));
    navigation.replace('Chat', { convId: id });
  };

  return (
    <SpaceBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: t.card, borderColor: t.border }]}>
            <Ionicons name="chevron-back" size={22} color={t.text} />
          </Pressable>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>New Constellation</Text>
          <Pressable onPress={create} style={[styles.createBtn, { backgroundColor: t.accent, shadowColor: t.accent }]}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Create</Text>
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: 16 }}>
          <View style={[styles.nameRow, { backgroundColor: t.inputBg, borderColor: t.border }]}>
            <Text style={{ fontSize: 26 }}>{emoji}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Group name…"
              placeholderTextColor={t.faint}
              maxLength={30}
              style={[styles.input, { color: t.text }]}
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            {GROUP_EMOJIS.map((e) => (
              <Pressable key={e} onPress={() => setEmoji(e)} style={[styles.emojiPick, e === emoji && { backgroundColor: t.accentSoft, borderColor: t.accent }]}>
                <Text style={{ fontSize: 22 }}>{e}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={{ color: t.sub, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 18, marginBottom: 6 }}>
            ADD CREW · {sel.size} SELECTED
          </Text>
        </View>

        <FlatList
          data={friends}
          keyExtractor={(u) => u.u}
          contentContainerStyle={{ paddingBottom: 60, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 50, paddingHorizontal: 40 }}>
              <Text style={{ fontSize: 40 }}>👻</Text>
              <Text style={{ color: t.sub, fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 19 }}>
                No friends in the Gooniverse yet. Once they join, you can pull them into a group.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const on = sel.has(item.u);
            return (
              <Pressable onPress={() => toggle(item.u)} style={({ pressed }) => [styles.row, { backgroundColor: on ? t.accentSoft : pressed ? t.card : 'transparent' }]}>
                <Avatar profile={item} size={44} showDot online={!!store.presence[item.u]?.online} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>{item.name}</Text>
                  <Text style={{ color: t.sub, fontSize: 12 }}>@{item.u}</Text>
                </View>
                <View style={[styles.check, { borderColor: on ? t.accent : t.border, backgroundColor: on ? t.accent : 'transparent' }]}>
                  {on && <Ionicons name="checkmark" size={15} color="#fff" />}
                </View>
              </Pressable>
            );
          }}
        />
      </SafeAreaView>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  createBtn: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 16, paddingVertical: 13, outlineStyle: 'none' } as any,
  emojiPick: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 6, borderWidth: 1, borderColor: 'transparent' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 16, marginHorizontal: 8, marginTop: 3 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
