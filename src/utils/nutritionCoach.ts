import type { FoodEntry, Nutrients } from '../types/nutrition';
import { MICRO_FIELDS } from '../constants/nutrients';
import { calculateDailyTotals } from './nutritionCalc';
import type { CalculatedTargets, UserProfile } from './profileCalc';
import { searchBaseFoods } from '../constants/baseFoods';
import { getSavedCustomProducts } from '../storage/db';
import { parseSmartPortion } from './portionParser';

export interface DeficiencyAlert {
  key: keyof Nutrients;
  label: string;
  avgPct: number;
  tip: string;
}

const KB = [
  { k: /selen|seele/i, n: 'Selen (~60–70 µg/Tag)', f: 'Bananen, Kokosnuss', l: 'Paranüsse (1–2 Stück decken Tagesbedarf!), Thunfisch, Lachs, Eier, Haferflocken, Käse', d: 'Rührei auf Vollkornbrot (8 Min.) oder Lachs mit Reis (15 Min.)' },
  { k: /eisen|iron/i, n: 'Eisen (~10–15 mg/Tag)', f: 'Trockenaprikosen, Himbeeren, Erdbeeren + Kiwi/Orange (für bessere Aufnahme)', l: 'Rinderhack, Kürbiskerne, Haferflocken, Linsen, Spinat', d: 'Haferflocken mit Kürbiskernen & Kiwi (3 Min.) oder Rinderhack-Pfanne (12 Min.)' },
  { k: /magnesium/i, n: 'Magnesium (~300–350 mg/Tag)', f: 'Bananen, Avocado, Himbeeren, Feigen', l: 'Kürbiskerne, Cashews, Mandeln, Haferflocken, Vollkornbrot, Spinat', d: 'Overnight Oats mit Banane & Nüssen (5 Min.)' },
  { k: /zink|zinc/i, n: 'Zink (~10–14 mg/Tag)', f: 'Avocado, Himbeeren (wenig – besser über Kerne/Tierisches)', l: 'Rindfleisch, Kürbiskerne, Gouda/Käse, Haferflocken, Eier', d: 'Vollkornbrot mit Käse & Kürbiskernen (3 Min.)' },
  { k: /vitamin\s*k|k\s*vitamin/i, n: 'Vitamin K (~60–70 µg/Tag)', f: 'Kiwis, Heidelbeeren, Weintrauben, Avocado', l: 'Spinat, Brokkoli, Rucola, Grünkohl, Schnittlauch', d: 'Rührei mit Spinat (7 Min.) oder Schafskäse-Rucola-Salat (5 Min.)' },
  { k: /vitamin\s*c|c\s*vitamin/i, n: 'Vitamin C (~95–110 mg/Tag)', f: 'Kiwis (2 Stück = 100 %!), Orangen, Erdbeeren, Mango, Ananas', l: 'Rote Paprika (roh), Brokkoli, Kartoffeln', d: 'Magerquark-Bowl mit Kiwi & Erdbeeren (4 Min.)' },
  { k: /vitamin\s*d|d\s*vitamin/i, n: 'Vitamin D (~20 µg/Tag)', f: 'In Früchten kaum enthalten', l: 'Lachs, Hering, Makrele, Eigelb, Champignons', d: 'Räucherlachs-Brot mit Ei (5 Min.) oder gebratener Lachs (12 Min.)' },
  { k: /vitamin\s*b12|b12/i, n: 'Vitamin B12 (~4 µg/Tag)', f: 'In Früchten nicht enthalten', l: 'Rindfleisch, Lachs, Hähnchen, Magerquark, Käse, Eier', d: 'Magerquark-Snack (2 Min.) oder Hähnchen-Reis-Pfanne (15 Min.)' },
  { k: /kalium|potassium/i, n: 'Kalium (~4000 mg/Tag)', f: 'Bananen, Kiwis, Honigmelone, Avocado', l: 'Kartoffeln, Spinat, Tomaten, Lachs', d: 'Kartoffeln mit Quark & Kräutern (15 Min.)' },
  { k: /kalzium|calcium/i, n: 'Calcium (~1000 mg/Tag)', f: 'Orangen, Mandarinen, Kiwis', l: 'Gouda/Käse, Schafskäse, Magerquark, Brokkoli, Mineralwasser', d: 'Schafskäse-Tomaten-Teller (4 Min.)' },
  { k: /fettsäure|omega|ungesättigt/i, n: 'Gesunde Fettsäuren (Omega-3 & ungesättigt)', f: 'Avocado', l: 'Walnüsse, Leinöl, Lachs, Kürbiskerne, Sonnenblumenkerne, Olivenöl', d: 'Quark mit 1 EL Leinöl & Walnüssen (3 Min.)' },
];

