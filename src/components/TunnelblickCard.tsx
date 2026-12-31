import { useEffect, useState } from 'react';
import { Flame, Plus, RotateCcw, Volume2 } from 'lucide-react';

interface Props {
  selectedDate: string;
}

const FLAVORS = ['Watermelon Mint', 'Blueberry', 'Strawberry', 'Energy Drink', 'Ice Coffee', 'Cola Ice'];

const LEGENDS = [
  { num: '6', name: 'POGBA', celeb: 'Milly Rock', color: '#38bdf8', id: 'pogba' },
  { num: '10', name: 'RASHFORD', celeb: 'Two-Finger Point', color: '#f43f5e', id: 'rashford' },
  { num: '14', name: 'LINGARD', celeb: 'JLingz Mask', color: '#a3ff12', id: 'lingard' },
  { num: '9', name: 'ZLATAN', celeb: 'The Lion', color: '#fb923c', id: 'zlatan' },
  { num: '11', name: 'MARTIAL', celeb: 'Ice Cold', color: '#a855f7', id: 'martial' },
  { num: '9', name: 'LUKAKU', celeb: 'Power Salute', color: '#14b8a6', id: 'lukaku' },
] as const;

function playTossCatchSound() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(720, ctx.currentTime + 0.35);
    osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.78);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.82);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.84);
  } catch {}
}

