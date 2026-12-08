import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton } from '@/components/form';
import { GlassMic } from '@/components/glass-mic';
import { draftFrom, LogFields, validateDraft, type LogDraft, type LogErrors } from '@/components/log-fields';
import { Colors } from '@/constants/theme';
import { api, ApiError, type VoiceQuota } from '@/lib/api';
import { LOG_META, LOG_TYPES, useCarStore } from '@/store/car-store';

const MAX_SECONDS = 20;

/** Speech only: mono, 64 kbps AAC (.m4a) keeps 20 s around 160 KB. */
const VOICE_PRESET: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: 64000,
};

type Phase = 'idle' | 'recording' | 'recorded' | 'sending' | 'review';
type Item = { key: number; draft: LogDraft; errors: LogErrors };

export default function VocalScreen() {
  const { addLog } = useCarStore();
  const recorder = useAudioRecorder(VOICE_PRESET);
  const recState = useAudioRecorderState(recorder, 200);

  const [phase, setPhase] = useState<Phase>('idle');
  const [uri, setUri] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [saving, setSaving] = useState(false);
  /** Voice notes left today; null while loading (or if it couldn't be loaded). */
  const [quota, setQuota] = useState<VoiceQuota | null>(null);
  const limitReached = quota !== null && quota.remaining === 0;

  const autoStop = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stopping = useRef(false);

  useEffect(() => {
    let active = true;
    api
      .getVoiceQuota()
      .then((q) => active && setQuota(q))
      .catch(() => {}); // The server still enforces the limit.
    return () => {
      active = false;
    };
  }, []);

  // Leaving the screen: cancel the 20 s timer and give the audio session back.
  useEffect(
    () => () => {
      clearTimeout(autoStop.current);
      void setAudioModeAsync({ allowsRecording: false });
    },
    [],
  );

  const start = async () => {
    if (limitReached) return;
    const permission = await AudioModule.requestRecordingPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Micro désactivé', 'Autorisez l’accès au micro dans les réglages du téléphone pour utiliser le Chat.');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      Alert.alert('Enregistrement impossible', 'Le micro n’a pas pu démarrer. Réessayez.');
      return;
    }
    stopping.current = false;
    setPhase('recording');
    autoStop.current = setTimeout(() => void stop(), MAX_SECONDS * 1000);
  };

  const stop = async () => {
    if (stopping.current) return;
    stopping.current = true;
    clearTimeout(autoStop.current);
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false });
    setUri(recorder.uri);
    setPhase(recorder.uri ? 'recorded' : 'idle');
  };

  const send = async () => {
    if (!uri) return;
    setPhase('sending');
    try {
      const result = await api.voiceToLogs(uri);
      setQuota(result.quota);
      setTranscript(result.transcript);
      setItems(result.logs.map((log, i) => ({ key: i, draft: draftFrom(log), errors: {} })));
      setPhase('review');
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) {
        setQuota((q) => (q ? { ...q, used: q.limit, remaining: 0 } : q));
        Alert.alert('Limite du jour atteinte', e.message);
        restart();
        return;
      }
      Alert.alert('Analyse impossible', e instanceof Error ? e.message : 'Réessayez.');
      setPhase('recorded');
    }
  };

  const restart = () => {
    setUri(null);
    setTranscript('');
    setItems([]);
    setPhase('idle');
  };

  const updateItem = (key: number, patch: Partial<LogDraft>) =>
    setItems((list) => list.map((it) => (it.key === key ? { ...it, draft: { ...it.draft, ...patch } } : it)));

  const removeItem = (key: number) => setItems((list) => list.filter((it) => it.key !== key));

  const saveAll = async () => {
    if (saving || items.length === 0) return;
    const checked = items.map((it) => ({ ...it, ...validateDraft(it.draft) }));
    setItems(checked.map(({ key, draft, errors }) => ({ key, draft, errors })));
    if (checked.some((c) => !c.log)) return;

    setSaving(true);
    let saved = 0;
    try {
      for (const c of checked) {
        await addLog(c.log!);
        saved++;
      }
      router.back();
    } catch (e) {
      // Keep only what was not saved, so retrying never creates duplicates.
      setItems((list) => list.slice(saved));
      Alert.alert('Enregistrement impossible', e instanceof Error ? e.message : 'Réessayez.');
    } finally {
      setSaving(false);
    }
  };

  if (phase === 'review') {
    return (
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.transcript}>
            <Text style={styles.transcriptLabel}>Vous avez dit</Text>
            <Text style={styles.transcriptText}>« {transcript} »</Text>
          </View>

          {items.length === 0 ? (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="help-circle-outline" size={36} color={Colors.muted} />
              <Text style={styles.emptyText}>
                Je n’ai trouvé aucune entrée dans ce message. Dites par exemple le montant, le type de dépense ou le
                kilométrage.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.section}>
                {items.length === 1 ? '1 entrée à vérifier' : `${items.length} entrées à vérifier`}
              </Text>
              {items.map((it) => (
                <DraftCard
                  key={it.key}
                  item={it}
                  onChange={(patch) => updateItem(it.key, patch)}
                  onRemove={() => removeItem(it.key)}
                />
              ))}
              <PrimaryButton
                title={saving ? 'Enregistrement…' : items.length === 1 ? 'Enregistrer' : `Enregistrer les ${items.length}`}
                onPress={saveAll}
              />
            </>
          )}

          <Pressable onPress={restart} style={styles.linkButton} hitSlop={8} disabled={saving}>
            <Ionicons name="refresh" size={18} color={Colors.primaryDark} />
            <Text style={styles.linkText}>Recommencer l’enregistrement</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  const recording = phase === 'recording';
  const seconds = recording ? Math.min(MAX_SECONDS, Math.floor(recState.durationMillis / 1000)) : 0;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Pressable
          onPress={recording ? stop : start}
          disabled={phase === 'sending' || (limitReached && !recording)}
          accessibilityRole="button"
          accessibilityLabel={recording ? 'Arrêter l’enregistrement' : 'Démarrer l’enregistrement'}
          style={({ pressed }) => [styles.micWrap, pressed && { transform: [{ scale: 0.95 }] }]}>
          {recording && <PulseRing />}
          <GlassMic
            size={108}
            icon={recording ? 'stop' : phase === 'recorded' ? 'checkmark' : limitReached ? 'mic-off' : 'mic'}
          />
        </Pressable>

        {recording ? (
          <>
            <Text style={styles.timer}>
              0:{String(seconds).padStart(2, '0')} <Text style={styles.timerMax}>/ 0:{MAX_SECONDS}</Text>
            </Text>
            <View style={styles.progress}>
              <View style={[styles.progressFill, { width: `${(seconds / MAX_SECONDS) * 100}%` }]} />
            </View>
            <Text style={styles.heroHint}>Je vous écoute… touchez pour arrêter</Text>
          </>
        ) : phase === 'recorded' ? (
          <Text style={styles.heroTitle}>Enregistrement prêt</Text>
        ) : phase === 'sending' ? (
          <Text style={styles.heroTitle}>Analyse en cours…</Text>
        ) : limitReached ? (
          <>
            <Text style={styles.heroTitle}>Limite du jour atteinte</Text>
            <Text style={styles.heroHint}>Revenez demain, ou ajoutez vos entrées à la main avec le bouton +.</Text>
          </>
        ) : (
          <>
            <Text style={styles.heroTitle}>Touchez pour parler</Text>
            <Text style={styles.heroHint}>En darija ou en français · {MAX_SECONDS} secondes max.</Text>
          </>
        )}

        {quota && !recording && (
          <View style={styles.quota}>
            <Text style={styles.quotaText}>
              {quota.remaining} / {quota.limit} {quota.remaining > 1 ? 'messages restants' : 'message restant'} aujourd’hui
            </Text>
          </View>
        )}
      </View>

      {phase === 'sending' ? (
        <View style={styles.sending}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.sendingText}>L’IA prépare vos entrées. Vous pourrez les vérifier avant d’enregistrer.</Text>
        </View>
      ) : phase === 'recorded' ? (
        <View style={{ gap: 4 }}>
          <PrimaryButton title="Envoyer" onPress={send} />
          <Pressable onPress={restart} style={styles.linkButton} hitSlop={8}>
            <Ionicons name="refresh" size={18} color={Colors.primaryDark} />
            <Text style={styles.linkText}>Recommencer</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.examples}>
          <Text style={styles.examplesTitle}>Exemples</Text>
          {[
            '« 3mmert lmazout b 300 dirham, l compteur 125 000 »',
            '« Dert vidange 3nd garagiste b 450 DH lbare7 »',
            '« Plein d’essence 400 DH et lavage 30 DH »',
          ].map((ex) => (
            <View key={ex} style={styles.example}>
              <Ionicons name="chatbubble-ellipses-outline" size={16} color={Colors.primary} />
              <Text style={styles.exampleText}>{ex}</Text>
            </View>
          ))}
          <Text style={styles.examplesNote}>
            Plusieurs entrées dans un même message ? Pas de problème : vous les vérifierez avant l’enregistrement.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

