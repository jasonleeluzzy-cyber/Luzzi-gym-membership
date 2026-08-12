// ─── GOONIVERSITY core types ────────────────────────────────────────────────

export interface UserProfile {
  u: string;              // unique username (lowercase)
  name: string;           // display name
  bio: string;
  avatarEmoji: string;    // fallback avatar
  avatarColor: string;
  photo?: string;         // small base64 data-url (optional)
  createdAt: number;
}

export interface Presence {
  online: boolean;
  ts: number;
}

export type ConvType = 'dm' | 'group';

export interface Conversation {
  id: string;
  type: ConvType;
  members: string[];
  name?: string;          // groups only
  emoji?: string;         // groups only
  admins?: string[];      // groups only
  createdBy?: string;
  createdAt: number;
}

export type MessageType = 'text' | 'sticker' | 'image' | 'system' | 'call';

export interface ReplyRef {
  id: string;
  from: string;
  preview: string;
}

export interface ChatMessage {
  id: string;
  convId: string;
  from: string;
  type: MessageType;
  text?: string;
  sticker?: string;
  img?: string;           // base64 data-url
  replyTo?: ReplyRef;
  ts: number;
  reactions: Record<string, string[]>;  // emoji -> usernames
  deliveredTo: string[];
  readBy: string[];
}

export interface Settings {
  notifications: boolean;
  sounds: boolean;
  readReceipts: boolean;
  typingIndicator: boolean;
  theme: 'dark' | 'light';
}

export interface BannerNotice {
  id: string;
  title: string;
  body: string;
  convId?: string;
  emoji?: string;
}

export type CallStatus = 'ringing-out' | 'ringing-in' | 'connecting' | 'active' | 'ended';

export interface CallState {
  id: string;
  peer: string;
  direction: 'in' | 'out';
  status: CallStatus;
  startedAt?: number;
  muted: boolean;
  mediaReady: boolean;      // true when real WebRTC audio is flowing
  mediaNote?: string;       // explanation when media transport is unavailable
  endReason?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  notifications: true,
  sounds: true,
  readReceipts: true,
  typingIndicator: true,
  theme: 'dark',
};

export function dmId(a: string, b: string): string {
  return 'dm_' + [a, b].sort().join('__');
}

export function rid(prefix = ''): string {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function msgPreview(m: ChatMessage): string {
  if (m.type === 'text') return m.text || '';
  if (m.type === 'sticker') return m.sticker + ' sticker';
  if (m.type === 'image') return '📷 Photo';
  if (m.type === 'call') return '📞 ' + (m.text || 'Call');
  return m.text || '';
}
