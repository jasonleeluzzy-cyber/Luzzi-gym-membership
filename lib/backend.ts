// ─── GOONIVERSITY realtime backend ──────────────────────────────────────────
//
// Transport: MQTT over secure WebSockets (works on Android, iOS and web).
// The public EMQX broker requires NO api keys / secrets, so nothing sensitive
// ever ships inside the APK. All app data lives under a namespaced topic tree
// and message history is persisted with MQTT retained messages + on-device
// AsyncStorage cache.
//
// Production upgrade path (documented in BACKEND.md): swap this adapter for
// lib/supabase.ts — the store only talks to this small interface.

import Paho from 'paho-mqtt';

// Paho requires a localStorage-like store (present on web; polyfilled for native)
(() => {
  const g: any = globalThis as any;
  if (!g.localStorage) {
    const mem: Record<string, string> = {};
    g.localStorage = {
      setItem: (k: string, v: string) => { mem[k] = String(v); },
      getItem: (k: string) => (k in mem ? mem[k] : null),
      removeItem: (k: string) => { delete mem[k]; },
      key: (i: number) => Object.keys(mem)[i] ?? null,
      clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); },
      get length() { return Object.keys(mem).length; },
    };
  }
})();

export const ROOT = 'gooniversity/luzzi/v1';

const BROKERS = [
  { host: 'broker.emqx.io', port: 8084, path: '/mqtt' },
  { host: 'broker.hivemq.com', port: 8884, path: '/mqtt' },
];

export type ConnStatus = 'connecting' | 'online' | 'offline';
export type TopicHandler = (topic: string, payload: string, retained: boolean) => void;

export class Backend {
  private client: any = null;
  private subs = new Set<string>();
  private brokerIdx = 0;
  private clientId = '';
  private will: { topic: string; payload: string } | null = null;
  private retryTimer: any = null;
  private alive = false;

  status: ConnStatus = 'offline';
  onMessage: TopicHandler = () => {};
  onStatus: (s: ConnStatus) => void = () => {};
  onReconnected: () => void = () => {};

  start(clientId: string, will: { topic: string; payload: string } | null) {
    this.clientId = clientId;
    this.will = will;
    this.alive = true;
    this.connect();
  }

  private setStatus(s: ConnStatus) {
    this.status = s;
    this.onStatus(s);
  }

  private connect() {
    if (!this.alive) return;
    const b = BROKERS[this.brokerIdx % BROKERS.length];
    this.setStatus('connecting');
    try {
      const client = new Paho.Client(b.host, b.port, b.path, this.clientId + '_' + Math.random().toString(36).slice(2, 6));
      this.client = client;

      client.onMessageArrived = (m: any) => {
        try {
          this.onMessage(m.destinationName, m.payloadString, !!m.retained);
        } catch (e) {
          console.warn('[backend] handler error', e);
        }
      };

      client.onConnectionLost = () => {
        if (!this.alive) return;
        this.setStatus('offline');
        this.scheduleRetry();
      };

      const opts: any = {
        useSSL: true,
        timeout: 8,
        keepAliveInterval: 40,
        cleanSession: true,
        mqttVersion: 4,
        onSuccess: () => {
          if (!this.alive) return;
          this.setStatus('online');
          // re-subscribe everything
          this.subs.forEach((t) => {
            try { client.subscribe(t, { qos: 1 }); } catch {}
          });
          this.onReconnected();
        },
        onFailure: () => {
          if (!this.alive) return;
          this.brokerIdx++; // try next broker
          this.setStatus('offline');
          this.scheduleRetry();
        },
      };

      if (this.will) {
        const wm = new Paho.Message(this.will.payload);
        wm.destinationName = this.will.topic;
        wm.retained = true;
        wm.qos = 1;
        opts.willMessage = wm;
      }

      client.connect(opts);
    } catch (e) {
      console.warn('[backend] connect error', e);
      this.brokerIdx++;
      this.scheduleRetry();
    }
  }

  private scheduleRetry() {
    if (!this.alive || this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.connect();
    }, 2500);
  }

  subscribe(topic: string) {
    if (this.subs.has(topic)) return;
    this.subs.add(topic);
    if (this.status === 'online' && this.client) {
      try { this.client.subscribe(topic, { qos: 1 }); } catch {}
    }
  }

  unsubscribe(topic: string) {
    this.subs.delete(topic);
    if (this.status === 'online' && this.client) {
      try { this.client.unsubscribe(topic); } catch {}
    }
  }

  publish(topic: string, payload: string, retained = false, qos: 0 | 1 = 1) {
    if (this.status !== 'online' || !this.client) return false;
    try {
      const m = new Paho.Message(payload);
      m.destinationName = topic;
      m.retained = retained;
      m.qos = qos;
      this.client.send(m);
      return true;
    } catch (e) {
      console.warn('[backend] publish failed', e);
      return false;
    }
  }

  stop() {
    this.alive = false;
    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
    try { this.client?.disconnect(); } catch {}
    this.client = null;
    this.subs.clear();
    this.setStatus('offline');
  }
}

// ── Topic helpers ───────────────────────────────────────────────────────────
export const T = {
  user: (u: string) => `${ROOT}/users/${u}`,
  usersAll: `${ROOT}/users/+`,
  presence: (u: string) => `${ROOT}/presence/${u}`,
  presenceAll: `${ROOT}/presence/+`,
  group: (id: string) => `${ROOT}/groups/${id}`,
  groupsAll: `${ROOT}/groups/+`,
  dm: (id: string) => `${ROOT}/dm/${id}`,
  dmAll: `${ROOT}/dm/+`,
  history: (convId: string) => `${ROOT}/conv/${convId}/history`,
  live: (convId: string) => `${ROOT}/conv/${convId}/live`,
  calls: (u: string) => `${ROOT}/calls/${u}`,
  callSig: (callId: string) => `${ROOT}/callsig/${callId}`,
};
