import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import SpaceBackground from '../components/SpaceBackground';
import Avatar from '../components/Avatar';
import { useStore } from '../lib/store';
import { useTheme, AVATAR_COLORS, AVATAR_EMOJIS } from '../lib/theme';
import { xalert, xconfirm } from '../lib/ui';

export default function ProfileScreen({ navigation }: any) {
  const t = useTheme();
  const store = useStore();
  const me = store.me!;
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [emoji, setEmoji] = useState(me.avatarEmoji);
  const [color, setColor] = useState(me.avatarColor);

  const dirty = name !== me.name || bio !== me.bio || emoji !== me.avatarEmoji || color !== me.avatarColor;

  const save = () => {
    store.updateProfile({ name: name.trim() || me.u, bio: bio.trim(), avatarEmoji: emoji, avatarColor: color });
    xalert('Profile beamed to the Gooniverse ✨');
  };

  const pickPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: (ImagePicker as any).MediaTypeOptions?.Images ?? (['images'] as any),
        quality: 0.7,
        base64: true,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      let dataUrl = '';
      try {
        const out = await (ImageManipulator as any).manipulateAsync(
          asset.uri,
          [{ resize: { width: 220 } }],
          { compress: 0.6, format: (ImageManipulator as any).SaveFormat?.JPEG ?? 'jpeg', base64: true },
        );
        if (out?.base64) dataUrl = `data:image/jpeg;base64,${out.base64}`;
      } catch {}
      if (!dataUrl && asset.base64) dataUrl = `data:image/jpeg;base64,${asset.base64}`;
      if (!dataUrl) { xalert('Could not read image'); return; }
      if (dataUrl.length > 160000) { xalert('Photo too large', 'Pick a smaller image for your avatar.'); return; }
      store.updateProfile({ photo: dataUrl });
    } catch {
      xalert('Image picking failed on this device');
    }
  };

  const logout = async () => {
    const ok = await xconfirm('Leave the Gooniverse?', 'You will be signed out on this device. Your callsign stays yours — log back in anytime.');
    if (ok) store.logout();
  };

  return (
    <SpaceBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <View>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '900' }}>Profile</Text>
            <Text style={{ color: t.faint, fontSize: 11.5, marginTop: 2 }}>your cosmic identity</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('Settings')} style={[styles.gearBtn, { backgroundColor: t.accentSoft, borderColor: t.accent + '55' }]}>
            <Ionicons name="settings-sharp" size={19} color={t.accent} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 130, paddingHorizontal: 18 }}>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <Pressable onPress={pickPhoto}>
              <Avatar profile={{ ...me, avatarEmoji: emoji, avatarColor: color }} size={104} />
              <View style={[styles.camBadge, { backgroundColor: t.accent, borderColor: t.bg }]}>
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            </Pressable>
            {!!me.photo && (
              <Pressable onPress={() => store.updateProfile({ photo: undefined })} style={{ marginTop: 8 }}>
                <Text style={{ color: t.accent2, fontSize: 12, fontWeight: '700' }}>Remove photo</Text>
              </Pressable>
            )}
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '900', marginTop: 12 }}>{me.name}</Text>
            <View style={[styles.tag, { backgroundColor: t.accentSoft, borderColor: t.accent + '44' }]}>
              <Text style={{ color: t.accent, fontWeight: '800', fontSize: 13 }}>@{me.u}</Text>
            </View>
            <Text style={{ color: t.faint, fontSize: 11.5, marginTop: 6 }}>friends find you with this callsign</Text>
          </View>

          <Text style={[styles.label, { color: t.sub }]}>DISPLAY NAME</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={24}
            placeholder="Display name"
            placeholderTextColor={t.faint}
            style={[styles.input, { backgroundColor: t.inputBg, borderColor: t.border, color: t.text }]}
          />

          <Text style={[styles.label, { color: t.sub }]}>BIO</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            maxLength={120}
            multiline
            placeholder="Short transmission about yourself…"
            placeholderTextColor={t.faint}
            style={[styles.input, { backgroundColor: t.inputBg, borderColor: t.border, color: t.text, minHeight: 70, textAlignVertical: 'top' }]}
          />

          <Text style={[styles.label, { color: t.sub }]}>AVATAR EMOJI</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
            {AVATAR_EMOJIS.map((e) => (
              <Pressable key={e} onPress={() => setEmoji(e)} style={[styles.emojiPick, e === emoji && { backgroundColor: t.accentSoft, borderColor: t.accent }]}>
                <Text style={{ fontSize: 24 }}>{e}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: t.sub }]}>AURA COLOR</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
            {AVATAR_COLORS.map((c) => (
              <Pressable key={c} onPress={() => setColor(c)} style={[styles.colorDot, { backgroundColor: c, borderColor: c === color ? '#fff' : 'transparent', shadowColor: c }]} />
            ))}
          </View>

          {dirty && (
            <Pressable onPress={save} style={[styles.saveBtn, { backgroundColor: t.accent, shadowColor: t.accent }]}>
              <Ionicons name="cloud-upload" size={17} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Save changes</Text>
            </Pressable>
          )}

          <View style={[styles.connCard, { backgroundColor: t.card, borderColor: t.border }]}>
            <View style={[styles.connDot, { backgroundColor: store.conn === 'online' ? t.green : store.conn === 'connecting' ? t.gold : t.red }]} />
            <Text style={{ color: t.sub, fontSize: 12.5, flex: 1 }}>
              {store.conn === 'online'
                ? 'Realtime link active — messages sync across all devices instantly.'
                : store.conn === 'connecting' ? 'Opening a wormhole to the Gooniverse network…' : 'Offline — reconnecting automatically.'}
            </Text>
          </View>

          <Pressable onPress={logout} style={[styles.logoutBtn, { borderColor: t.red + '66', backgroundColor: 'rgba(248,113,113,0.10)' }]}>
            <Ionicons name="log-out" size={18} color={t.red} />
            <Text style={{ color: t.red, fontWeight: '800', fontSize: 14.5 }}>Log out</Text>
          </Pressable>

          <Text style={{ color: t.faint, fontSize: 11, textAlign: 'center', marginTop: 22 }}>
            GOONIVERSITY v1.0 · created & owned by Luzzi 🌌
          </Text>
        </ScrollView>
      </SafeAreaView>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 8 },
  gearBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  camBadge: { position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  tag: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 5, marginTop: 8 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4, marginTop: 20, marginBottom: 8 },
  input: { borderRadius: 15, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, outlineStyle: 'none' } as any,
  emojiPick: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginHorizontal: 3, borderWidth: 1, borderColor: 'transparent' },
  colorDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 2.5, shadowOpacity: 0.7, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  saveBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 16, paddingVertical: 14, marginTop: 22, shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 6 },
  connCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, padding: 13, marginTop: 22 },
  connDot: { width: 9, height: 9, borderRadius: 5 },
  logoutBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, paddingVertical: 13, marginTop: 14 },
});
