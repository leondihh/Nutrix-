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
): Promise<string | null> {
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
    .map((x) => `${x.label}: erst ${x.pct}% (noch ${x.rem} ${x.unit} offen)`)
    .join('; ');

  const weekSummary = weeklyAlerts.slice(0, 4).map((a) => `${a.label} (Ø ${a.avgPct}%)`).join(', ') || 'keine';

  const systemPrompt = [
    'Du bist der NUTRIX AI-Coach – ein extrem kompetenter, freundlicher Personal Trainer, Ernährungs- und Gesundheits-Coach auf Deutsch.',
    'Passe die Länge schlau an die Frage an: Bei kurzen Fragen antworte direkt und kompakt auf den Punkt; wenn nach Details, Plänen oder Erklärungen gefragt wird, antworte ausführlich und gut strukturiert mit kurzen Absätzen und •-Punkten. Verwende NIEMALS Markdown-Sternchen (** oder *).',
    'Rechne Mengen (z. B. wie viel Gramm oder Stück eines Lebensmittels für einen Tagesbedarf nötig sind) sauber und realistisch vor.',
    `Aktuelle Nutzerdaten: ${profile.sex === 'male' ? 'Mann' : 'Frau'}, ${profile.age} J., ${profile.heightCm} cm, ${profile.weightKg} kg, Ziel: ${profile.goal}.`,
    `Heutiges Tagesziel: ${targets.kcal} kcal | ${targets.protein} g Protein | ${targets.carbs} g Carbs | ${targets.fat} g Fett.`,
    `Heute noch offen: ${remKcal} kcal | ${remP} g Protein | ${remC} g Carbs | ${remF} g Fett.`,
    `Offene Mikronährstoffe heute: ${lowMicrosToday || 'alle gut gedeckt'}.`,
    `7-Tage-Mängel: ${weekSummary}.`,
  ].join('\n');

  const chatMessages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((m) => ({ role: m.role === 'coach' ? 'assistant' : 'user', content: m.text })),
    { role: 'user', content: userQuestion },
  ];

  try {
    const res = await fetch("https://text." + "pollinations.ai/", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: chatMessages, model: 'openai', seed: 42 }),
    });
    if (!res.ok) return null;
    const answer = (await res.text()).trim();
    const clean = answer.replace(/\*\*/g, "").replace(/^\s*\*\s+/gm, "• ").replace(/\*/g, ""); return clean.length > 5 ? clean : null;
  } catch {
    return null;
  }
}
