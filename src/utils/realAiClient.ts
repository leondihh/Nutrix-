import type { Nutrients } from '../types/nutrition';
import { MICRO_FIELDS } from '../constants/nutrients';
import type { CalculatedTargets, UserProfile } from './profileCalc';
import type { DeficiencyAlert } from './nutritionCoach';

export async function askFreeCloudAi(
  userQuestion: string,
  todayTotals: Nutrients,
  targets: CalculatedTargets,
  profile: UserProfile,
  weeklyAlerts: DeficiencyAlert[],
  history: { role: 'coach' | 'user'; text: string }[]
): Promise<string> {
  const remKcal = Math.max(0, targets.kcal - (todayTotals.caloriesKcal ?? 0));
  const remP = Math.max(0, Math.round(targets.protein - (todayTotals.proteinG ?? 0)));
  const remC = Math.max(0, Math.round(targets.carbs - (todayTotals.carbsG ?? 0)));
  const remF = Math.max(0, Math.round(targets.fat - (todayTotals.fatG ?? 0)));

  const lowMicrosToday = MICRO_FIELDS
    .map((f) => {
      const val = todayTotals[f.key] ?? 0;
      const t = targets.micros[f.key] || 1;
      return { label: f.label, pct: Math.round((val / t) * 100), rem: Math.max(0, Math.round((t - val) * 10) / 10), unit: f.unit };
    })
    .filter((x) => x.pct < 65)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 6)
    .map((x) => `${x.label}: ${x.pct}% (noch ${x.rem} ${x.unit} offen)`)
    .join('; ');

  const weekSummary = weeklyAlerts.slice(0, 4).map((a) => `${a.label} (Ø ${a.avgPct}%)`).join(', ') || 'keine';

  const systemPrompt = [
    'Du bist der NUTRIX AI-Coach (Personal Trainer, Ernährungs- & Gesundheits-Coach auf Deutsch).',
    'Merke dir den gesamten bisherigen Chat-Verlauf und beziehe dich auf vorherige Fragen/Antworten.',
    'Finde immer einen gesunden Mittelwert bei der Länge: klar strukturiert, direkt auf den Punkt (ca. 5–10 Zeilen; nur bei Plänen/Rezepten etwas länger, niemals endlos).',
    'Verwende NIEMALS Sternchen (** oder *), sondern nur kurze Absätze und •-Punkte.',
    `Nutzer: ${profile.sex === 'male' ? 'Mann' : 'Frau'}, ${profile.age} J., ${profile.heightCm} cm, ${profile.weightKg} kg, Ziel: ${profile.goal}.`,
    `Tagesziel: ${targets.kcal} kcal | ${targets.protein} g Protein | ${targets.carbs} g Carbs | ${targets.fat} g Fett.`,
    `Heute offen: ${remKcal} kcal | ${remP} g Protein | ${remC} g Carbs | ${remF} g Fett.`,
    `Offene Mikros heute: ${lowMicrosToday || 'alle gut gedeckt'}.`,
    `7-Tage-Mängel: ${weekSummary}.`,
  ].join('\n');

  const chatMessages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-12).map((m) => ({ role: m.role === 'coach' ? 'assistant' : 'user', content: m.text })),
    { role: 'user', content: userQuestion },
  ];

  const url = 'https://text.' + 'pollinations.ai/';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chatMessages, model: 'openai', max_tokens: 340, seed: Date.now() % 1000 }),
      });
      if (res.ok) {
        const raw = (await res.text()).trim();
        const clean = raw.replace(/\*\*/g, '').replace(/^\s*\*\s+/gm, '• ').replace(/\*/g, '').trim();
        if (clean.length > 3) return clean;
      }
    } catch {}
  }

  return 'Kurze Verbindungsstörung zur KI – bitte tippe noch einmal auf Senden!';
}
