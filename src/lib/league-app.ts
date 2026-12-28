// What this site is built from in the league app. An edit made there shows
// here after the next daily build.

const LEAGUE_APP_URL = process.env.LEAGUE_APP_URL || 'https://app.actualvolleyball.com';

/** What the league app says at `path`, read by `read`; the saved copy when it doesn't answer or says nothing. */
export async function fromLeagueApp<T>(path: string, read: (raw: unknown) => T[], fallback: unknown): Promise<T[]> {
  try {
    const res = await fetch(`${LEAGUE_APP_URL}${path}`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = read(await res.json());
    if (list.length === 0) throw new Error('nothing in it');
    return list;
  } catch (err) {
    console.warn(`[${path}] The league app didn't answer (${(err as Error).message}) - using the saved copy.`);
    return read(fallback);
  }
}
