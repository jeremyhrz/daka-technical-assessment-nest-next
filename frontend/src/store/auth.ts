import { create } from 'zustand';
import Cookies from 'js-cookie';

interface User {
  id: number;
  username: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: Cookies.get('auth-token') || null,
  user: null,
  setAuth: (token, user) => {
    Cookies.set('auth-token', token, { expires: 1, path: '/' });
    set({ token, user });
  },
  logout: () => {
    Cookies.remove('auth-token', { path: '/' });
    set({ token: null, user: null });
  },
}));
