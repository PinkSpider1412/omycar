import { Stack } from 'expo-router';

import { Colors } from '@/constants/theme';

/** Onboarding: welcome → car details. Shown until a car is saved. */
export default function BienvenueLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    />
  );
}