/** One suggested entry: type selector, editable fields, remove button. */
function DraftCard({
  item,
  onChange,
  onRemove,
}: {
  item: Item;
  onChange: (patch: Partial<LogDraft>) => void;
  onRemove: () => void;
}) {
  const meta = LOG_META[item.draft.type];
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.cardIcon, { backgroundColor: meta.color }]}>
          <MaterialCommunityIcons name={meta.icon} size={20} color="#FFFFFF" />
        </View>
        <Text style={styles.cardTitle}>{meta.listTitle}</Text>
        <Pressable onPress={onRemove} hitSlop={10} accessibilityLabel="Retirer cette entrée">
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
        </Pressable>
      </View>

      <View style={styles.types}>
        {LOG_TYPES.map((type) => {
          const active = type === item.draft.type;
          return (
            <Pressable
              key={type}
              onPress={() => onChange({ type })}
              style={[styles.typeChip, active && { backgroundColor: LOG_META[type].color, borderColor: LOG_META[type].color }]}>
              <Text style={[styles.typeText, active && styles.typeTextActive]}>{LOG_META[type].label}</Text>
            </Pressable>
          );
        })}
      </View>

      <LogFields draft={item.draft} errors={item.errors} onChange={onChange} />
    </View>
  );
}

/** Soft expanding ring behind the mic while recording. */
function PulseRing() {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pulse,
        {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
          transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  hero: {
    backgroundColor: Colors.primary,
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 10,
    marginBottom: 24,
  },
  micWrap: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  pulse: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  heroTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  heroHint: { fontSize: 14, color: '#FFFFFF', opacity: 0.9, textAlign: 'center' },
  timer: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  timerMax: { fontSize: 18, fontWeight: '600', opacity: 0.75 },
  progress: {
    width: '80%',
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#FFFFFF', borderRadius: 3 },
  quota: {
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  quotaText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  sending: { alignItems: 'center', gap: 14, paddingVertical: 12 },
  sendingText: { fontSize: 14, color: Colors.muted, textAlign: 'center', lineHeight: 20 },
  examples: { gap: 12 },
  examplesTitle: { fontSize: 16, fontWeight: '700', color: Colors.navy },
  example: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  exampleText: { flex: 1, fontSize: 14, color: Colors.text, lineHeight: 20 },
  examplesNote: { fontSize: 13, color: Colors.muted, lineHeight: 19, marginTop: 4 },
  linkButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14 },
  linkText: { color: Colors.primaryDark, fontSize: 15, fontWeight: '600' },
  transcript: { backgroundColor: Colors.primarySoft, borderRadius: 16, padding: 16, marginBottom: 20, gap: 6 },
  transcriptLabel: { fontSize: 12, fontWeight: '700', color: Colors.primaryDark, textTransform: 'uppercase' },
  transcriptText: { fontSize: 15, color: Colors.text, fontStyle: 'italic', lineHeight: 22 },
  section: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  emptyText: { fontSize: 14, color: Colors.muted, textAlign: 'center', lineHeight: 20 },
  card: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 16,
    paddingBottom: 4,
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  cardIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: Colors.navy },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeText: { fontSize: 13, color: Colors.text },
  typeTextActive: { color: '#FFFFFF', fontWeight: '600' },
});
