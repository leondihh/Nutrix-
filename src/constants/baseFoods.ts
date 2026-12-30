import type { SearchProduct } from '../services/openFoodFacts';
import { EMPTY_NUTRIENTS } from '../storage/db';

const make = (name: string, kcal: number, p: number, kh: number, f: number, servingG?: number, servingLabel?: string, extra: Record<string, number> = {}): SearchProduct => ({
  code: `base-${name.toLowerCase()}`,
  name,
  brand: 'Basis-Datenbank',
  servingGrams: servingG,
  servingLabel,
  nutrientsPer100g: {
    ...EMPTY_NUTRIENTS,
    caloriesKcal: kcal,
    proteinG: p,
    carbsG: kh,
    fatG: f,
    ...extra,
  },
});

export const BASE_FOODS: SearchProduct[] = [
  make('Kiwi', 61, 1.1, 14.7, 0.5, 75, '1 Stück (75 g)', { fiberG: 3.0, sugarG: 9.0, vitaminCMg: 92.7, potassiumMg: 312 }),
  make('Banane', 89, 1.1, 22.8, 0.3, 120, '1 Stück (120 g)', { fiberG: 2.6, sugarG: 12.2, potassiumMg: 358, vitaminB6Mg: 0.37 }),
  make('Apfel', 52, 0.3, 13.8, 0.2, 150, '1 Stück (150 g)', { fiberG: 2.4, sugarG: 10.4, vitaminCMg: 4.6 }),
  make('Hähnchenbrust (roh)', 110, 23.1, 0, 1.2, 150, '1 Portion (150 g)', { potassiumMg: 340, magnesiumMg: 28, vitaminB6Mg: 0.5 }),
  make('Reis (gekocht)', 130, 2.7, 28.2, 0.3, 180, '1 Portion (180 g)', { magnesiumMg: 12, ironMg: 0.2 }),
  make('Haferflocken', 372, 13.5, 58.7, 7.0, 50, '1 Portion (50 g)', { fiberG: 10.0, ironMg: 4.6, magnesiumMg: 134, zincMg: 3.9 }),
  make('Magerquark', 67, 12.0, 4.1, 0.3, 250, '1 Portion (250 g)', { calciumMg: 92, phosphorusMg: 165 }),
  make('Vollei (Hühnerei)', 155, 12.6, 1.1, 11.3, 60, '1 Stück (60 g)', { vitaminDUg: 2.9, vitaminB12Ug: 1.1, ironMg: 1.8 }),
  make('Olivenöl', 884, 0, 0, 100, 12, '1 EL (12 g)', { monounsaturatedFatG: 73, vitaminEMg: 14.3 }),
];

export function searchBaseFoods(query: string): SearchProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return BASE_FOODS.filter((item) => item.name.toLowerCase().includes(q));
}
