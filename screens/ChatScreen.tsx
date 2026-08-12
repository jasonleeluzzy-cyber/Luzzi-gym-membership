import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import SpaceBackground from '../components/SpaceBackground';
import Avatar from '../components/Avatar';
import MessageBubble from '../components/MessageBubble';
import TypingDots from '../components/TypingDots';
import EmojiStickerPicker from '../components/EmojiStickerPicker';
import { useStore, timeAgo } from '../lib/store';
import { useTheme } from '../lib/theme';
import { ChatMessage, msgPreview, ReplyRef } from '../lib/types';
import { QUICK_REACTIONS } from '../lib/emojis';
import { xalert, xconfirm } from '../lib/ui';

export default function ChatScreen({ route, navigation }: any) {
  const { convId } = route.params;
  const t = useTheme();
  const store = useStore();
  const me = store.session!;
  const conv = store.convs[convId];

  const [text, setText] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [replyTo, setReplyTo] = useState<ReplyRef | undefined>();
  const [selMsg, setSelMsg] = useState<ChatMessage | null>(null);
  const [, tick] = useState(0);
  const listRef = useRef<FlatList>(null);

  // heartbeat re-render for typing expiry + presence freshness
  useEffect(() => {
    const iv = setInterval(() => tick((n) => n + 1), 1600);
    return () => clearInterval(iv);
  }, []);

  // if I get removed from the group, exit gracefully
  useEffect(() => {
    if (!conv) navigation.goBack();
  }, [conv]);

  useFocusEffect(
    useCallback(() => {
      store.setActiveConv(convId);
      store.markRead(convId);
      return () => store.setActiveConv(null);
    }, [convId]),
  );

  const msgs = store.messages[convId] || [];
  useEffect(() => {
    store.markRead(convId);
  }, [msgs.length]);

  if (!conv) return <SpaceBackground />;

  const isDM = conv.type === 'dm';
  const peer = isDM ? conv.members.find((m) => m !== me)! : null;
  const peerProf = peer ? store.users[peer] : null;
  const peerPres = peer ? store.presence[peer] : null;

  const typers = Object.entries(store.typing[convId] || {})
    .filter(([u, ts]) => u !== me && ts > Date.now() - 3500)
    .map(([u]) => store.users[u]?.name || '@' + u);

  const subtitle = typers.length
    ? typers.join(', ') + (typers.length > 1 ? ' are typing…' : ' is typing…')
    : isDM
      ? peerPres?.online ? 'online' : peerPres ? `last seen ${timeAgo(peerPres.ts)} ago` : 'somewhere in space'
      : `${conv.members.length} goons · ${conv.members.filter((m) => store.presence[m]?.online).length} online`;

  const send = () => {
    const tx = text.trim();
    if (!tx) return;
    store.sendText(convId, tx, replyTo);
    setText('');
    setReplyTo(undefined);
  };

  const attachImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: (ImagePicker as any).MediaTypeOptions?.Images ?? (['images'] as any),
        quality: 0.7,
        base64: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      let dataUrl = '';
      try {
        const out = await (ImageManipulator as any).manipulateAsync(
          asset.uri,
          [{ resize: { width: 560 } }],
          { compress: 0.55, format: (ImageManipulator as any).SaveFormat?.JPEG ?? 'jpeg', base64: true },
        );
        if (out?.base64) dataUrl = `data:image/jpeg;base64,${out.base64}`;
      } catch {}
      if (!dataUrl && asset.base64) dataUrl = `data:image/jpeg;base64,${asset.base64}`;
      if (!dataUrl) { xalert('Could not read image'); return; }
      if (dataUrl.length > 400000) {
        try {
          const out2 = await (ImageManipulator as any).manipulateAsync(
            asset.uri,
            [{ resize: { width: 360 } }],
            { compress: 0.32, format: (ImageManipulator as any).SaveFormat?.JPEG ?? 'jpeg', base64: true },
          );
          if (out2?.base64) dataUrl = `data:image/jpeg;base64,${out2.base64}`;
        } catch {}
      }
      if (dataUrl.length > 450000) { xalert('Image too large', 'Try a smaller photo — large media needs a storage backend (see BACKEND.md).'); return; }
      store.sendImage(convId, dataUrl);
    } catch (e) {
      xalert('Image picking failed on this device');
    }
  };

  const attachVideo = () => {
    xalert(
      'Video sharing 🎬',
      'Photos work right now. Full video sharing needs a media storage backend (Supabase Storage) — the hookup is documented in BACKEND.md so it stays honest instead of fake.',
    );
  };

  const blockPeer = async () => {
    if (!peer) return;
    const ok = await xconfirm('Block @' + peer + '?', 'You will no longer see their messages or calls. You can unblock them in Settings → Privacy.');
    if (ok) { store.blockUser(peer); navigation.goBack(); }
  };

  const data = [...msgs].reverse();

  return (
    <SpaceBackground intensity={0.7}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {/* header */}
        <View style={[styles.header, { borderBottomColor: t.border }]}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.hBtn, { backgroundColor: t.card, borderColor: t.border }]}>
            <Ionicons name="chevron-back" size={22} color={t.text} />
          </Pressable>
          <Pressable
            style={styles.headerMid}
            onPress={() => { if (!isDM) navigation.navigate('GroupInfo', { convId }); }}
          >
            {isDM ? (
              <Avatar profile={peerProf} size={40} showDot online={!!peerPres?.online} />
            ) : (
              <View style={[styles.groupOrb, { backgroundColor: t.accentSoft, borderColor: t.accent + '55' }]}>
                <Text style={{ fontSize: 20 }}>{conv.emoji || '🌌'}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>
                {isDM ? peerProf?.name || '@' + peer : conv.name}
              </Text>
              <Text numberOfLines={1} style={{ color: typers.length ? t.accent2 : t.sub, fontSize: 11.5, fontStyle: typers.length ? 'italic' : 'normal' }}>
                {subtitle}
              </Text>
            </View>
          </Pressable>
          {isDM ? (
            <>
              <Pressable onPress={() => store.startCall(peer!)} style={[styles.hBtn, { backgroundColor: t.accentSoft, borderColor: t.accent + '55' }]}>
                <Ionicons name="call" size={18} color={t.accent} />
              </Pressable>
              <Pressable onPress={blockPeer} style={[styles.hBtn, { backgroundColor: t.card, borderColor: t.border }]}>
                <Ionicons name="ban" size={17} color={t.sub} />
              </Pressable>
            </>
          ) : (
            <Pressable onPress={() => navigation.navigate('GroupInfo', { convId })} style={[styles.hBtn, { backgroundColor: t.card, borderColor: t.border }]}>
              <Ionicons name="information-circle" size={20} color={t.sub} />
            </Pressable>
          )}
        </View>

        {/* messages */}
        <FlatList
          ref={listRef}
          data={data}
          inverted
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingVertical: 12 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingVertical: 60, transform: [{ scaleY: -1 }] }}>
              <Text style={{ fontSize: 44 }}>✨</Text>
              <Text style={{ color: t.sub, fontSize: 13.5, marginTop: 8 }}>A brand-new channel. Say something cosmic.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <MessageBubble
              msg={item}
              mine={item.from === me}
              conv={conv}
              users={store.users}
              me={me}
              onLongPress={(m) => { if (m.type !== 'system') setSelMsg(m); }}
              onReactPress={(m, e) => store.toggleReaction(convId, m.id, e)}
            />
          )}
        />

        {/* typing hint above input */}
        {typers.length > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 4 }}>
            <TypingDots color={t.accent2} />
            <Text style={{ color: t.accent2, fontSize: 12, fontStyle: 'italic' }}>{subtitle}</Text>
          </View>
        )}

        {/* reply bar */}
        {replyTo && (
          <View style={[styles.replyBar, { backgroundColor: t.card, borderColor: t.border }]}>
            <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: t.accent }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.accent, fontSize: 11.5, fontWeight: '800' }}>
                Replying to {replyTo.from === me ? 'yourself' : store.users[replyTo.from]?.name || '@' + replyTo.from}
              </Text>
              <Text numberOfLines={1} style={{ color: t.sub, fontSize: 12.5 }}>{replyTo.preview}</Text>
            </View>
            <Pressable onPress={() => setReplyTo(undefined)} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={t.faint} />
            </Pressable>
          </View>
        )}

        {/* input */}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.inputRow, { backgroundColor: t.inputBg, borderColor: t.border }]}>
            <Pressable onPress={() => setShowPicker((v) => !v)} style={styles.inBtn}>
              <Ionicons name={showPicker ? 'keypad' : 'happy'} size={23} color={showPicker ? t.accent : t.sub} />
            </Pressable>
            <TextInput
              value={text}
              onChangeText={(v) => { setText(v); if (v) store.sendTyping(convId); }}
              placeholder="Transmit a message…"
              placeholderTextColor={t.faint}
              multiline
              maxLength={4000}
              style={[styles.input, { color: t.text }]}
              onSubmitEditing={send}
              blurOnSubmit={false}
            />
            <Pressable onPress={attachImage} style={styles.inBtn}>
              <Ionicons name="image" size={21} color={t.sub} />
            </Pressable>
            <Pressable onPress={attachVideo} style={styles.inBtn}>
              <Ionicons name="videocam" size={21} color={t.faint} />
            </Pressable>
            <Pressable onPress={send} style={[styles.sendBtn, { backgroundColor: text.trim() ? t.accent : t.card, shadowColor: t.accent }]}>
              <Ionicons name="send" size={17} color={text.trim() ? '#fff' : t.faint} />
            </Pressable>
          </View>
          {showPicker && (
            <EmojiStickerPicker
              onEmoji={(e) => setText((v) => v + e)}
              onSticker={(s) => { store.sendSticker(convId, s); setShowPicker(false); }}
            />
          )}
        </KeyboardAvoidingView>

        {/* message actions modal */}
        <Modal visible={!!selMsg} transparent animationType="fade" onRequestClose={() => setSelMsg(null)}>
          <Pressable style={styles.modalBack} onPress={() => setSelMsg(null)}>
            <View style={[styles.actionCard, { backgroundColor: t.mode === 'dark' ? '#131840' : '#fff', borderColor: t.border }]}>
              <View style={styles.reactRow}>
                {QUICK_REACTIONS.map((e) => (
                  <Pressable
                    key={e}
                    onPress={() => { if (selMsg) store.toggleReaction(convId, selMsg.id, e); setSelMsg(null); }}
                    style={[styles.reactBtn, { backgroundColor: t.accentSoft }]}
                  >
                    <Text style={{ fontSize: 24 }}>{e}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => {
                  if (selMsg) setReplyTo({ id: selMsg.id, from: selMsg.from, preview: msgPreview(selMsg).slice(0, 70) });
                  setSelMsg(null);
                }}
                style={[styles.actionRow, { borderTopColor: t.border }]}
              >
                <Ionicons name="arrow-undo" size={19} color={t.accent} />
                <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>Reply</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  hBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  headerMid: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  groupOrb: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  replyBar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, marginBottom: 6, borderRadius: 14, borderWidth: 1, padding: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', marginHorizontal: 10, marginBottom: 8, borderRadius: 24, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 5 },
  inBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, fontSize: 15.5, maxHeight: 110, paddingVertical: 9, paddingHorizontal: 4, outlineStyle: 'none' } as any,
  sendBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  modalBack: { flex: 1, backgroundColor: 'rgba(2,4,16,0.72)', alignItems: 'center', justifyContent: 'center', padding: 30 },
  actionCard: { width: '100%', maxWidth: 380, borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  reactRow: { flexDirection: 'row', justifyContent: 'space-around', padding: 14 },
  reactBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 15, borderTopWidth: 1 },
});
