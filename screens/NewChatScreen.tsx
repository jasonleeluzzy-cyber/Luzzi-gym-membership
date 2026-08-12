import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import Avatar from '../components/Avatar';
import { useStore, timeAgo } from '../lib/store';
import { useTheme } from '../lib/theme';

export default function NewChatScreen({ navigation }: any) {
  const t = useTheme();
  const store = useStore();
  const me = store.session!;
  const [q, setQ] = useState('');

  const query = q.trim().toLowerCase().replace(/^@/, '');
  const all = Object.values(store.users)
    .filter((u) => u.u !== me && !store.blocked.includes(u.u))
    .filter((u) => !query || u.u.includes(query) || u.name.toLowerCase().includes(query))
    .sort((a, b) => {
      const ao = store.presence[a.u]?.online ? 1 : 0;
      const bo = store.presence[b.u]?.online ? 1 : 0;
      if (ao !== bo) return bo - ao;
      return a.u.localeCompare(b.u);
    });

  return (
    <SpaceBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: t.card, borderColor: t.border }]}>
            <Ionicons name="chevron-back" size={22} color={t.text} />
          </Pressable>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Find a Goon</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={[styles.search, { backgroundColor: t.inputBg, borderColor: t.border }]}>
          <Ionicons name="search" size={17} color={t.faint} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search by @username…"
            placeholderTextColor={t.faint}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.input, { color: t.text }]}
          />
        </View>

        <FlatList
          data={all}
          keyExtractor={(u) => u.u}
          contentContainerStyle={{ paddingBottom: 40, flexGrow: 1, paddingTop: 6 }}
          ListHeaderComponent={
            !query ? (
              <View style={[styles.hint, { backgroundColor: t.card, borderColor: t.border }]}>
                <Text style={{ fontSize: 20 }}>📡</Text>
                <Text style={{ color: t.sub, fontSize: 12.5, flex: 1, lineHeight: 18 }}>
                  Everyone in the Gooniverse appears here. Tell friends to install the app and pick a callsign — then tap them to open a private channel.
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 46 }}>🔭</Text>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '800', marginTop: 10 }}>
                {query ? `No goon named “@${query}” yet` : 'The galaxy is quiet…'}
              </Text>
              <Text style={{ color: t.sub, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>
                {query ? 'Ask them to join Gooniversity and claim that callsign.' : 'Friends appear here as soon as they join.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const pres = store.presence[item.u];
            return (
              <Pressable
                onPress={() => {
                  const id = store.startDM(item.u);
                  navigation.replace('Chat', { convId: id });
                }}
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? t.accentSoft : 'transparent' }]}
              >
                <Avatar profile={item} size={48} showDot online={!!pres?.online} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontSize: 15.5, fontWeight: '700' }}>{item.name}</Text>
                  <Text style={{ color: t.sub, fontSize: 12.5, marginTop: 1 }}>
                    @{item.u} · {pres?.online ? '🟢 online' : pres ? `seen ${timeAgo(pres.ts)} ago` : 'drifting in space'}
                  </Text>
                </View>
                <Ionicons name="chatbubble-ellipses" size={20} color={t.accent} />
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
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 15, paddingVertical: 12, outlineStyle: 'none' } as any,
  hint: { flexDirection: 'row', gap: 10, alignItems: 'center', marginHorizontal: 16, marginTop: 12, borderRadius: 16, borderWidth: 1, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 16, marginHorizontal: 6, marginTop: 4 },
  empty: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 40 },
});
