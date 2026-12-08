import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/form';
import { Colors } from '@/constants/theme';

export const ONBOARDING_STEPS = 2;

/** Row of dots showing the current onboarding step (1-based). */
export function StepDots({ step, light }: { step: number; light?: boolean }) {
  return (
    <View style={styles.dots} accessibilityLabel={`Étape ${step} sur ${ONBOARDING_STEPS}`}>
      {Array.from({ length: ONBOARDING_STEPS }, (_, i) => {
        const active = i + 1 === step;
        const done = i + 1 < step;
        return (
          <View
            key={i}
            style={[
              styles.dot,
              light ? styles.dotLight : null,
              (active || done) && (light ? styles.dotLightActive : styles.dotActive),
              active && styles.dotCurrent,
            ]}
          />
        );
      })}
    </View>
  );
}

/** Layout for the form steps of onboarding: back button, dots, title, content, bottom button. */
export function OnboardingStep({
  step,
  icon,
  title,
  subtitle,
  buttonTitle,
  onNext,
  children,
}: {
  step: number;
  icon: ReactNode;
  title: string;
  subtitle: string;
  buttonTitle: string;
  onNext: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Retour">
          <Ionicons name="chevron-back" size={26} color={Colors.text} />
        </Pressable>
        <StepDots step={step} />
        <View style={styles.back} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.icon}>{icon}</View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {children}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <PrimaryButton title={buttonTitle} onPress={onNext} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  dotActive: { backgroundColor: Colors.primary },
  dotLight: { backgroundColor: 'rgba(255,255,255,0.4)' },
  dotLightActive: { backgroundColor: '#FFFFFF' },
  dotCurrent: { width: 24 },
  content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: { fontSize: 24, fontWeight: '700', color: Colors.navy, marginBottom: 8 },
  subtitle: { fontSize: 15, color: Colors.muted, lineHeight: 21, marginBottom: 24 },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
});
