import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { LogItem } from '@/components/log-item';
import { Colors, FAB_CLEARANCE } from '@/constants/theme';
import { LOG_META, useCarStore, type LogEntry } from '@/store/car-store';

export default function MonCahierScreen() {
  const { logs, removeLog } = useCarStore();
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  const confirmDelete = (log: LogEntry) =>
    Alert.alert('Supprimer', `Supprimer cette entrée « ${LOG_META[log.type].listTitle} » ?`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => removeLog(log.id) },
    ]);

  return (
    <View style={styles.container}>
      <AppHeader />

      <FlatList
        data={sorted}
        keyExtractor={(l) => l.id}
        renderItem={({ item }) => <LogItem log={item} onLongPress={() => confirmDelete(item)} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={{ paddingBottom: FAB_CLEARANCE }}
        ListHeaderComponent={
          <View style={styles.titleRow}>
            <Text style={styles.title}>Mon cahier</Text>
            {sorted.length > 0 && <Text style={styles.hint}>Appui long pour supprimer</Text>}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialCommunityIcons name="car-wrench" size={72} color={Colors.primary} />
            <Text style={styles.emptyText}>Aucune entrée pour le moment.</Text>
            <Text style={styles.emptySub}>Appuyez sur le bouton + pour ajouter votre première entrée.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 6,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  hint: { fontSize: 12, color: Colors.muted },
  separator: { height: 1, backgroundColor: Colors.border, marginLeft: 68 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40, gap: 8 },
  emptyText: { fontSize: 16, color: Colors.text, fontWeight: '600', marginTop: 8 },
  emptySub: { fontSize: 14, color: Colors.muted, textAlign: 'center' },
});
