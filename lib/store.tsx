// ─── GOONIVERSITY state + realtime engine ───────────────────────────────────

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Backend, ConnStatus, ROOT, T } from './backend';
import {
  UserProfile, Presence, Conversation, ChatMessage, Settings, BannerNotice,
  CallState, DEFAULT_SETTINGS, dmId, rid, msgPreview, ReplyRef,
} from './types';

const K = {
  session: 'goon:session',
  settings: 'goon:settings',
  blocked: 'goon:blocked',
  lastRead: 'goon:lastRead',
  convs: 'goon:convs',
  msgs: 'goon:msgs',
};

function beep() {
  try {
    const Ctx = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 830;
    o.type = 'sine';
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.24);
    setTimeout(() => ctx.close?.(), 500);
  } catch {}
}

function webNotify(title: string, body: string) {
  try {
    const N = (globalThis as any).Notification;
    const doc = (globalThis as any).document;
    if (!N || !doc) return;
    if (N.permission === 'granted' && doc.hidden) new N(title, { body, icon: undefined });
  } catch {}
}

// merge one message into a list (by id), unioning receipt/reaction sets
function mergeMsg(list: ChatMessage[], incoming: ChatMessage): ChatMessage[] {
  const i = list.findIndex((m) => m.id === incoming.id);
  if (i === -1) {
    const out = [...list, incoming];
    out.sort((a, b) => a.ts - b.ts);
    return out;
  }
  const cur = list[i];
  const reactions: Record<string, string[]> = { ...cur.reactions };
  for (const [emo, users] of Object.entries(incoming.reactions || {})) {
    reactions[emo] = Array.from(new Set([...(reactions[emo] || []), ...users]));
  }
  // an explicit reaction-removal is handled separately; history merge is additive
  const merged: ChatMessage = {
    ...cur,
    ...incoming,
    img: incoming.img || cur.img,
    reactions,
    deliveredTo: Array.from(new Set([...(cur.deliveredTo || []), ...(incoming.deliveredTo || [])])),
    readBy: Array.from(new Set([...(cur.readBy || []), ...(incoming.readBy || [])])),
  };
  const out = [...list];
  out[i] = merged;
  return out;
}

function trimForHistory(list: ChatMessage[]): ChatMessage[] {
  let msgs = list.slice(-120);
  // keep image payloads only on the newest few to respect broker packet limits
  const imgIdx = msgs.map((m, i) => (m.img ? i : -1)).filter((i) => i >= 0);
  const keep = new Set(imgIdx.slice(-5));
  msgs = msgs.map((m, i) => (m.img && !keep.has(i) ? { ...m, img: '', text: m.text || '📷 Photo (expired from history)' } : m));
  let json = JSON.stringify(msgs);
  while (json.length > 480000 && msgs.length > 10) {
    msgs = msgs.slice(Math.floor(msgs.length / 2));
    json = JSON.stringify(msgs);
  }
  return msgs;
}

interface StoreShape {
  ready: boolean;
  conn: ConnStatus;
  session: string | null;
  me: UserProfile | null;
  users: Record<string, UserProfile>;
  presence: Record<string, Presence>;
  convs: Record<string, Conversation>;
  messages: Record<string, ChatMessage[]>;
  typing: Record<string, Record<string, number>>;
  lastRead: Record<string, number>;
  settings: Settings;
  blocked: string[];
  banner: BannerNotice | null;
  call: CallState | null;

  login: (u: string, profile: Partial<UserProfile>) => void;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  blockUser: (u: string) => void;
  unblockUser: (u: string) => void;
  dismissBanner: () => void;

  startDM: (peer: string) => string;
  createGroup: (name: string, emoji: string, members: string[]) => string;
  addMembers: (gid: string, users: string[]) => void;
  removeMember: (gid: string, u: string) => void;
  leaveGroup: (gid: string) => void;
  toggleAdmin: (gid: string, u: string) => void;
  renameGroup: (gid: string, name: string, emoji: string) => void;

  sendText: (convId: string, text: string, replyTo?: ReplyRef) => void;
  sendSticker: (convId: string, sticker: string) => void;
  sendImage: (convId: string, dataUrl: string, caption?: string) => void;
  toggleReaction: (convId: string, msgId: string, emoji: string) => void;
  markRead: (convId: string) => void;
  sendTyping: (convId: string) => void;
  setActiveConv: (convId: string | null) => void;
  unreadCount: (convId: string) => number;
  totalUnread: () => number;

