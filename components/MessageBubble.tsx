import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ChatMessage, Conversation, UserProfile } from '../lib/types';
import { useTheme } from '../lib/theme';
import { clock } from '../lib/store';

interface Props {
  msg: ChatMessage;
  mine: boolean;
  conv: Conversation;
  users: Record<string, UserProfile>;
  me: string;
  onLongPress: (m: ChatMessage) => void;
  onReactPress: (m: ChatMessage, emoji: string) => void;
}

function isEmojiOnly(s: string): boolean {
  if (!s || s.length > 12) return false;
  return !/[a-zA-Z0-9\s.,!?;:'"@#$%^&*()\-_+=\[\]{}<>\/\\|`~]/.test(s);
}

function Ticks({ msg, conv, me, read }: { msg: ChatMessage; conv: Conversation; me: string; read: boolean }) {
  const t = useTheme();
  const others = conv.members.filter((m) => m !== me);
  const delivered = msg.deliveredTo.some((u) => others.includes(u)) || msg.readBy.some((u) => others.includes(u));
  const name = delivered ? 'checkmark-done' : 'checkmark';
  return <Ionicons name={name as any} size={13} color={read ? t.accent2 : 'rgba(255,255,255,0.65)'} style={{ marginLeft: 3 }} />;
}

export default function MessageBubble({ msg, mine, conv, users, me, onLongPress, onReactPress }: Props) {
  const t = useTheme();

  if (msg.type === 'system') {
    return (
      <View style={styles.sysWrap}>
        <Text style={[styles.sysText, { color: t.faint, backgroundColor: t.card, borderColor: t.border }]}>{msg.text}</Text>
      </View>
    );
  }

  const sender = users[msg.from];
  const showSender = !mine && conv.type === 'group';
  const others = conv.members.filter((m) => m !== me);
  const read = others.length > 0 && others.every((u) => msg.readBy.includes(u));
  const reactionEntries = Object.entries(msg.reactions || {}).filter(([, u]) => u.length > 0);
  const emojiBig = msg.type === 'text' && isEmojiOnly(msg.text || '');

  const bubbleInner = (
    <>
      {showSender && (
        <Text style={{ color: sender?.avatarColor || t.accent2, fontWeight: '800', fontSize: 12, marginBottom: 3 }}>
          {sender?.name || '@' + msg.from}
        </Text>
      )}
      {msg.replyTo && (
        <View style={[styles.replyBox, { borderLeftColor: mine ? 'rgba(255,255,255,0.8)' : t.accent, backgroundColor: mine ? 'rgba(255,255,255,0.14)' : t.accentSoft }]}>
          <Text style={{ color: mine ? 'rgba(255,255,255,0.95)' : t.accent, fontSize: 11, fontWeight: '800' }}>
            {msg.replyTo.from === me ? 'You' : users[msg.replyTo.from]?.name || '@' + msg.replyTo.from}
          </Text>
          <Text numberOfLines={1} style={{ color: mine ? 'rgba(255,255,255,0.8)' : t.sub, fontSize: 12 }}>{msg.replyTo.preview}</Text>
        </View>
      )}
      {msg.type === 'image' && !!msg.img && (
        <Image source={{ uri: msg.img }} style={styles.img} contentFit="cover" transition={200} />
      )}
      {msg.type === 'image' && !msg.img && (
        <View style={[styles.img, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(120,130,200,0.15)' }]}>
          <Text style={{ fontSize: 30 }}>🌌</Text>
          <Text style={{ color: mine ? 'rgba(255,255,255,0.8)' : t.sub, fontSize: 11, marginTop: 4 }}>Photo expired from history</Text>
        </View>
      )}
      {msg.type === 'sticker' ? (
        <Text style={{ fontSize: 64, lineHeight: 76 }}>{msg.sticker}</Text>
      ) : msg.type === 'call' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={[styles.callIcon, { backgroundColor: mine ? 'rgba(255,255,255,0.2)' : t.accentSoft }]}>
            <Ionicons name="call" size={15} color={mine ? '#fff' : t.accent} />
          </View>
          <Text style={{ color: mine ? '#fff' : t.text, fontSize: 14, fontWeight: '600' }}>{msg.text}</Text>
        </View>
      ) : msg.text ? (
        <Text style={{ color: mine ? '#fff' : t.text, fontSize: emojiBig ? 42 : 15.5, lineHeight: emojiBig ? 52 : 21 }}>{msg.text}</Text>
      ) : null}
      <View style={styles.metaRow}>
        <Text style={{ color: mine ? 'rgba(255,255,255,0.65)' : t.faint, fontSize: 10.5 }}>{clock(msg.ts)}</Text>
        {mine && <Ticks msg={msg} conv={conv} me={me} read={read} />}
      </View>
    </>
  );

  const transparent = msg.type === 'sticker' || emojiBig;

  return (
    <View style={[styles.row, { justifyContent: mine ? 'flex-end' : 'flex-start' }]}>
      <View style={{ maxWidth: '80%' }}>
        <Pressable onLongPress={() => onLongPress(msg)} delayLongPress={260}>
          {mine && !transparent ? (
            <LinearGradient colors={t.bubbleMe} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.bubble, styles.mineBubble, { shadowColor: t.accent }]}>
              {bubbleInner}
            </LinearGradient>
          ) : (
            <View
              style={[
                styles.bubble,
                mine ? styles.mineBubble : styles.otherBubble,
                transparent
                  ? { backgroundColor: 'transparent', paddingHorizontal: 4, paddingVertical: 2 }
                  : { backgroundColor: t.bubbleOther, borderWidth: 1, borderColor: t.border },
              ]}
            >
              {bubbleInner}
            </View>
          )}
        </Pressable>
        {reactionEntries.length > 0 && (
          <View style={[styles.reactRow, { justifyContent: mine ? 'flex-end' : 'flex-start' }]}>
            {reactionEntries.map(([emoji, us]) => (
              <Pressable
                key={emoji}
                onPress={() => onReactPress(msg, emoji)}
                style={[
                  styles.reactChip,
                  { backgroundColor: t.cardSolid, borderColor: us.includes(me) ? t.accent : t.border },
                ]}
              >
                <Text style={{ fontSize: 12 }}>{emoji}</Text>
                {us.length > 1 && <Text style={{ fontSize: 11, color: t.sub, fontWeight: '700' }}>{us.length}</Text>}
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 14, marginVertical: 3 },
  bubble: { borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9 },
  mineBubble: { borderBottomRightRadius: 6, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  otherBubble: { borderBottomLeftRadius: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 3 },
  replyBox: { borderLeftWidth: 3, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, marginBottom: 6 },
  img: { width: 220, height: 200, borderRadius: 14, marginBottom: 6 },
  callIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sysWrap: { alignItems: 'center', marginVertical: 6, paddingHorizontal: 30 },
  sysText: { fontSize: 11.5, textAlign: 'center', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, overflow: 'hidden', borderWidth: 1 },
  reactRow: { flexDirection: 'row', gap: 4, marginTop: -6, paddingHorizontal: 6, zIndex: 2 },
  reactChip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, borderWidth: 1, paddingHorizontal: 7, paddingVertical: 3 },
});
