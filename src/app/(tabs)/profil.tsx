import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Chips, Field, PrimaryButton } from '@/components/form';
import { Colors, FAB_CLEARANCE } from '@/constants/theme';
import { formatNumber } from '@/lib/stats';
import { FUEL_TYPES, useCarStore, type Car, type User } from '@/store/car-store';

export default function ProfilScreen() {
  const { user, signOut, car, logs, updateCar } = useCarStore();
  const [draft, setDraft] = useState<Car>(car);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Car>) => setDraft((d) => ({ ...d, ...patch }));

  // The car arrives from the server after this screen may already be mounted:
  // reset the form whenever the saved car changes.
  const [syncedCar, setSyncedCar] = useState(car);
  if (car !== syncedCar) {
    setSyncedCar(car);
    setDraft(car);
  }

  const totalSpent = logs.reduce((sum, l) => sum + (l.amount ?? 0), 0);
  const lastKm = Math.max(0, ...logs.map((l) => l.km ?? 0));

  const save = async () => {
    if (saving) return;
    if (!draft.brand.trim() || !draft.model.trim()) {
      Alert.alert('Informations manquantes', 'La marque et le modèle sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      await updateCar({ ...draft, brand: draft.brand.trim(), model: draft.model.trim() });
      Alert.alert('Enregistré', 'Les informations de votre voiture ont été mises à jour.');
    } catch (e) {
      Alert.alert('Enregistrement impossible', e instanceof Error ? e.message : 'Réessayez.');
    } finally {
      setSaving(false);
    }
  };

  const confirmSignOut = () =>
    Alert.alert('Se déconnecter', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <View style={styles.container}>
      <AppHeader title="Mon compte" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.summary}>
            <View style={styles.carIcon}>
              <MaterialCommunityIcons name="car-side" size={40} color={Colors.primary} />
            </View>
            {user && <Text style={styles.account}>{accountLabel(user)}</Text>}
            <View style={styles.stats}>
              <Stat label="Entrées" value={String(logs.length)} />
              <Stat label="Dépensé" value={`${formatNumber(totalSpent)} DH`} />
              <Stat label="Compteur" value={`${formatNumber(lastKm)} KM`} />
            </View>
          </View>

          <Text style={styles.section}>Ma voiture</Text>
          <Field label="Marque" required value={draft.brand} onChangeText={(brand) => set({ brand })} placeholder="ex : Hyundai" />
          <Field label="Modèle" required value={draft.model} onChangeText={(model) => set({ model })} placeholder="ex : Accent" />
          <Chips label="Carburant" options={FUEL_TYPES} value={draft.fuel} onChange={(fuel) => set({ fuel })} />
          <Field
            label="Année"
            value={draft.year}
            onChangeText={(year) => set({ year })}
            placeholder="ex : 2018"
            keyboardType="number-pad"
            maxLength={4}
          />
          <Field
            label="Immatriculation"
            value={draft.plate}
            onChangeText={(plate) => set({ plate })}
            placeholder="ex : 12345-A-6"
            autoCapitalize="characters"
          />

          <PrimaryButton title={saving ? 'Enregistrement…' : 'Enregistrer'} onPress={save} />

          <Pressable onPress={confirmSignOut} style={({ pressed }) => [styles.logout, pressed && { opacity: 0.6 }]}>
            <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function accountLabel(user: User): string {
  return `${user.name} · ${user.email}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: FAB_CLEARANCE },
  account: { fontSize: 14, color: Colors.text, fontWeight: '500' },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    marginTop: 8,
  },
  logoutText: { color: Colors.danger, fontSize: 15, fontWeight: '600' },
  summary: {
    backgroundColor: Colors.primarySoft,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  carIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: { flexDirection: 'row', width: '100%' },
  statValue: { fontSize: 15, fontWeight: '700', color: Colors.navy },
  statLabel: { fontSize: 12, color: Colors.muted, marginTop: 2 },
  section: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 14 },
});
