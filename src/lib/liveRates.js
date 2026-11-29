// Decides which gold rates the website shows:
//  - "Fetch from Malabar" ON (default): fetch /api/malabar-rate when the site opens (and every
//    10 minutes while it stays open) and use Malabar's 24K / 22K / 18K selling rates.
//  - OFF, or the fetch fails: use the rates entered manually in the admin panel.
// 22K buying (exchange) and platinum rates are not published by Malabar, so they always
// come from the admin panel.
import { useEffect, useMemo, useState } from 'react';

const REFRESH_MS = 10 * 60 * 1000;

export const isMalabarEnabled = (rates) => rates?.fetchFromMalabar !== false;

export async function fetchMalabarRate() {
  const res = await fetch('/api/malabar-rate', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Rate service responded ${res.status}`);
  const data = await res.json();
  if (!data || !data.karat22 || !data.karat24) throw new Error('Incomplete rate data');
  return data;
}

/** "2026-11-28 09:26:47" (IST) -> "28 Nov, 09:26 AM" */
export function formatMalabarTime(updatedAt) {
  const m = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/.exec(updatedAt || '');
  if (!m) return updatedAt || '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h = Number(m[4]);
  return `${Number(m[3])} ${months[Number(m[2]) - 1]}, ${String(h % 12 || 12).padStart(2, '0')}:${m[5]} ${h < 12 ? 'AM' : 'PM'}`;
}

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export function useEffectiveRates(manualRates, announcement) {
  const enabled = isMalabarEnabled(manualRates);
  const [state, setState] = useState({ status: enabled ? 'loading' : 'idle', data: null });

  useEffect(() => {
    if (!enabled) {
      setState({ status: 'idle', data: null });
      return undefined;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const data = await fetchMalabarRate();
        if (!cancelled) setState({ status: 'ok', data });
      } catch (e) {
        console.warn('Malabar rate unavailable, using manual rates:', e.message);
        // keep showing the last good Malabar rate if we had one; otherwise fall back to manual
        if (!cancelled) setState((s) => ({ status: s.data ? 'ok' : 'error', data: s.data }));
      }
    };
    setState((s) => ({ status: s.data ? 'ok' : 'loading', data: s.data }));
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled]);

  const useMalabar = enabled && state.status === 'ok' && state.data;
  const loading = enabled && state.status === 'loading';

  const rates = useMemo(() => {
    if (!useMalabar) return { ...manualRates, source: 'manual' };
    const d = state.data;
    return {
      ...manualRates,
      karat24: d.karat24,
      karat22: d.karat22,
      karat18: d.karat18,
      change22: null, // Malabar doesn't publish a daily change
      lastUpdated: formatMalabarTime(d.updatedAt),
      source: 'malabar',
    };
  }, [manualRates, useMalabar, state.data]);

  // The welcome pop-up shows rates as text rows; replace the selling rows with Malabar's values
  const effectiveAnnouncement = useMemo(() => {
    if (!useMalabar || !announcement?.rightCard?.rates) return announcement;
    const rows = announcement.rightCard.rates.map((row) => {
      const label = (row.label || '').toUpperCase();
      if (label.includes('22K') && label.includes('SELLING')) return { ...row, rate: inr(rates.karat22) };
      if (label.includes('18K')) return { ...row, rate: inr(rates.karat18) };
      if (label.includes('24K')) return { ...row, rate: inr(rates.karat24) };
      return row;
    });
    return { ...announcement, rightCard: { ...announcement.rightCard, rates: rows } };
  }, [announcement, useMalabar, rates]);

  return { rates, announcement: effectiveAnnouncement, loading, malabarStatus: state.status };
}
