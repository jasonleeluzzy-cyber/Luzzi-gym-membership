# GOONIVERSITY — Backend Architecture (honest edition)

Created & owned by **Luzzi**. Built as a private messenger for friends.

## What works RIGHT NOW, with zero configuration

| Feature | Status | How |
|---|---|---|
| Realtime messaging between devices | ✅ live | MQTT over TLS websockets (`wss://broker.emqx.io:8084/mqtt`, fallback HiveMQ) |
| Username-only accounts | ✅ live | Retained profile documents on the `gooniversity/luzzi/v1/users/#` topic tree |
| Group chats, admins, add/remove/leave | ✅ live | Retained group documents, admin-gated actions in the client |
| Persistent message history | ✅ live | MQTT retained history blobs (last ~120 msgs/chat) + AsyncStorage device cache |
| Delivered / read receipts, typing, presence | ✅ live | Lightweight live events + MQTT Last-Will for instant offline detection |
| Reactions, replies, emojis, stickers | ✅ live | Message metadata synced through the same pipeline |
| Photo sharing | ✅ live | Client-side resize/compress → inline base64 (kept small on purpose) |
| In-app + browser notifications | ✅ live | Banner system + Web Notification API when tab is hidden |
| Voice call **signaling** (ring/accept/decline/hangup/busy) | ✅ live | Realtime call topics — works device-to-device today |
| Voice call **audio** | ⚠️ partial | WebRTC + Google STUN where the platform provides WebRTC (browsers/PWA). See below. |

**No secret API keys ship inside the app.** The broker is keyless and public;
all app data lives under a namespaced topic tree. That is a deliberate,
honest trade-off for a free friends-only network: treat it like a group chat
on a shared frequency — fine for the crew, not for state secrets.

## What needs an external service (documented, never faked)

1. **Guaranteed voice-call audio on the Android APK**
   - Signaling already works. For audio on native builds add:
     - `react-native-webrtc` (config plugin, needs a dev build — not Expo Go)
     - A TURN relay (free tiers: Metered.ca / Twilio NTS / Xirsys)
   - Wire-up point: `lib/store.tsx` → `initWebRTC()` — add your TURN entry to
     `iceServers` and swap the browser `RTCPeerConnection` for the
     react-native-webrtc import. The rest of the call flow is done.

2. **Video sharing** — inline base64 is intentionally capped for reliability.
   Add Supabase Storage (or any S3) and replace `sendImage`'s data-url with an
   uploaded file URL. Hook point: `screens/ChatScreen.tsx` → `attachImage/attachVideo`.

3. **Push notifications when the app is fully killed** — add `expo-notifications`
   + EAS credentials. In-app banners + web notifications already work.

## Production upgrade path: Supabase

The entire store talks to one tiny transport (`lib/backend.ts`: `subscribe`,
`publish`, retained docs). To move to Supabase (private rows + RLS):

```sql
create table users    (u text primary key, doc jsonb, updated_at timestamptz);
create table convs    (id text primary key, type text, doc jsonb);
create table messages (id text primary key, conv_id text, doc jsonb, ts bigint);
-- realtime: enable on all three tables; RLS: members-only policies
```

Swap `Backend` for a Supabase adapter with the same four methods, put the
(publishable) anon key in `app.json > extra`, keep the service key on the
server only. Nothing else in the app changes.

## Trust model

Username-only entry means friends trust each other not to impersonate.
That is exactly the requested design (no email/password/OAuth). If a stranger
finds the app, block them in Settings → Privacy.
