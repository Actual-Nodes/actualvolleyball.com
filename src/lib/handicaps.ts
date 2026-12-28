// Level Up handicap pool for the Shuffle league. The list and its codes are
// kept in the league app (Level Up in its admin menu) and read here when the
// site is built; nothing on this site repeats them.

import fallback from '../data/handicaps.fallback.json';
import { fromLeagueApp } from './league-app';

export const TAG_LABELS = {
  icebreaker: 'Icebreaker',
  banter: 'Banter',
  silly: 'Silly',
  communication: 'Communication',
  teamspirit: 'Team Spirit',
  mindful: 'Mindful',
  booster: 'Booster',
  fundamentals: 'Fundamentals',
  gameplay: 'Gameplay',
};
export type HandicapTag = keyof typeof TAG_LABELS;

export interface Handicap {
  /** `{level}-{n}`. The league app never gives a code to another handicap. */
  code: string;
  text: string;
  tag: HandicapTag;
  /** Only used for these team sizes ("4v4-6v6"); omitted means every format. */
  formats?: string;
}

export interface HandicapLevel {
  level: number;
  name: string;
  description: string;
  handicaps: Handicap[];
}

/** Levels follow a 4-game night. Each list comes easiest first. */
const LEVELS = [
  {
    level: 1,
    name: 'Icebreakers',
    description: 'Social and silly handicaps to break the ice, plus a few boosters that give your team a little help.',
  },
  {
    level: 2,
    name: 'Mild Restrictions',
    description: 'Light gameplay restrictions. Many are Fundamentals: habits good teams already have, like calling the ball and talking through the score.',
  },
  {
    level: 3,
    name: 'Moderate Restrictions',
    description: 'Tighter gameplay restrictions that change who does what on your team.',
  },
  {
    level: 4,
    name: 'Tough Restrictions',
    description: 'The top level. Tough restrictions that take away your best weapons or flip how volleyball works.',
  },
];

/** [3, 4, 5] is "3v3-5v5"; sizes with a gap are listed. */
function formats(sizes: unknown): string | undefined {
  if (!Array.isArray(sizes) || sizes.length === 0) return undefined;
  const s = sizes.map(Number).sort((a, b) => a - b);
  const name = (n: number) => `${n}v${n}`;
  const unbroken = s.length > 1 && s[s.length - 1] - s[0] === s.length - 1;
  return unbroken ? `${name(s[0])}-${name(s[s.length - 1])}` : s.map(name).join(', ');
}

type Raw = { handicaps?: { code?: unknown; level?: unknown; text?: unknown; type?: unknown; teamSizes?: unknown }[] };

const read = (raw: unknown): (Handicap & { level: number })[] => ((raw as Raw).handicaps ?? []).flatMap((h) => {
  if (typeof h.code !== 'string' || typeof h.text !== 'string' || typeof h.level !== 'number') return [];
  const only = formats(h.teamSizes);
  return [{
    code: h.code, level: h.level, text: h.text,
    tag: String(h.type) in TAG_LABELS ? h.type as HandicapTag : 'gameplay',
    ...(only ? { formats: only } : {}),
  }];
});

let loaded: Promise<HandicapLevel[]> | null = null;
/** Every level with its handicaps. Asked for once per build. */
export const getHandicapLevels = (): Promise<HandicapLevel[]> => (loaded ??= fromLeagueApp('/api/handicaps', read, fallback)
  .then((list) => LEVELS.map((l) => ({ ...l, handicaps: list.filter((h) => h.level === l.level) }))));
