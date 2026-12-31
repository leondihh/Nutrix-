import { askFreeCloudAi } from "../utils/realAiClient";
import { useEffect, useState } from 'react';
import { Bell, Check, ImagePlus, Mic, Send, Sparkles } from 'lucide-react';
import Tesseract from 'tesseract.js';
import type { FoodEntry, Nutrients } from '../types/nutrition';
import { EMPTY_NUTRIENTS, getEntriesByDate, getSavedCustomProducts } from '../storage/db';
import { shiftDate } from '../utils/dateUtils';
import type { CalculatedTargets, UserProfile } from '../utils/profileCalc';
import { analyzeSevenDayDeficiencies, type DeficiencyAlert } from '../utils/nutritionCoach';
import { parseSmartPortion } from '../utils/portionParser';
import { searchBaseFoods } from '../constants/baseFoods';

interface Props {
  selectedDate: string;
  todayTotals: Nutrients;
  targets: CalculatedTargets;
  profile: UserProfile;
  onQuickLog: (entry: FoodEntry) => Promise<void>;
}

export function NutritionCoach({ selectedDate, todayTotals, targets, profile, onQuickLog }: Props) {
  const [messages, setMessages] = useState<{ role: "coach" | "user"; text: string }[]>(() => {
    try {
      const saved = localStorage.getItem("nutrix_chat_history");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [{ role: "coach", text: "Frag mich alles zu Mikros, Rezepten, Training oder lade Screenshots hoch!" }];
  });
  const [pending, setPending] = useState<FoodEntry[]>([]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [alerts, setAlerts] = useState<DeficiencyAlert[]>([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const load = async () => {
      const days: FoodEntry[][] = [];
      for (let i = 0; i < 7; i++) days.push(await getEntriesByDate(shiftDate(selectedDate, -i)));
      setAlerts(analyzeSevenDayDeficiencies(days, targets));
    };
    void load();
  }, [selectedDate, targets]);

  const ask = async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setInput('');

    // 1. Nur eintragen bei explizitem Eintrag-Befehl (NIEMALS bei Fragen wie "wie viel... muss ich essen")
    const isQuestion = /\?|wie viel|muss ich|bedarf|deck|wo |was |welche|warum|wie lange|dauer/i.test(q);
    const isExplicitLog = !isQuestion && /^(?:trag|trage|füge|logge|ich habe|ich hab|ich hatte)\b/i.test(q);

    if (isExplicitLog) {
      const stripped = q.replace(/^(?:ich habe|ich hab|ich hatte|trag|trage|füge|logge|bitte|gerade|noch|jetzt|mal|ungefähr|ca\.?)\s+/gi, '').replace(/\s+(?:ein|hinzu|gegessen)$/gi, '').trim();
      const p = parseSmartPortion(stripped);
      const hits = [...getSavedCustomProducts(p.cleanQuery), ...searchBaseFoods(p.cleanQuery)];
      if (hits[0]) {
        const it = hits[0];
        const g = p.grams ?? it.servingGrams ?? 100;
        const entry: FoodEntry = {
          id: crypto.randomUUID(), date: selectedDate, mealType: 'Snack', name: it.name, brand: it.brand, barcode: it.code,
          grams: g, isEstimatedPortion: p.isEstimated || !p.grams, source: 'manual', nutrientsPer100g: it.nutrientsPer100g, createdAt: Date.now(),
        };
        setPending([entry]);
        setMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'coach', text: `Erkannt: ${g} g ${it.name}. Unten kurz bestätigen:` }]);
        return;
      }
    }

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setThinking(true);
    const aiReply = await askFreeCloudAi(q, todayTotals, targets, profile, alerts, messages);
    const finalReply = aiReply;
    setThinking(false);
    setMessages((prev) => { const next = [...prev, { role: "coach" as const, text: finalReply }]; localStorage.setItem("nutrix_chat_history", JSON.stringify(next.slice(-30))); return next; });
  };

  const onImg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true);
    setMessages((p) => [...p, { role: 'user', text: `${files.length} Screenshot(s) gesendet – lese aus...` }]);
    const found: FoodEntry[] = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const { data } = await Tesseract.recognize(files[i], 'deu+eng');
        const txt = data.text.replace(/\s+/g, ' ');
        const kcal = Number((txt.match(/(\d{2,4})\s*kcal/i) || [])[1] || 0);
        const prot = Number(((txt.match(/(?:protein|eiweiß)[^\d]{0,12}(\d{1,3}(?:[.,]\d)?)/i) || [])[1] || '0').replace(',', '.')) || null;
        if (kcal > 0) {
          found.push({ id: crypto.randomUUID(), date: selectedDate, mealType: 'Mittagessen', name: `Screenshot #${i + 1}`, grams: 100, isEstimatedPortion: true, source: 'manual', nutrientsPer100g: { ...EMPTY_NUTRIENTS, caloriesKcal: kcal, proteinG: prot }, createdAt: Date.now() });
        }
      } catch {}
    }
    if (found.length) {
      setPending(found);
      setMessages((p) => [...p, { role: 'coach', text: `${found.length} Screenshot(s) erkannt. Unten bestätigen:` }]);
    } else {
      setMessages((p) => [...p, { role: 'coach', text: 'Keine klaren Nährwerte im Bild erkannt.' }]);
    }
    setBusy(false);
  };

  const confirm = async () => {
    for (const item of pending) await onQuickLog(item);
    setMessages((p) => [...p, { role: 'coach', text: `✓ ${pending.length} Eintrag übernommen!` }]);
    setPending([]);
  };

  const voice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setStatus('Spracheingabe nicht verfügbar.'); return; }
    const rec = new SR();
    rec.lang = 'de-DE';
    setListening(true);
    rec.onresult = (ev: any) => { void ask(ev.results[0][0].transcript); };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const notify = async () => {
    if (!('Notification' in window)) return;
    if ((await Notification.requestPermission()) !== 'granted') { setStatus('Bitte Benachrichtigungen erlauben.'); return; }
    const top = alerts[0];
    const body = top ? `7-Tage-Check: ${top.label} bei Ø ${top.avgPct} %. Tipp: ${top.tip}` : 'Deine 7-Tage-Bilanz ist top!';
    if ('serviceWorker' in navigator) (await navigator.serviceWorker.ready).showNotification('NUTRIX Check', { body, icon: '/icon-192.png' });
    setStatus('Sperrbildschirm-Alert gesendet!');
  };

  return (
    <section className="card fade-in">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}><Sparkles size={15} color="#a3ff12" /> NUTRIX AI-Coach</h2>
        <button type="button" className="icon-btn" onClick={() => { const init = [{ role: "coach" as const, text: "Neuer Chat gestartet! Wie kann ich helfen?" }]; setMessages(init); localStorage.setItem("nutrix_chat_history", JSON.stringify(init)); }} style={{ fontSize: 11 }}>Reset</button>
          <button type="button" className="icon-btn" onClick={notify} style={{ borderColor: '#a3ff12', color: '#a3ff12', fontSize: 11 }}><Bell size={13} /> Alert</button>
      </header>
      {status && <p style={{ fontSize: 12, color: '#38bdf8', margin: '0 0 8px' }}>{status}</p>}
      <article style={{ display: 'grid', gap: 8, height: "54dvh", minHeight: 340, overflowY: 'auto', marginBottom: 10 }}>
        {messages.map((m, i) => (
          <p key={i} style={{ margin: 0, padding: 10, borderRadius: 14, fontSize: 13, whiteSpace: 'pre-line', background: m.role === 'coach' ? 'rgba(255,255,255,0.05)' : 'rgba(163,255,18,0.16)' }}>{m.text}</p>
        ))}
      </article>
      {pending.length > 0 && (
        <p style={{ margin: '0 0 10px', padding: 10, borderRadius: 14, background: 'rgba(163,255,18,0.14)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 12 }}>{pending.length} Eintrag bereit</strong>
          <span style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="icon-btn" style={{ background: '#a3ff12', color: '#05070a' }} onClick={confirm}><Check size={14} /> Eintragen</button>
            <button type="button" className="del-btn" onClick={() => setPending([])}>✕</button>
          </span>
        </p>
      )}
      <form onSubmit={(e) => { e.preventDefault(); void ask(input); }} style={{ display: 'flex', gap: 6 }}>
        <label className="icon-btn" style={{ cursor: 'pointer', padding: '7px 9px' }}><ImagePlus size={16} /><input type="file" accept="image/*" multiple onChange={onImg} style={{ display: 'none' }} /></label>
        <button type="button" className="icon-btn" onClick={voice} style={{ color: listening ? '#f43f5e' : '#a3ff12', padding: '7px 9px' }}><Mic size={16} /></button>
        <input className="input" placeholder={(busy || thinking) ? 'Coach denkt nach...' : 'Frage zu Mikros, Dauer, Ausdauer...'} value={input} onChange={(e) => setInput(e.target.value)} />
        <button type="submit" className="icon-btn" style={{ color: '#a3ff12', padding: '7px 9px' }}><Send size={16} /></button>
      </form>
    </section>
  );
}
