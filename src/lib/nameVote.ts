// The league name vote: rank up to three finalists. The result guides the
// decision, it doesn't make it.
//
// Shared by the page (src/pages/vote.astro), the Pages Functions that store
// ballots (functions/api/name-vote.ts) and email links
// (functions/api/vote-link.ts), and the VOTES bot command.
//
// One vote each comes from the link, not from IP addresses or cookies. A link
// holds a voter id and a signature made with VOTE_SECRET. Last year's players
// and everyone who sent in a name get theirs from localvolleyballco-ops
// (email/vote-link.mjs, which has to build the same links as this file);
// anyone else can ask for one on the page. Ballots live in the MV_STATE KV
// namespace under `name-vote:<voter id>`, so voting again replaces the first
// ballot instead of adding one.
//
// The id is a keyed hash of the email address, so this site never holds the
// player list. PLAYER_IDS_KEY holds the ids of last year's players, which is
// how VOTES counts them apart from everyone else.

import { hasEtDatetimePassed } from './seasonConfig';

export interface Finalist {
  name: string;
  /** A few favorites to show under the name. */
  slogans: string[];
}

export const NAME_VOTE = {
  /** How players read the first day of voting. */
  opensLabel: 'Thursday, December 31',
  /**
   * Last moment to vote, Eastern 'YYYY-MM-DD HH:MM:SS'. Never shown to players,
   * since voting may close sooner. To close it now, set this to a past time.
   */
  closesAt: '2027-01-02 23:59:59',
  maxPicks: 3,
  /** Limits on links asked for from the page. Phones on one carrier can share an IP address. */
  linksPerIpHourly: 30,
  linksPerVoterDaily: 3,
  linksDaily: 100,
};

/**
 * The names on the ballot. Voting opens on the deploy that fills this in. This
 * repo is public, so leave it empty until the domains are reserved. Never add
 * who sent a name in.
 */
export const FINALISTS: Finalist[] = [
  {
    name: 'Actual Volleyball Co.',
    slogans: [
      'Not pickleball. Actual volleyball.',
      'Scheduled 6:30. Actual 6:40.',
      'Actual adults. Limited supervision.',
      'Planned drinks: 1. Actual: 4.',
      'Actual sand. In your actual car.',
      'Actual damages: two knees, one shoulder, one bar tab.',
    ],
  },
  {
    name: 'Some Volleyball Co.',
    slogans: [
      'Come play some volleyball. Stay for some good company.',
      'Some experience required. This counts.',
      'Some assembly required. We’re waiting on two more.',
      'Some volleyball was played.',
      'Some restrictions apply. Mainly the net.',
      'Some wins. Some losses. Some drinks.',
    ],
  },
  {
    name: 'Nobody’s Volleyball Co.',
    slogans: [
      'Nobody’s Volleyball. Everybody’s welcome.',
      'Nobody’s fault. We checked.',
      'Nobody’s got it.',
      'Nobody’s ball. Four people called it.',
      'Nobody’s in charge. I just have the keys.',
    ],
  },
  {
    name: 'Unclaimed Volleyball Co.',
    slogans: [
      'Great pass: claimed by three. Bad pass: unclaimed.',
      'No team? No problem. You’re Unclaimed.',
      'Show up unclaimed. Leave with a team.',
    ],
  },
  {
    name: 'Matt’s Volleyball',
    slogans: [
      'Come for the volleyball, stay for the people.',
      'It was only supposed to be temporary.',
      'No, I’m not Matt.',
      'Ask Matt. He’ll ask the night director.',
      'Yes, there’s an actual Matt.',
    ],
  },
  {
    name: 'Friends and Fun League',
    slogans: [
      'A league where everyone supports one another.',
    ],
  },
  {
    name: 'Outta Pocket Volleyball Co.',
    slogans: [
      'Uncontainable fun',
    ],
  },
  {
    name: 'Volley McBallface',
    slogans: [
      'Right in the face',
    ],
  },
  {
    name: 'Moxxi’s Volleyball Misfits',
    slogans: [
      'Show your teeth!',
      'Now with fewer fleas!',
      'Fetch up some fun',
    ],
  },
  {
    name: 'Unleashed Volleyball Co.',
    slogans: [
      'Off the leash. Onto the court.',
      'Sit. Stay. Spike.',
      'Built for the pack. Open to all.',
      'Serious swings. Unserious post-game.',
    ],
  },
  {
    name: 'The Social NETwork',
    slogans: [
      'Play hard. Mingle harder.',
      'Good rallies. Great company.',
      'We call it “team building.”',
      'Less scrolling. More serving.',
    ],
  },
];

export interface OtherIdea {
  name: string;
  /** One short line on why it isn't on the ballot. */
  reason: string;
}

