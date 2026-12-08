import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Field, parseNumber, PrimaryButton } from '@/components/form';
import { Colors } from '@/constants/theme';
import { parseFR, todayFR } from '@/lib/dates';
import { LOG_META, LOG_TYPES, useCarStore, type LogType } from '@/store/car-store';

type Errors = Partial<Record<'date' | 'km' | 'amount' | 'liters' | 'note', string>>;

export default function AjouterScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const type: LogType = LOG_TYPES.includes(params.type as LogType) ? (params.type as LogType) : 'depense';
  const meta = LOG_META[type];
  const { addLog } = useCarStore();

  const [date, setDate] = useState(todayFR());
  const [km, setKm] = useState('');
  const [amount, setAmount] = useState('');
  const [liters, setLiters] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    const next: Errors = {};
    const isoDate = parseFR(date);
    if (!isoDate) next.date = 'Date invalide (JJ/MM/AAAA)';

    const checkNumber = (key: 'km' | 'amount' | 'liters', raw: string) => {
      const rule = meta.fields[key];
      if (rule === 'hidden') return undefined;
      const n = parseNumber(raw);
      if (n === undefined && rule === 'required') next[key] = 'Champ obligatoire';
      else if (Number.isNaN(n)) next[key] = 'Nombre invalide';
      return n;
    };
    const kmValue = checkNumber('km', km);
    const amountValue = checkNumber('amount', amount);
    const litersValue = checkNumber('liters', liters);
    if (meta.fields.note === 'required' && note.trim() === '') next.note = 'Champ obligatoire';

    setErrors(next);
    if (Object.keys(next).length > 0 || !isoDate) return;

    setSaving(true);
    try {
      await addLog({
        type,
        date: isoDate,
        km: kmValue,
        amount: amountValue,
        liters: litersValue,
        note: meta.fields.note === 'hidden' ? undefined : note.trim() || undefined,
      });
      router.back();
    } catch (e) {
      Alert.alert('Enregistrement impossible', e instanceof Error ? e.message : 'Réessayez.');
    } finally {
      setSaving(false);
    }
  };

  const show = (key: keyof typeof meta.fields) => meta.fields[key] !== 'hidden';
  const required = (key: keyof typeof meta.fields) => meta.fields[key] === 'required';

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

        <Field
          label="Date"
          required
          value={date}
          onChangeText={setDate}
          placeholder="JJ/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          error={errors.date}
        />
        {show('km') && (
          <Field
            label="Kilométrage (KM)"
            required={required('km')}
            value={km}
            onChangeText={setKm}
            placeholder="ex : 95000"
            keyboardType="numeric"
            error={errors.km}
          />
        )}
        {show('note') && (
          <Field
            label={type === 'kilometrage' ? 'Remarque' : 'Description'}
            required={required('note')}
            value={note}
            onChangeText={setNote}
            placeholder={type === 'reparation' ? 'ex : Vidange, freins…' : 'ex : Assurance, lavage…'}
            error={errors.note}
          />
        )}
        {show('amount') && (
          <Field
            label="Montant (DH)"
            required={required('amount')}
            value={amount}
            onChangeText={setAmount}
            placeholder="ex : 600"
            keyboardType="decimal-pad"
            error={errors.amount}
          />
        )}
        {show('liters') && (
          <Field
            label="Quantité (L)"
            required={required('liters')}
            value={liters}
            onChangeText={setLiters}
            placeholder="ex : 40"
            keyboardType="decimal-pad"
            error={errors.liters}
          />
        )}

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
