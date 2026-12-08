import { File } from 'expo-file-system';

import { API_URL } from '@/constants/api';
import { authClient } from '@/lib/auth-client';
import type { Car, LogEntry } from '@/store/car-store';

/** A log entry suggested by voice logging, not saved yet. Fields may be missing. */
export type VoiceDraft = Omit<LogEntry, 'id'>;

/** Voice notes allowed / used / left today. */
export type VoiceQuota = { limit: number; used: number; remaining: number };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Calls the OMYCAR API with the signed-in user's session cookie. */
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cookie = await authClient.getCookie();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      // Better Auth docs: send the cookie by hand and omit credentials on native.
      credentials: 'omit',
      headers: {
        // FormData sets its own multipart Content-Type (with boundary).
        ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(cookie ? { Cookie: cookie } : {}),
      },
    });
  } catch (e) {
    if (__DEV__) console.warn('API request failed', path, e);
    throw new ApiError(0, 'Impossible de joindre le serveur. Vérifiez votre connexion.');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(res.status, body?.error ?? `Erreur serveur (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  getData: () => request<{ car: Car | null; logs: LogEntry[] }>('/api/me/data'),
  saveCar: (car: Car) => request<{ car: Car }>('/api/me/car', { method: 'PUT', body: JSON.stringify(car) }),
  addLog: (log: Omit<LogEntry, 'id'>) =>
    request<{ log: LogEntry }>('/api/me/logs', { method: 'POST', body: JSON.stringify(log) }),
  /** Sends a voice note (m4a file uri) and gets back draft entries to confirm. */
  voiceToLogs: (uri: string) => {
    const form = new FormData();
    // Expo's fetch rejects React Native's { uri, name, type } parts; an
    // expo-file-system File is read as bytes and keeps its .m4a file name.
    form.append('audio', new File(uri) as unknown as Blob);
    return request<{ transcript: string; logs: VoiceDraft[]; quota: VoiceQuota }>('/api/me/voice', { method: 'POST', body: form });
  },
  getVoiceQuota: () => request<VoiceQuota>('/api/me/voice/quota'),
  deleteLog: (id: string) => request<void>(`/api/me/logs/${id}`, { method: 'DELETE' }),
};
