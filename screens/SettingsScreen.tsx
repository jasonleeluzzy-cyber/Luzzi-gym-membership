import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import SpaceBackground from '../components/SpaceBackground';
import Avatar from '../components/Avatar';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';

function Row({ icon, label, sub, right, color }: any) {
  const t = useTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: (color || t.accent) + '22' }]}>
        <Ionicons name={icon} size={17} color={color || t.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 14.5, fontWeight: '700' }}>{label}</Text>
        {!!sub && <Text style={{ color: t.sub, fontSize: 11.5, marginTop: 1, lineHeight: 16 }}>{sub}</Text>}
      </View>
      {right}
    </View>
  );
}

export default function SettingsScreen({ navigation }: any) {
  const t = useTheme();
  const store = useStore();
  const s = store.settings;

  const sw = (value: boolean, onChange: (v: boolean) => void) => (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: t.mode === 'dark' ? '#2A2F55' : '#C9CDE8', true: t.accent }}
      thumbColor="#fff"
    />
  );

  return (
    <SpaceBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.hBtn, { backgroundColor: t.card, borderColor: t.border }]}>
            <Ionicons name="chevron-back" size={22} color={t.text} />
          </Pressable>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Settings</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
          <Text style={[styles.section, { color: t.sub }]}>NOTIFICATIONS</Text>
          <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
            <Row icon="notifications" label="Message notifications" sub="In-app banners + system notifications when the app is in the background" right={sw(s.notifications, (v) => store.updateSettings({ notifications: v }))} />
            <Row icon="volume-high" label="Sounds" sub="Soft cosmic ping for new messages and calls" right={sw(s.sounds, (v) => store.updateSettings({ sounds: v }))} />
          </View>

          <Text style={[styles.section, { color: t.sub }]}>APPEARANCE</Text>
          <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
            <Row icon="moon" label="Dark mode" sub="Deep-space theme (recommended for maximum vibes)" right={sw(s.theme === 'dark', (v) => store.updateSettings({ theme: v ? 'dark' : 'light' }))} />
          </View>

          <Text style={[styles.section, { color: t.sub }]}>PRIVACY</Text>
          <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
            <Row icon="checkmark-done" label="Read receipts" sub="Let friends see when you've read their messages" right={sw(s.readReceipts, (v) => store.updateSettings({ readReceipts: v }))} />
            <Row icon="chatbox-ellipses" label="Typing indicator" sub="Show friends when you're typing" right={sw(s.typingIndicator, (v) => store.updateSettings({ typingIndicator: v }))} />
          </View>

          <Text style={[styles.section, { color: t.sub }]}>BLOCKED USERS · {store.blocked.length}</Text>
          <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
            {store.blocked.length === 0 ? (
              <Text style={{ color: t.sub, fontSize: 13, padding: 14, textAlign: 'center' }}>Nobody is blocked. The galaxy is at peace ☮️</Text>
            ) : (
              store.blocked.map((u) => (
                <View key={u} style={styles.row}>
                  <Avatar profile={store.users[u]} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 14, fontWeight: '700' }}>{store.users[u]?.name || u}</Text>
                    <Text style={{ color: t.sub, fontSize: 11.5 }}>@{u}</Text>
                  </View>
                  <Pressable onPress={() => store.unblockUser(u)} style={[styles.unblockBtn, { borderColor: t.green + '66', backgroundColor: t.green + '18' }]}>
                    <Text style={{ color: t.green, fontWeight: '800', fontSize: 12 }}>Unblock</Text>
                  </Pressable>
                </View>
              ))
            )}
          </View>

          <Text style={[styles.section, { color: t.sub }]}>ABOUT</Text>
          <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }]}>
            <Row icon="planet" label="GOONIVERSITY" sub="v1.0 · a private galaxy for the crew · created & owned by Luzzi" color={t.pink} />
            <Row
              icon="shield-checkmark"
              label="Backend & security"
              sub="Realtime messaging runs over encrypted (TLS) websockets on a keyless public broker — zero secret API keys ship inside the app. Message history is stored remotely (retained topics) + cached on-device."
              color={t.green}
            />
            <Row
              icon="construct"
              label="Needs an external service (documented, not faked)"
              sub={'• Guaranteed voice-call audio on APK builds → TURN server + react-native-webrtc\n• Video sharing → Supabase Storage\n• True push notifications when app is killed → expo-notifications + EAS\nSee BACKEND.md in the project for exact hookup steps.'}
              color={t.gold}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 10 },
  hBtn: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  section: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4, marginTop: 18, marginBottom: 6, paddingHorizontal: 22 },
  card: { marginHorizontal: 16, borderRadius: 18, borderWidth: 1, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  unblockBtn: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
});
