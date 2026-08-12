# Building the GOONIVERSITY Android APK

The project is APK-ready (`android.package: com.luzzi.gooniversity`).

```bash
npm install -g eas-cli
eas login                 # Luzzi's Expo account
eas build:configure
eas build -p android --profile preview   # produces an installable .apk
```

`preview` profile builds a standalone APK your friends can sideload.
Messaging, groups, presence, receipts, stickers and photos work as-is —
the realtime backend needs no keys.

Optional upgrades before shipping widely (see BACKEND.md):
- TURN server + react-native-webrtc → guaranteed call audio on native
- Supabase → private, access-controlled message storage
- expo-notifications → push while the app is killed
