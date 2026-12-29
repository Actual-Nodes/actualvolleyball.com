/**
 * The evening tally of the league name vote: POST /api/vote-report
 *
 * Posts one short message to the private control group. VOTES there gives the
 * full count.
 * .github/workflows/vote-report.yml calls it at 8 PM Eastern. It needs no
 * secret: it only posts from 8 PM to midnight while voting is open, once a
 * day, and the answer never includes a count.
 *
 * Env (Pages project settings): MV_STATE (KV), GROUPME_BOT_ID_TEST,
 * GROUPME_DRY_RUN ('1' logs instead of posting).
 */

import { postAsBot } from '../../src/lib/bot/groupme';
import { type VoteKV, voteState, voteSummary } from '../../src/lib/nameVote';
import { etNowString } from '../../src/lib/seasonConfig';

interface Env {
  MV_STATE?: VoteKV & {
    put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
    delete(key: string): Promise<void>;
  };
  GROUPME_BOT_ID_TEST?: string;
  GROUPME_DRY_RUN?: string;
}

const answer = (status: number, posted: boolean, note: string) => Response.json({ ok: status < 400, posted, note }, { status });

export const onRequestPost: PagesFunction<Env> = async ({ env }) => {
  if (!env.MV_STATE || !env.GROUPME_BOT_ID_TEST) return answer(503, false, 'not set up');
  if (voteState() !== 'open') return answer(200, false, 'voting is not open');
  const [today, time] = etNowString(new Date()).split(' ');
  if (time < '20:00') return answer(200, false, 'too early');

  const key = `vote-report:${today}`;
  if (await env.MV_STATE.get(key)) return answer(200, false, 'already posted today');
  await env.MV_STATE.put(key, '1', { expirationTtl: 2 * 86400 });
  try {
    await postAsBot(env.GROUPME_BOT_ID_TEST, await voteSummary(env.MV_STATE), { dryRun: env.GROUPME_DRY_RUN === '1' });
  } catch (error) {
    console.error('vote-report failed', error);
    await env.MV_STATE.delete(key).catch(() => {});
    return answer(503, false, 'try again');
  }
  return answer(200, true, 'posted');
};
