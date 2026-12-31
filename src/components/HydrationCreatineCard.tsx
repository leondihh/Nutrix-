import { useEffect, useState } from 'react';
import { Bell, Check, Droplets, RotateCcw, Zap } from 'lucide-react';

interface Props {
  selectedDate: string;
  weightKg: number;
}

export function HydrationCreatineCard({ selectedDate, weightKg }: Props) {
  const [takesCreatine, setTakesCreatine] = useState<boolean>(() => localStorage.getItem('nutrix_creatine_enabled') !== 'false');
  const [waterMl, setWaterMl] = useState<number>(() => Number(localStorage.getItem(`nutrix_water_${selectedDate}`) || 0));
  const [creatineDone, setCreatineDone] = useState<boolean>(() => localStorage.getItem(`nutrix_creatine_done_${selectedDate}`) === 'true');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setWaterMl(Number(localStorage.getItem(`nutrix_water_${selectedDate}`) || 0));
    setCreatineDone(localStorage.getItem(`nutrix_creatine_done_${selectedDate}`) === 'true');
  }, [selectedDate]);

  const creatineGrams = Math.max(3, Math.round(weightKg * 0.06 * 10) / 10);
  const baseWaterMl = Math.round((weightKg * 35) / 50) * 50;
  const targetWaterMl = baseWaterMl + (takesCreatine ? 500 : 0);
  const pct = Math.min(100, Math.round((waterMl / Math.max(1, targetWaterMl)) * 100));

  const addWater = (delta: number) => {
    const next = Math.max(0, waterMl + delta);
    setWaterMl(next);
    localStorage.setItem(`nutrix_water_${selectedDate}`, String(next));
  };

  const toggleCreatineDone = () => {
    const next = !creatineDone;
    setCreatineDone(next);
    localStorage.setItem(`nutrix_creatine_done_${selectedDate}`, String(next));
  };

  const toggleCreatinePlan = () => {
    const next = !takesCreatine;
    setTakesCreatine(next);
    localStorage.setItem('nutrix_creatine_enabled', String(next));
  };

  const sendReminder = async () => {
    if (!('Notification' in window)) return;
    if ((await Notification.requestPermission()) !== 'granted') {
      setMsg('Bitte Benachrichtigungen für NUTRIX erlauben.');
      return;
    }
    const openL = Math.max(0, (targetWaterMl - waterMl) / 1000).toFixed(2);
    const body = `${takesCreatine && !creatineDone ? `Kreatin (${creatineGrams} g) noch offen! ` : ''}Wasser heute: ${(waterMl / 1000).toFixed(2)} / ${(targetWaterMl / 1000).toFixed(2)} L (noch ${openL} L).`;
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification('NUTRIX Wasser & Kreatin', { body, icon: '/icon-192.png' });
    }
    setMsg('Erinnerung auf Sperrbildschirm gesendet!');
  };

  return (
    <section className="card fade-in">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Droplets size={15} color="#38bdf8" /> Wasser & Kreatin
        </h2>
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="icon-btn" onClick={toggleCreatinePlan} style={{ fontSize: 11, borderColor: takesCreatine ? '#a855f7' : undefined, color: takesCreatine ? '#a855f7' : undefined }}>
            <Zap size={12} /> {takesCreatine ? 'Kreatin-Modus AN' : 'Ohne Kreatin'}
          </button>
          <button type="button" className="icon-btn" onClick={sendReminder} style={{ fontSize: 11, borderColor: '#38bdf8', color: '#38bdf8' }}>
            <Bell size={12} />
          </button>
        </span>
      </header>

      {msg && <p style={{ fontSize: 12, color: '#38bdf8', margin: '0 0 8px' }}>{msg}</p>}

      <p style={{ margin: '0 0 6px', display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
        <strong>{(waterMl / 1000).toFixed(2)} L / {(targetWaterMl / 1000).toFixed(2)} L</strong>
        <span style={{ color: '#38bdf8', fontWeight: 700 }}>{pct} % {takesCreatine ? '(inkl. +0,5 L Kreatin)' : ''}</span>
      </p>

      <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 999, overflow: 'hidden', marginBottom: 12 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #38bdf8, #14b8a6)', borderRadius: 999, transition: 'width 0.25s ease' }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 6, marginBottom: takesCreatine ? 10 : 0 }}>
        <button type="button" className="icon-btn" onClick={() => addWater(250)}>+250 ml</button>
        <button type="button" className="icon-btn" onClick={() => addWater(500)}>+500 ml</button>
        <button type="button" className="icon-btn" onClick={() => addWater(750)}>+750 ml</button>
        <button type="button" className="icon-btn" onClick={() => addWater(-250)} title="250 ml abziehen"><RotateCcw size={13} /></button>
      </div>

      {takesCreatine && (
        <button
          type="button"
          onClick={toggleCreatineDone}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 14,
            border: creatineDone ? '1px solid rgba(163,255,18,0.45)' : '1px solid rgba(168,85,247,0.45)',
            background: creatineDone ? 'rgba(163,255,18,0.16)' : 'rgba(168,85,247,0.14)',
            color: creatineDone ? '#a3ff12' : '#e9d5ff',
            fontWeight: 700,
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            cursor: 'pointer',
          }}
        >
          <Check size={15} />
          {creatineDone ? `Kreatin (${creatineGrams} g) heute erledigt` : `Kreatin (${creatineGrams} g für ${weightKg} kg) abhaken`}
        </button>
      )}
    </section>
  );
}