export function TunnelblickCard({ selectedDate }: Props) {
  const [strength, setStrength] = useState<75 | 100>(() => (Number(localStorage.getItem('nutrix_tb_strength')) === 100 ? 100 : 75));
  const [flavor, setFlavor] = useState<string>(() => localStorage.getItem('nutrix_tb_flavor') || 'Watermelon Mint');
  const [count, setCount] = useState<number>(() => Number(localStorage.getItem(`nutrix_tb_count_${selectedDate}`) || 0));
  const [caffeineMg, setCaffeineMg] = useState<number>(() => Number(localStorage.getItem(`nutrix_tb_mg_${selectedDate}`) || 0));
  const [legend, setLegend] = useState<(typeof LEGENDS)[number] | null>(null);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    setCount(Number(localStorage.getItem(`nutrix_tb_count_${selectedDate}`) || 0));
    setCaffeineMg(Number(localStorage.getItem(`nutrix_tb_mg_${selectedDate}`) || 0));
  }, [selectedDate]);

  const addPouch = () => {
    const nc = count + 1;
    const nm = caffeineMg + strength;
    setCount(nc);
    setCaffeineMg(nm);
    localStorage.setItem(`nutrix_tb_count_${selectedDate}`, String(nc));
    localStorage.setItem(`nutrix_tb_mg_${selectedDate}`, String(nm));
    setLegend(LEGENDS[Math.floor(Math.random() * LEGENDS.length)]);
    setAnimKey((k) => k + 1);
    playTossCatchSound();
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}>
        {FLAVORS.map((f) => (
          <button key={f} type="button" className="icon-btn" onClick={() => { setFlavor(f); localStorage.setItem('nutrix_tb_flavor', f); }} style={{ fontSize: 11, padding: '6px 4px', borderColor: flavor === f ? '#38bdf8' : undefined, color: flavor === f ? '#38bdf8' : undefined }}>{f}</button>
        ))}
      </div>

      {legend && (
        <div key={animKey} style={{ position: 'relative', height: 146, borderRadius: 20, marginBottom: 12, background: 'radial-gradient(circle at 68% 30%, rgba(220,38,38,0.38), rgba(7,9,14,0.96))', border: `1px solid ${legend.color}`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
          <div style={{ zIndex: 2 }}>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', color: '#f87171', display: 'flex', alignItems: 'center', gap: 4 }}>
              OLD TRAFFORD EDITION <Volume2 size={11} />
            </span>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#ffffff', marginTop: 2 }}>#{legend.num} {legend.name}</div>
            <div style={{ fontSize: 12, color: legend.color, fontWeight: 800, marginTop: 2 }}>{legend.celeb} · Lip-Catch!</div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{flavor} ({strength} mg)</div>
          </div>

          <div style={{ position: 'relative', width: 120, height: 130, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            <div className="utd-pouch-flight" style={{ position: 'absolute', top: 56, left: 48, width: 20, height: 20, borderRadius: '50%', background: '#05070a', border: `2px solid ${legend.color}`, color: legend.color, fontSize: 7, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>TB</div>
            <svg width="116" height="126" viewBox="0 0 116 126" className={legend.id === 'pogba' ? 'utd-milly-rock' : 'utd-player-celeb'} style={{ filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.65))' }}>
              <g stroke="#ffffff" strokeWidth="5" strokeLinejoin="round"><rect x="30" y="54" width="56" height="64" rx="14" /><circle cx="58" cy="34" r="18" /></g>
              <rect x="30" y="54" width="56" height="64" rx="14" fill="#dc2626" />
              <path d="M46 54 L58 64 L70 54" fill="#111827" />
              <text x="58" y="88" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900">{legend.num}</text>
              {legend.id === 'zlatan' && <circle cx="58" cy="14" r="7" fill="#1e293b" stroke="#ffffff" strokeWidth="2" />}
              <circle cx="58" cy="34" r="18" fill={legend.id === 'zlatan' ? '#eab308' : legend.id === 'lukaku' ? '#78350f' : '#92400e'} />
              {legend.id === 'pogba' && (<><path d="M41 26 Q58 10 75 26" fill="#111827" /><path d="M49 17 Q58 11 67 17" stroke="#facc15" strokeWidth="4" strokeLinecap="round" fill="none" /></>)}
              {legend.id === 'rashford' && <rect x="42" y="13" width="32" height="11" rx="5" fill="#111827" />}
              {legend.id !== 'pogba' && legend.id !== 'rashford' && <path d="M41 26 Q58 13 75 26" fill="#111827" />}
              <circle cx="51" cy="32" r="2" fill="#fff" /><circle cx="65" cy="32" r="2" fill="#fff" />
              <rect x="54" y="40" width="8" height="3" rx="1.5" fill="#fb7185" />
              {legend.id === 'pogba' && (<g className="utd-milly-arms"><path d="M30 62 L52 72 L68 66" stroke="#92400e" strokeWidth="8" strokeLinecap="round" fill="none" /><path d="M86 62 L64 82 L46 78" stroke="#92400e" strokeWidth="8" strokeLinecap="round" fill="none" /></g>)}
              {legend.id === 'rashford' && (<g className="utd-arm-point"><path d="M30 62 L20 92" stroke="#92400e" strokeWidth="8" strokeLinecap="round" fill="none" /><path d="M86 62 L74 30" stroke="#92400e" strokeWidth="8" strokeLinecap="round" fill="none" /></g>)}
              {legend.id === 'lingard' && (<g><path d="M30 62 L44 35 L55 36" stroke="#92400e" strokeWidth="8" strokeLinecap="round" fill="none" /><path d="M86 62 L72 35 L61 36" stroke="#92400e" strokeWidth="8" strokeLinecap="round" fill="none" /></g>)}
              {(legend.id === 'zlatan' || legend.id === 'martial' || legend.id === 'lukaku') && (<g><path d="M30 62 L10 42" stroke={legend.id === 'zlatan' ? '#eab308' : '#78350f'} strokeWidth="8" strokeLinecap="round" fill="none" /><path d="M86 62 L106 42" stroke={legend.id === 'zlatan' ? '#eab308' : '#78350f'} strokeWidth="8" strokeLinecap="round" fill="none" /></g>)}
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
        <button type="button" className="icon-btn" onClick={() => { setCount(0); setCaffeineMg(0); localStorage.setItem(`nutrix_tb_count_${selectedDate}`, '0'); localStorage.setItem(`nutrix_tb_mg_${selectedDate}`, '0'); setLegend(null); }} style={{ padding: '11px' }}>
          <RotateCcw size={14} />
        </button>
      </div>
    </section>
  );
}
