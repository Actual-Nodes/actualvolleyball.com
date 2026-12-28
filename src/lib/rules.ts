// The league's rules. They are written once, by an admin in the league app
// (League & Settings > Rules), and read here when the site is built. Nothing
// on this site repeats them. An edit shows here after the next daily build.

import fallback from '../data/rules.fallback.json';

/** Some of a rule's words. `href` is a web address, or "#" and another section's slug. */
export interface RulePart { text: string; bold?: boolean; href?: string }
/** A heading inside a section and the rules under it. The first group may have no heading. */
export interface RuleGroup { heading?: string; id?: string; rules: RulePart[][] }
export interface RuleSection { slug: string; title: string; groups: RuleGroup[] }

const RULES_URL = process.env.RULES_URL || 'https://app.actualvolleyball.com/api/rules';

export const RAINOUTS = 'rainouts';
export const CHOOSING_A_DIVISION = 'choosing-a-division';
/** Sections with a page of their own; the rest are on /rules/. */
const OWN_PAGE: Record<string, string> = { [RAINOUTS]: '/rainout-info/', [CHOOSING_A_DIVISION]: '/rules/skill-levels/' };

/** Where a rule's link goes on this site, or null when it isn't a link we'd follow. */
function linkTo(href: unknown): string | null {
  if (typeof href !== 'string') return null;
  if (/^#[a-z0-9-]+$/.test(href)) return OWN_PAGE[href.slice(1)] ?? `/rules/${href}`;
  return href.startsWith('https://') ? href : null;
}

type Raw = { sections?: { slug?: unknown; title?: unknown; lines?: { heading?: unknown; id?: unknown; parts?: { text?: unknown; bold?: unknown; href?: unknown }[] }[] }[] };

function read(raw: Raw): RuleSection[] {
  return (raw.sections ?? []).flatMap((s) => {
    if (typeof s.slug !== 'string' || typeof s.title !== 'string' || !Array.isArray(s.lines)) return [];
    const groups: RuleGroup[] = [];
    for (const line of s.lines) {
      if (typeof line.heading === 'string') groups.push({ heading: line.heading, id: String(line.id ?? ''), rules: [] });
      else if (Array.isArray(line.parts)) {
        if (groups.length === 0) groups.push({ rules: [] });
        groups[groups.length - 1].rules.push(line.parts.map((p) => {
          const href = linkTo(p.href);
          return { text: String(p.text ?? ''), ...(p.bold ? { bold: true } : {}), ...(href ? { href } : {}) };
        }));
      }
    }
    return [{ slug: s.slug, title: s.title, groups }];
  });
}

async function load(): Promise<RuleSection[]> {
  try {
    const res = await fetch(RULES_URL, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const sections = read(await res.json());
    if (sections.length === 0) throw new Error('no sections');
    return sections;
  } catch (err) {
    console.warn(`[rules] The league app didn't answer (${(err as Error).message}) - using the saved copy.`);
    return read(fallback as Raw);
  }
}

let loaded: Promise<RuleSection[]> | null = null;
/** Every section, in the league's order. Asked for once per build. */
const allRules = (): Promise<RuleSection[]> => (loaded ??= load());

/** The sections on /rules/. */
export const getRules = async (): Promise<RuleSection[]> => (await allRules()).filter((s) => !(s.slug in OWN_PAGE));

/** One section with a page of its own. If an admin deleted it, the saved copy keeps the page from being empty. */
export const getRuleSection = async (slug: string): Promise<RuleSection> => {
  const section = (await allRules()).find((s) => s.slug === slug) ?? read(fallback as Raw).find((s) => s.slug === slug);
  if (!section) throw new Error(`No "${slug}" in the rules or the saved copy`);
  return section;
};
