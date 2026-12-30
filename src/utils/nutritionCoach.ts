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

const SNACK_RECOMMENDATIONS: Partial<Record<keyof Nutrients, { noCook: string; normal: string }>> = {
  vitaminKUg: { noCook: 'Handvoll Rucola/Spinat, 2 Kiwis oder etwas Schnittlauch/Petersilie', normal: 'Brokkoli, Grünkohl oder Spinat-Pfanne' },
  polyunsaturatedFatG: { noCook: '1 Handvoll Walnüsse, Sonnenblumen-/Kürbiskerne oder 1 EL Leinöl im Quark', normal: 'Lachsfilet oder gebratenes Hähnchen mit Raps-/Sonnenblumenöl' },
  monounsaturatedFatG: { noCook: '1/2 Avocado, Mandeln/Cashews oder 1 EL Olivenöl über Salat/Schafskäse', normal: 'Pfannengericht mit Olivenöl oder Lachs' },
  ironMg: { noCook: 'Kürbiskerne, Haferflocken mit Kiwi (Vitamin C hilft bei Aufnahme) oder Trockenfrüchte', normal: 'Rinderhackfleisch, Linsen oder Spinat mit Paprika' },
  magnesiumMg: { noCook: '1 Banane, Handvoll Cashews/Mandeln, Kürbiskerne oder Haferflocken mit Milch/Quark', normal: 'Vollkornnudeln, Kartoffeln oder Spinat' },
  zincMg: { noCook: '2–3 Scheiben Gouda/Käse, Kürbiskerne oder Haferflocken', normal: 'Rindfleisch, Eier oder Linsen' },
  vitaminCMg: { noCook: '1–2 Kiwis, rohe Paprika-Streifen, Erdbeeren oder 1 Orange', normal: 'Brokkoli oder Kartoffeln' },
  vitaminDUg: { noCook: 'Räucherlachs auf Vollkornbrot oder hartgekochte Eier', normal: 'Gebratenes Lachsfilet oder Rührei' },
  vitaminB12Ug: { noCook: '250 g Magerquark, 2 Scheiben Gouda/Schafskäse oder hartgekochte Eier', normal: 'Hähnchenbrust, Rindfleisch oder Lachs' },
  calciumMg: { noCook: '250 g Magerquark, 2 Scheiben Gouda, Schafskäse oder calciumreiches Mineralwasser', normal: 'Brokkoli oder überbackenes Gemüse' },
  potassiumMg: { noCook: '1 Banane, 1–2 Kiwis, rohe Tomaten/Gurke oder Avocado', normal: 'Kartoffeln oder Lachs' },
  fiberG: { noCook: '2 Kiwis mit Schale/Löffel, 1 Apfel, Haferflocken oder Vollkornbrot', normal: 'Vollkornpasta, Brokkoli oder Linsen' },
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
        const rec = SNACK_RECOMMENDATIONS[field.key];
        alerts.push({
          key: field.key,
          label: field.label,
          avgPct,
          tip: rec ? rec.noCook : 'Nüsse, Obst oder Vollkornprodukte ergänzen',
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
  _profile: UserProfile,
  weeklyAlerts: DeficiencyAlert[]
): string {
  const q = question.toLowerCase();
  const noCook = /nicht kochen|ohne kochen|snack|früchte|obst|schnell|kalt|roh|kein bock/.test(q);
  const remKcal = Math.max(0, targets.kcal - (todayTotals.caloriesKcal ?? 0));
  const remP = Math.max(0, Math.round(targets.protein - (todayTotals.proteinG ?? 0)));

  // Finde die 3 am stärksten fehlenden Nährstoffe heute
  const missingToday = MICRO_FIELDS
    .map((f) => {
      const val = todayTotals[f.key] ?? 0;
      const target = targets.micros[f.key] || 1;
      return { field: f, pct: Math.round((val / target) * 100) };
    })
    .filter((x) => x.pct < 65)
    .sort((a, b) => a.pct - b.pct);

  const lines: string[] = [];

  if (/zu hause|kühlschrank|zutaten/.test(q)) {
    lines.push(`Mit deinen Zutaten zu Hause (offen heute: ${remKcal} kcal, ${remP} g Protein):`);
    if (/ei/.test(q) && /hafer/.test(q)) lines.push('• Hafer-Eier-Pfannkuchen (schnell in der Pfanne, top Protein & Eisen)');
    if (/quark|skyr/.test(q)) lines.push('• Magerquark mit Obst/Nüssen (sofort ~30 g Protein ohne Kochen)');
    if (/käse|feta|schafskäse/.test(q)) lines.push('• Schafskäse/Gouda mit Tomate, Gurke & Vollkornbrot');
    if (lines.length === 1) lines.push('• Magerquark, Eier, Haferflocken oder Käse + 1–2 Früchte (z. B. Kiwi/Banane)');
    return lines.join('\n');
  }

  lines.push(`Für deine fehlenden Werte heute (${remKcal} kcal & ${remP} g Protein offen) empfehle ich dir${noCook ? ' ohne Kochen' : ''}:`);

  const topGaps = missingToday.slice(0, 3);
  if (topGaps.length > 0) {
    for (const gap of topGaps) {
      const rec = SNACK_RECOMMENDATIONS[gap.field.key];
      const suggestion = rec ? (noCook ? rec.noCook : `${rec.noCook} oder ${rec.normal}`) : 'Nüsse, Obst oder Vollkorn';
      lines.push(`• Für ${gap.field.label} (erst ${gap.pct} %): ${suggestion}`);
    }
  } else {
    lines.push('• Deine Vitamine & Mineralstoffe sind heute schon super gedeckt! Für die restlichen Makros: Magerquark, Skyr oder eine Handvoll Nüsse + Obst.');
  }

  if (remP >= 20) {
    lines.push(`• Für dein restliches Protein (${remP} g): 250 g Magerquark, 1 Becher Skyr oder 2–3 hartgekochte Eier`);
  }

  if (weeklyAlerts.length > 0 && /woche|lang|fehlt/.test(q)) {
    lines.push(`\n7-Tage-Hinweis: ${weeklyAlerts[0].label} lag die Woche nur bei Ø ${weeklyAlerts[0].avgPct} % → öfter ${weeklyAlerts[0].tip}.`);
  }

  return lines.join('\n');
}
