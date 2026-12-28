// /champions.json: the newest champions, as data.
//
// The league app's front page shows the same photos as the Hall of
// Champions here, from the one place they are kept, so neither has a copy to
// go stale. Team names only: a player's name never goes in this file. The
// app checks everything in it (VolleyballEngine shared/src/site-champions.ts).

import type { APIRoute } from 'astro';
import { getImage, inferRemoteSize } from 'astro:assets';
import { getChampions } from '../lib/champions';

const HOW_MANY = 10;
/** Sharp on a phone's screen at the size the card is shown. */
const SIZE = 640;

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.PUBLIC_R2_BASE_URL || '';
  const newest = base ? (await getChampions()).filter((c) => c.photo).slice(0, HOW_MANY) : [];
  const champions = (await Promise.all(newest.map(async (c) => {
    try {
      const src = `${base}${c.photo}`;
      const { width, height } = await inferRemoteSize(src);
      const small = Math.min(SIZE, width);
      const image = await getImage({ src, width: small, height: Math.round((small * height) / width), format: 'webp' });
      return { team: c.teamName, season: `${c.season} ${c.year}`, day: c.day, division: c.division, photo: new URL(image.src, site).toString() };
    } catch (err) {
      // One photo that can't be read leaves the list, not the build.
      console.warn(`[champions.json] Left out ${c.photo}:`, err);
      return null;
    }
  }))).filter((c) => c !== null);
  return new Response(JSON.stringify({ version: 1, champions }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