  startCall: (peer: string) => void;
  acceptCall: () => void;
  declineCall: () => void;
  hangup: () => void;
  toggleMute: () => void;
}

const StoreContext = createContext<StoreShape>(null as any);
export const useStore = () => useContext(StoreContext);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [, force] = useState(0);
  const refresh = useCallback(() => force((n) => n + 1), []);

  const S = useRef({
    ready: false,
    conn: 'offline' as ConnStatus,
    session: null as string | null,
    me: null as UserProfile | null,
    users: {} as Record<string, UserProfile>,
    presence: {} as Record<string, Presence>,
    convs: {} as Record<string, Conversation>,
    messages: {} as Record<string, ChatMessage[]>,
    typing: {} as Record<string, Record<string, number>>,
    lastRead: {} as Record<string, number>,
    settings: { ...DEFAULT_SETTINGS },
    blocked: [] as string[],
    banner: null as BannerNotice | null,
    call: null as CallState | null,
    activeConv: null as string | null,
  }).current;

  const be = useRef(new Backend()).current;
  const saveTimer = useRef<any>(null);
  const histTimers = useRef<Record<string, any>>({});
  const hb = useRef<any>(null);

  // ── persistence ────────────────────────────────────────────────────────
  const persistSoon = useCallback(() => {
    if (saveTimer.current) return;
    saveTimer.current = setTimeout(async () => {
      saveTimer.current = null;
      try {
        const slim: Record<string, ChatMessage[]> = {};
        for (const [cid, list] of Object.entries(S.messages)) {
          const last = list.slice(-80);
          const imgKeep = new Set(last.map((m, i) => (m.img ? i : -1)).filter((i) => i >= 0).slice(-10));
          slim[cid] = last.map((m, i) => (m.img && !imgKeep.has(i) ? { ...m, img: '' } : m));
        }
        await AsyncStorage.setMany({
          [K.convs]: JSON.stringify(S.convs),
          [K.msgs]: JSON.stringify(slim),
          [K.lastRead]: JSON.stringify(S.lastRead),
        });
      } catch {}
    }, 900);
  }, []);

  const publishHistorySoon = useCallback((convId: string) => {
    if (histTimers.current[convId]) return;
    histTimers.current[convId] = setTimeout(() => {
      delete histTimers.current[convId];
      const list = S.messages[convId] || [];
      if (!list.length) return;
      be.publish(T.history(convId), JSON.stringify({ v: 1, messages: trimForHistory(list) }), true);
    }, 700);
  }, []);

  // ── conversation subscription ──────────────────────────────────────────────
  const subConv = useCallback((convId: string) => {
    be.subscribe(T.history(convId));
    be.subscribe(T.live(convId));
  }, []);

  const unsubConv = useCallback((convId: string) => {
    be.unsubscribe(T.history(convId));
    be.unsubscribe(T.live(convId));
  }, []);

  // ── incoming routing ──────────────────────────────────────────────────────
  const route = useCallback((topic: string, payload: string) => {
    if (!topic.startsWith(ROOT + '/')) return;
    const parts = topic.slice(ROOT.length + 1).split('/');
    let data: any = null;
    if (payload) { try { data = JSON.parse(payload); } catch { return; } }
    if (!data) return;

    if (parts[0] === 'users' && parts[1]) {
      S.users[parts[1]] = data;
      refresh();
      return;
    }

    if (parts[0] === 'presence' && parts[1]) {
      S.presence[parts[1]] = data;
      refresh();
      return;
    }

    if ((parts[0] === 'groups' || parts[0] === 'dm') && parts[1]) {
      const doc: Conversation = { ...data, type: parts[0] === 'dm' ? 'dm' : 'group' };
      const meIn = S.session && doc.members?.includes(S.session);
      const had = !!S.convs[doc.id];
      if (meIn) {
        S.convs[doc.id] = doc;
        subConv(doc.id);
      } else if (had && S.session) {
        // I was removed / left from another device
        delete S.convs[doc.id];
        delete S.messages[doc.id];
        unsubConv(doc.id);
      }
      persistSoon();
      refresh();
      return;
    }

    if (parts[0] === 'conv' && parts[1]) {
      const convId = parts[1];
      if (parts[2] === 'history') {
        const msgs: ChatMessage[] = data.messages || [];
        let list = S.messages[convId] || [];
        for (const m of msgs) list = mergeMsg(list, m);
        S.messages[convId] = list;
        persistSoon();
        refresh();
        return;
      }
      if (parts[2] === 'live') {
        handleLive(convId, data);
        return;
      }
    }

    if (parts[0] === 'calls' && S.session && parts[1] === S.session) {
      handleCallInvite(data);
      return;
    }

    if (parts[0] === 'callsig' && parts[1]) {
      handleCallSig(parts[1], data);
      return;
    }
  }, []);

  const handleLive = useCallback((convId: string, ev: any) => {
    const me = S.session;
    if (!me) return;

    if (ev.type === 'msg' && ev.msg) {
      const m: ChatMessage = ev.msg;
      if (S.blocked.includes(m.from)) return;
      const before = S.messages[convId]?.length || 0;
      S.messages[convId] = mergeMsg(S.messages[convId] || [], m);
      const isNew = (S.messages[convId]?.length || 0) > before;
      if (m.from !== me && isNew) {
        // delivered receipt
        be.publish(T.live(convId), JSON.stringify({ type: 'delivered', msgId: m.id, user: me, convId }));
        // clear their typing state
        if (S.typing[convId]) delete S.typing[convId][m.from];
        // notify
        if (S.settings.notifications && S.activeConv !== convId && m.type !== 'system') {
          const prof = S.users[m.from];
          const conv = S.convs[convId];
          const title = conv?.type === 'group' ? `${conv.emoji || '👥'} ${conv.name}` : `${prof?.name || m.from}`;
          const body = (conv?.type === 'group' ? `${prof?.name || m.from}: ` : '') + msgPreview(m);
          S.banner = { id: m.id, title, body, convId, emoji: prof?.avatarEmoji };
          if (S.settings.sounds) beep();
          webNotify(title, body);
          setTimeout(() => { if (S.banner?.id === m.id) { S.banner = null; refresh(); } }, 4200);
        }
        // auto-read if the conversation is open right now
        if (S.activeConv === convId) {
          S.lastRead[convId] = Date.now();
          if (S.settings.readReceipts) {
            be.publish(T.live(convId), JSON.stringify({ type: 'read', user: me, ts: Date.now(), convId }));
          }
        }
      }
      persistSoon();
      refresh();
      return;
    }

    if (ev.type === 'typing' && ev.user && ev.user !== me) {
      if (!S.typing[convId]) S.typing[convId] = {};
      S.typing[convId][ev.user] = Date.now();
      refresh();
      setTimeout(refresh, 3600);
      return;
    }

    if (ev.type === 'delivered' && ev.user && ev.user !== me) {
      const list = S.messages[convId] || [];
      const i = list.findIndex((m) => m.id === ev.msgId);
      if (i >= 0 && !list[i].deliveredTo.includes(ev.user)) {
        list[i] = { ...list[i], deliveredTo: [...list[i].deliveredTo, ev.user] };
        S.messages[convId] = [...list];
        refresh();
      }
      return;
    }

    if (ev.type === 'read' && ev.user && ev.user !== me) {
      const list = S.messages[convId] || [];
      let changed = false;
      const next = list.map((m) => {
        if (m.from !== ev.user && m.ts <= ev.ts && !m.readBy.includes(ev.user)) {
          changed = true;
          return { ...m, readBy: [...m.readBy, ev.user], deliveredTo: m.deliveredTo.includes(ev.user) ? m.deliveredTo : [...m.deliveredTo, ev.user] };
        }
        return m;
      });
      if (changed) { S.messages[convId] = next; persistSoon(); refresh(); }
      return;
    }

    if (ev.type === 'reaction' && ev.user && ev.msgId) {
      const list = S.messages[convId] || [];
      const i = list.findIndex((m) => m.id === ev.msgId);
      if (i >= 0) {
        const m = list[i];
        const reactions = { ...m.reactions };
        const users = new Set(reactions[ev.emoji] || []);
        if (ev.op === 'remove') users.delete(ev.user); else users.add(ev.user);
        if (users.size) reactions[ev.emoji] = Array.from(users); else delete reactions[ev.emoji];
        list[i] = { ...m, reactions };
        S.messages[convId] = [...list];
        persistSoon();
        refresh();
      }
      return;
    }
  }, []);

  // ── base subscriptions once logged in ────────────────────────────────────────
  const subscribeBase = useCallback((me: string) => {
    be.subscribe(T.usersAll);
    be.subscribe(T.presenceAll);
    be.subscribe(T.groupsAll);
    be.subscribe(T.dmAll);
    be.subscribe(T.calls(me));
    Object.keys(S.convs).forEach(subConv);
  }, []);

  const announcePresence = useCallback((online: boolean) => {
    if (!S.session) return;
    be.publish(T.presence(S.session), JSON.stringify({ online, ts: Date.now() }), true);
    S.presence[S.session] = { online, ts: Date.now() };
  }, []);

  const bootBackend = useCallback((me: string | null) => {
    be.stop();
    be.onMessage = (t, p) => route(t, p);
    be.onStatus = (s) => { S.conn = s; refresh(); };
    be.onReconnected = () => {
      if (S.session && S.me) {
        be.publish(T.user(S.session), JSON.stringify(S.me), true);
        announcePresence(true);
      }
      refresh();
    };
    if (me) {
      be.start(`goon_${me}`, { topic: T.presence(me), payload: JSON.stringify({ online: false, ts: Date.now() }) });
      subscribeBase(me);
    } else {
      be.start('goon_anon', null);
      be.subscribe(T.usersAll);
      be.subscribe(T.presenceAll);
    }
  }, []);

  // ── startup ───────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const got = await AsyncStorage.getMany([K.session, K.settings, K.blocked, K.lastRead, K.convs, K.msgs]);
        const sess = got[K.session], sett = got[K.settings], blk = got[K.blocked], lr = got[K.lastRead], cv = got[K.convs], ms = got[K.msgs];
        if (sett) S.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(sett) };
        if (blk) S.blocked = JSON.parse(blk);
        if (lr) S.lastRead = JSON.parse(lr);
        if (cv) S.convs = JSON.parse(cv);
        if (ms) S.messages = JSON.parse(ms);
        if (sess) {
          const parsed = JSON.parse(sess);
          S.session = parsed.u;
          S.me = parsed.profile;
          if (S.me) S.users[parsed.u] = S.me;
        }
      } catch {}
      S.ready = true;
      bootBackend(S.session);
      refresh();
    })();

    hb.current = setInterval(() => {
      if (S.session && be.status === 'online') announcePresence(true);
    }, 45000);

    return () => {
      clearInterval(hb.current);
      be.stop();
    };
  }, []);

  // ── auth ───────────────────────────────────────────────────────────────────
  const login = useCallback((u: string, patch: Partial<UserProfile>) => {
    const existing = S.users[u];
    const profile: UserProfile = {
      u,
      name: patch.name || existing?.name || u,
      bio: patch.bio ?? existing?.bio ?? '',
      avatarEmoji: patch.avatarEmoji || existing?.avatarEmoji || '👽',
      avatarColor: patch.avatarColor || existing?.avatarColor || '#7C5CFF',
      photo: patch.photo ?? existing?.photo,
      createdAt: existing?.createdAt || Date.now(),
    };
    S.session = u;
    S.me = profile;
    S.users[u] = profile;
    AsyncStorage.setItem(K.session, JSON.stringify({ u, profile }));
    bootBackend(u);
    // profile + presence publish happen in onReconnected, but also try now
    setTimeout(() => {
      be.publish(T.user(u), JSON.stringify(profile), true);
      announcePresence(true);
    }, 600);
    refresh();
  }, []);

  const logout = useCallback(() => {
    announcePresence(false);
    S.session = null;
    S.me = null;
    S.convs = {};
    S.messages = {};
    S.lastRead = {};
    S.call = null;
    AsyncStorage.removeMany([K.session, K.convs, K.msgs, K.lastRead]);
    bootBackend(null);
    refresh();
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    if (!S.session || !S.me) return;
    S.me = { ...S.me, ...patch };
    S.users[S.session] = S.me;
    AsyncStorage.setItem(K.session, JSON.stringify({ u: S.session, profile: S.me }));
    be.publish(T.user(S.session), JSON.stringify(S.me), true);
    refresh();
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    S.settings = { ...S.settings, ...patch };
    AsyncStorage.setItem(K.settings, JSON.stringify(S.settings));
    if (patch.notifications) {
      try {
        const N = (globalThis as any).Notification;
        if (N && N.permission === 'default') N.requestPermission();
      } catch {}
    }
    refresh();
  }, []);

  const blockUser = useCallback((u: string) => {
    if (!S.blocked.includes(u)) S.blocked = [...S.blocked, u];
    AsyncStorage.setItem(K.blocked, JSON.stringify(S.blocked));
    refresh();
  }, []);

  const unblockUser = useCallback((u: string) => {
    S.blocked = S.blocked.filter((x) => x !== u);
    AsyncStorage.setItem(K.blocked, JSON.stringify(S.blocked));
    refresh();
  }, []);

  // ── conversations ───────────────────────────────────────────────────────────
