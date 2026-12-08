'use client';
import { useState } from 'react';
import { fmtNum } from '@/lib/format';
import { trendDate, trendScale } from '@/lib/trend-chart';

export default function TrendChart({ buckets, weekly, subject = 'jawaban', split }) {
  const [active, setActive] = useState(null);
  const { top, ticks } = trendScale(buckets);
  const n = buckets.length;
  const current = buckets[active];
  const label = (b) => (weekly ? `Minggu ${trendDate(b.date)}` : trendDate(b.date));
  const xLabels = [...new Set([0, Math.floor((n - 1) / 2), n - 1])];

  function onKey(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setActive((a) => Math.min(n - 1, Math.max(0, (a ?? n - 1) + (e.key === 'ArrowRight' ? 1 : -1))));
  }

  return (
    <div className="trend" style={split && { '--trend-base': split.base.color, '--trend-accent': split.accent.color }}>
      <div
        className="trend-plot"
        tabIndex={0}
        aria-label={`Grafik ${subject} per ${weekly ? 'minggu' : 'hari'}. Gunakan panah kiri dan kanan untuk membaca nilai.`}
        onKeyDown={onKey}
        onFocus={() => setActive((a) => a ?? n - 1)}
        onBlur={() => setActive(null)}
        onMouseLeave={() => setActive(null)}
      >
        {ticks.map((t) => (
          <div key={t} className="trend-grid" style={{ bottom: `${(t / top) * 100}%` }}>
            <span>{fmtNum(t)}</span>
          </div>
        ))}
        <div className="trend-cols">
          {buckets.map((b, i) => (
            <div key={b.date} className={`trend-slot${i === active ? ' on' : ''}`} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)}>
              {b.count > 0 && <div className={`trend-col${split ? ' trend-col-split' : ''}`} style={{ height: `${(b.count / top) * 100}%` }}>
                {split && <div style={{ height: `${(b[split.key] / b.count) * 100}%` }} />}
              </div>}
            </div>
          ))}
        </div>
        {current && (
          <div
            className="trend-tip"
            role="status"
            style={{ left: `${((active + 0.5) / n) * 100}%`, transform: `translateX(${active < n / 2 ? '-10%' : '-90%'})` }}
          >
            <strong>{fmtNum(current.count)} {subject}</strong>
            <span>{label(current)}</span>
            {split && <>
              <span>{split.accent.label} {fmtNum(current[split.key])}</span>
              <span>{split.base.label} {fmtNum(current.count - current[split.key])}</span>
            </>}
          </div>
        )}
      </div>
      <div className="trend-x" aria-hidden="true">
        {xLabels.map((i) => (
          <span key={i} style={{ left: `${((i + 0.5) / n) * 100}%` }}>{trendDate(buckets[i].date)}</span>
        ))}
      </div>
    </div>
  );
}
