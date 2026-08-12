import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import Avatar from '../components/Avatar';
import TypingDots from '../components/TypingDots';
import { useStore, timeAgo } from '../lib/store';
import { useTheme } from '../lib/theme';
import { msgPreview } from '../lib/types';

export default function ChatsScreen({ navigation }: any) {
  const t = useTheme();
  const store = useStore();
  const me = store.session!;

  const dms = Object.values(store.convs)
    .filter((c) => c.type === 'dm')
    .filter((c) => {
      const peer = c.members.find((m) => m !== me)!;
      return !store.blocked.includes(peer);
    })
    .map((c) => {
      const msgs = store.messages[c.id] || [];
      const last = msgs[msgs.length - 1];
      return { conv: c, last, ts: last?.ts || c.createdAt };
    })
    .sort((a, b) => b.ts - a.ts);

  return (
    <SpaceBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.logo, { color: t.text, textShadowColor: t.accent }]}>GOONIVERSITY</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
              <View style={[styles.dot, { backgroundColor: store.conn === 'online' ? t.green : store.conn === 'connecting' ? t.gold : t.red }]} />
              <Text style={{ color: t.faint, fontSize: 11 }}>
                {store.conn === 'online' ? 'realtime link active' : store.conn === 'connecting' ? 'opening wormhole…' : 'offline — reconnecting'}
              </Text>
            </View>
          </View>
          <Pressable onPress={() => navigation.navigate('NewChat')} style={[styles.headerBtn, { backgroundColor: t.accentSoft, borderColor: t.accent + '55' }]}>
            <Ionicons name="person-add" size={19} color={t.accent} />
          </Pressable>
        </View>

        <FlatList
          data={dms}
          keyExtractor={(i) => i.conv.id}
          contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 56 }}>🛸</Text>
              <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', marginTop: 12 }}>No transmissions yet</Text>
              <Text style={{ color: t.sub, fontSize: 13.5, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>
                Find your friends by their @username{'\n'}and start a private channel.
              </Text>
              <Pressable onPress={() => navigation.navigate('NewChat')} style={[styles.emptyBtn, { backgroundColor: t.accent, shadowColor: t.accent }]}>
                <Ionicons name="search" size={16} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '800' }}>Find a goon</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => {
            const peer = item.conv.members.find((m) => m !== me)!;
            const prof = store.users[peer];
            const pres = store.presence[peer];
            const unread = store.unreadCount(item.conv.id);
            const typing = Object.entries(store.typing[item.conv.id] || {}).some(([u, ts]) => u !== me && ts > Date.now() - 3500);
            return (
              <Pressable
                onPress={() => navigation.navigate('Chat', { convId: item.conv.id })}
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? t.accentSoft : 'transparent' }]}
              >
                <Avatar profile={prof} size={52} showDot online={!!pres?.online} />
                <View style={{ flex: 1 }}>
                  <View style={styles.rowTop}>
                    <Text numberOfLines={1} style={{ color: t.text, fontSize: 16, fontWeight: '700', flex: 1 }}>
                      {prof?.name || '@' + peer}
                    </Text>
                    <Text style={{ color: unread ? t.accent2 : t.faint, fontSize: 11.5, fontWeight: unread ? '800' : '400' }}>
                      {item.last ? timeAgo(item.last.ts) : ''}
                    </Text>
                  </View>
                  <View style={styles.rowBottom}>
                    {typing ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <TypingDots color={t.accent2} />
                        <Text style={{ color: t.accent2, fontSize: 13, fontStyle: 'italic' }}>typing…</Text>
                      </View>
                    ) : (
                      <Text numberOfLines={1} style={{ color: unread ? t.text : t.sub, fontSize: 13.5, flex: 1, fontWeight: unread ? '600' : '400' }}>
                        {item.last ? (item.last.from === me ? 'You: ' : '') + msgPreview(item.last) : 'Say hello 👋'}
                      </Text>
                    )}
                    {unread > 0 && (
                      <View style={[styles.badge, { backgroundColor: t.accent, shadowColor: t.accent }]}>
                        <Text style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text>
                      </View>
                    )}
                  </View>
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 14 },
  logo: { fontSize: 19, fontWeight: '900', letterSpacing: 3, textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } },
  dot: { width: 6, height: 6, borderRadius: 3 },
  headerBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 18, marginHorizontal: 6 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, shadowOpacity: 0.6, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  badgeText: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingBottom: 60 },
  emptyBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', borderRadius: 999, paddingHorizontal: 22, paddingVertical: 12, marginTop: 18, shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
});
