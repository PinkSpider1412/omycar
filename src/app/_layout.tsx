import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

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
  const { user, sessionPending, needsOnboarding } = useCarStore();
  const signedIn = user !== null;

  // Wait for the saved session, then (once signed in) for the car check,
  // so the app never flashes the wrong screen.
  if (sessionPending || (signedIn && needsOnboarding === null)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary }}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.primary },
        headerTintColor: '#FFFFFF',
        contentStyle: { backgroundColor: Colors.background },
      }}>
      {/* Signed in, car saved: the app. */}
      <Stack.Protected guard={signedIn && needsOnboarding === false}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ajouter" options={{ presentation: 'modal', title: 'Ajouter' }} />
        <Stack.Screen name="vocal" options={{ presentation: 'modal', title: 'Chat' }} />
      </Stack.Protected>

      {/* Signed in, no car yet: onboarding comes first. */}
      <Stack.Protected guard={signedIn && needsOnboarding === true}>
        <Stack.Screen name="bienvenue" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="inscription" options={{ headerShown: false }} />
        <Stack.Screen name="inscription-email" options={{ title: 'Email' }} />
      </Stack.Protected>
    </Stack>
  );
}
