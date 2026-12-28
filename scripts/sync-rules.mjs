/**
 * Saves the league's rules, as they are now in the league app, to
 * src/data/rules.fallback.json. The site is built from the live rules; this
 * copy is what it uses when the app doesn't answer during a build. Run it and
 * commit the file after a big change to the rules.
 *
 * Usage: npm run sync:rules
 */
import { writeFileSync } from 'node:fs';

const res = await fetch(process.env.RULES_URL || 'https://app.actualvolleyball.com/api/rules');
if (!res.ok) throw new Error(`The rules didn't load: HTTP ${res.status}`);
const rules = await res.json();
if (!rules.sections?.length) throw new Error('The rules came back empty');
writeFileSync(new URL('../src/data/rules.fallback.json', import.meta.url), `${JSON.stringify(rules, null, 1)}\n`);
console.log(`Saved ${rules.sections.length} sections.`);
