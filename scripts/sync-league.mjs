/**
 * Saves the league's rules and handicaps, as they are now in the league app,
 * to src/data/*.fallback.json. The site is built from the live ones; these
 * copies are what it uses when the app doesn't answer during a build. Run it
 * and commit the files after a big change to either.
 *
 * Usage: npm run sync:league
 */
import { writeFileSync } from 'node:fs';

const app = process.env.LEAGUE_APP_URL || 'https://app.actualvolleyball.com';
for (const [name, list] of [['rules', 'sections'], ['handicaps', 'handicaps']]) {
  const res = await fetch(`${app}/api/${name}`);
  if (!res.ok) throw new Error(`The ${name} didn't load: HTTP ${res.status}`);
  const saved = await res.json();
  if (!saved[list]?.length) throw new Error(`The ${name} came back empty`);
  writeFileSync(new URL(`../src/data/${name}.fallback.json`, import.meta.url), `${JSON.stringify(saved, null, 1)}\n`);
  console.log(`Saved ${saved[list].length} ${name}.`);
}
