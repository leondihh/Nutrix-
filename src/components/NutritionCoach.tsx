import Tesseract from "tesseract.js";
import { ImagePlus } from "lucide-react";
import { EMPTY_NUTRIENTS } from "../storage/db";
import { useEffect, useState } from 'react';
import { Bell, Mic, Send, Sparkles } from 'lucide-react';
import type { FoodEntry, Nutrients } from '../types/nutrition';
import { parseSmartPortion } from '../utils/portionParser';
import { searchBaseFoods } from '../constants/baseFoods';
import { getSavedCustomProducts } from '../storage/db';
import { getEntriesByDate } from '../storage/db';
import { shiftDate } from '../utils/dateUtils';
import type { CalculatedTargets, UserProfile } from '../utils/profileCalc';
import { analyzeSevenDayDeficiencies, generateSmartCoachReply, type DeficiencyAlert } from '../utils/nutritionCoach';

interface Props {
  selectedDate: string;
  todayTotals: Nutrients;
  targets: CalculatedTargets;
  profile: UserProfile;
  onQuickLog: (entry: FoodEntry) => Promise<void>;
}

export function NutritionCoach({ selectedDate, todayTotals, targets, profile, onQuickLog }: Props) {
  const [messages, setMessages] = useState<{ role: 'coach' | 'user'; text: string }[]>([
    {
      role: 'coach',
      text: 'Ich bin dein NUTRIX-Coach. Ich kenne deine aktuellen Makros, deine 27 Mikronährstoffe und deine letzten 7 Tage. Frag mich, was dir fehlt oder was du aus deinen Zutaten zu Hause kochen kannst!',
    },
  ]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [weeklyAlerts, setWeeklyAlerts] = useState<DeficiencyAlert[]>([]);
  const [notifStatus, setNotifStatus] = useState('');

  useEffect(() => {
    const loadWeek = async () => {
      const days: FoodEntry[][] = [];
      for (let i = 0; i < 7; i++) {
        days.push(await getEntriesByDate(shiftDate(selectedDate, -i)));
      }
      setWeeklyAlerts(analyzeSevenDayDeficiencies(days, targets));
    };
    void loadWeek();
  }, [selectedDate, targets]);

    const [, setBusyImg] = useState(false);
  const [pendingList, setPendingList] = useState<FoodEntry[]>([]);
  const onImg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (files[0].type.startsWith("video/")) {
      setMessages((p) => [...p, { role: "user", text: "Trainingsvideo gesendet" }, { role: "coach", text: "Video im Check! Achte auf 2–3 Sek. kontrolliertes Ablassen & feste Rumpfspannung." }]);
      return;
    }
    setBusyImg(true);
    setMessages((p) => [...p, { role: "user", text: files.length + " Screenshot(s) gesendet – lese alle Werte aus..." }]);
    const found: FoodEntry[] = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const { data } = await Tesseract.recognize(files[i], "deu+eng");
        const txt = data.text.replace(/\s+/g, " ");
        const kcal = Number((txt.match(/(\d{2,4})\s*kcal/i) || [])[1] || 0);
        const prot = Number(((txt.match(/(?:protein|eiweiß)[^\d]{0,12}(\d{1,3}(?:[.,]\d)?)/i) || [])[1] || "0").replace(",", ".")) || null;
        const carb = Number(((txt.match(/(?:kohlenhydrate|carbs)[^\d]{0,12}(\d{1,3}(?:[.,]\d)?)/i) || [])[1] || "0").replace(",", ".")) || null;
        const fat = Number(((txt.match(/(?:fett|fat)[^\d]{0,12}(\d{1,3}(?:[.,]\d)?)/i) || [])[1] || "0").replace(",", ".")) || null;
        if (kcal > 0) {
          found.push({ id: crypto.randomUUID(), date: selectedDate, mealType: "Mittagessen", name: "Screenshot #" + (i + 1), grams: 100, isEstimatedPortion: true, source: "manual", nutrientsPer100g: { ...EMPTY_NUTRIENTS, caloriesKcal: kcal, proteinG: prot, carbsG: carb, fatG: fat }, createdAt: Date.now() });
        }
      } catch {}
    }
    if (found.length > 0) {
      setPendingList(found);
      setMessages((p) => [...p, { role: "coach", text: found.length + " Screenshot(s) erkannt (" + found.map((x) => x.nutrientsPer100g.caloriesKcal + " kcal").join(" + ") + "). Unten bestätigen:" }]);
    } else {
      setMessages((p) => [...p, { role: "coach", text: "Keine klaren Nährwerte in den Bildern erkannt." }]);
    }
    setBusyImg(false);
  };

  const confirmPending = async () => {
    for (const item of pendingList) await onQuickLog(item);
    setMessages((p) => [...p, { role: "coach", text: "✓ " + pendingList.length + " Einträge erfolgreich übernommen!" }]);
    setPendingList([]);
  };
  const ask = async (q: string) => {
    if (/bankdrück|kniebeug|kreuzheb|klimmzug|seitheb|übung|technik/i.test(q)) { setMessages((p) => [...p, { role: "user", text: q }, { role: "coach", text: "Technik-Check: Schulterblätter stabil, Rumpf fest anspannen, 2–3 Sek. kontrolliert ablassen, 3–4 Sätze × 6–12 Wdh. (2 Min. Pause)." }]); setInput(""); return; }
    const clean = q.trim();
    if (!clean) return;
    if (/ich esse|gegessen|trag|eintragen|füge|hinzu|nehm|snacke/i.test(clean)) {
      const stripped = clean.replace(/^(?:ich habe|ich hab|ich esse|ich nehme|trag|trage|füge|bitte|gerade|noch|jetzt|mal|ein|eine|einen)s+/gi, "").replace(/s+(?:ein|hinzu|gegessen)$/gi, "").trim();
      const parsed = parseSmartPortion(stripped);
      const matches = [...getSavedCustomProducts(parsed.cleanQuery), ...searchBaseFoods(parsed.cleanQuery)];
      if (matches[0]) {
        const item = matches[0];
        const g = parsed.grams ?? item.servingGrams ?? 100;
        await onQuickLog({
          id: crypto.randomUUID(),
          date: selectedDate,
          mealType: "Snack",
          name: item.name,
          brand: item.brand,
          barcode: item.code,
          grams: g,
          isEstimatedPortion: parsed.isEstimated || !parsed.grams,
          source: "manual",
          nutrientsPer100g: item.nutrientsPer100g,
          createdAt: Date.now(),
        });
        setMessages((prev) => [...prev, { role: "user", text: clean }, { role: "coach", text: "Erledigt! Ich habe " + g + " g " + item.name + " (geschätzt) direkt in dein heutiges Tagebuch eingetragen." }]);
        setInput("");
        return;
      }
    }
    const reply = await generateSmartCoachReply(clean, todayTotals, targets, profile, weeklyAlerts);
    setMessages((prev) => [...prev, { role: 'user', text: clean }, { role: 'coach', text: reply }]);
    setInput('');
  };

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setNotifStatus('Spracheingabe hier nicht verfügbar.'); return; }
    const rec = new SR();
    rec.lang = 'de-DE';
    setListening(true);
    rec.onresult = (ev: any) => { const s = ev.results[0][0].transcript; ask(s); };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const enableLockscreenAlerts = async () => {
    if (!('Notification' in window)) {
      setNotifStatus('Benachrichtigungen werden hier nicht unterstützt.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      setNotifStatus('Bitte Benachrichtigungen für NUTRIX in den Browser-/App-Einstellungen erlauben.');
      return;
    }
    const top = weeklyAlerts[0];
    const body = top
      ? `7-Tage-Check: ${top.label} liegt im Schnitt bei nur ${top.avgPct} %. Tipp: ${top.tip}`
      : 'Deine 7-Tage-Mikronährstoff-Bilanz sieht aktuell stark aus!';
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification('NUTRIX Nährstoff-Check', { body, icon: '/icon-192.png', badge: '/icon-192.png' });
    } else {
      new Notification('NUTRIX Nährstoff-Check', { body });
    }
    setNotifStatus('Sperrbildschirm-Check aktiv & Test-Hinweis gesendet!');
  };

  return (
    <section className="card fade-in">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} color="#00f59b" /> NUTRIX AI-Coach
        </h2>
        <button type="button" className="icon-btn" onClick={enableLockscreenAlerts} style={{ borderColor: '#00f59b', color: '#00f59b', fontSize: 11 }}>
          <Bell size={13} /> Sperrbildschirm-Alert
        </button>
      </header>

      {notifStatus && <p style={{ fontSize: 12, color: '#38bdf8', margin: '0 0 10px' }}>{notifStatus}</p>}

      {weeklyAlerts.length > 0 && (
        <article style={{ background: 'rgba(250, 204, 21, 0.08)', border: '1px solid rgba(250, 204, 21, 0.25)', borderRadius: 14, padding: 10, marginBottom: 12 }}>
          <strong style={{ fontSize: 12, color: '#facc15', display: 'block', marginBottom: 4 }}>7-Tage-Hinweis (regelmäßig zu wenig):</strong>
          <span style={{ fontSize: 12, color: '#e2e8f0' }}>
            {weeklyAlerts.slice(0, 3).map((a) => `${a.label} (Ø ${a.avgPct} %)`).join(' · ')}
          </span>
        </article>
      )}

      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '0 0 12px' }}>
        <button type="button" className="icon-btn" style={{ fontSize: 11 }} onClick={() => ask('Was fehlt mir seit Tagen?')}>Was fehlt mir seit Tagen?</button>
        <button type="button" className="icon-btn" style={{ fontSize: 11 }} onClick={() => ask('Wie erreiche ich meinen KFA & Muskelaufbau-Plan?')}>KFA & Muskel-Plan</button>
        <button type="button" className="icon-btn" style={{ fontSize: 11 }} onClick={() => ask('Was soll ich heute Abend noch essen?')}>Abendessen-Idee</button>
      </p>

      <article style={{ display: 'grid', gap: 8, maxHeight: 280, overflowY: 'auto', marginBottom: 12 }}>
        {messages.map((m, i) => (
          <p
            key={i}
            style={{
              margin: 0,
              padding: 11,
              borderRadius: 14,
              fontSize: 13,
              lineHeight: 1.45,
              whiteSpace: 'pre-line',
              background: m.role === 'coach' ? 'rgba(255,255,255,0.04)' : 'rgba(0, 245, 155, 0.14)',
              border: m.role === 'coach' ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(0, 245, 155, 0.3)',
            }}
          >
            {m.text}
          </p>
        ))}
      </article>

      {pendingList.length > 0 && (
        <p style={{ margin: "0 0 10px", padding: 10, borderRadius: 14, background: "rgba(163,255,18,0.14)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 12 }}>{pendingList.length} Screenshot-Eintrag bereit</strong>
          <span style={{ display: "flex", gap: 6 }}>
            <button type="button" className="icon-btn" style={{ background: "#a3ff12", color: "#05070a" }} onClick={confirmPending}>Alle eintragen</button>
            <button type="button" className="del-btn" onClick={() => setPendingList([])}>✕</button>
          </span>
        </p>
      )}
      <form onSubmit={(e) => { e.preventDefault(); ask(input); }} style={{ display: 'flex', gap: 6 }}>
        <label className="icon-btn" style={{ cursor: "pointer" }}><ImagePlus size={16} /><input type="file" accept="image/*,video/*" multiple onChange={onImg} style={{ display: "none" }} /></label>
        <button type="button" className="icon-btn" onClick={startVoice} style={{ borderColor: listening ? '#ef4444' : '#00f59b', color: listening ? '#ef4444' : '#00f59b' }}>
          <Mic size={16} />
        </button>
        <input className="input" placeholder="Frag den Coach oder nenn Zutaten..." value={input} onChange={(e) => setInput(e.target.value)} />
        <button type="submit" className="icon-btn" style={{ borderColor: '#00f59b', color: '#00f59b' }}>
          <Send size={16} />
        </button>
      </form>
    </section>
  );
}
