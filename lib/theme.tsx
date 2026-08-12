import React, { createContext, useContext } from 'react';

export interface Palette {
  mode: 'dark' | 'light';
  bg: string;
  bgDeep: string;
  bgGrad: [string, string, string];
  card: string;
  cardSolid: string;
  border: string;
  text: string;
  sub: string;
  faint: string;
  accent: string;
  accentSoft: string;
  accent2: string;
  pink: string;
  green: string;
  gold: string;
  red: string;
  bubbleMe: [string, string];
  bubbleOther: string;
  inputBg: string;
  tabBg: string;
}

export const DARK: Palette = {
  mode: 'dark',
  bg: '#070A1C',
  bgDeep: '#040612',
  bgGrad: ['#0B0E2A', '#070A1C', '#040612'],
  card: 'rgba(124,92,255,0.10)',
  cardSolid: '#10142E',
  border: 'rgba(148,163,255,0.16)',
  text: '#EEF0FF',
  sub: '#8B93C7',
  faint: '#5A6194',
  accent: '#7C5CFF',
  accentSoft: 'rgba(124,92,255,0.22)',
  accent2: '#22D3EE',
  pink: '#F472B6',
  green: '#34D399',
  gold: '#FBBF24',
  red: '#F87171',
  bubbleMe: ['#6D4DFF', '#8B5CF6'],
  bubbleOther: '#161B3E',
  inputBg: 'rgba(20,25,60,0.9)',
  tabBg: 'rgba(8,11,32,0.97)',
};

export const LIGHT: Palette = {
  mode: 'light',
  bg: '#EFF1FF',
  bgDeep: '#E4E8FF',
  bgGrad: ['#F4F5FF', '#EDEFFF', '#E2E7FF'],
  card: 'rgba(124,92,255,0.08)',
  cardSolid: '#FFFFFF',
  border: 'rgba(90,97,148,0.18)',
  text: '#171A33',
  sub: '#5A5F8A',
  faint: '#9AA0C7',
  accent: '#6C4DF6',
  accentSoft: 'rgba(108,77,246,0.14)',
  accent2: '#0891B2',
  pink: '#DB2777',
  green: '#059669',
  gold: '#D97706',
  red: '#DC2626',
  bubbleMe: ['#6C4DF6', '#8B5CF6'],
  bubbleOther: '#FFFFFF',
  inputBg: '#FFFFFF',
  tabBg: 'rgba(255,255,255,0.97)',
};

const ThemeContext = createContext<Palette>(DARK);

export function ThemeProvider({ mode, children }: { mode: 'dark' | 'light'; children: React.ReactNode }) {
  return <ThemeContext.Provider value={mode === 'dark' ? DARK : LIGHT}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Palette {
  return useContext(ThemeContext);
}

export const AVATAR_COLORS = ['#7C5CFF', '#22D3EE', '#F472B6', '#34D399', '#FBBF24', '#FB7185', '#60A5FA', '#A78BFA', '#F97316', '#2DD4BF'];
export const AVATAR_EMOJIS = ['👽', '🚀', '🛸', '🪐', '🌌', '☄️', '🌟', '🌙', '🦾', '🤖', '😎', '🔥', '🐉', '🦉', '🐺', '👾', '💀', '🧊', '⚡', '🌊'];
