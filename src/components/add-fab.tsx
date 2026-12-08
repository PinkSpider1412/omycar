import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassMic } from '@/components/glass-mic';
import { Colors, TAB_BAR_HEIGHT } from '@/constants/theme';
import { LOG_META, LOG_TYPES, type LogType } from '@/store/car-store';

const FAB_SIZE = 60;
const FAB_LEFT = 20;

/**
 * Floating + button, bottom-left above the nav bar. It lives in the tabs layout,
 * so it stays on screen when switching tabs. Tapping it opens voice "Chat" + the 4 categories.
 */
export function AddFab() {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const bottom = TAB_BAR_HEIGHT + insets.bottom + 16;

  const choose = (type: LogType) => {
    setOpen(false);
    router.push({ pathname: '/ajouter', params: { type } });
  };

  return (
    <>
      <FabButton bottom={bottom} open={false} onPress={() => setOpen(true)} />

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Fermer" />

        <View style={[styles.menu, { bottom: bottom + FAB_SIZE + 14 }]}>
          {/* Voice logging: speak in darija or French, the AI fills the entries. */}
          <Pressable
            onPress={() => {
              setOpen(false);
              router.push('/vocal');
            }}
            accessibilityLabel="Chat : ajouter à la voix"
            style={({ pressed }) => [styles.option, pressed && { opacity: 0.7 }]}>
            <GlassMic />
            <View style={styles.optionLabel}>
              <Text style={styles.optionText}>Chat</Text>
              <Text style={styles.optionHint}>Darija ou français</Text>
            </View>
          </Pressable>

          {LOG_TYPES.map((type) => {
            const meta = LOG_META[type];
            return (
              <Pressable
                key={type}
                onPress={() => choose(type)}
                style={({ pressed }) => [styles.option, pressed && { opacity: 0.7 }]}>
                <View style={[styles.optionIcon, { backgroundColor: meta.color }]}>
                  <MaterialCommunityIcons name={meta.icon} size={22} color="#FFFFFF" />
                </View>
                <View style={styles.optionLabel}>
                  <Text style={styles.optionText}>{meta.label}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <FabButton bottom={bottom} open onPress={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function FabButton({ bottom, open, onPress }: { bottom: number; open: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={open ? 'Fermer le menu' : 'Ajouter une entrée'}
      style={({ pressed }) => [
        styles.fab,
        { bottom },
        open && { backgroundColor: Colors.primaryDark },
        pressed && { transform: [{ scale: 0.94 }] },
      ]}>
      <Ionicons name={open ? 'close' : 'add'} size={34} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    left: FAB_LEFT,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  menu: { position: 'absolute', left: FAB_LEFT + 4, gap: 14 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  optionIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  optionLabel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    elevation: 3,
  },
  optionText: { fontSize: 15, fontWeight: '600', color: Colors.text },
  optionHint: { fontSize: 11, color: Colors.muted, marginTop: 1 },
});
