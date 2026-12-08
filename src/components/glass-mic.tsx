import Ionicons from '@expo/vector-icons/Ionicons';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

/** Real Liquid Glass needs iOS 26+; checked once at startup. */
const NATIVE_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * Round "liquid glass" disc with a mic (or other) icon. Native Liquid Glass on
 * iOS 26+, a frosted translucent disc with a glossy highlight elsewhere. Meant
 * to sit on a dark or colored background (the + menu backdrop, the orange hero).
 */
export function GlassMic({
  size = 52,
  icon = 'mic',
  tint = 'rgba(212, 149, 107, 0.35)',
}: {
  size?: number;
  icon?: IconName;
  tint?: string;
}) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  const glyph = <Ionicons name={icon} size={size * 0.46} color="#FFFFFF" style={styles.glyph} />;

  if (NATIVE_GLASS) {
    return (
      <GlassView glassEffectStyle="regular" tintColor={tint} style={[styles.center, round]}>
        {glyph}
      </GlassView>
    );
  }

  return (
    <View style={[styles.center, styles.frosted, round]}>
      {/* Glossy top highlight, like light catching on glass. */}
      <View
        pointerEvents="none"
        style={[
          styles.highlight,
          { width: size * 0.78, height: size * 0.42, borderRadius: size, top: size * 0.06 },
        ]}
      />
      {glyph}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  frosted: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  highlight: { position: 'absolute', backgroundColor: 'rgba(255, 255, 255, 0.22)' },
  glyph: { textShadowColor: 'rgba(0, 0, 0, 0.25)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
});
