import { useEffect, useState } from 'react';
import { Flame, Plus, RotateCcw } from 'lucide-react';

interface Props {
  selectedDate: string;
}

const FLAVORS = ['Ice Mint', 'Peach', 'Watermelon', 'Wild Berry', 'Mango', 'Cola'];

const UNITED_LEGENDS = [
  { num: '14', name: 'LINGARD', celeb: 'JLingz Sign', color: '#a3ff12', pose: 'jlingz' },
  { num: '6', name: 'POGBA', celeb: 'The Dab', color: '#38bdf8', pose: 'dab' },
  { num: '10', name: 'RASHFORD', celeb: 'Mindset Point', color: '#f43f5e', pose: 'point' },
  { num: '9', name: 'ZLATAN', celeb: 'Lion Pose', color: '#fb923c', pose: 'zlatan' },
  { num: '11', name: 'MARTIAL', celeb: 'Ice Cold', color: '#a855f7', pose: 'cold' },
  { num: '9', name: 'LUKAKU', celeb: 'Power Salute', color: '#14b8a6', pose: 'salute' },
] as const;

export function TunnelblickCard({ selectedDate }: Props) {
  const [strength, setStrength] = useState<75 | 100>(() => (Number(localStorage.getItem('nutrix_tb_strength')) === 100 ? 100 : 75));
  const [flavor, setFlavor] = useState<string>(() => localStorage.getItem('nutrix_tb_flavor') || 'Ice Mint');
  const [count, setCount] = useState<number>(() => Number(localStorage.getItem(`nutrix_tb_count_${selectedDate}`) || 0));
  const [caffeineMg, setCaffeineMg] = useState<number>(() => Number(localStorage.getItem(`nutrix_tb_mg_${selectedDate}`) || 0));
  const [activeLegend, setActiveLegend] = useState<(typeof UNITED_LEGENDS)[number] | null>(null);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    setCount(Number(localStorage.getItem(`nutrix_tb_count_${selectedDate}`) || 0));
    setCaffeineMg(Number(localStorage.getItem(`nutrix_tb_mg_${selectedDate}`) || 0));
  }, [selectedDate]);

  const addPouch = () => {
    const nextCount = count + 1;
    const nextMg = caffeineMg + strength;
    setCount(nextCount);
    setCaffeineMg(nextMg);
    localStorage.setItem(`nutrix_tb_count_${selectedDate}`, String(nextCount));
    localStorage.setItem(`nutrix_tb_mg_${selectedDate}`, String(nextMg));
    const pick = UNITED_LEGENDS[Math.floor(Math.random() * UNITED_LEGENDS.length)];
    setActiveLegend(pick);
    setAnimKey((k) => k + 1);
  };

  const resetToday = () => {
    setCount(0);
    setCaffeineMg(0);
    localStorage.setItem(`nutrix_tb_count_${selectedDate}`, '0');
    localStorage.setItem(`nutrix_tb_mg_${selectedDate}`, '0');
    setActiveLegend(null);
  };

  const pct = Math.min(100, Math.round((caffeineMg / 400) * 100));

  return (
    <section className="card fade-in">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Flame size={15} color="#fb923c" /> Tunnelblick Pouches
        </h2>
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="icon-btn" onClick={() => { setStrength(75); localStorage.setItem('nutrix_tb_strength', '75'); }} style={{ fontSize: 11, borderColor: strength === 75 ? '#a3ff12' : undefined, color: strength === 75 ? '#a3ff12' : undefined }}>75 mg</button>
          <button type="button" className="icon-btn" onClick={() => { setStrength(100); localStorage.setItem('nutrix_tb_strength', '100'); }} style={{ fontSize: 11, borderColor: strength === 100 ? '#f43f5e' : undefined, color: strength === 100 ? '#f43f5e' : undefined }}>100 mg</button>
        </span>
      </header>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {FLAVORS.map((f) => (
          <button key={f} type="button" className="icon-btn" onClick={() => { setFlavor(f); localStorage.setItem('nutrix_tb_flavor', f); }} style={{ fontSize: 11, padding: '5px 9px', borderColor: flavor === f ? '#38bdf8' : undefined, color: flavor === f ? '#38bdf8' : undefined }}>
            {f}
          </button>
        ))}
      </div>

      {activeLegend && (
        <div
          key={animKey}
          style={{
            position: 'relative',
            height: 116,
            borderRadius: 18,
            marginBottom: 12,
            background: 'radial-gradient(circle at 50% 25%, rgba(220, 38, 38, 0.28), rgba(7, 9, 14, 0.92))',
            border: `1px solid ${activeLegend.color}`,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
          }}
        >
          <div>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', color: '#f87171', textTransform: 'uppercase' }}>OLD TRAFFORD ERA</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: '#ffffff', marginTop: 2 }}>#{activeLegend.num} {activeLegend.name}</div>
            <div style={{ fontSize: 12, color: activeLegend.color, fontWeight: 700, marginTop: 2 }}>{activeLegend.celeb} · Lip-Catch!</div>
          </div>

          <div style={{ position: 'relative', width: 92, height: 96, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            {/* Fliegende Tunnelblick-Dose -> landet an der Lippe */}
            <div
              className="utd-pouch-flight"
              style={{
                position: 'absolute',
                top: 42,
                left: 34,
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: '#05070a',
                border: `2px solid ${activeLegend.color}`,
                color: activeLegend.color,
                fontSize: 7,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 5,
              }}
            >
              TB
            </div>

            {/* Stilisierter United-Spieler + Signature Celebration */}
            <svg width="84" height="88" viewBox="0 0 84 88" className="utd-player-celeb">
              {activeLegend.pose === 'zlatan' && <circle cx="42" cy="14" r="5" fill="#1e293b" />}
              <circle cx="42" cy="24" r="10" fill="#d97706" />
              {/* Lippen-Marker für Catch */}
              <rect x="39" y="28" width="6" height="2.5" rx="1" fill="#fb7185" />
              {/* Rotes United-Trikot */}
              <path d="M24 38 Q42 33 60 38 L64 78 L20 78 Z" fill="#dc2626" />
              <text x="42" y="61" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900">{activeLegend.num}</text>
              {/* Arme je nach Celebration */}
              {activeLegend.pose === 'jlingz' && (
                <>
                  <path d="M25 42 L34 25 L41 26" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d="M59 42 L50 25 L43 26" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                </>
              )}
              {activeLegend.pose === 'dab' && (
                <>
                  <path d="M25 42 L48 22" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d="M59 42 L78 16" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                </>
              )}
              {activeLegend.pose === 'point' && (
                <>
                  <path d="M25 42 L18 62" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d="M59 42 L53 23" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                </>
              )}
              {(activeLegend.pose === 'zlatan' || activeLegend.pose === 'salute' || activeLegend.pose === 'cold') && (
                <>
                  <path d="M25 42 L10 24" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d="M59 42 L74 24" stroke="#d97706" strokeWidth="5" strokeLinecap="round" fill="none" />
                </>
              )}
            </svg>
          </div>
        </div>
      )}

      <p style={{ margin: '0 0 6px', display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
        <strong>{count} Pouch{count === 1 ? '' : 'es'} · {caffeineMg} mg Koffein</strong>
        <span style={{ color: caffeineMg > 400 ? '#f43f5e' : '#fb923c', fontWeight: 700 }}>{pct} % (Max 400 mg)</span>
      </p>

      <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 999, overflow: 'hidden', marginBottom: 12 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: caffeineMg > 400 ? '#f43f5e' : 'linear-gradient(90deg, #fb923c, #a3ff12)', borderRadius: 999, transition: 'width 0.25s ease' }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" className="primary-btn" onClick={addPouch} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '11px' }}>
          <Plus size={16} /> +1 {flavor} ({strength} mg)
        </button>
        <button type="button" className="icon-btn" onClick={resetToday} title="Zurücksetzen" style={{ padding: '11px' }}>
          <RotateCcw size={14} />
        </button>
      </div>
    </section>
  );
}
