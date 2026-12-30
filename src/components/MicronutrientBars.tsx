import type { Nutrients } from '../types/nutrition';
import { MICRO_FIELDS } from '../constants/nutrients';
import { formatHeaderDate } from '../utils/dateUtils';

interface Props {
  selectedDate: string;
  totals: Nutrients;
  hasMissingData: Record<keyof Nutrients, boolean>;
  microTargets: Record<keyof Nutrients, number>;
}

function getBarColor(pct: number, key?: string): string {
  const isVit = key?.startsWith("vitamin");
  if (pct >= 80) return isVit ? "#a855f7" : "#14b8a6";
  if (pct >= 45) return isVit ? "#c084fc" : "#2dd4bf";
  if (pct >= 20) return "#fb923c";
  return "#f43f5e";
}

export function MicronutrientBars({ selectedDate, totals, hasMissingData, microTargets }: Props) {
  const trackedCount = MICRO_FIELDS.filter((f) => totals[f.key] !== null && (totals[f.key] ?? 0) > 0).length;
  const wellCoveredCount = MICRO_FIELDS.filter((f) => {
    const val = totals[f.key];
    const target = microTargets[f.key] || 1;
    return val !== null && val / target >= 0.8;
  }).length;

  return (
    <section className="card fade-in">
      <h2>Mikronährstoffe · {formatHeaderDate(selectedDate)}</h2>

      <div className="macro-grid" style={{ marginBottom: 14 }}>
        <div className="macro-box">
          <span className="macro-label">Heutige Ausbeute (≥ 80 %)</span>
          <span className="macro-val" style={{ color: '#00f59b' }}>{wellCoveredCount} / {MICRO_FIELDS.length}</span>
        </div>
        <div className="macro-box">
          <span className="macro-label">Erfasste Werte heute</span>
          <span className="macro-val">{trackedCount} / {MICRO_FIELDS.length}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {MICRO_FIELDS.map((f) => {
          const val = totals[f.key];
          const target = microTargets[f.key] || 100;
          const pct = val === null ? 0 : Math.min(100, Math.round((val / target) * 100));
          const remaining = val === null ? target : Math.max(0, Math.round((target - val) * 100) / 100);
          const color = getBarColor(pct, f.key);

          return (
            <div key={f.key} style={{ background: '#080a0d', border: '1px solid #1e242d', borderRadius: 12, padding: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                <strong style={{ fontSize: 13, color: '#f8fafc' }}>
                  {f.label}{hasMissingData[f.key] ? ' *' : ''}
                </strong>
                <span style={{ fontSize: 12, color: val === null ? '#64748b' : color, fontWeight: 700 }}>
                  {val === null ? 'nicht verfügbar' : `${val} / ${target} ${f.unit} (${pct} %)`}
                </span>
              </div>

              <div style={{ width: '100%', height: 8, background: '#1e242d', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: color,
                    borderRadius: 999,
                    transition: 'width 0.6s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.4s',
                    boxShadow: pct >= 50 ? `0 0 8px ${color}88` : 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginTop: 5 }}>
                <span>Ziel: {target} {f.unit}</span>
                <span>{val === null ? 'Keine Daten in Einträgen' : remaining === 0 ? '✓ Tagesziel erreicht' : `Noch übrig: ${remaining} ${f.unit}`}</span>
              </div>
            </div>
          );
        })}
      </div>

      <p style={{ fontSize: 11, color: '#64748b', marginTop: 12, marginBottom: 0 }}>
        * Bei mindestens einem Eintrag war dieser Wert nicht in der Datenbank hinterlegt (wird nie als 0 erfunden).
      </p>
    </section>
  );
}
