import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '@services/supabase';
import type { Profile } from '../types/models';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isInitialized: boolean;

  // Actions
  initialize: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<void>;
  signUpWithPassword: (email: string, password: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  signOut: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<void>;
}

// Garantit que l'initialisation (getSession + écouteur onAuthStateChange) ne s'exécute
// qu'une seule fois par processus JS — un Fast Refresh qui remonte RootLayout rappelle
// initialize(), et un second getSession() concurrent peut bloquer indéfiniment sur le
// verrou interne du client Supabase laissé par l'appel précédent abandonné, ce qui
// empêchait isInitialized de jamais passer à true (splash coincé).
let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  isLoading: false,
  isInitialized: false,

  initialize: async () => {
    if (get().isInitialized) return;
    if (initPromise) return initPromise;

    set({ isLoading: true });

    // getSession() peut se bloquer indéfiniment sur le verrou interne Supabase si le client
    // est déjà en train de lire la session depuis SecureStore au démarrage.
    // onAuthStateChange déclenche INITIAL_SESSION sans verrou dès que la lecture est finie.
    initPromise = new Promise<void>((resolve) => {
      const safetyTimer = setTimeout(() => {
        if (!get().isInitialized) {
          set({ isLoading: false, isInitialized: true });
          initPromise = null;
          resolve();
        }
      }, 5000);

      supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!get().isInitialized) {
          clearTimeout(safetyTimer);
          set({ session, user: session?.user ?? null, isLoading: false, isInitialized: true });
          if (session) get().fetchProfile().catch(() => {});
          initPromise = null;
          resolve();
        } else {
          set({ session, user: session?.user ?? null });
          if (session) await get().fetchProfile();
          else set({ profile: null });
        }
      });
    });

    return initPromise;
  },

  signInWithEmail: async (email: string) => {
    set({ isLoading: true });
    try {
      const redirectTo = Linking.createURL('callback');
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo },
      });
      if (error) throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  signUpWithPassword: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (data.session) {
        set({ session: data.session, user: data.session.user });
        await get().fetchProfile();
      }
    } finally {
      set({ isLoading: false });
    }
  },

  signInWithPassword: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.session) {
        set({ session: data.session, user: data.session.user });
        await get().fetchProfile();
      }
    } finally {
      set({ isLoading: false });
    }
  },

  resetPassword: async (email: string) => {
    const redirectTo = Linking.createURL('reset-password');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  },

  signInWithGoogle: async () => {
    set({ isLoading: true });
    try {
      const redirectTo = Linking.createURL('callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error) throw error;
      if (data.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (result.type === 'success' && result.url) {
          const url = result.url;
          const hashIndex = url.indexOf('#');
          if (hashIndex !== -1) {
            const hash = url.substring(hashIndex + 1);
            const params = Object.fromEntries(new URLSearchParams(hash));
            if (params['access_token'] && params['refresh_token']) {
              await supabase.auth.setSession({
                access_token: params['access_token'],
                refresh_token: params['refresh_token'],
              });
            }
          }
        }
      }
    } finally {
      set({ isLoading: false });
    }
  },

  signInWithApple: async () => {
    set({ isLoading: true });
    try {
      const redirectTo = Linking.createURL('callback');
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: { redirectTo },
      });
      if (error) throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    try {
      // supabase.auth.signOut() peut rester bloqué indéfiniment sur le même verrou
      // interne que getSession() (cf. initialize() ci-dessus) — filet de sécurité
      // pour garantir que la déconnexion locale se produit toujours.
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]);
    } catch {
      // Le state local doit se reinitialiser meme si l'appel serveur echoue
      // (session deja invalide, reseau coupe, etc.)
    }
    set({ session: null, user: null, profile: null });
  },

  fetchProfile: async () => {
    const user = get().user;
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    if (data) set({ profile: data as Profile });
  },

  updateProfile: async (data) => {
    const user = get().user;
    if (!user) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: updated, error } = await (supabase.from('profiles') as any)
      .update(data)
      .eq('id', user.id)
      .select()
      .single();
    if (error) throw error;
    if (updated) set({ profile: updated as Profile });
  },
}));