/**
 * Ideas that didn't make the ballot, each with the reason, shown under it.
 * Fill this in on the same deploy as FINALISTS, never before, and never add
 * who sent a name in.
 */
export const OTHER_IDEAS: OtherIdea[] = [
  { name: 'Side Out Social', reason: 'Another club or league already uses it.' },
  { name: 'Valhalla Volleyball', reason: 'Another club or league already uses it.' },
  { name: 'MVB (More Volleyball)', reason: 'Another club or league already uses it.' },
  { name: 'Rally Point', reason: 'Another club or league already uses it.' },
  { name: 'All In Volleyball', reason: 'Another club or league already uses it.' },
  { name: 'Happy Hour Volleyball Club', reason: 'Other leagues already use it.' },
  { name: 'Cornelius Volleyball Club (CVC)', reason: 'Another local club already goes by CVC.' },
  { name: 'Lakeside Volley Club', reason: 'Several clubs already use it.' },
  { name: 'The Sandlot', reason: 'Other leagues already use it.' },
  { name: 'The Sandlot Social', reason: 'Other leagues already use Sandlot, and the website’s taken.' },
  { name: 'Planet Volleywood', reason: 'Another club or league already uses it.' },
  { name: 'Sandbar Social', reason: 'The website’s already taken.' },
  { name: 'The Sand Society', reason: 'The website’s already taken.' },
  { name: 'The Collective', reason: 'The website’s already taken.' },
  { name: 'Block Party', reason: 'The website’s already taken.' },
  { name: 'Rally Together', reason: 'The website’s already taken.' },
  { name: 'Beach Bums Volleyball', reason: 'Another league already uses the name and the website.' },
  { name: 'Court Culture', reason: 'Several brands already use it.' },
  { name: 'Set for Life', reason: 'Several brands already use it.' },
  { name: 'Life is a Beach League', reason: 'Another club or league already uses it.' },
];

export const VOTE_PAGE_PATH = '/vote/';
export const NAME_VOTE_PREFIX = 'name-vote:';
/** KV key for the JSON list of voter ids that belong to last year's players. */
export const PLAYER_IDS_KEY = 'vote-player-ids';

export type VoteState = 'soon' | 'open' | 'closed';

export function voteState(now: Date = new Date()): VoteState {
  if (hasEtDatetimePassed(NAME_VOTE.closesAt, now)) return 'closed';
  return FINALISTS.length > 0 ? 'open' : 'soon';
}

/** A finalist's id on a ballot: its name in lowercase with dashes. */
export function finalistId(finalist: Finalist): string {
  return finalist.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const encoder = new TextEncoder();
const hmacKey = (secret: string) =>
  crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function hmac(text: string, secret: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(text)));
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** One spelling per inbox: name+tag@ is name@, and Gmail ignores dots. */
export function voterEmail(email: string): string {
  const [, local, domain] = /^(.+)@(.+)$/.exec(email.trim().toLowerCase()) ?? ['', email, ''];
  const name = local.split('+')[0];
  return domain === 'gmail.com' || domain === 'googlemail.com' ? `${name.replace(/\./g, '')}@gmail.com` : `${name}@${domain}`;
}

export async function voterId(email: string, secret: string): Promise<string> {
  return base64url((await hmac(`voter:${voterEmail(email)}`, secret)).subarray(0, 16));
}

/** The token in a voter's link. */
export async function voteToken(voter: string, secret: string): Promise<string> {
  return `${voter}.${base64url(await hmac(`vote:${voter}`, secret))}`;
}

