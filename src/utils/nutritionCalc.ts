import type { FoodEntry, Nutrients, NutrientValue } from '../types/nutrition';
import { EMPTY_NUTRIENTS } from '../storage/db';

export function scaleNutrient(per100g: NutrientValue, grams: number): NutrientValue {
  if (per100g === null || Number.isNaN(per100g)) return null;
  return Math.round(((per100g * grams) / 100) * 100) / 100;
}

export function scaleAllNutrients(per100g: Nutrients, grams: number): Nutrients {
  const result = { ...EMPTY_NUTRIENTS };
  (Object.keys(EMPTY_NUTRIENTS) as (keyof Nutrients)[]).forEach((key) => {
    result[key] = scaleNutrient(per100g[key], grams);
  });
  return result;
}

export interface DailyTotals {
  totals: Nutrients;
  hasMissingData: Record<keyof Nutrients, boolean>;
}

export function calculateDailyTotals(entries: FoodEntry[]): DailyTotals {
  const totals: Nutrients = { ...EMPTY_NUTRIENTS };
  const hasMissingData = {} as Record<keyof Nutrients, boolean>;

  (Object.keys(EMPTY_NUTRIENTS) as (keyof Nutrients)[]).forEach((key) => {
    hasMissingData[key] = false;
  });

  for (const entry of entries) {
    const scaled = scaleAllNutrients(entry.nutrientsPer100g, entry.grams);
    (Object.keys(EMPTY_NUTRIENTS) as (keyof Nutrients)[]).forEach((key) => {
      const val = scaled[key];
      if (val === null) {
        hasMissingData[key] = true;
      } else {
        totals[key] = Math.round(((totals[key] ?? 0) + val) * 100) / 100;
      }
    });
  }

  return { totals, hasMissingData };
}

export function formatNutrient(value: NutrientValue, unit: string): string {
  if (value === null) return 'nicht verfügbar';
  return `${value} ${unit}`;
}
