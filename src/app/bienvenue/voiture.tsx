import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Alert, Text } from 'react-native';

import { Chips, Field, parseNumber } from '@/components/form';
import { OnboardingStep } from '@/components/onboarding';
import { Colors } from '@/constants/theme';
import { parseFR, todayFR } from '@/lib/dates';
import { FUEL_TYPES, useCarStore, type Car } from '@/store/car-store';

type Errors = Partial<Record<'brand' | 'model' | 'year' | 'km', string>>;

export default function DetailsVoitureScreen() {
  const { updateCar, addLog } = useCarStore();

  const [car, setCar] = useState<Car>({ brand: '', model: '', fuel: 'Diesel', year: '', plate: '' });
  const [km, setKm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Car>) => setCar((c) => ({ ...c, ...patch }));

  const finish = async () => {
    if (saving) return;
    const next: Errors = {};
    if (!car.brand.trim()) next.brand = 'Champ obligatoire';
    if (!car.model.trim()) next.model = 'Champ obligatoire';
    if (car.year && !/^(19|20)\d{2}$/.test(car.year)) next.year = 'Année invalide (ex : 2018)';
    const kmValue = parseNumber(km);
    if (Number.isNaN(kmValue)) next.km = 'Nombre invalide';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      // First mileage reading, if given. Saved before the car: saving the car
      // ends onboarding and opens the app.
      if (kmValue !== undefined) {
        await addLog({ type: 'kilometrage', date: parseFR(todayFR())!, km: kmValue, note: 'Kilométrage initial' });
      }
      await updateCar({
        ...car,
        brand: car.brand.trim(),
        model: car.model.trim(),
        plate: car.plate.trim(),
      });
    } catch (e) {
      Alert.alert('Enregistrement impossible', e instanceof Error ? e.message : 'Réessayez.');
      setSaving(false);
    }
  };

  return (
    <OnboardingStep
      step={2}
      icon={<MaterialCommunityIcons name="car-side" size={32} color={Colors.primary} />}
      title="Parlez-nous de votre voiture"
      subtitle="Ces informations servent à personnaliser votre carnet. Vous pourrez les modifier dans Mon compte."
      buttonTitle={saving ? 'Enregistrement…' : 'Terminer'}
      onNext={finish}>
      <Field
        label="Marque"
        required
        value={car.brand}
        onChangeText={(brand) => set({ brand })}
        placeholder="ex : Renault"
        error={errors.brand}
      />
      <Field
        label="Modèle"
        required
        value={car.model}
        onChangeText={(model) => set({ model })}
        placeholder="ex : Clio"
        error={errors.model}
      />
      <Chips label="Carburant" options={FUEL_TYPES} value={car.fuel} onChange={(fuel) => set({ fuel })} />
      <Field
        label="Année"
        value={car.year}
        onChangeText={(year) => set({ year })}
        placeholder="ex : 2018"
        keyboardType="number-pad"
        maxLength={4}
        error={errors.year}
      />
      <Field
        label="Immatriculation"
        value={car.plate}
        onChangeText={(plate) => set({ plate })}
        placeholder="ex : 12345-A-6"
        autoCapitalize="characters"
      />
      <Field
        label="Kilométrage actuel (KM)"
        value={km}
        onChangeText={setKm}
        placeholder="ex : 95000"
        keyboardType="numeric"
        error={errors.km}
      />
      <Text style={{ fontSize: 12, color: Colors.muted, marginTop: -8 }}>
        Facultatif : il sera ajouté comme premier relevé dans Mon cahier.
      </Text>
    </OnboardingStep>
  );
}
