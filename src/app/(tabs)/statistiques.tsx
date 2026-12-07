import { ScrollView, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { BarChart, LineChart } from '@/components/charts';
import { Colors, FAB_CLEARANCE } from '@/constants/theme';
import { mileageGrowth, monthlyFuelSpending, monthlySpending } from '@/lib/stats';
import { useCarStore } from '@/store/car-store';

export default function StatistiquesScreen() {
  const { logs } = useCarStore();

  return (
    <View style={styles.container}>
      <AppHeader />
      <ScrollView contentContainerStyle={{ paddingBottom: FAB_CLEARANCE }}>
        <BarChart title="Dépenses mensuelles" data={monthlySpending(logs)} unit="DH" />
        <BarChart title="Dépenses mensuelles carburant" data={monthlyFuelSpending(logs)} unit="DH" />
        <LineChart title="Kilométrage" data={mileageGrowth(logs)} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
