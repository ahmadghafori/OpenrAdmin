import type { AuthResponse, UserInfo } from '../types';
const ACCESS_KEY = 'openr.accessToken';
const REFRESH_KEY = 'openr.refreshToken';
export const authStore = {
  access: () => localStorage.getItem(ACCESS_KEY),
  refresh: () => localStorage.getItem(REFRESH_KEY),
  save: (tokens: AuthResponse) => { localStorage.setItem(ACCESS_KEY, tokens.accessToken); localStorage.setItem(REFRESH_KEY, tokens.refreshToken); },
  clear: () => { localStorage.removeItem(ACCESS_KEY); localStorage.removeItem(REFRESH_KEY); },
  async user(): Promise<UserInfo> {
    const { api } = await import('./api');
    const { data } = await api.get<UserInfo>('/api/auth/me');
    return data;
  },
  hasPermission(permission: string): boolean {
    const token = this.access();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      const permissions = payload.permission;
      return Array.isArray(permissions) ? permissions.includes(permission) : permissions === permission;
    } catch { return false; }
  }
};
