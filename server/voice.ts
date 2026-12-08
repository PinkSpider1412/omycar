/**
 * Voice logging: audio (Darija or French) → transcript → draft log entries.
 *
 * Step 1: OpenAI speech-to-text.
 * Step 2: an OpenAI chat model turns the transcript into structured entries.
 *
 * Nothing is saved here: the app shows the drafts and the user confirms them,
 * which then go through the normal POST /api/me/logs route.
 */

const OPENAI_URL = 'https://api.openai.com/v1';
const TRANSCRIBE_MODEL = process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-transcribe';
const EXTRACT_MODEL = process.env.OPENAI_MODEL || 'gpt-5-mini';

/** ~20 s of compressed audio is well under 1 MB; refuse anything far bigger. */
export const MAX_AUDIO_BYTES = 3 * 1024 * 1024;

const LOG_TYPES = ['kilometrage', 'carburant', 'reparation', 'depense'] as const;
type LogType = (typeof LOG_TYPES)[number];

export type VoiceDraft = {
  type: LogType;
  date: string;
  km?: number;
  amount?: number;
  liters?: number;
  note?: string;
};

export class VoiceError extends Error {
  constructor(
    public status: 400 | 422 | 502 | 503,
    message: string,
  ) {
    super(message);
  }
}

export async function voiceToLogs(audio: File): Promise<{ transcript: string; logs: VoiceDraft[] }> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new VoiceError(503, 'La saisie vocale n’est pas encore configurée.');

  const transcript = await transcribe(audio, key);
  if (!transcript) throw new VoiceError(422, 'Aucune parole détectée. Réessayez en parlant plus près du micro.');

  const logs = await extract(transcript, key);
  return { transcript, logs };
}

async function transcribe(audio: File, key: string): Promise<string> {
  const form = new FormData();
  form.append('file', audio, audio.name || 'audio.m4a');
  form.append('model', TRANSCRIBE_MODEL);
  // Vocabulary hint: Moroccan Darija mixed with French, car-related.
  form.append(
    'prompt',
    'Note vocale marocaine en darija et/ou en français à propos d’une voiture : ' +
      'plein d’essence, gasoil, vidange, garagiste, pneus, assurance, vignette, péage, lavage, ' +
      'kilométrage, dirhams (DH), litres. Ex : « 3mmert lmazout b 300 dirham », « dert vidange b 450 ».',
  );
  form.append('response_format', 'json');

  const res = await fetch(`${OPENAI_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!res.ok) throw await upstreamError('transcription', res);
  const body = (await res.json()) as { text?: string };
  return (body.text ?? '').trim();
}

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['logs'],
  properties: {
    logs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type', 'date', 'km', 'amount', 'liters', 'note'],
        properties: {
          type: { type: 'string', enum: [...LOG_TYPES] },
          date: { type: 'string', description: 'YYYY-MM-DD' },
          km: { type: ['number', 'null'], description: 'Odometer reading in km' },
          amount: { type: ['number', 'null'], description: 'Price in Moroccan dirhams (DH)' },
          liters: { type: ['number', 'null'] },
          note: { type: ['string', 'null'], description: 'Short description in French' },
        },
      },
    },
  },
} as const;

function instructions(today: string) {
  return `Tu es l’assistant de saisie de l’application OMYCAR, un carnet de bord de voiture au Maroc.
On te donne la transcription d’une note vocale en darija marocaine (écrite en lettres arabes ou latines, avec chiffres comme 3, 7, 9) et/ou en français.
Extrais chaque entrée du carnet mentionnée. Une note peut contenir plusieurs entrées.

Types :
- "carburant" : un plein / remplissage (essence, gasoil, mazout, "3mmert", "chargit"). Champs : amount (DH), liters si dit, km si dit.
- "reparation" : entretien ou réparation (vidange, pneus, freins, batterie, garagiste, "slle7t", "bdelt"). Champs : amount, note, km si dit.
- "depense" : toute autre dépense liée à la voiture (assurance, vignette, péage, parking, lavage, amende, visite technique). Champs : amount, note.
- "kilometrage" : un simple relevé du compteur sans dépense. Champ : km.

Règles :
- Aujourd’hui : ${today} (Maroc). Convertis les dates relatives (lbare7/hier = veille, "nhar l7ed" = dimanche dernier, etc.). Sans date, utilise aujourd’hui.
- Les montants sont en dirhams. "alf" = 1000, "mitin" = 200, "khmsmia" = 500, "alf o khmsmia" = 1500. Si le montant est dit en ryals, convertis : 20 ryals = 1 DH.
- km = valeur du compteur, pas la distance parcourue, sauf si rien d’autre n’est dit.
- note : courte description en français (ex : "Vidange + filtre à huile", "Assurance annuelle"). null pour carburant et kilometrage sauf précision utile.
- Ne devine pas un nombre qui n’a pas été dit : mets null.
- Si rien ne concerne la voiture, renvoie "logs": [].`;
}

async function extract(transcript: string, key: string): Promise<VoiceDraft[]> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date());

  const res = await fetch(`${OPENAI_URL}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: EXTRACT_MODEL,
      reasoning_effort: 'low',
      messages: [
        { role: 'system', content: instructions(today) },
        { role: 'user', content: transcript },
      ],
      response_format: { type: 'json_schema', json_schema: { name: 'omycar_logs', strict: true, schema: SCHEMA } },
    }),
  });
  if (!res.ok) throw await upstreamError('extraction', res);

  const body = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
  const content = body.choices?.[0]?.message?.content;
  let parsed: unknown;
  try {
    parsed = JSON.parse(content ?? '');
  } catch {
    throw new VoiceError(502, 'Réponse de l’IA illisible. Réessayez.');
  }
  const raw = (parsed as { logs?: unknown }).logs;
  return Array.isArray(raw) ? raw.slice(0, 10).flatMap((l) => sanitize(l, today)) : [];
}

/** Keeps only well-formed values; the user completes anything missing in the app. */
function sanitize(value: unknown, today: string): VoiceDraft[] {
  if (!value || typeof value !== 'object') return [];
  const v = value as Record<string, unknown>;
  const type = LOG_TYPES.find((t) => t === v.type);
  if (!type) return [];
  const date = typeof v.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.date) && v.date <= today ? v.date : today;
  const num = (x: unknown, max: number) =>
    typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : undefined;
  const km = num(v.km, 10_000_000);
  const note = typeof v.note === 'string' ? v.note.trim().slice(0, 200) : '';
  return [
    {
      type,
      date,
      km: km === undefined ? undefined : Math.round(km),
      amount: num(v.amount, 100_000_000),
      liters: num(v.liters, 10_000),
      note: note || undefined,
    },
  ];
}

async function upstreamError(step: string, res: Response): Promise<VoiceError> {
  const detail = await res.text().catch(() => '');
  // Log for `neon` function logs; never echo provider details to the client.
  console.error(`OpenAI ${step} failed`, res.status, detail.slice(0, 500));
  if (res.status === 401) return new VoiceError(503, 'La saisie vocale est mal configurée (clé OpenAI).');
  if (res.status === 429) return new VoiceError(503, 'Service vocal saturé ou crédit OpenAI épuisé. Réessayez plus tard.');
  if (res.status === 400 && step === 'transcription') return new VoiceError(400, 'Enregistrement audio illisible.');
  return new VoiceError(502, 'Le service vocal ne répond pas. Réessayez.');
}
