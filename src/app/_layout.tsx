import { Stack } from 'expo-router';

import { Colors } from '@/constants/theme';
import { CarProvider, useCarStore } from '@/store/car-store';

export default function RootLayout() {
  return (
    <CarProvider>
      <RootStack />
    </CarProvider>
  );
}

function RootStack() {
  const { user } = useCarStore();
  const signedIn = user !== null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.primary },
        headerTintColor: '#FFFFFF',
        contentStyle: { backgroundColor: Colors.background },
      }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ajouter" options={{ presentation: 'modal', title: 'Ajouter' }} />
      </Stack.Protected>

      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="inscription" options={{ headerShown: false }} />
        <Stack.Screen name="inscription-email" options={{ title: 'Inscription par email' }} />
      </Stack.Protected>
    </Stack>
  );
}
