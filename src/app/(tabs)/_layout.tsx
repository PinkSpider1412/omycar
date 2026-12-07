import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddFab } from '@/components/add-fab';
import { Colors, TAB_BAR_HEIGHT } from '@/constants/theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: '#8A8A8A',
          tabBarLabelPosition: 'below-icon',
          tabBarLabelStyle: { fontSize: 12, fontWeight: '500', marginTop: 2 },
          tabBarIconStyle: { marginTop: 4 },
          tabBarItemStyle: { flex: 1 },
          tabBarStyle: {
            width: '100%',
            height: TAB_BAR_HEIGHT + insets.bottom,
            paddingTop: 8,
            paddingBottom: insets.bottom + 8,
            borderTopColor: '#F3D9D9',
            backgroundColor: Colors.background,
          },
          sceneStyle: { backgroundColor: Colors.background },
        }}>
        <Tabs.Screen
          name="statistiques"
          options={{
            title: 'Statistiques',
            tabBarIcon: ({ color }) => <Ionicons name="speedometer" size={28} color={color as string} />,
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: 'Mon cahier',
            tabBarIcon: ({ color }) => <Ionicons name="book" size={28} color={color as string} />,
          }}
        />
        <Tabs.Screen
          name="profil"
          options={{
            title: 'Mon compte',
            tabBarIcon: ({ color }) => <Ionicons name="person" size={28} color={color as string} />,
          }}
        />
      </Tabs>

      <AddFab />
    </View>
  );
}