/** The voter id from a link's token, or null when the signature doesn't match. */
export async function voterFromToken(token: string, secret: string): Promise<string | null> {
  const match = /^([\w-]{22})\.([\w-]{43})$/.exec(token);
  if (!match) return null;
  const [, voter, signature] = match;
  const bytes = Uint8Array.from(atob(signature.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  return (await crypto.subtle.verify('HMAC', await hmacKey(secret), bytes, encoder.encode(`vote:${voter}`))) ? voter : null;
}

/** Check a ballot: one to three different finalists, favorite first. */
export function parsePicks(value: unknown, finalists: Finalist[] = FINALISTS): { ok: true; picks: string[] } | { ok: false; error: string } {
  const ids = new Set(finalists.map(finalistId));
  if (!Array.isArray(value) || value.length === 0) return { ok: false, error: 'Pick at least one name.' };
  if (value.length > NAME_VOTE.maxPicks) return { ok: false, error: `Pick up to ${NAME_VOTE.maxPicks} names.` };
  if (new Set(value).size !== value.length || !value.every((id) => ids.has(id))) {
    return { ok: false, error: 'The list of names has changed. Reload the page and vote again.' };
  }
  return { ok: true, picks: value };
}

export interface Round {
  /** Votes for each name still in, most first. */
  counts: [id: string, votes: number][];
  /** The name dropped after this round. */
  out?: string;
  /** Nothing separated the bottom names, so ballot order decided who dropped. */
  coinToss?: boolean;
}

export interface Tally {
  rounds: Round[];
  /** More than one when the last round ends in a tie. Empty with no votes. */
  winners: string[];
}

/**
 * Ranked choice (instant runoff). Each ballot counts for its highest pick still
 * in. Until someone has more than half, the name with the fewest votes drops
 * and its ballots move to their next pick. A tie at the bottom goes to the name
 * that did worse in earlier rounds, then to the one on fewer ballots.
 */
export function tally(ballots: string[][], ids: string[]): Tally {
  let left = [...ids];
  const rounds: Round[] = [];
  const mentions = (id: string) => ballots.filter((b) => b.includes(id)).length;

  while (left.length > 0) {
    const votes = new Map(left.map((id) => [id, 0]));
    for (const ballot of ballots) {
      const pick = ballot.find((id) => votes.has(id));
      if (pick) votes.set(pick, votes.get(pick)! + 1);
    }
    const counts = [...votes].sort((a, b) => b[1] - a[1]);
    const total = counts.reduce((sum, [, n]) => sum + n, 0);
    const round: Round = { counts };
    rounds.push(round);

    if (total === 0) return { rounds, winners: [] };
    if (counts[0][1] * 2 > total || left.length === 1) return { rounds, winners: [counts[0][0]] };
    if (counts.every(([, n]) => n === counts[0][1]) && left.length === 2) return { rounds, winners: left };

    const fewest = counts.at(-1)![1];
    let last = counts.filter(([, n]) => n === fewest).map(([id]) => id);
    const keepLowest = (score: (id: string) => number) => {
      const low = Math.min(...last.map(score));
      last = last.filter((id) => score(id) === low);
    };
    for (const earlier of rounds.slice(0, -1).reverse()) {
      if (last.length > 1) keepLowest((id) => earlier.counts.find(([c]) => c === id)![1]);
    }
    if (last.length > 1) keepLowest(mentions);
    round.coinToss = last.length > 1 && mentions(last[0]) > 0;
    round.out = last.at(-1)!;
    left = left.filter((id) => id !== round.out);
  }
  return { rounds, winners: [] };
}

export interface Ballot {
  voter: string;
  picks: string[];
}

/** One group's count: the totals and who leads, the picks, then each round. */
function formatGroup(title: string, ballots: string[][], finalists: Finalist[], final: boolean): string[] {
  const heading = `${title}: ${ballots.length} vote${ballots.length === 1 ? '' : 's'}`;
  if (ballots.length === 0) return [heading];
  const names = new Map(finalists.map((f) => [finalistId(f), f.name]));
  const name = (id: string) => names.get(id) ?? id;
  const { rounds, winners } = tally(ballots, [...names.keys()]);

  const picks = rounds[0].counts.map(([id]) => {
    const at = [0, 1, 2].map((place) => ballots.filter((b) => b[place] === id).length);
    return `${name(id)}: ${at.join(' / ')}`;
  });
  const steps = rounds.map(({ counts, out, coinToss }, i) => {
    const line = `Round ${i + 1}: ${counts.map(([id, n]) => `${name(id)} ${n}`).join(', ')}`;
    return out ? `${line}\n${name(out)} is out${coinToss ? ' (dead even with another name, so this was arbitrary)' : ''}.` : line;
  });
  const lead = winners.length === 0 ? 'No votes for the names on the ballot.'
    : winners.length > 1 ? `🤝 Tied: ${winners.map(name).join(' and ')}`
    : `🏆 ${final ? 'Winner' : 'Leading'}: ${name(winners[0])}`;

  return [`${heading}\n${lead}`, `First / second / third picks\n${picks.join('\n')}`, ...steps];
}

/**
 * Sections for the VOTES command: last year's players first, then everyone
 * else, never added together. Totals only, since ballots are stored without
 * names. `players` is null when the list of player ids hasn't been loaded.
 */
export function formatVoteReport(ballots: Ballot[], players: Set<string> | null, finalists: Finalist[] = FINALISTS, now: Date = new Date()): string[] {
  if (ballots.length === 0) return ['🗳️ No votes yet.'];
  const final = voteState(now) === 'closed';
  const header = `🗳️ League name vote (${final ? 'final' : 'open'})`;
  if (!players) {
    return [
      `${header}\n⚠️ The list of 2026 players isn't loaded, so everyone is counted together.`,
      ...formatGroup('All votes', ballots.map((b) => b.picks), finalists, final),
    ];
  }
  const group = (isPlayer: boolean) => ballots.filter((b) => players.has(b.voter) === isPlayer).map((b) => b.picks);
  return [
    header,
    ...formatGroup('2026 PLAYERS', group(true), finalists, final),
    ...formatGroup('EVERYONE ELSE', group(false), finalists, final),
  ];
}

/** The storage the count reads, as Pages binds it. */
export interface VoteKV {
  get(key: string): Promise<string | null>;
  list(opts: { prefix: string; cursor?: string }): Promise<{ keys: { name: string; metadata?: unknown }[]; list_complete: boolean; cursor?: string }>;
}

/** Every key under a prefix. */
export async function listKeys(kv: Pick<VoteKV, 'list'>, prefix: string): Promise<{ name: string; metadata?: unknown }[]> {
  const keys: { name: string; metadata?: unknown }[] = [];
  let cursor: string | undefined;
  do {
    const page = await kv.list({ prefix, cursor });
    keys.push(...page.keys);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return keys;
}

async function readVotes(kv: VoteKV): Promise<{ ballots: Ballot[]; players: Set<string> | null }> {
  const ballots = (await listKeys(kv, NAME_VOTE_PREFIX)).map((k) => ({
    voter: k.name.slice(NAME_VOTE_PREFIX.length),
    picks: (k.metadata as { picks?: string[] })?.picks ?? [],
  }));
  const players = await kv.get(PLAYER_IDS_KEY);
  return { ballots, players: players ? new Set(JSON.parse(players)) : null };
}

/** First and second place with every ballot counted together, from the last round. */
function topTwo(ballots: string[][], finalists: Finalist[]): string[] {
  const names = new Map(finalists.map((f) => [finalistId(f), f.name]));
  const { rounds, winners } = tally(ballots, [...names.keys()]);
  if (winners.length === 0) return [];
  const last = rounds.at(-1)!.counts;
  const line = (place: string, ids: string[]) =>
    `${ids.length > 1 ? `Tied for ${place}` : place}: ${ids.map((id) => names.get(id)).join(' and ')} (${last.find(([id]) => id === ids[0])![1]}${ids.length > 1 ? ' each' : ''})`;
  if (winners.length > 1) return [line('1st', winners)];
  const rest = last.filter(([id, n]) => id !== winners[0] && n > 0);
  const second = rest.filter(([, n]) => n === rest[0][1]).map(([id]) => id);
  return [line('1st', winners), ...(second.length ? [line('2nd', second)] : [])];
}

/**
 * The notice for a new vote: totals, then the top two overall by ranked choice.
 * Never the new ballot itself. `vote` is counted even if the listing is behind.
 */
export async function newVoteMessage(kv: VoteKV, vote: Ballot, finalists: Finalist[] = FINALISTS): Promise<string> {
  const { ballots, players } = await readVotes(kv);
  const all = [...ballots.filter((b) => b.voter !== vote.voter), vote];
  const fromPlayers = players && all.filter((b) => players.has(b.voter)).length;
  const total = `🗳️ New name vote. ${all.length} so far${fromPlayers === null ? '' : `: ${fromPlayers} from 2026 players, ${all.length - fromPlayers} from everyone else`}.`;
  const top = topTwo(all.map((b) => b.picks), finalists);
  return [total, ...(top.length ? ['Last round of ranked choice, everyone together:', ...top] : [])].join('\n');
}

/** The full count, for the VOTES command. */
export async function voteReport(kv: VoteKV): Promise<string[]> {
  const { ballots, players } = await readVotes(kv);
  return formatVoteReport(ballots, players);
}

/** The evening tally: one short message with each group's leader and top five first picks. */
export async function voteSummary(kv: VoteKV, finalists: Finalist[] = FINALISTS): Promise<string> {
  const { ballots, players } = await readVotes(kv);
  if (ballots.length === 0) return '🗳️ Name vote: no votes yet.';
  const names = new Map(finalists.map((f) => [finalistId(f), f.name]));
  const group = (title: string, picks: string[][]) => {
    if (picks.length === 0) return `${title}: 0`;
    const { rounds, winners } = tally(picks, [...names.keys()]);
    const top = rounds[0].counts.filter(([, n]) => n > 0).slice(0, 5).map(([id, n]) => `${names.get(id)} ${n}`);
    return [`${title}: ${picks.length}`, `${winners.length > 1 ? 'Tied' : 'Leading'}: ${winners.map((id) => names.get(id)).join(' and ') || 'nobody'}`,
      `First picks: ${top.join(', ') || 'none'}`].join('\n');
  };
  const inGroup = (isPlayer: boolean) => ballots.filter((b) => players!.has(b.voter) === isPlayer).map((b) => b.picks);
  const groups = players
    ? [group('2026 players', inGroup(true)), group('Everyone else', inGroup(false))]
    : [group("Everyone (the 2026 player list isn't loaded)", ballots.map((b) => b.picks))];
  return [`🗳️ Name vote: ${ballots.length} vote${ballots.length === 1 ? '' : 's'} so far`, ...groups, 'Type VOTES for the full count.'].join('\n\n');
}
