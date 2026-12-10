import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { authStore } from './auth';
import type { AuthResponse } from '../types';

const baseURL = (import.meta.env.VITE_API_BASE_URL || 'https://api.openr.ir').replace(/\/+$/, '');
export const api = axios.create({ baseURL, timeout: 30000, headers: { 'Content-Type': 'application/json' } });
let refreshPromise: Promise<string | null> | null = null;

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = authStore.access();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(response => response, async (error: AxiosError) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
  if (error.response?.status !== 401 || !original || original._retry || original.url?.includes('/api/auth/')) {
    return Promise.reject(error);
  }
  original._retry = true;
  if (!refreshPromise) {
    const refreshToken = authStore.refresh();
    if (!refreshToken) { authStore.clear(); window.location.assign('/login'); return Promise.reject(error); }
    refreshPromise = axios.post<AuthResponse>(`${baseURL}/api/auth/refresh`, { refreshToken })
      .then(({ data }) => { authStore.save(data); return data.accessToken; })
      .catch(() => { authStore.clear(); window.location.assign('/login'); return null; })
      .finally(() => { refreshPromise = null; });
  }
  const token = await refreshPromise;
  if (!token) return Promise.reject(error);
  original.headers.Authorization = `Bearer ${token}`;
  return api(original);
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; title?: string } | undefined;
    if (error.response?.status === 403) return 'دسترسی لازم برای این عملیات را ندارید (403).';
    if (error.response?.status === 404) return 'منبع موردنظر پیدا نشد (404).';
    if (error.response?.status === 0 || !error.response) return 'ارتباط با سرور برقرار نشد. آدرس API و دسترسی شبکه را بررسی کنید.';
    return data?.message || data?.title || error.message;
  }
  return error instanceof Error ? error.message : 'خطای پیش‌بینی‌نشده';
}
