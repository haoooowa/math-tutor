import { create } from 'zustand';

// Cross-platform storage: uses SecureStore on native, localStorage on web
const storage = {
  async getItem(key: string): Promise<string | null> {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(key);
    }
    try {
      const { default: SecureStore } = await import('expo-secure-store');
      return SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
      return;
    }
    try {
      const { default: SecureStore } = await import('expo-secure-store');
      return SecureStore.setItemAsync(key, value);
    } catch {
      // fallback silently
    }
  },
  async deleteItem(key: string): Promise<void> {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
      return;
    }
    try {
      const { default: SecureStore } = await import('expo-secure-store');
      return SecureStore.deleteItemAsync(key);
    } catch {
      // fallback silently
    }
  },
};

const TOKEN_KEY = 'auth_access_token';
const REFRESH_KEY = 'auth_refresh_token';
const USER_KEY = 'auth_user';

interface User {
  id: string;
  phone: string;
  displayName: string;
  role: string;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  setAccessToken: (token: string) => Promise<void>;
  setUser: (user: User) => Promise<void>;
  login: (accessToken: string, refreshToken: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  loadPersistedAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,
  isLoading: true,

  setTokens: async (accessToken: string, refreshToken: string) => {
    await storage.setItem(TOKEN_KEY, accessToken);
    await storage.setItem(REFRESH_KEY, refreshToken);
    set({ accessToken, refreshToken });
  },

  setAccessToken: async (token: string) => {
    await storage.setItem(TOKEN_KEY, token);
    set({ accessToken: token });
  },

  setUser: async (user: User) => {
    await storage.setItem(USER_KEY, JSON.stringify(user));
    set({ user });
  },

  login: async (accessToken: string, refreshToken: string, user: User) => {
    await storage.setItem(TOKEN_KEY, accessToken);
    await storage.setItem(REFRESH_KEY, refreshToken);
    await storage.setItem(USER_KEY, JSON.stringify(user));
    set({
      accessToken,
      refreshToken,
      user,
      isAuthenticated: true,
    });
  },

  logout: async () => {
    await storage.deleteItem(TOKEN_KEY);
    await storage.deleteItem(REFRESH_KEY);
    await storage.deleteItem(USER_KEY);
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    });
  },

  loadPersistedAuth: async () => {
    try {
      const [token, refresh, userStr] = await Promise.all([
        storage.getItem(TOKEN_KEY),
        storage.getItem(REFRESH_KEY),
        storage.getItem(USER_KEY),
      ]);

      if (token && userStr) {
        const user = JSON.parse(userStr) as User;
        set({
          accessToken: token,
          refreshToken: refresh,
          user,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (err) {
      console.warn('Failed to load persisted auth:', err);
      set({ isLoading: false });
    }
  },
}));
