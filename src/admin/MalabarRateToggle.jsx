import React, { useEffect, useState } from 'react';
import { ExternalLinkIcon, RefreshCwIcon } from 'lucide-react';
import { formatINR } from '../lib/format.js';
import { fetchMalabarRate, formatMalabarTime } from '../lib/liveRates.js';

const MALABAR_PAGE = 'https://www.malabargoldanddiamonds.com/in/pan-india/en/live-gold-rate.html';

/** Admin switch: use Malabar's live rate on the website, or fall back to the manual rates below. */
const MalabarRateToggle = ({ enabled, onChange }) => {
  const [preview, setPreview] = useState({ status: 'loading', data: null, error: '' });

  const load = async () => {
    setPreview((p) => ({ ...p, status: 'loading' }));
    try {
      setPreview({ status: 'ok', data: await fetchMalabarRate(), error: '' });
    } catch (e) {
      setPreview({ status: 'error', data: null, error: e.message });
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className={`p-3.5 sm:p-4 rounded-xl border space-y-3 ${enabled ? 'bg-emerald-50/60 border-emerald-300' : 'bg-stone-50 border-stone-200'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-stone-800">Fetch from Malabar</div>
          <p className="text-[11px] text-stone-500 leading-snug mt-0.5">
            {enabled
              ? "ON: the website shows Malabar Gold & Diamonds' live 24K / 22K / 18K selling rate, fetched whenever a visitor opens the site. The manual rates below are used only if Malabar can't be reached."
              : 'OFF: the website shows the manual rates entered below.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Fetch from Malabar"
          onClick={() => onChange(!enabled)}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${enabled ? 'bg-emerald-600' : 'bg-stone-300'}`}
        >
          <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white border border-stone-200 px-3 py-2 text-[11px]">
        {preview.status === 'loading' && <span className="text-stone-500">Checking Malabar's current rate…</span>}
        {preview.status === 'ok' && (
          <span className="text-stone-700">
            {'Malabar now: '}
            <strong className="font-mono">22K {formatINR(preview.data.karat22)}/g</strong>
            {' · '}
            <strong className="font-mono">24K {formatINR(preview.data.karat24)}/g</strong>
            {' · '}
            <span className="font-mono">18K {formatINR(preview.data.karat18)}/g</span>
            <span className="text-stone-400"> (updated {formatMalabarTime(preview.data.updatedAt)})</span>
          </span>
        )}
        {preview.status === 'error' && (
          <span className="text-rose-700">
            Couldn't reach Malabar right now ({preview.error}). The site will use the manual rates.
          </span>
        )}
        <span className="flex items-center gap-3">
          <button type="button" onClick={load} className="flex items-center gap-1 text-[#183C40] font-semibold cursor-pointer">
            <RefreshCwIcon className={`w-3 h-3 ${preview.status === 'loading' ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <a href={MALABAR_PAGE} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-stone-500 hover:text-stone-800">
            Source <ExternalLinkIcon className="w-3 h-3" />
          </a>
        </span>
      </div>
      {enabled && (
        <p className="text-[10.5px] text-stone-500">
          22K buying/exchange and platinum rates aren't published by Malabar, so they always use the values below.
        </p>
      )}
    </div>
  );
};

export default MalabarRateToggle;
