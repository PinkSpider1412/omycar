import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { Field, PrimaryButton } from '@/components/form';
import { Colors } from '@/constants/theme';
import { useCarStore } from '@/store/car-store';

type Errors = Partial<Record<'name' | 'email' | 'password', string>>;

export default function InscriptionEmailScreen() {
  const { signIn } = useCarStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const submit = () => {
    const next: Errors = {};
    if (!name.trim()) next.name = 'Champ obligatoire';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Adresse email invalide';
    if (password.length < 6) next.password = '6 caractères minimum';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    // No backend yet: the account is only kept in memory.
    signIn({ provider: 'email', name: name.trim(), email: email.trim() });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>Créez votre compte OMYCAR avec votre adresse email.</Text>
        <Field label="Nom" required value={name} onChangeText={setName} placeholder="ex : Karim" error={errors.name} />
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
          error={errors.password}
        />
        <PrimaryButton title="Créer mon compte" onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  intro: { fontSize: 15, color: Colors.muted, marginBottom: 20 },
});
