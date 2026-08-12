import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import { useStore } from '../lib/store';
import { useTheme, AVATAR_COLORS, AVATAR_EMOJIS } from '../lib/theme';
import { xalert } from '../lib/ui';

export default function OnboardingScreen() {
  const t = useTheme();
  const store = useStore();
  const [step, setStep] = useState<'username' | 'exists' | 'profile'>('username');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('👽');
  const [color, setColor] = useState('#7C5CFF');
  const [checking, setChecking] = useState(false);

  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  const valid = clean.length >= 3 && clean.length <= 20;

  const check = async () => {
    if (!valid) {
      xalert('Pick a callsign', 'Usernames are 3–20 characters: letters, numbers and _');
      return;
    }
    setChecking(true);
    // wait for the realtime link + retained user directory to arrive
    const t0 = Date.now();
    let onlineAt = store.conn === 'online' ? Date.now() : 0;
    while (Date.now() - t0 < 12000) {
      if (store.conn === 'online') {
        if (!onlineAt) onlineAt = Date.now();
        if (Date.now() - onlineAt > 1600) break;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    setChecking(false);
    if (store.conn !== 'online') {
      xalert('Lost in space 🛸', 'Could not reach the Gooniverse network. Check your internet connection and try again.');
      return;
    }
    if (store.users[clean]) setStep('exists');
    else {
      setName(clean.charAt(0).toUpperCase() + clean.slice(1));
      setStep('profile');
    }
  };

  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -12] });
  const existing = store.users[clean];

  return (
    <SpaceBackground intensity={1.6}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <Animated.View style={{ alignItems: 'center', transform: [{ translateY }] }}>
              <View style={[styles.logoOrb, { borderColor: t.accent + '66', shadowColor: t.accent }]}>
                <Text style={{ fontSize: 54 }}>🛸</Text>
              </View>
              <Text style={[styles.logo, { color: t.text, textShadowColor: t.accent }]}>GOONIVERSITY</Text>
              <Text style={{ color: t.accent2, letterSpacing: 4, fontSize: 11, fontWeight: '700', marginTop: 4 }}>
                A PRIVATE GALAXY · BY LUZZI
              </Text>
            </Animated.View>

            <View style={{ height: 44 }} />

            {step === 'username' && (
              <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
                <Text style={[styles.title, { color: t.text }]}>Choose your callsign</Text>
                <Text style={{ color: t.sub, fontSize: 13, marginBottom: 16, lineHeight: 19 }}>
                  One unique username is all you need. No email, no password — your device remembers you.
                </Text>
                <View style={[styles.inputRow, { backgroundColor: t.inputBg, borderColor: t.border }]}>
                  <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>@</Text>
                  <TextInput
                    value={username}
                    onChangeText={setUsername}
                    placeholder="spacegoon"
                    placeholderTextColor={t.faint}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={20}
                    returnKeyType="go"
                    onSubmitEditing={check}
                    style={[styles.input, { color: t.text }]}
                  />
                </View>
                <Pressable onPress={check} disabled={checking} style={[styles.btn, { backgroundColor: t.accent, shadowColor: t.accent, opacity: checking ? 0.7 : 1 }]}>
                  {checking ? (
                    <>
                      <ActivityIndicator color="#fff" size="small" />
                      <Text style={styles.btnText}>Contacting the mothership…</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="rocket" size={17} color="#fff" />
                      <Text style={styles.btnText}>Enter the Gooniverse</Text>
                    </>
                  )}
                </Pressable>
                <View style={styles.connRow}>
                  <View style={[styles.connDot, { backgroundColor: store.conn === 'online' ? t.green : store.conn === 'connecting' ? t.gold : t.red }]} />
                  <Text style={{ color: t.faint, fontSize: 11 }}>
                    {store.conn === 'online' ? 'Realtime link established' : store.conn === 'connecting' ? 'Opening a wormhole…' : 'Offline — reconnecting'}
                  </Text>
                </View>
              </View>
            )}

            {step === 'exists' && existing && (
              <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
                <Text style={{ fontSize: 44, textAlign: 'center' }}>{existing.avatarEmoji}</Text>
                <Text style={[styles.title, { color: t.text, textAlign: 'center', marginTop: 8 }]}>@{clean} already exists</Text>
                <Text style={{ color: t.sub, fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 18 }}>
                  {existing.name} is already flying under this callsign. Is that you logging in from a new device?
                </Text>
                <Pressable onPress={() => store.login(clean, {})} style={[styles.btn, { backgroundColor: t.accent, shadowColor: t.accent }]}>
                  <Ionicons name="planet" size={17} color="#fff" />
                  <Text style={styles.btnText}>Yes — welcome me back</Text>
                </Pressable>
                <Pressable onPress={() => setStep('username')} style={{ paddingVertical: 12, alignItems: 'center' }}>
                  <Text style={{ color: t.accent2, fontWeight: '700', fontSize: 13 }}>No, pick a different callsign</Text>
                </Pressable>
              </View>
            )}

            {step === 'profile' && (
              <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
                <Text style={[styles.title, { color: t.text }]}>Build your space identity</Text>
                <Text style={{ color: t.sub, fontSize: 13, marginBottom: 14 }}>@{clean} · claimed just for you</Text>

                <View style={{ alignItems: 'center', marginBottom: 14 }}>
                  <View style={[styles.bigAvatar, { backgroundColor: color + '33', borderColor: color, shadowColor: color }]}>
                    <Text style={{ fontSize: 44 }}>{emoji}</Text>
                  </View>
                </View>

                <Text style={[styles.label, { color: t.sub }]}>DISPLAY NAME</Text>
                <View style={[styles.inputRow, { backgroundColor: t.inputBg, borderColor: t.border }]}>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Star Lord"
                    placeholderTextColor={t.faint}
                    maxLength={24}
                    style={[styles.input, { color: t.text }]}
                  />
                </View>

                <Text style={[styles.label, { color: t.sub, marginTop: 14 }]}>AVATAR</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
                  {AVATAR_EMOJIS.map((e) => (
                    <Pressable key={e} onPress={() => setEmoji(e)} style={[styles.emojiPick, e === emoji && { backgroundColor: t.accentSoft, borderColor: t.accent }]}>
                      <Text style={{ fontSize: 24 }}>{e}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <Text style={[styles.label, { color: t.sub, marginTop: 14 }]}>AURA COLOR</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {AVATAR_COLORS.map((c) => (
                    <Pressable
                      key={c}
                      onPress={() => setColor(c)}
                      style={[styles.colorDot, { backgroundColor: c, borderColor: c === color ? '#fff' : 'transparent', shadowColor: c }]}
                    />
                  ))}
                </View>

                <Pressable
                  onPress={() => store.login(clean, { name: name.trim() || clean, avatarEmoji: emoji, avatarColor: color })}
                  style={[styles.btn, { backgroundColor: t.accent, shadowColor: t.accent, marginTop: 20 }]}
                >
                  <Ionicons name="sparkles" size={17} color="#fff" />
                  <Text style={styles.btnText}>Launch 🚀</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 60 },
  logoOrb: {
    width: 110, height: 110, borderRadius: 55, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(124,92,255,0.12)',
    shadowOpacity: 0.8, shadowRadius: 30, shadowOffset: { width: 0, height: 0 }, elevation: 12, marginBottom: 18,
  },
  logo: { fontSize: 30, fontWeight: '900', letterSpacing: 5, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },
  card: { borderRadius: 26, borderWidth: 1, padding: 22, maxWidth: 460, width: '100%', alignSelf: 'center' },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, gap: 6 },
  input: { flex: 1, fontSize: 16, paddingVertical: 13, outlineStyle: 'none' } as any,
  btn: {
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: 16, paddingVertical: 14, marginTop: 16,
    shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 5 }, elevation: 6,
  },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  connRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', marginTop: 14 },
  connDot: { width: 7, height: 7, borderRadius: 4 },
  bigAvatar: {
    width: 92, height: 92, borderRadius: 46, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.7, shadowRadius: 20, shadowOffset: { width: 0, height: 0 }, elevation: 8,
  },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4, marginBottom: 8 },
  emojiPick: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginHorizontal: 3, borderWidth: 1, borderColor: 'transparent' },
  colorDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 2.5, shadowOpacity: 0.7, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
});
