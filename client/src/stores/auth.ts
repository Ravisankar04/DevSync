import { create } from 'zustand';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { api } from '@/lib/api';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export type Profile = {
  id: string;
  email: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  theme: string;
  language: string;
  stats?: { projects: number; collaborations: number; starred: number };
};

type AuthState = {
  session: Session | null;
  supabaseUser: SupabaseUser | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  init: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  supabaseUser: null,
  profile: null,
  loading: true,
  initialized: false,
  init: async () => {
    if (!isSupabaseConfigured) {
      set({ loading: false, initialized: true });
      return;
    }
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    set({
      session: data.session,
      supabaseUser: data.session?.user ?? null,
      loading: false,
      initialized: true,
    });
    if (data.session) {
      await get().refreshProfile().catch(() => undefined);
    }
    supabase.auth.onAuthStateChange(async (_event, session) => {
      set({ session, supabaseUser: session?.user ?? null });
      if (session) await get().refreshProfile().catch(() => undefined);
      else set({ profile: null });
    });
  },
  refreshProfile: async () => {
    const profile = await api<Profile>('/api/users/me');
    set({ profile });
    if (profile.theme === 'light') document.documentElement.classList.add('light');
    else document.documentElement.classList.remove('light');
  },
  signOut: async () => {
    if (isSupabaseConfigured) await getSupabase().auth.signOut();
    set({ session: null, supabaseUser: null, profile: null });
  },
}));
