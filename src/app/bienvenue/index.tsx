import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/form';
import { StepDots } from '@/components/onboarding';
import { Colors } from '@/constants/theme';
import { useCarStore } from '@/store/car-store';

const FEATURES = [
  {
    icon: 'book' as const,
    title: 'Mon cahier',
    text: 'Notez vos pleins, réparations, dépenses et relevés de kilométrage en quelques secondes.',
  },
  {
    icon: 'speedometer' as const,
    title: 'Statistiques',
    text: 'Suivez vos dépenses mois par mois et l’évolution de votre kilométrage.',
  },
  {
    icon: 'cloud-done' as const,
    title: 'Toujours avec vous',
    text: 'Vos données sont enregistrées dans votre compte, en toute sécurité.',
  },
];

export default function BienvenueScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useCarStore();
  const firstName = user?.name.split(' ')[0];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
        <StepDots step={1} light />
        <View style={styles.logo}>
          <MaterialCommunityIcons name="car-wrench" size={52} color={Colors.primary} />
        </View>
        <Text style={styles.hello}>{firstName ? `Bonjour ${firstName} !` : 'Bonjour !'}</Text>
        <Text style={styles.appName}>Bienvenue sur OMYCAR</Text>
        <Text style={styles.tagline}>Le carnet de bord de votre voiture</Text>
      </View>

      <View style={styles.panel}>
        <ScrollView contentContainerStyle={styles.features} showsVerticalScrollIndicator={false}>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.feature}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon} size={22} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            </View>
          ))}
          <Text style={styles.next}>Commençons par présenter votre voiture : cela prend moins d’une minute.</Text>
        </ScrollView>

        <View style={{ paddingBottom: insets.bottom + 16, gap: 4 }}>
          <PrimaryButton title="Commencer" onPress={() => router.push('/bienvenue/voiture')} />
          <Pressable onPress={() => void signOut()} style={styles.signOut} hitSlop={8}>
            <Text style={styles.signOutText}>Se déconnecter</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  hero: { alignItems: 'center', paddingBottom: 28, gap: 8 },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 6,
  },
  hello: { fontSize: 16, color: '#FFFFFF', opacity: 0.9 },
  appName: { fontSize: 26, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 },
  tagline: { fontSize: 15, color: '#FFFFFF', opacity: 0.9 },
  panel: {
    flex: 1,
    backgroundColor: Colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  features: { gap: 20, paddingBottom: 16 },
  feature: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { fontSize: 16, fontWeight: '700', color: Colors.navy, marginBottom: 2 },
  featureText: { fontSize: 14, color: Colors.muted, lineHeight: 20 },
  next: { fontSize: 14, color: Colors.text, lineHeight: 20, marginTop: 4 },
  signOut: { alignItems: 'center', paddingVertical: 10 },
  signOutText: { color: Colors.muted, fontSize: 14 },
});
