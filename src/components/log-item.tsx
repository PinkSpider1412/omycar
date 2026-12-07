import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { formatFR } from '@/lib/dates';
import { formatNumber } from '@/lib/stats';
import { LOG_META, type LogEntry } from '@/store/car-store';

export function LogItem({ log, onLongPress }: { log: LogEntry; onLongPress?: () => void }) {
  const meta = LOG_META[log.type];

  return (
    <Pressable
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: Colors.surface }]}>
      <View style={[styles.icon, { backgroundColor: meta.color }]}>
        <MaterialCommunityIcons name={meta.icon} size={20} color="#FFFFFF" />
      </View>

      <View style={styles.main}>
        <Text style={styles.title}>{meta.listTitle}</Text>
        {log.km != null && <Text style={styles.sub}>{formatNumber(log.km)} KM</Text>}
        {!!log.note && (
          <Text style={styles.sub} numberOfLines={1}>
            {log.note}
          </Text>
        )}
      </View>

      <View style={styles.right}>
        <Text style={styles.date}>{formatFR(log.date)}</Text>
        {log.amount != null && <Text style={styles.sub}>{formatNumber(log.amount)} DH</Text>}
        {log.liters != null && <Text style={styles.sub}>{log.liters} L</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end', gap: 2 },
  title: { color: Colors.navy, fontSize: 16, fontWeight: '600' },
  date: { color: Colors.navy, fontSize: 15, fontWeight: '600' },
  sub: { color: Colors.text, fontSize: 13 },
});
