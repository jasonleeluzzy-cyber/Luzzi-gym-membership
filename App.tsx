import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, createNavigationContainerRef, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { StoreProvider, useStore } from './lib/store';
import { ThemeProvider, useTheme } from './lib/theme';
import SpaceBackground from './components/SpaceBackground';
import Banner from './components/Banner';
import CallOverlay from './components/CallOverlay';

import OnboardingScreen from './screens/OnboardingScreen';
import ChatsScreen from './screens/ChatsScreen';
import GroupsScreen from './screens/GroupsScreen';
import ChillOutScreen from './screens/ChillOutScreen';
import ProfileScreen from './screens/ProfileScreen';
import ChatScreen from './screens/ChatScreen';
import NewChatScreen from './screens/NewChatScreen';
import NewGroupScreen from './screens/NewGroupScreen';
import GroupInfoScreen from './screens/GroupInfoScreen';
import SettingsScreen from './screens/SettingsScreen';

const navigationRef = createNavigationContainerRef<any>();
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function Tabs() {
  const t = useTheme();
  const store = useStore();
  const dmUnread = Object.values(store.convs).filter((c) => c.type === 'dm').reduce((a, c) => a + store.unreadCount(c.id), 0);
  const grpUnread = Object.values(store.convs).filter((c) => c.type === 'group').reduce((a, c) => a + store.unreadCount(c.id), 0);

  const badge = (n: number) => (n > 0 ? (n > 99 ? '99+' : n) : undefined);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: t.tabBg,
          borderTopColor: t.border,
          borderTopWidth: 1,
          height: Platform.OS === 'web' ? 66 : 82,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'web' ? 10 : 26,
        },
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.faint,
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.3 },
        tabBarBadgeStyle: { backgroundColor: t.pink, color: '#fff', fontSize: 10, fontWeight: '800' },
      }}
    >
      <Tab.Screen
        name="Chats"
        component={ChatsScreen}
        options={{
          tabBarBadge: badge(dmUnread) as any,
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'chatbubbles' : 'chatbubbles-outline'} size={23} color={color} />,
        }}
      />
      <Tab.Screen
        name="Groups"
        component={GroupsScreen}
        options={{
          tabBarBadge: badge(grpUnread) as any,
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'planet' : 'planet-outline'} size={23} color={color} />,
        }}
      />
      <Tab.Screen
        name="Chill Out"
        component={ChillOutScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'sparkles' : 'sparkles-outline'} size={23} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={24} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

function Splash() {
  const t = useTheme();
  return (
    <SpaceBackground intensity={1.5}>
      <View style={styles.splash}>
        <Text style={{ fontSize: 60 }}>🛸</Text>
        <Text style={[styles.splashLogo, { color: t.text, textShadowColor: t.accent }]}>GOONIVERSITY</Text>
        <Text style={{ color: t.accent2, letterSpacing: 4, fontSize: 10.5, fontWeight: '700', marginTop: 6 }}>WARMING UP THE WARP DRIVE…</Text>
      </View>
    </SpaceBackground>
  );
}

function ThemedApp() {
  const store = useStore();
  const t = useTheme();

  useEffect(() => {
    try {
      const doc = (globalThis as any).document;
      if (doc) doc.title = 'GOONIVERSITY 🛸';
    } catch {}
  }, []);

  if (!store.ready) return <Splash />;

  const navTheme = {
    ...DefaultTheme,
    dark: t.mode === 'dark',
    colors: { ...DefaultTheme.colors, background: t.bg, card: t.bg, text: t.text, primary: t.accent, border: 'transparent' },
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {store.session ? (
        <NavigationContainer ref={navigationRef} theme={navTheme}>
          <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: t.bg } }}>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="Chat" component={ChatScreen} />
            <Stack.Screen name="NewChat" component={NewChatScreen} />
            <Stack.Screen name="NewGroup" component={NewGroupScreen} />
            <Stack.Screen name="GroupInfo" component={GroupInfoScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <OnboardingScreen />
      )}

      {store.banner && store.session && (
        <Banner
          notice={store.banner}
          onDismiss={store.dismissBanner}
          onPress={() => {
            const convId = store.banner?.convId;
            store.dismissBanner();
            if (convId && navigationRef.isReady()) navigationRef.navigate('Chat', { convId });
          }}
        />
      )}
      {store.call && <CallOverlay />}
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
    </View>
  );
}

function Shell() {
  const store = useStore();
  return (
    <ThemeProvider mode={store.settings.theme}>
      <ThemedApp />
    </ThemeProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ ...Ionicons.font });
  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  splashLogo: { fontSize: 28, fontWeight: '900', letterSpacing: 5, marginTop: 14, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },
});
