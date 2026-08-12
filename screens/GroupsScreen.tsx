import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import TypingDots from '../components/TypingDots';
import { useStore, timeAgo } from '../lib/store';
import { useTheme } from '../lib/theme';
import { msgPreview } from '../lib/types';

export default function GroupsScreen({ navigation }: any) {
  const t = useTheme();
  const store = useStore();
  const me = store.session!;

  const groups = Object.values(store.convs)
    .filter((c) => c.type === 'group')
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
            <Text style={[styles.title, { color: t.text }]}>Constellations</Text>
            <Text style={{ color: t.faint, fontSize: 11.5, marginTop: 2 }}>your group galaxies</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('NewGroup')} style={[styles.headerBtn, { backgroundColor: t.accentSoft, borderColor: t.accent + '55' }]}>
            <Ionicons name="add" size={24} color={t.accent} />
          </Pressable>
        </View>

        <FlatList
          data={groups}
          keyExtractor={(i) => i.conv.id}
          contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 56 }}>🌌</Text>
              <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', marginTop: 12 }}>No constellations yet</Text>
              <Text style={{ color: t.sub, fontSize: 13.5, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>
                Create a group and pull your whole{'\n'}crew into the same orbit.
              </Text>
              <Pressable onPress={() => navigation.navigate('NewGroup')} style={[styles.emptyBtn, { backgroundColor: t.accent, shadowColor: t.accent }]}>
                <Ionicons name="planet" size={16} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '800' }}>Create a group</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => {
            const unread = store.unreadCount(item.conv.id);
            const typers = Object.entries(store.typing[item.conv.id] || {}).filter(([u, ts]) => u !== me && ts > Date.now() - 3500);
            const isAdmin = item.conv.admins?.includes(me);
            return (
              <Pressable
                onPress={() => navigation.navigate('Chat', { convId: item.conv.id })}
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? t.accentSoft : 'transparent' }]}
              >
                <View style={[styles.groupOrb, { backgroundColor: t.accentSoft, borderColor: t.accent + '55', shadowColor: t.accent }]}>
                  <Text style={{ fontSize: 26 }}>{item.conv.emoji || '🌌'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.rowTop}>
                    <Text numberOfLines={1} style={{ color: t.text, fontSize: 16, fontWeight: '700', flex: 1 }}>
                      {item.conv.name}
                      {isAdmin && <Text style={{ color: t.gold, fontSize: 12 }}>  👑</Text>}
                    </Text>
                    <Text style={{ color: unread ? t.accent2 : t.faint, fontSize: 11.5 }}>{item.last ? timeAgo(item.last.ts) : ''}</Text>
                  </View>
                  <View style={styles.rowBottom}>
                    {typers.length ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <TypingDots color={t.accent2} />
                        <Text style={{ color: t.accent2, fontSize: 13, fontStyle: 'italic' }}>
                          {store.users[typers[0][0]]?.name || typers[0][0]} typing…
                        </Text>
                      </View>
                    ) : (
                      <Text numberOfLines={1} style={{ color: unread ? t.text : t.sub, fontSize: 13.5, flex: 1, fontWeight: unread ? '600' : '400' }}>
                        {item.last
                          ? (item.last.from === me ? 'You: ' : (store.users[item.last.from]?.name || item.last.from) + ': ') + msgPreview(item.last)
                          : `${item.conv.members.length} goons in orbit`}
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
  title: { fontSize: 22, fontWeight: '900', letterSpacing: 0.5 },
  headerBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 18, marginHorizontal: 6 },
  groupOrb: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1, shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 3 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, shadowOpacity: 0.6, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  badgeText: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingBottom: 60 },
  emptyBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', borderRadius: 999, paddingHorizontal: 22, paddingVertical: 12, marginTop: 18, shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
});
