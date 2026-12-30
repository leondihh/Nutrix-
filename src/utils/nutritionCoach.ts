import type { FoodEntry, Nutrients } from '../types/nutrition';
import { MICRO_FIELDS } from '../constants/nutrients';
import { calculateDailyTotals } from './nutritionCalc';
import type { CalculatedTargets, UserProfile } from './profileCalc';

export interface DeficiencyAlert {
  key: keyof Nutrients;
  label: string;
  avgPct: number;
  tip: string;
}

const FOOD_TIPS: Partial<Record<keyof Nutrients, string>> = {
  ironMg: 'Rinderhack, Haferflocken, Linsen, Kürbiskerne + Vitamin C (z. B. Kiwi/Paprika)',
  magnesiumMg: 'Haferflocken, Bananen, Nüsse, Vollkornbrot oder Kürbiskerne',
  zincMg: 'Rindfleisch, Haferflocken, Gouda/Käse, Eier oder Kürbiskerne',
  vitaminDUg: 'Lachs, Eier oder gezielte Supplementierung absprechen',
  vitaminB12Ug: 'Hähnchen, Rindfleisch, Lachs, Magerquark, Käse oder Eier',
  vitaminCMg: '1–2 Kiwis, Paprika, Brokkoli, Erdbeeren oder Orange',
  calciumMg: 'Magerquark, Gouda/Käse, Brokkoli oder Mineralwasser',
  potassiumMg: 'Kartoffeln, Banane, Kiwi, Tomaten oder Lachs',
  fiberG: 'Haferflocken, Vollkornbrot, Kiwi, Äpfel oder gemischter Salat',
};

export function analyzeSevenDayDeficiencies(
  recentEntriesByDay: FoodEntry[][],
  targets: CalculatedTargets
): DeficiencyAlert[] {
  const activeDays = recentEntriesByDay.filter((d) => d.length > 0);
  if (activeDays.length === 0) return [];

  const alerts: DeficiencyAlert[] = [];
  for (const field of MICRO_FIELDS) {
    const target = targets.micros[field.key];
    if (!target || target <= 0) continue;
    let sumPct = 0;
    let trackedDays = 0;

    for (const dayEntries of activeDays) {
      const { totals } = calculateDailyTotals(dayEntries);
      const val = totals[field.key];
      if (val !== null) {
        sumPct += Math.min(120, (val / target) * 100);
        trackedDays++;
      }
    }

    if (trackedDays >= 1) {
      const avgPct = Math.round(sumPct / trackedDays);
      if (avgPct < 60) {
        alerts.push({
          key: field.key,
          label: field.label,
          avgPct,
          tip: FOOD_TIPS[field.key] || 'Vollwertige unverarbeitete Lebensmittel ergänzen',
        });
      }
    }
  }
  return alerts.sort((a, b) => a.avgPct - b.avgPct);
}

export function generateCoachReply(
  question: string,
  todayTotals: Nutrients,
  targets: CalculatedTargets,
  profile: UserProfile,
  weeklyAlerts: DeficiencyAlert[]
): string {
  const q = question.toLowerCase();
  const remKcal = Math.max(0, targets.kcal - (todayTotals.caloriesKcal ?? 0));
  const remP = Math.max(0, Math.round(targets.protein - (todayTotals.proteinG ?? 0)));
  const remC = Math.max(0, Math.round(targets.carbs - (todayTotals.carbsG ?? 0)));
  const remF = Math.max(0, Math.round(targets.fat - (todayTotals.fatG ?? 0)));

  if (/zu hause|kühlschrank|zutaten|kochen|rezept|machen kann/.test(q)) {
    const hasEgg = /ei|eier/.test(q);
    const hasQuark = /quark|skyr|joghurt/.test(q);
    const hasOats = /hafer|flocken/.test(q);
    const hasChicken = /hähnchen|fleisch|pute|fisch|lachs/.test(q);
    const hasRice = /reis|nudel|kartoffel|brot/.test(q);

    const ideas: string[] = [];
    if (hasEgg && hasOats) ideas.push('• Protein-Hafer-Pfannkuchen aus Eiern + Haferflocken (top Eisen, Zink & komplexe Carbs)');
    if (hasQuark) ideas.push('• Magerquark-Bowl mit etwas Obst/Haferflocken (deckt sofort ~30–40 g Protein & Calcium)');
    if (hasChicken && hasRice) ideas.push('• Pfannengericht aus Hähnchen & Reis/Kartoffeln mit 1 TL Olivenöl');
    if (ideas.length === 0) {
      ideas.push(
        '• Schnelle Protein-Basis: 250 g Magerquark oder 3 Eier (~25–30 g Protein)',
        `• Dazu als Energie- & Mikronährstoff-Booster: ${remC > 40 ? 'Haferflocken oder Kartoffeln + 1 Kiwi' : 'Gemischter Salat mit Schafskäse & Olivenöl'}`
      );
    }
    return `Du hast heute noch ${remKcal} kcal und ${remP} g Protein offen.\n\nPassende Ideen mit deinen Zutaten:\n${ideas.join('\n')}`;
  }

  if (/fehlt|woche|mangel|lang|mikro|vitamin|eisen/.test(q)) {
    const todayMissing = MICRO_FIELDS.filter((f) => {
      const v = todayTotals[f.key] ?? 0;
      const t = targets.micros[f.key] || 1;
      return v / t < 0.5;
    }).slice(0, 4).map((f) => f.label);

    const weekText = weeklyAlerts.length > 0
      ? weeklyAlerts.slice(0, 3).map((a) => `• ${a.label} (nur Ø ${a.avgPct} %): ${a.tip}`).join('\n')
      : '• Aktuell kein kritischer 7-Tage-Mangel erkannt – weiter so!';

    return `7-Tage-Check (worauf du länger achten solltest):\n${weekText}\n\nHeute noch unter 50 %:\n• ${todayMissing.join(', ') || 'Alles super abgedeckt!'}`;
  }

  if (/kfa|recomp|muskel|plan|ernähren|ziel/.test(q)) {
    return `Dein aktueller Plan (${profile.goal === 'recomp' ? 'Body Recomp: KFA senken + Muskelaufbau' : profile.goal}):\n• Erhaltungskalorien: ${targets.maintenanceKcal} kcal → Ziel: ${targets.kcal} kcal\n• Hohes Protein-Ziel: ${targets.protein} g/Tag (${(targets.protein / profile.weightKg).toFixed(1)} g/kg) schützt & baut Muskeln im leichten Defizit auf.\n• Kohlenhydrate (${targets.carbs} g) gezielt ums Training legen, Fette (${targets.fat} g) für Hormone stabil halten.`;
  }

  return `Aktueller Stand heute:\n• Offen: ${remKcal} kcal | ${remP} g Protein | ${remC} g Carbs | ${remF} g Fett\n\nFrag mich gerne:\n• „Was fehlt mir seit Tagen?“\n• „Was soll ich heute Abend noch essen?“\n• „Ich habe nur Eier, Quark und Haferflocken zu Hause“`;
}
