import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/form';
import { emptyDraft, LogFields, validateDraft, type LogDraft, type LogErrors } from '@/components/log-fields';
import { Colors } from '@/constants/theme';
import { LOG_META, LOG_TYPES, useCarStore, type LogType } from '@/store/car-store';

export default function AjouterScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const type: LogType = LOG_TYPES.includes(params.type as LogType) ? (params.type as LogType) : 'depense';
  const meta = LOG_META[type];
  const { addLog } = useCarStore();

  const [draft, setDraft] = useState<LogDraft>(() => emptyDraft(type));
  const [errors, setErrors] = useState<LogErrors>({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    const { errors: next, log } = validateDraft(draft);
    setErrors(next);
    if (!log) return;

    setSaving(true);
    try {
      await addLog(log);
      router.back();
    } catch (e) {
      Alert.alert('Enregistrement impossible', e instanceof Error ? e.message : 'Réessayez.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: meta.label }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.banner}>
          <View style={[styles.bannerIcon, { backgroundColor: meta.color }]}>
            <MaterialCommunityIcons name={meta.icon} size={28} color="#FFFFFF" />
          </View>
          <Text style={styles.bannerText}>Nouvelle entrée : {meta.listTitle}</Text>
        </View>

        <LogFields draft={draft} errors={errors} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />

        <PrimaryButton title={saving ? 'Enregistrement…' : 'Enregistrer'} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  bannerIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: { fontSize: 17, fontWeight: '600', color: Colors.navy, flex: 1 },
});
