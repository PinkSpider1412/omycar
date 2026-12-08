import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';

export default function InscriptionScreen() {
  const insets = useSafeAreaInsets();

  const comingSoon = (provider: string) =>
    Alert.alert(
      'Bientôt disponible',
      `La connexion avec ${provider} arrive bientôt. En attendant, inscrivez-vous avec votre email.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Continuer avec un email', onPress: () => router.push('/inscription-email') },
      ],
    );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={[styles.hero, { paddingTop: insets.top + 48 }]}>
        <View style={styles.logo}>
          <MaterialCommunityIcons name="car-wrench" size={56} color={Colors.primary} />
        </View>
        <Text style={styles.appName}>OMYCAR</Text>
        <Text style={styles.tagline}>Le carnet de bord de votre voiture</Text>
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={styles.title}>Créer un compte</Text>
        <Text style={styles.subtitle}>
          Suivez vos pleins, réparations et dépenses, et visualisez l’évolution de votre kilométrage.
        </Text>

        {/* Google and Apple need their developer credentials first: email only for now. */}
        <AuthButton
          icon={<Ionicons name="logo-google" size={20} color="#DB4437" />}
          label="Continuer avec Google"
          style={styles.google}
          textColor={Colors.text}
          onPress={() => comingSoon('Google')}
        />
        <AuthButton
          icon={<Ionicons name="logo-apple" size={22} color="#FFFFFF" />}
          label="Continuer avec Apple"
          style={styles.apple}
          textColor="#FFFFFF"
          onPress={() => comingSoon('Apple')}
        />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>ou</Text>
          <View style={styles.dividerLine} />
        </View>

        <AuthButton
          icon={<Ionicons name="mail-outline" size={20} color="#FFFFFF" />}
          label="Continuer avec un email"
          style={styles.email}
          textColor="#FFFFFF"
          onPress={() => router.push('/inscription-email')}
        />

        <Text style={styles.legal}>
          En continuant, vous acceptez les conditions d’utilisation et la politique de confidentialité.
        </Text>
      </View>
    </View>
  );
}

function AuthButton({
  icon,
  label,
  style,
  textColor,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  style: object;
  textColor: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.button, style, pressed && { opacity: 0.75 }]}>
      <View style={styles.buttonIcon}>{icon}</View>
      <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 32, gap: 10 },
  logo: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  appName: { fontSize: 32, fontWeight: '800', color: '#FFFFFF', letterSpacing: 2 },
  tagline: { fontSize: 15, color: '#FFFFFF', opacity: 0.9 },
  panel: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    gap: 12,
  },
  title: { fontSize: 22, fontWeight: '700', color: Colors.navy },
  subtitle: { fontSize: 14, color: Colors.muted, lineHeight: 20, marginBottom: 8 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  buttonIcon: { position: 'absolute', left: 18 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  google: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.border },
  apple: { backgroundColor: '#000000' },
  email: { backgroundColor: Colors.primary },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { color: Colors.muted, fontSize: 13 },
  legal: { fontSize: 11, color: Colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 16 },
});
