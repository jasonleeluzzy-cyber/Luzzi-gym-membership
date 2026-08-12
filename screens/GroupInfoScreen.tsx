import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import Avatar from '../components/Avatar';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import { xconfirm } from '../lib/ui';

const GROUP_EMOJIS = ['🌌', '🚀', '🛸', '🪐', '👽', '☄️', '🌠', '🔥', '💀', '🎮', '⚽', '🎵', '🍕', '💪', '🤪', '👑'];

export default function GroupInfoScreen({ route, navigation }: any) {
  const { convId } = route.params;
  const t = useTheme();
  const store = useStore();
  const me = store.session!;
  const conv = store.convs[convId];
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(conv?.name || '');
  const [emoji, setEmoji] = useState(conv?.emoji || '🌌');
  const [adding, setAdding] = useState(false);

  React.useEffect(() => {
    if (!conv || conv.type !== 'group') navigation.goBack();
  }, [conv]);

  if (!conv || conv.type !== 'group') {
    return <SpaceBackground />;
  }

  const isAdmin = conv.admins?.includes(me);
  const nonMembers = Object.values(store.users).filter((u) => !conv.members.includes(u.u) && !store.blocked.includes(u.u));

  const leave = async () => {
    const ok = await xconfirm('Leave “' + conv.name + '”?', 'You will exit this constellation. An admin can add you back later.');
    if (ok) {
      store.leaveGroup(convId);
      navigation.popToTop();
    }
  };

  const remove = async (u: string) => {
    const ok = await xconfirm('Remove @' + u + '?', 'They will be ejected from this group.');
    if (ok) store.removeMember(convId, u);
  };

  return (
    <SpaceBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.hBtn, { backgroundColor: t.card, borderColor: t.border }]}>
            <Ionicons name="chevron-back" size={22} color={t.text} />
          </Pressable>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Constellation Info</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
          <View style={{ alignItems: 'center', paddingVertical: 14 }}>
            <View style={[styles.bigOrb, { backgroundColor: t.accentSoft, borderColor: t.accent + '66', shadowColor: t.accent }]}>
              <Text style={{ fontSize: 44 }}>{editing ? emoji : conv.emoji || '🌌'}</Text>
            </View>
            {editing ? (
              <View style={{ width: '100%', paddingHorizontal: 24, marginTop: 12 }}>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  maxLength={30}
                  style={[styles.nameInput, { backgroundColor: t.inputBg, borderColor: t.border, color: t.text }]}
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                  {GROUP_EMOJIS.map((e) => (
                    <Pressable key={e} onPress={() => setEmoji(e)} style={[styles.emojiPick, e === emoji && { backgroundColor: t.accentSoft, borderColor: t.accent }]}>
                      <Text style={{ fontSize: 22 }}>{e}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <Pressable
                  onPress={() => { if (name.trim().length >= 2) { store.renameGroup(convId, name.trim(), emoji); setEditing(false); } }}
                  style={[styles.saveBtn, { backgroundColor: t.accent, shadowColor: t.accent }]}
                >
                  <Text style={{ color: '#fff', fontWeight: '800' }}>Save</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={{ color: t.text, fontSize: 22, fontWeight: '900', marginTop: 10 }}>{conv.name}</Text>
                <Text style={{ color: t.sub, fontSize: 12.5, marginTop: 3 }}>
                  {conv.members.length} goons · created by @{conv.createdBy}
                </Text>
                {isAdmin && (
                  <Pressable onPress={() => { setName(conv.name || ''); setEmoji(conv.emoji || '🌌'); setEditing(true); }} style={{ marginTop: 8 }}>
                    <Text style={{ color: t.accent2, fontWeight: '700', fontSize: 13 }}>✏️ Edit name & emoji</Text>
                  </Pressable>
                )}
              </>
            )}
          </View>

          <View style={styles.sectionHead}>
            <Text style={[styles.sectionTitle, { color: t.sub }]}>CREW · {conv.members.length}</Text>
            {isAdmin && (
              <Pressable onPress={() => setAdding((v) => !v)}>
                <Text style={{ color: t.accent2, fontWeight: '800', fontSize: 12.5 }}>{adding ? 'Done' : '+ Add members'}</Text>
              </Pressable>
            )}
          </View>

          {adding && (
            <View style={[styles.addBox, { backgroundColor: t.card, borderColor: t.border }]}>
              {nonMembers.length === 0 ? (
                <Text style={{ color: t.sub, fontSize: 13, textAlign: 'center', padding: 10 }}>Everyone you know is already here 🎉</Text>
              ) : (
                nonMembers.map((u) => (
                  <Pressable key={u.u} onPress={() => store.addMembers(convId, [u.u])} style={styles.addRow}>
                    <Avatar profile={u} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: t.text, fontSize: 14, fontWeight: '700' }}>{u.name}</Text>
                      <Text style={{ color: t.sub, fontSize: 11.5 }}>@{u.u}</Text>
                    </View>
                    <Ionicons name="add-circle" size={24} color={t.green} />
                  </Pressable>
                ))
              )}
            </View>
          )}

          {conv.members.map((u) => {
            const prof = store.users[u];
            const admin = conv.admins?.includes(u);
            return (
              <View key={u} style={styles.memberRow}>
                <Avatar profile={prof} size={44} showDot online={!!store.presence[u]?.online} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>
                    {prof?.name || '@' + u} {u === me && <Text style={{ color: t.faint, fontSize: 12 }}>(you)</Text>}
                  </Text>
                  <Text style={{ color: admin ? t.gold : t.sub, fontSize: 12 }}>
                    @{u}{admin ? ' · 👑 admin' : ''}
                  </Text>
                </View>
                {isAdmin && u !== me && (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable onPress={() => store.toggleAdmin(convId, u)} style={[styles.miniBtn, { backgroundColor: t.accentSoft, borderColor: t.accent + '44' }]}>
                      <Text style={{ fontSize: 13 }}>{admin ? '🪖' : '👑'}</Text>
                    </Pressable>
                    <Pressable onPress={() => remove(u)} style={[styles.miniBtn, { backgroundColor: 'rgba(248,113,113,0.15)', borderColor: t.red + '55' }]}>
                      <Ionicons name="person-remove" size={14} color={t.red} />
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}

          <Pressable onPress={leave} style={[styles.leaveBtn, { borderColor: t.red + '66', backgroundColor: 'rgba(248,113,113,0.10)' }]}>
            <Ionicons name="exit" size={18} color={t.red} />
            <Text style={{ color: t.red, fontWeight: '800', fontSize: 14.5 }}>Leave constellation</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 10 },
  hBtn: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  bigOrb: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, shadowOpacity: 0.6, shadowRadius: 22, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  nameInput: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16, textAlign: 'center' },
  emojiPick: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 6, borderWidth: 1, borderColor: 'transparent' },
  saveBtn: { borderRadius: 14, paddingVertical: 11, alignItems: 'center', marginTop: 12, shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10, marginBottom: 6 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  addBox: { marginHorizontal: 16, borderRadius: 16, borderWidth: 1, padding: 6, marginBottom: 8 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 8 },
  miniBtn: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  leaveBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginHorizontal: 20, marginTop: 24, borderRadius: 16, borderWidth: 1, paddingVertical: 13 },
});
