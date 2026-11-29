// Vercel serverless function: GET /api/malabar-rate
// Reads the gold rate Malabar Gold & Diamonds publishes on
// https://www.malabargoldanddiamonds.com/in/pan-india/en/live-gold-rate.html
// (same data source their page uses) and returns it in a simple shape.
// Responses are cached at Vercel's edge for 5 minutes, so Malabar is called at most a few
// times an hour no matter how many visitors the site has.

const ENDPOINT = 'https://www.malabargoldanddiamonds.com/graphql-magento';
const QUERY =
  'query getMetalRate($filter: MetalRateFilterInput) { getMetalRate(filter: $filter) { items { entry_date entry_time purity unit rate country state } } }';
const VARIABLES = { filter: { metal_type: 'gold', country: 'India' } };

export async function fetchMalabarRates() {
  const url = `${ENDPOINT}?query=${encodeURIComponent(QUERY)}&variables=${encodeURIComponent(JSON.stringify(VARIABLES))}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        Store: 'default',
        'User-Agent': 'Mozilla/5.0 (compatible; UroojGoldRate/1.0)',
      },
    });
    if (!res.ok) throw new Error(`Malabar responded ${res.status}`);
    const json = await res.json();
    const items = json?.data?.getMetalRate?.items || [];
    const pick = (purity) => {
      const row = items.find((i) => String(i.purity).toLowerCase() === purity);
      const n = row ? Number(row.rate) : NaN;
      return Number.isFinite(n) && n > 0 ? { rate: n, date: row.entry_date, time: row.entry_time } : null;
    };
    const k22 = pick('22k');
    const k24 = pick('24k');
    if (!k22 || !k24) throw new Error('Malabar rate data missing 22k/24k');
    const k18 = pick('18k');
    const k14 = pick('14k');
    return {
      source: 'malabar',
      karat24: k24.rate,
      karat22: k22.rate,
      karat18: k18 ? k18.rate : Math.round(k24.rate * 0.75),
      karat14: k14 ? k14.rate : undefined,
      updatedAt: `${k22.date} ${k22.time}`, // Malabar's own "Last updated" (IST)
      fetchedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
}

// Plain Node (req, res) signature so the same handler runs on Vercel and in `vite dev`.
export default async function handler(req, res) {
  try {
    const data = await fetchMalabarRates();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
    res.end(JSON.stringify(data));
  } catch (e) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'Could not fetch Malabar rate', detail: String(e.message || e) }));
  }
}
