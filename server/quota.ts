import { and, eq, sql } from 'drizzle-orm';

import { db } from './db/client';
import { voiceUsage } from './db/schema';

/** Voice notes each user may have analysed per day. Override with VOICE_DAILY_LIMIT. */
export const VOICE_DAILY_LIMIT = Math.max(0, Number(process.env.VOICE_DAILY_LIMIT) || 5);

export type VoiceQuota = { limit: number; used: number; remaining: number };

/** Today's date in Morocco: the quota resets at local midnight. */
function today(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date());
}

const quota = (used: number): VoiceQuota => ({
  limit: VOICE_DAILY_LIMIT,
  used,
  remaining: Math.max(0, VOICE_DAILY_LIMIT - used),
});

export async function getVoiceQuota(userId: string): Promise<VoiceQuota> {
  const [row] = await db
    .select({ count: voiceUsage.count })
    .from(voiceUsage)
    .where(and(eq(voiceUsage.userId, userId), eq(voiceUsage.day, today())));
  return quota(row?.count ?? 0);
}

/**
 * Takes one use from today's quota before calling OpenAI. A single atomic
 * upsert, so parallel requests can't go past the limit. Returns the day the
 * use was counted on (for refunds), or null when the limit is reached.
 */
export async function reserveVoiceUse(userId: string): Promise<{ day: string; quota: VoiceQuota } | null> {
  const day = today();
  const [row] = await db
    .insert(voiceUsage)
    .values({ userId, day, count: 1 })
    .onConflictDoUpdate({
      target: [voiceUsage.userId, voiceUsage.day],
      set: { count: sql`${voiceUsage.count} + 1` },
      setWhere: sql`${voiceUsage.count} < ${VOICE_DAILY_LIMIT}`,
    })
    .returning({ count: voiceUsage.count });
  if (!row || row.count > VOICE_DAILY_LIMIT) return null;
  return { day, quota: quota(row.count) };
}

/** Gives a use back when the analysis failed on our side or OpenAI's (the user isn't to blame). */
export async function refundVoiceUse(userId: string, day: string): Promise<void> {
  await db
    .update(voiceUsage)
    .set({ count: sql`greatest(${voiceUsage.count} - 1, 0)` })
    .where(and(eq(voiceUsage.userId, userId), eq(voiceUsage.day, day)));
}
