import { Image } from "lucide-react";
import { detectKiwiPattern, getImageFingerprint, matchVisualMemory, rememberFoodVisual } from "../utils/visualMemory";
import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import { useEffect, useRef, useState } from 'react';
import type { FoodEntry, Nutrients } from '../types/nutrition';
import { EMPTY_NUTRIENTS } from '../storage/db';
import { searchProducts, type SearchProduct } from '../services/openFoodFacts';
import { searchBaseFoods } from '../constants/baseFoods';
import { getFollowUpQuestions } from '../utils/mealAssistant';
import { formatNutrient } from '../utils/nutritionCalc';

const FOOD_MAP: Record<string, string> = {
  banana: "Banane", "granny smith": "Apfel", strawberry: "Erdbeeren", orange: "Orange",
  lemon: "Zitrone", pineapple: "Ananas", fig: "Feige", pomegranate: "Granatapfel",
  broccoli: "Brokkoli", cauliflower: "Blumenkohl", zucchini: "Zucchini", cucumber: "Gurke",
  "bell pepper": "Paprika", mushroom: "Pilze", cabbage: "Kohl", carrot: "Karotte",
  corn: "Mais", potato: "Kartoffel", artichoke: "Artischocke",
  pizza: "Pizza", cheeseburger: "Burger", hamburger: "Burger", hotdog: "Hotdog",
  "french loaf": "Baguette", bagel: "Bagel", pretzel: "Brezel", croissant: "Croissant",
  carbonara: "Spaghetti Carbonara", spaghetti: "Spaghetti", lasagna: "Lasagne",
  "meat loaf": "Hackbraten", steak: "Steak", chicken: "Hähnchen",
  guacamole: "Avocado", burrito: "Burrito", taco: "Taco", salad: "Salat",
  "ice cream": "Eiscreme", chocolate: "Schokolade", waffle: "Waffel", pancake: "Pfannkuchen",
  espresso: "Espresso", "coffee mug": "Kaffee", cup: "Getränk",
};
const FOOD_KEYS = Object.keys(FOOD_MAP);

interface Props {
  selectedDate: string;
  mealType: FoodEntry['mealType'];
  onSaveEntry: (entry: FoodEntry) => Promise<void>;
}

