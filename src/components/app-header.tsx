import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { carTitle, useCarStore } from '@/store/car-store';

/** Orange top bar showing the current car, as in the reference design. */
export function AppHeader({ title }: { title?: string }) {
  const insets = useSafeAreaInsets();
  const { car } = useCarStore();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
      <StatusBar style="light" />
      <Text style={styles.title} numberOfLines={1}>
        {title ?? carTitle(car)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    zIndex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
