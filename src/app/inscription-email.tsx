import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Field, PrimaryButton } from '@/components/form';
import { Colors } from '@/constants/theme';
import { authClient, authErrorMessage } from '@/lib/auth-client';

type Mode = 'signup' | 'signin';
type Errors = Partial<Record<'name' | 'email' | 'password', string>>;

export default function InscriptionEmailScreen() {
  const [mode, setMode] = useState<Mode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (submitting) return;
    const next: Errors = {};
    if (mode === 'signup' && !name.trim()) next.name = 'Champ obligatoire';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Adresse email invalide';
    if (password.length < 6) next.password = '6 caractères minimum';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const { error } =
        mode === 'signup'
          ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
          : await authClient.signIn.email({ email: email.trim(), password });
      // On success the session updates and the root layout opens the app by itself.
      if (error) setFormError(authErrorMessage(error));
    } catch {
      setFormError(authErrorMessage(null));
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode(mode === 'signup' ? 'signin' : 'signup');
    setErrors({});
    setFormError(null);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{mode === 'signup' ? 'Créer un compte' : 'Se connecter'}</Text>
        <Text style={styles.intro}>
          {mode === 'signup'
            ? 'Créez votre compte OMYCAR avec votre adresse email.'
            : 'Connectez-vous à votre compte OMYCAR.'}
        </Text>

        {mode === 'signup' && (
          <Field label="Nom" required value={name} onChangeText={setName} placeholder="ex : Karim" error={errors.name} />
        )}
        <Field
          label="Email"
          required
          value={email}
          onChangeText={setEmail}
          placeholder="exemple@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />
        <Field
          label="Mot de passe"
          required
          value={password}
          onChangeText={setPassword}
          placeholder="6 caractères minimum"
          secureTextEntry
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          error={errors.password}
        />

        {formError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        )}

        <PrimaryButton
          title={submitting ? 'Veuillez patienter…' : mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}
          onPress={submit}
        />

        <Pressable onPress={switchMode} style={styles.switch}>
          <Text style={styles.switchText}>
            {mode === 'signup' ? 'Déjà un compte ? ' : 'Pas encore de compte ? '}
            <Text style={styles.switchLink}>{mode === 'signup' ? 'Se connecter' : 'Créer un compte'}</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '700', color: Colors.navy, marginBottom: 6 },
  intro: { fontSize: 15, color: Colors.muted, marginBottom: 20 },
  errorBox: {
    backgroundColor: '#FDECEA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  errorText: { color: Colors.danger, fontSize: 14 },
  switch: { alignItems: 'center', paddingVertical: 18 },
  switchText: { fontSize: 14, color: Colors.muted },
  switchLink: { color: Colors.primaryDark, fontWeight: '600' },
});