export function analyzeSevenDayDeficiencies(days: FoodEntry[][], targets: CalculatedTargets): DeficiencyAlert[] {
  const active = days.filter((d) => d.length > 0);
  if (!active.length) return [];
  const res: DeficiencyAlert[] = [];
  for (const field of MICRO_FIELDS) {
    const t = targets.micros[field.key];
    if (!t || t <= 0) continue;
    let sum = 0, cnt = 0;
    for (const d of active) {
      const v = calculateDailyTotals(d).totals[field.key];
      if (v !== null) { sum += Math.min(120, (v / t) * 100); cnt++; }
    }
    if (cnt >= 1 && Math.round(sum / cnt) < 60) {
      const m = KB.find((x) => x.k.test(field.label));
      res.push({ key: field.key, label: field.label, avgPct: Math.round(sum / cnt), tip: m ? m.l : 'Vollwertige Lebensmittel ergänzen' });
    }
  }
  return res.sort((a, b) => a.avgPct - b.avgPct);
}

export async function generateSmartCoachReply(qRaw: string, totals: Nutrients, targets: CalculatedTargets, profile: UserProfile, alerts: DeficiencyAlert[]): Promise<string> {
  const q = qRaw.toLowerCase();
  if (/ausdauer|kondition|cardio|joggen|laufen|puls|vo2|fettverbrennung/i.test(q)) {
    return 'Ausdauer steigern (2-Säulen-Plan):\n• 2×/Woche Grundlagenausdauer (Zone 2): 35–50 Min. lockeres Joggen/Radfahren (Puls ~130–145 bpm).\n• 1×/Woche Intervalle (HIIT): 10 Min. Warm-up, dann 4× 3 Min. zügig + 2 Min. locker.\n• Vorher Carbs (Banane/Hafer), danach Wasser, Elektrolyte & Protein!';
  }
  if (/wie lange|dauer|minuten|schnell|rezept|zubereit|kochen/i.test(q)) {
    if (/pfannkuchen|pancake/i.test(q)) return 'Protein-Hafer-Pfannkuchen: ca. 10–12 Min. (60 g Haferflocken + 2 Eier + 1/2 Banane mixen, je 2 Min. pro Seite braten).';
    if (/hähnchen|reis/i.test(q)) return 'Hähnchen mit Reis & Gemüse: ca. 15–18 Min. (Reis 12 Min. kochen, Hähnchen & Gemüse parallel 8 Min. anbraten).';
    if (/rührei|omlett|omelett/i.test(q)) return 'Rührei mit Spinat & Schafskäse: ca. 6–8 Min. in der Pfanne.';
    return 'Schnelle Gerichte nach Zeit:\n• 3 Min. (ohne Kochen): 250 g Magerquark + Kiwi + Kürbiskerne\n• 7 Min.: 3 Rühreier mit Spinat & Vollkornbrot\n• 15 Min.: Hähnchen-Gemüse-Pfanne mit Reis';
  }
  const hitKb = KB.find((x) => x.k.test(q));
  if (hitKb) return `${hitKb.n}:\n• Früchte: ${hitKb.f}\n• Top-Lebensmittel: ${hitKb.l}\n• Gerichte: ${hitKb.d}`;

  if (/nährwert|mikro|vitamin|hat denn|steckt in|gibt mir|wie viel|was hat|was bringt/i.test(q)) {
    const clean = q.replace(/^(?:was für|welche|was|wie viel|sag mir|zeig mir|gib mir)\s+/gi, '').replace(/(?:nährwerte|mikros|mikronährstoffe|vitamine|hat denn|gibt mir denn|steckt in|haben|hat|so)\s*/gi, ' ').trim();
    const p = parseSmartPortion(clean);
    const hits = [...getSavedCustomProducts(p.cleanQuery), ...searchBaseFoods(p.cleanQuery)];
    if (hits[0]) {
      const it = hits[0], g = p.grams ?? it.servingGrams ?? 100, f = g / 100, n = it.nutrientsPer100g;
      const ms = MICRO_FIELDS.map((mf) => {
        const v = n[mf.key]; if (!v || v <= 0) return null;
        const amt = Math.round(v * f * 10) / 10, pct = Math.round((amt / (targets.micros[mf.key] || 1)) * 100);
        return pct >= 4 ? `• ${mf.label}: ${amt} ${mf.unit} (${pct} %)` : null;
      }).filter(Boolean).slice(0, 6);
      return `${it.name} (${g} g): ${Math.round((n.caloriesKcal ?? 0) * f)} kcal | ${Math.round((n.proteinG ?? 0) * f * 10) / 10} g E | ${Math.round((n.carbsG ?? 0) * f * 10) / 10} g KH | ${Math.round((n.fatG ?? 0) * f * 10) / 10} g Fett\n${ms.length ? '\nTop-Mikros:\n' + ms.join('\n') : ''}`;
    }
  }

  if (/heute|mein|mir|fehlt|woche|tag|essen|snack|makro|plan|kfa|muskel/i.test(q)) {
    const remKcal = Math.max(0, targets.kcal - (totals.caloriesKcal ?? 0));
    const remP = Math.max(0, Math.round(targets.protein - (totals.proteinG ?? 0)));
    const gaps = MICRO_FIELDS.map((f) => ({ f, pct: Math.round(((totals[f.key] ?? 0) / (targets.micros[f.key] || 1)) * 100) })).filter((x) => x.pct < 60).sort((a, b) => a.pct - b.pct).slice(0, 3);
    const tips = gaps.map((g) => { const m = KB.find((x) => x.k.test(g.f.label)); return `• ${g.f.label} (${g.pct} %): ${m ? m.l : 'Nüsse, Obst & Gemüse'}`; });
    const wNote = alerts[0] ? `\n7-Tage-Fokus: ${alerts[0].label} (Ø ${alerts[0].avgPct} %) → ${alerts[0].tip}` : '';
    return `Dein Stand (${profile.goal}): Noch ${remKcal} kcal & ${remP} g Protein offen.\n\nEmpfehlungen für deine offenen Mikros:\n${tips.join('\n') || '• Alle Mikros heute schon stark abgedeckt!'}${wNote}`;
  }

  try {
    const topic = qRaw.replace(/[?!.]/g, '').replace(/^(?:was ist|was sind|wofür ist|warum|wie wirkt|erklär mir)\s+/i, '').trim();
    if (topic.length >= 3) {
      const r = await fetch(`https://wikipedia.org{encodeURIComponent(topic)}`);
      if (r.ok) { const d = await r.json(); if (d.extract) return `${d.title}:\n${d.extract.slice(0, 360)}...`; }
    }
  } catch {}

  return 'Frag mich ganz konkret – z. B.:\n• „Wo finde ich Selen / Eisen / Vitamin K?“\n• „Wie lange dauert Hähnchen mit Reis?“\n• „Wie steigere ich meine Ausdauer?“\n• „Welche Mikros hat eine Handvoll Kürbiskerne?“';
}

export function generateCoachReply(): string { return ''; }
