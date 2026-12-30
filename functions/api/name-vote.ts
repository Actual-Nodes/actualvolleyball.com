/**
 * The league name vote: /api/name-vote
 *
 *   GET   returns the ballot already stored for this link, if there is one
 *   POST  { picks: [finalist ids, favorite first] } saves or replaces it
 *
 * Both need `Authorization: Bearer <token>`, the token from the player's own
 * emailed link. See src/lib/nameVote.ts for how the links and storage work.
 *
 * A first vote also posts the new total and the top two in the private control group.
 * It never says who voted or what they picked, and changing a vote posts nothing.
 *
 * Env (Pages project settings): MV_STATE (KV), VOTE_SECRET (the same value as
 * in the localvolleyballco-ops .env), GROUPME_BOT_ID_TEST, GROUPME_DRY_RUN ('1'
 * logs instead of posting).
 */

import { postAsBot } from '../../src/lib/bot/groupme';
import { NAME_VOTE_PREFIX, type VoteKV, newVoteMessage, parsePicks, voteState, voterFromToken } from '../../src/lib/nameVote';

interface KV extends VoteKV {
  put(key: string, value: string, opts?: { metadata?: unknown }): Promise<void>;
}

interface Env {
  MV_STATE?: KV;
  VOTE_SECRET?: string;
  GROUPME_BOT_ID_TEST?: string;
  GROUPME_DRY_RUN?: string;
}

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });
const TRY_AGAIN = "Voting isn't working right now. Please try again in a few minutes.";

/** The voter and storage for this request, or the response that turns it away. */
async function check(request: Request, env: Env): Promise<{ key: string; kv: KV } | Response> {
  if (!env.MV_STATE || !env.VOTE_SECRET) {
    console.error('name-vote: MV_STATE or VOTE_SECRET is not set');
    return fail(503, TRY_AGAIN);
  }
  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const voter = await voterFromToken(token, env.VOTE_SECRET);
  if (!voter) return fail(401, "That voting link isn't complete. Open it again from your email, or enter your email for a new one.");
  const state = voteState();
  if (state === 'closed') return fail(410, 'Voting is closed. Thanks for playing along!');
  if (state === 'soon') return fail(409, "Voting hasn't started yet.");
  return { key: `${NAME_VOTE_PREFIX}${voter}`, kv: env.MV_STATE };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const voter = await check(request, env);
  if (voter instanceof Response) return voter;
  try {
    const raw = await voter.kv.get(voter.key);
    return Response.json({ ok: true, picks: raw ? JSON.parse(raw).picks : [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('name-vote: KV get failed', error);
    return fail(503, TRY_AGAIN);
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  const voter = await check(request, env);
  if (voter instanceof Response) return voter;

  const body = (await request.json().catch(() => null)) as { picks?: unknown } | null;
  const parsed = parsePicks(body?.picks);
  if (!parsed.ok) return fail(400, parsed.error);

  // If this can't be read, skip the notice rather than risk a wrong one.
  const isNew = await voter.kv.get(voter.key).then((old) => old === null, () => false);
  try {
    const { picks } = parsed;
    // The metadata copy lets the VOTES command count every ballot from one listing.
    await voter.kv.put(voter.key, JSON.stringify({ picks, at: new Date().toISOString() }), { metadata: { picks } });
  } catch (error) {
    console.error('name-vote: KV put failed', error);
    return fail(503, "We couldn't save your vote. Please try again in a minute.");
  }

  // Sent after the player gets their answer. A failed post never costs a vote.
  const botId = env.GROUPME_BOT_ID_TEST;
  if (isNew && botId) {
    waitUntil(newVoteMessage(voter.kv, { voter: voter.key.slice(NAME_VOTE_PREFIX.length), picks: parsed.picks })
      .then((message) => postAsBot(botId, message, { dryRun: env.GROUPME_DRY_RUN === '1' }))
      .catch((error) => console.error('name-vote: GroupMe post failed', error)));
  }
  return Response.json({ ok: true });
};
