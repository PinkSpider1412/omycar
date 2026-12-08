import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';

import { allowExpoGo, auth } from './auth';
import { db } from './db/client';
import { cars, logs } from './db/schema';
import { getVoiceQuota, refundVoiceUse, reserveVoiceUse, VOICE_DAILY_LIMIT } from './quota';
import { MAX_AUDIO_BYTES, VoiceError, voiceToLogs } from './voice';

type Vars = { userId: string };

const LOG_TYPES = ['kilometrage', 'carburant', 'reparation', 'depense'] as const;
const FUEL_TYPES = ['Diesel', 'Essence', 'Hybride', 'Électrique'] as const;

const app = new Hono<{ Variables: Vars }>();

app.get('/', (c) => c.json({ ok: true, service: 'omycar-api', expoGo: allowExpoGo }));

// Better Auth: sign-up, sign-in, sign-out, session.
app.all('/api/auth/*', (c) => auth.handler(c.req.raw));

// Everything under /api/me requires a signed-in user.
app.use('/api/me/*', async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: 'Non authentifié' }, 401);
  c.set('userId', session.user.id);
  await next();
});

/** Car + all logs of the signed-in user. */
app.get('/api/me/data', async (c) => {
  const userId = c.get('userId');
  const [car] = await db
    .select({
      brand: cars.brand,
      model: cars.model,
      fuel: cars.fuel,
      year: cars.year,
      plate: cars.plate,
    })
    .from(cars)
    .where(eq(cars.userId, userId));
  const rows = await db
    .select({
      id: logs.id,
      type: logs.type,
      date: logs.date,
      km: logs.km,
      amount: logs.amount,
      liters: logs.liters,
      note: logs.note,
    })
    .from(logs)
    .where(eq(logs.userId, userId))
    .orderBy(desc(logs.date), desc(logs.createdAt));
  return c.json({ car: car ?? null, logs: rows.map(stripNulls) });
});

app.put('/api/me/car', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const car = parseCar(body);
  if (!car) return c.json({ error: 'Données invalides' }, 400);

  await db
    .insert(cars)
    .values({ userId, ...car })
    .onConflictDoUpdate({ target: cars.userId, set: { ...car, updatedAt: new Date() } });
  return c.json({ car });
});

app.post('/api/me/logs', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const log = parseLog(body);
  if (!log) return c.json({ error: 'Données invalides' }, 400);

  const [row] = await db
    .insert(logs)
    .values({ userId, ...log })
    .returning({
      id: logs.id,
      type: logs.type,
      date: logs.date,
      km: logs.km,
      amount: logs.amount,
      liters: logs.liters,
      note: logs.note,
    });
  return c.json({ log: stripNulls(row) }, 201);
});

/** Voice note (multipart field "audio") → draft entries for the user to confirm. Saves nothing. */
app.post('/api/me/voice', async (c) => {
  const body = await c.req.parseBody().catch(() => null);
  const audio = body?.audio;
  if (!(audio instanceof File) || audio.size === 0) return c.json({ error: 'Enregistrement manquant' }, 400);
  if (audio.size > MAX_AUDIO_BYTES) return c.json({ error: 'Enregistrement trop long (20 secondes max.)' }, 400);

  // Daily quota, taken before OpenAI is called.
  const userId = c.get('userId');
  const reserved = await reserveVoiceUse(userId);
  if (!reserved) {
    return c.json(
      {
        error: `Limite atteinte : ${VOICE_DAILY_LIMIT} messages vocaux par jour. Réessayez demain ou ajoutez l’entrée à la main.`,
        quota: await getVoiceQuota(userId),
      },
      429,
    );
  }

  try {
    return c.json({ ...(await voiceToLogs(audio)), quota: reserved.quota });
  } catch (e) {
    // "No speech heard" (422) still cost an OpenAI call, so it counts; other failures are refunded.
    if (!(e instanceof VoiceError && e.status === 422)) await refundVoiceUse(userId, reserved.day).catch(() => {});
    if (e instanceof VoiceError) return c.json({ error: e.message }, e.status);
    console.error('voice failed', e);
    return c.json({ error: 'Erreur lors de l’analyse vocale' }, 500);
  }
});

/** How many voice notes the user has left today. */
app.get('/api/me/voice/quota', async (c) => c.json(await getVoiceQuota(c.get('userId'))));

app.delete('/api/me/logs/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: 'Identifiant invalide' }, 400);

  // Scoped to the user: nobody can delete someone else's log.
  const deleted = await db
    .delete(logs)
    .where(and(eq(logs.id, id), eq(logs.userId, userId)))
    .returning({ id: logs.id });
  if (deleted.length === 0) return c.json({ error: 'Introuvable' }, 404);
  return c.body(null, 204);
});

export default app;

/* ---------- input validation ---------- */

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function parseCar(body: unknown) {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const fuel = FUEL_TYPES.find((f) => f === b.fuel);
  if (!fuel) return null;
  return {
    brand: str(b.brand, 60),
    model: str(b.model, 60),
    fuel,
    year: str(b.year, 4),
    plate: str(b.plate, 20),
  };
}

function optNumber(v: unknown, max: number): number | null | undefined {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) return undefined;
  return v;
}

function parseLog(body: unknown) {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const type = LOG_TYPES.find((t) => t === b.type);
  if (!type) return null;
  if (typeof b.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return null;

  const km = optNumber(b.km, 10_000_000);
  const amount = optNumber(b.amount, 100_000_000);
  const liters = optNumber(b.liters, 10_000);
  if (km === undefined || amount === undefined || liters === undefined) return null;

  const note = str(b.note, 200);
  return { type, date: b.date, km: km === null ? null : Math.round(km), amount, liters, note: note || null };
}

function stripNulls<T extends Record<string, unknown>>(row: T) {
  return Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null));
}
