import axios from 'axios';

export const API_ORIGIN = 'https://localhost:7071';
export const TOKEN_STORAGE_KEY = 'acervo_token';

export const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function resolverFotoUrl(fotoUrl?: string | null): string | null {
  if (!fotoUrl) return null;
  if (fotoUrl.startsWith('http://') || fotoUrl.startsWith('https://')) {
    return fotoUrl;
  }
  return `${API_ORIGIN}${fotoUrl.startsWith('/') ? '' : '/'}${fotoUrl}`;
}