export function PhotoFoodScanner({ selectedDate, mealType, onSaveEntry }: Props) {
  const [camOpen, setCamOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [selectedItem, setSelectedItem] = useState<SearchProduct | null>(null);
  const [matches, setMatches] = useState<SearchProduct[]>([]);
  const [amount, setAmount] = useState('1');
  const [unit, setUnit] = useState<'serving' | 'g'>('serving');
  const [textInput, setTextInput] = useState('');
  const [listening, setListening] = useState(false);
  const [adj, setAdj] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const modelRef = useRef<mobilenet.MobileNet | null>(null);
  const lastFpRef = useRef<number[]>([]);

  const stopCam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamOpen(false);
  };

  useEffect(() => () => stopCam(), []);

  const resetAll = () => {
    stopCam();
    setPreview(null);
    setStatus('');
    setSelectedItem(null);
    setMatches([]);
    setTextInput('');
    setAdj({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const startInAppCam = async () => {
    resetAll();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCamOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setStatus('Kamera nicht verfügbar – nutze bitte Galerie.');
    }
  };

  const snapPhoto = () => {
    if (!videoRef.current) return;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 360;
    c.getContext('2d')?.drawImage(videoRef.current, 0, 0, 480, 360);
    setPreview(c.toDataURL('image/jpeg', 0.85));
    stopCam();
    setStatus('Foto aufgenommen! Sag oder tipp kurz was es ist (z. B. Kiwi):');
  };

  const handleGallery = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    resetAll();
    setPreview(URL.createObjectURL(file));
    setStatus('Foto geladen! Sag oder tipp kurz was es ist (z. B. Kiwi):');
  };

  const analyzePhoto = async () => {
    if (!imgRef.current) return;
    try {
      setStatus("KI analysiert Bild...");
      const c = document.createElement("canvas");
      c.width = 224; c.height = 224;
      c.getContext("2d")?.drawImage(imgRef.current, 0, 0, 224, 224);
      await tf.setBackend("cpu");
      await tf.ready();
      if (!modelRef.current) modelRef.current = await mobilenet.load({ version: 2, alpha: 0.5 });
      const fp = getImageFingerprint(c);
      lastFpRef.current = fp;
      const learned = matchVisualMemory(fp);
      if (learned) {
        setStatus("Aus deinem Lern-Gedächtnis erkannt: " + learned);
        const combined = [...searchBaseFoods(learned), ...(await searchProducts(learned))].slice(0, 5);
        setMatches(combined);
        if (combined[0]) selectFood(combined[0]);
        return;
      }
      const rawPreds = await modelRef.current.classify(c, 20);
      const valid = rawPreds.filter((p) => FOOD_KEYS.some((k) => p.className.toLowerCase().includes(k)));
      const best = valid[0];
      if (!best) {
        setStatus("Kein eindeutiges Essen erkannt – bitte kurz per <Mic size={15} /> oder Text benennen:");
        return;
      }
      const prob = Math.round(best.probability * 100);
      const matchedKey = FOOD_KEYS.find((k) => best.className.toLowerCase().includes(k)) || "";
      let label = FOOD_MAP[matchedKey] || best.className;
      if ((label === "Apfel" || label === "Feige" || label === "Zitrone") && detectKiwiPattern(fp)) {
        label = "Kiwi";
      }
      setStatus("KI-Vorschlag (" + prob + "%): " + label + " – prüfe oder korrigiere per <Mic size={15} />/Text:");
      const combined = [...searchBaseFoods(label), ...(await searchProducts(label))].slice(0, 5);
      setMatches(combined);
      if (combined[0]) selectFood(combined[0]);
    } catch {
      setStatus("Bild bereit – sag oder tipp kurz was es ist:");
    }
  };

  const selectFood = (item: SearchProduct) => {
    setSelectedItem(item);
    if (item.servingGrams) { setUnit('serving'); setAmount('1'); }
    else { setUnit('g'); setAmount('100'); }
  };

  const handleDescribeOrCorrect = async (input: string) => {
    const t = input.trim();
    if (!t) return;
    const lower = t.toLowerCase();
    const numMatch = lower.match(/([+-]?\d+(?:[.,]\d+)?)/);
    const val = numMatch ? Number(numMatch[1].replace(',', '.')) : 0;
    const signed = (/weniger|minus|abziehen|zu viel/.test(lower) && val > 0) ? -val : val;
    if (selectedItem && /protein|eiweiß/.test(lower) && signed !== 0) {
      setAdj((p) => ({ ...p, protein: p.protein + signed, kcal: p.kcal + Math.round(signed * 4) }));
      setStatus(`Angepasst: ${signed} g Protein`);
      return;
    }
    if (selectedItem && /kcal|kalorien/.test(lower) && signed !== 0) {
      setAdj((p) => ({ ...p, kcal: p.kcal + signed }));
      setStatus(`Angepasst: ${signed} kcal`);
      return;
    }
    const cleaned = t.replace(/^(das ist|es ist|nein|eher|eine|ein|\d+\s*(stück|stk|g|gramm)?)\s+/i, '').trim();
    setStatus(`Suche nach "${cleaned}"...`);
    const combined = [...searchBaseFoods(cleaned), ...(await searchProducts(cleaned))].slice(0, 5);
    setMatches(combined);
    if (combined[0]) { selectFood(combined[0]); rememberFoodVisual(lastFpRef.current, combined[0].name); setStatus(`Gelernt & gefunden: ${combined[0].name}`); }
    else { setStatus(`Keine Treffer für "${cleaned}".`); }
  };

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setStatus('Spracheingabe hier nicht verfügbar.'); return; }
    const rec = new SR();
    rec.lang = 'de-DE';
    setListening(true);
    rec.onresult = (ev: any) => { const s = ev.results[0][0].transcript; setTextInput(s); void handleDescribeOrCorrect(s); };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const handleSave = async () => {
    if (!selectedItem) return;
    const raw = Number(amount.replace(',', '.'));
    if (!Number.isFinite(raw) || raw <= 0) return;
    const finalGrams = unit === 'serving' ? Math.round(raw * (selectedItem.servingGrams || 100) * 100) / 100 : raw;
    const factor = 100 / finalGrams;
    const base: Nutrients = { ...EMPTY_NUTRIENTS, ...selectedItem.nutrientsPer100g };
    const addAdj = (orig: number | null, delta: number) => delta === 0 ? orig : Math.max(0, Math.round(((orig ?? 0) + delta * factor) * 100) / 100);
    await onSaveEntry({
      id: crypto.randomUUID(),
      date: selectedDate,
      mealType,
      name: selectedItem.name,
      brand: selectedItem.brand,
      barcode: selectedItem.code || undefined,
      grams: finalGrams,
      isEstimatedPortion: true,
      source: 'photo_estimate',
      nutrientsPer100g: {
        ...base,
        caloriesKcal: addAdj(base.caloriesKcal, adj.kcal),
        proteinG: addAdj(base.proteinG, adj.protein),
        carbsG: addAdj(base.carbsG, adj.carbs),
        fatG: addAdj(base.fatG, adj.fat),
      },
      createdAt: Date.now(),
    });
    resetAll();
  };

  const questions = selectedItem ? getFollowUpQuestions(selectedItem.name) : [];
  return (
    <section style={{ marginBottom: 16 }}>
      <p style={{ display: 'flex', gap: 6, margin: 0 }}>
        <button type="button" className="icon-btn" style={{ flex: 1, padding: 11, borderColor: '#38bdf8', color: '#38bdf8' }} onClick={startInAppCam}>📸 Live-Kamera</button>
        <label className="icon-btn" style={{ flex: 1, textAlign: 'center', padding: 11, borderColor: '#94a3b8', color: '#f8fafc', cursor: 'pointer' }}>
          <Image size={15} /> Galerie<input type="file" accept="image/*" onChange={handleGallery} style={{ display: 'none' }} />
        </label>
        {(preview || camOpen) && <button type="button" className="del-btn" style={{ padding: '0 12px', fontWeight: 700 }} onClick={resetAll}>✕</button>}
      </p>
      {camOpen && (
        <p style={{ marginTop: 10 }}>
          <video ref={videoRef} playsInline muted style={{ width: '100%', borderRadius: 12 }} />
          <button type="button" className="primary-btn" style={{ marginTop: 8 }} onClick={snapPhoto}>Auslösen</button>
        </p>
      )}
      {preview && <p style={{ marginTop: 10 }}><img ref={imgRef} onLoad={analyzePhoto} src={preview} alt="Mahlzeit" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 12 }} /></p>}
      {status && <p style={{ fontSize: 12, color: '#38bdf8', margin: '8px 0' }}>{status}</p>}
      {preview && (
        <p style={{ display: 'flex', gap: 6, background: '#080a0d', border: '1px solid #1e242d', borderRadius: 12, padding: 10, marginBottom: 10 }}>
          <button type="button" className="icon-btn" onClick={startVoice} style={{ borderColor: listening ? '#ef4444' : '#00f59b', color: listening ? '#ef4444' : '#00f59b' }}>{listening ? '🔴' : '<Mic size={15} />'}</button>
          <input className="input" style={{ padding: 8, fontSize: 13 }} placeholder="z.B. Kiwi / +50g Protein" value={textInput} onChange={(e) => setTextInput(e.target.value)} />
          <button type="button" className="icon-btn" onClick={() => handleDescribeOrCorrect(textInput)}>OK</button>
        </p>
      )}
      {matches.map((m, i) => (
        <button key={i} type="button" onClick={() => selectFood(m)} className="entry-row" style={{ width: '100%', textAlign: 'left', borderColor: selectedItem === m ? '#00f59b' : '#1e242d' }}>
          <span><strong>{m.name}</strong> {m.servingLabel ? `(${m.servingLabel})` : ''} · {formatNutrient(m.nutrientsPer100g.caloriesKcal, 'kcal')}/100g</span>
          {selectedItem === m && <strong style={{ color: '#00f59b' }}>✓</strong>}
        </button>
      ))}
      {questions.map((q, idx) => (
        <p key={idx} style={{ background: '#080a0d', border: '1px solid #2a313d', borderRadius: 12, padding: 10, marginBottom: 10 }}>
          <strong style={{ fontSize: 12, color: '#fbbf24', display: 'block', marginBottom: 6 }}>Rückfrage: {q.question}</strong>
          {q.options.map((opt, oi) => <button key={oi} type="button" className="icon-btn" style={{ fontSize: 12, marginRight: 6 }} onClick={() => opt.searchTerm && handleDescribeOrCorrect(opt.searchTerm)}>{opt.label}</button>)}
        </p>
      ))}
      {selectedItem && (
        <p style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8 }}>
          <input type="number" step="0.1" className="gram-input" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select className="gram-input" style={{ width: 110, textAlign: 'left' }} value={unit} onChange={(e) => { const next = e.target.value as 'serving' | 'g'; setUnit(next); setAmount(next === 'serving' ? '1' : '100'); }}>
            <option value="serving">Stk. / Portion</option>
            <option value="g">Gramm (g)</option>
          </select>
          <button type="button" className="primary-btn" style={{ padding: '8px 12px', fontSize: 13 }} onClick={handleSave}>+ Speichern</button>
        </p>
      )}
    </section>
  );
}
