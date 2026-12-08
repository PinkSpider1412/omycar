import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { API_URL } from '@/constants/api';

/** Better Auth client. The session cookie is kept in the phone's secure storage. */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({
      scheme: 'omycar',
      storagePrefix: 'omycar',
      storage: SecureStore,
    }),
  ],
});

/** Turns Better Auth error codes into French messages. */
export function authErrorMessage(error: { code?: string; message?: string } | null | undefined): string {
  const code = error?.code ?? '';
  if (code.includes('ALREADY_EXISTS')) return 'Un compte existe déjà avec cet email.';
  if (code.includes('INVALID_EMAIL_OR_PASSWORD')) return 'Email ou mot de passe incorrect.';
  if (code.includes('PASSWORD_TOO_SHORT')) return 'Mot de passe trop court (6 caractères minimum).';
  if (code.includes('INVALID_EMAIL')) return 'Adresse email invalide.';
  return 'Une erreur est survenue. Vérifiez votre connexion et réessayez.';
}