const ensureConv = (doc: Conversation) => {
    S.convs[doc.id] = doc;
    subConv(doc.id);
    persistSoon();
  };

  const startDM = useCallback((peer: string) => {
    const me = S.session!;
    const id = dmId(me, peer);
    if (!S.convs[id]) {
      const doc: Conversation = { id, type: 'dm', members: [me, peer].sort(), createdAt: Date.now() };
      ensureConv(doc);
      be.publish(T.dm(id), JSON.stringify(doc), true);
    }
    refresh();
    return id;
  }, []);

  const sysMsg = (convId: string, text: string) => {
    const m: ChatMessage = {
      id: rid('s_'), convId, from: S.session!, type: 'system', text, ts: Date.now(),
      reactions: {}, deliveredTo: [], readBy: [],
    };
    S.messages[convId] = mergeMsg(S.messages[convId] || [], m);
    be.publish(T.live(convId), JSON.stringify({ type: 'msg', msg: m }));
    publishHistorySoon(convId);
  };

  const createGroup = useCallback((name: string, emoji: string, members: string[]) => {
    const me = S.session!;
    const id = rid('grp_');
    const doc: Conversation = {
      id, type: 'group', name, emoji,
      members: Array.from(new Set([me, ...members])),
      admins: [me], createdBy: me, createdAt: Date.now(),
    };
    ensureConv(doc);
    be.publish(T.group(id), JSON.stringify(doc), true);
    sysMsg(id, `🌌 ${S.me?.name || me} launched this group into orbit`);
    refresh();
    return id;
  }, []);

  const pubGroup = (doc: Conversation) => {
    S.convs[doc.id] = doc;
    be.publish(T.group(doc.id), JSON.stringify(doc), true);
    persistSoon();
    refresh();
  };

  const addMembers = useCallback((gid: string, users: string[]) => {
    const doc = S.convs[gid];
    if (!doc || doc.type !== 'group') return;
    const next = { ...doc, members: Array.from(new Set([...doc.members, ...users])) };
    pubGroup(next);
    sysMsg(gid, `➕ ${S.me?.name} added ${users.map((u) => '@' + u).join(', ')}`);
  }, []);

  const removeMember = useCallback((gid: string, u: string) => {
    const doc = S.convs[gid];
    if (!doc || doc.type !== 'group') return;
    sysMsg(gid, `➖ ${S.me?.name} removed @${u}`);
    const next = { ...doc, members: doc.members.filter((m) => m !== u), admins: (doc.admins || []).filter((m) => m !== u) };
    pubGroup(next);
  }, []);

  const leaveGroup = useCallback((gid: string) => {
    const me = S.session!;
    const doc = S.convs[gid];
    if (!doc || doc.type !== 'group') return;
    sysMsg(gid, `🚪 @${me} left the group`);
    let admins = (doc.admins || []).filter((a) => a !== me);
    const members = doc.members.filter((m) => m !== me);
    if (!admins.length && members.length) admins = [members[0]];
    const next = { ...doc, members, admins };
    be.publish(T.group(gid), JSON.stringify(next), true);
    delete S.convs[gid];
    delete S.messages[gid];
    unsubConv(gid);
    persistSoon();
    refresh();
  }, []);

  const toggleAdmin = useCallback((gid: string, u: string) => {
    const doc = S.convs[gid];
    if (!doc || doc.type !== 'group') return;
    const admins = new Set(doc.admins || []);
    if (admins.has(u)) { admins.delete(u); sysMsg(gid, `🪖 @${u} is no longer an admin`); }
    else { admins.add(u); sysMsg(gid, `👑 @${u} is now an admin`); }
    pubGroup({ ...doc, admins: Array.from(admins) });
  }, []);

  const renameGroup = useCallback((gid: string, name: string, emoji: string) => {
    const doc = S.convs[gid];
    if (!doc || doc.type !== 'group') return;
    pubGroup({ ...doc, name, emoji });
    sysMsg(gid, `✏️ ${S.me?.name} renamed the group to “${emoji} ${name}”`);
  }, []);

  // ── messaging ───────────────────────────────────────────────────────────────
  const emit = (convId: string, m: ChatMessage) => {
    S.messages[convId] = mergeMsg(S.messages[convId] || [], m);
    S.lastRead[convId] = Date.now();
    be.publish(T.live(convId), JSON.stringify({ type: 'msg', msg: m }));
    publishHistorySoon(convId);
    persistSoon();
    refresh();
  };

  const baseMsg = (convId: string, type: ChatMessage['type']): ChatMessage => ({
    id: rid('m_'), convId, from: S.session!, type, ts: Date.now(),
    reactions: {}, deliveredTo: [], readBy: [],
  });

  const sendText = useCallback((convId: string, text: string, replyTo?: ReplyRef) => {
    const m = { ...baseMsg(convId, 'text'), text: text.slice(0, 4000), replyTo };
    emit(convId, m);
  }, []);

  const sendSticker = useCallback((convId: string, sticker: string) => {
    emit(convId, { ...baseMsg(convId, 'sticker'), sticker });
  }, []);

  const sendImage = useCallback((convId: string, dataUrl: string, caption?: string) => {
    emit(convId, { ...baseMsg(convId, 'image'), img: dataUrl, text: caption });
  }, []);

  const toggleReaction = useCallback((convId: string, msgId: string, emoji: string) => {
    const me = S.session!;
    const list = S.messages[convId] || [];
    const i = list.findIndex((m) => m.id === msgId);
    if (i < 0) return;
    const m = list[i];
    const users = new Set(m.reactions[emoji] || []);
    const removing = users.has(me);
    if (removing) users.delete(me); else users.add(me);
    const reactions = { ...m.reactions };
    if (users.size) reactions[emoji] = Array.from(users); else delete reactions[emoji];
    list[i] = { ...m, reactions };
    S.messages[convId] = [...list];
    be.publish(T.live(convId), JSON.stringify({ type: 'reaction', msgId, emoji, user: me, op: removing ? 'remove' : 'add', convId }));
    publishHistorySoon(convId);
    persistSoon();
    refresh();
  }, []);

  const markRead = useCallback((convId: string) => {
    const me = S.session!;
    S.lastRead[convId] = Date.now();
    const list = S.messages[convId] || [];
    const hasUnreadFromOthers = list.some((m) => m.from !== me && !m.readBy.includes(me));
    if (hasUnreadFromOthers) {
      S.messages[convId] = list.map((m) => (m.from !== me && !m.readBy.includes(me) ? { ...m, readBy: [...m.readBy, me] } : m));
      if (S.settings.readReceipts) {
        be.publish(T.live(convId), JSON.stringify({ type: 'read', user: me, ts: Date.now(), convId }));
        publishHistorySoon(convId);
      }
    }
    persistSoon();
    refresh();
  }, []);

  const lastTypingSent = useRef<Record<string, number>>({});
  const sendTyping = useCallback((convId: string) => {
    if (!S.settings.typingIndicator) return;
    const now = Date.now();
    if ((lastTypingSent.current[convId] || 0) > now - 2200) return;
    lastTypingSent.current[convId] = now;
    be.publish(T.live(convId), JSON.stringify({ type: 'typing', user: S.session, convId }), false, 0);
  }, []);

  const setActiveConv = useCallback((convId: string | null) => {
    S.activeConv = convId;
  }, []);

  const unreadCount = useCallback((convId: string) => {
    const me = S.session;
    if (!me) return 0;
    const last = S.lastRead[convId] || 0;
    return (S.messages[convId] || []).filter((m) => m.ts > last && m.from !== me && m.type !== 'system').length;
  }, []);

  const totalUnread = useCallback(() => {
    return Object.keys(S.convs).reduce((acc, id) => acc + unreadCount(id), 0);
  }, []);

  // ── CALLS ──────────────────────────────────────────────────────────────────
  // Signaling runs over the realtime backend (works everywhere).
  // Audio transport uses WebRTC where the platform provides it (browser/PWA).
  // On a bare Android APK, react-native-webrtc + a TURN server must be added —
  // see BACKEND.md. The app is honest about this in the call screen.
  const pc = useRef<any>(null);
  const localStream = useRef<any>(null);
  const remoteAudio = useRef<any>(null);
  const pendingIce = useRef<any[]>([]);
  const callTimer = useRef<any>(null);

  const setCall = (c: CallState | null) => { S.call = c; refresh(); };

  const sig = (callId: string, data: any) => {
    be.publish(T.callSig(callId), JSON.stringify({ ...data, user: S.session }));
  };

  const rtcSupported = () => {
    const g: any = globalThis as any;
    return !!(g.RTCPeerConnection && g.navigator?.mediaDevices?.getUserMedia);
  };

  const cleanupMedia = () => {
    try { pc.current?.close(); } catch {}
    pc.current = null;
    try { localStream.current?.getTracks?.().forEach((t: any) => t.stop()); } catch {}
    localStream.current = null;
    try { if (remoteAudio.current) { remoteAudio.current.srcObject = null; remoteAudio.current = null; } } catch {}
    pendingIce.current = [];
    if (callTimer.current) { clearTimeout(callTimer.current); callTimer.current = null; }
  };

  const logCall = (peer: string, text: string) => {
    const convId = startDM(peer);
    const m: ChatMessage = { ...baseMsg(convId, 'call'), text };
    emit(convId, m);
  };

  const endCall = (reason: string, notifyPeer: boolean) => {
    const c = S.call;
    if (!c) return;
    if (notifyPeer) sig(c.id, { type: 'end', reason });
    cleanupMedia();
    const dur = c.startedAt ? Math.floor((Date.now() - c.startedAt) / 1000) : 0;
    if (c.status === 'active' && dur > 0) {
      logCall(c.peer, `Voice call · ${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`);
    } else if (c.direction === 'out') {
      logCall(c.peer, reason === 'declined' ? 'Call declined' : 'Missed voice call');
    }
    setCall({ ...c, status: 'ended', endReason: reason });
    setTimeout(() => { be.unsubscribe(T.callSig(c.id)); if (S.call?.id === c.id) setCall(null); }, 1800);
  };

  const activateMediaFallback = (note: string) => {
    const c = S.call;
    if (!c || c.status === 'active' || c.status === 'ended') return;
    setCall({ ...c, status: 'active', startedAt: Date.now(), mediaReady: false, mediaNote: note });
  };

  const initWebRTC = async (isCaller: boolean, callId: string) => {
    if (!rtcSupported()) {
      activateMediaFallback('Signaling connected. Live audio on this platform needs react-native-webrtc + a TURN server — see BACKEND.md.');
      return;
    }
    try {
      const g: any = globalThis as any;
      const stream = await g.navigator.mediaDevices.getUserMedia({ audio: true });
      localStream.current = stream;
      const peer = new g.RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] });
      pc.current = peer;
      stream.getTracks().forEach((t: any) => peer.addTrack(t, stream));
      peer.onicecandidate = (e: any) => { if (e.candidate) sig(callId, { type: 'ice', cand: e.candidate }); };
      peer.ontrack = (e: any) => {
        try {
          const AudioCls = g.Audio;
          if (AudioCls) {
            remoteAudio.current = new AudioCls();
            remoteAudio.current.srcObject = e.streams[0];
            remoteAudio.current.autoplay = true;
            remoteAudio.current.play?.().catch(() => {});
          }
        } catch {}
      };
      peer.onconnectionstatechange = () => {
        if (peer.connectionState === 'connected') {
          const c = S.call;
          if (c) setCall({ ...c, status: 'active', startedAt: c.startedAt || Date.now(), mediaReady: true, mediaNote: undefined });
        }
        if (peer.connectionState === 'failed') {
          activateMediaFallback('Direct audio failed on this network — a TURN relay server is required for full reliability (see BACKEND.md).');
        }
      };
      if (isCaller) {
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        sig(callId, { type: 'offer', sdp: offer });
      }
      // safety: if no connection after 14s, be honest
      callTimer.current = setTimeout(() => {
        if (S.call && S.call.status === 'connecting') {
          activateMediaFallback('Audio path could not traverse this network — add a TURN server for guaranteed connectivity (see BACKEND.md).');
        }
      }, 14000);
    } catch (e) {
      activateMediaFallback('Microphone unavailable — signaling is connected, audio needs mic permission + WebRTC support.');
    }
  };

  const handleCallInvite = (data: any) => {
    if (data.type !== 'invite' || !data.from || !data.callId) return;
    if (S.blocked.includes(data.from)) return;
    if (S.call) {
      be.publish(T.callSig(data.callId), JSON.stringify({ type: 'end', reason: 'busy', user: S.session }));
      return;
    }
    be.subscribe(T.callSig(data.callId));
    setCall({ id: data.callId, peer: data.from, direction: 'in', status: 'ringing-in', muted: false, mediaReady: false });
    if (S.settings.sounds) beep();
    webNotify(`📞 Incoming call`, `@${data.from} is calling you on Gooniversity`);
    callTimer.current = setTimeout(() => {
      if (S.call?.id === data.callId && S.call.status === 'ringing-in') endCall('missed', true);
    }, 45000);
  };

  const handleCallSig = async (callId: string, data: any) => {
    const c = S.call;
    if (!c || c.id !== callId || data.user === S.session) return;
    if (data.type === 'accept' && c.direction === 'out') {
      setCall({ ...c, status: 'connecting' });
      initWebRTC(true, callId);
      return;
    }
    if (data.type === 'offer' && pc.current == null && c.direction === 'in') {
      if (!rtcSupported()) return; // fallback already active
      await initWebRTC(false, callId);
      try {
        await pc.current.setRemoteDescription(data.sdp);
        for (const cand of pendingIce.current) { try { await pc.current.addIceCandidate(cand); } catch {} }
        pendingIce.current = [];
        const answer = await pc.current.createAnswer();
        await pc.current.setLocalDescription(answer);
        sig(callId, { type: 'answer', sdp: answer });
      } catch {}
      return;
    }
    if (data.type === 'answer' && pc.current) {
      try {
        await pc.current.setRemoteDescription(data.sdp);
        for (const cand of pendingIce.current) { try { await pc.current.addIceCandidate(cand); } catch {} }
        pendingIce.current = [];
      } catch {}
      return;
    }
    if (data.type === 'ice') {
      if (pc.current?.remoteDescription) {
        try { await pc.current.addIceCandidate(data.cand); } catch {}
      } else {
        pendingIce.current.push(data.cand);
      }
      return;
    }
    if (data.type === 'end') {
      cleanupMedia();
      const dur = c.startedAt ? Math.floor((Date.now() - c.startedAt) / 1000) : 0;
      if (c.status === 'active' && dur > 0 && c.direction === 'out') {
        logCall(c.peer, `Voice call · ${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`);
      }
      setCall({ ...c, status: 'ended', endReason: data.reason || 'ended' });
      setTimeout(() => { be.unsubscribe(T.callSig(callId)); if (S.call?.id === callId) setCall(null); }, 1800);
    }
  };

  const startCall = useCallback((peer: string) => {
    if (S.call) return;
    const callId = rid('call_');
    be.subscribe(T.callSig(callId));
    setCall({ id: callId, peer, direction: 'out', status: 'ringing-out', muted: false, mediaReady: false });
    be.publish(T.calls(peer), JSON.stringify({ type: 'invite', from: S.session, callId }));
    callTimer.current = setTimeout(() => {
      if (S.call?.id === callId && S.call.status === 'ringing-out') endCall('no-answer', true);
    }, 40000);
  }, []);

  const acceptCall = useCallback(() => {
    const c = S.call;
    if (!c || c.status !== 'ringing-in') return;
    if (callTimer.current) { clearTimeout(callTimer.current); callTimer.current = null; }
    setCall({ ...c, status: 'connecting' });
    sig(c.id, { type: 'accept' });
    if (!rtcSupported()) {
      activateMediaFallback('Signaling connected. Live audio on this platform needs react-native-webrtc + a TURN server — see BACKEND.md.');
    }
  }, []);

  const declineCall = useCallback(() => endCall('declined', true), []);
  const hangup = useCallback(() => endCall('ended', true), []);

  const toggleMute = useCallback(() => {
    const c = S.call;
    if (!c) return;
    const muted = !c.muted;
    try { localStream.current?.getAudioTracks?.().forEach((t: any) => (t.enabled = !muted)); } catch {}
    setCall({ ...c, muted });
  }, []);

  const dismissBanner = useCallback(() => { S.banner = null; refresh(); }, []);

  const value: StoreShape = {
    ready: S.ready, conn: S.conn, session: S.session, me: S.me,
    users: S.users, presence: S.presence, convs: S.convs, messages: S.messages,
    typing: S.typing, lastRead: S.lastRead, settings: S.settings, blocked: S.blocked,
    banner: S.banner, call: S.call,
    login, logout, updateProfile, updateSettings, blockUser, unblockUser, dismissBanner,
    startDM, createGroup, addMembers, removeMember, leaveGroup, toggleAdmin, renameGroup,
    sendText, sendSticker, sendImage, toggleReaction, markRead, sendTyping,
    setActiveConv, unreadCount, totalUnread,
    startCall, acceptCall, declineCall, hangup, toggleMute,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function timeAgo(ts: number): string {
  const d = Date.now() - ts;
  if (d < 60000) return 'now';
  if (d < 3600000) return Math.floor(d / 60000) + 'm';
  if (d < 86400000) return Math.floor(d / 3600000) + 'h';
  return Math.floor(d / 86400000) + 'd';
}

export function clock(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${m} ${ap}`;
}
