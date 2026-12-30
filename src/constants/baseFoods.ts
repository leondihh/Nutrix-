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
  make('Schafskäse / Feta (45%)', 264, 16.5, 0.5, 21.5, 100, '1 Portion (100 g)', { calciumMg: 490, phosphorusMg: 337, zincMg: 2.9, vitaminB12Ug: 1.7, sodiumMg: 1100 }),
  make('Gemischter Salat (ohne Dressing)', 18, 1.2, 2.5, 0.2, 200, '1 Schüssel (200 g)', { fiberG: 1.8, vitaminCMg: 18, vitaminAUg: 120, vitaminB9Ug: 45, potassiumMg: 210 }),
  make('Salat (Blattsalat / Eisberg / Rucola)', 16, 1.1, 2.2, 0.2, 150, '1 Portion (150 g)', { fiberG: 1.5, vitaminKUg: 100, vitaminB9Ug: 40, potassiumMg: 190 }),
  make('Gurke', 15, 0.7, 3.6, 0.1, 150, '1/2 Gurke (150 g)', { potassiumMg: 147, vitaminKUg: 16 }),
  make('Tomate', 18, 0.9, 3.9, 0.2, 120, '1 Tomate (120 g)', { vitaminCMg: 14, potassiumMg: 237, vitaminAUg: 42 }),
  make('Kiwi', 61, 1.1, 14.7, 0.5, 75, '1 Stück (75 g)', { fiberG: 3.0, sugarG: 9.0, vitaminCMg: 92.7, potassiumMg: 312 }),
  make('Banane', 89, 1.1, 22.8, 0.3, 120, '1 Stück (120 g)', { fiberG: 2.6, sugarG: 12.2, potassiumMg: 358, vitaminB6Mg: 0.37 }),
  make('Apfel', 52, 0.3, 13.8, 0.2, 150, '1 Stück (150 g)', { fiberG: 2.4, sugarG: 10.4, vitaminCMg: 4.6 }),
  make('Orange', 47, 0.9, 11.8, 0.1, 160, '1 Stück (160 g)', { vitaminCMg: 53, vitaminB9Ug: 30, potassiumMg: 181 }),
  make('Erdbeeren', 32, 0.7, 7.7, 0.3, 150, '1 Schale (150 g)', { vitaminCMg: 59, vitaminB9Ug: 24, manganeseMg: 0.4 }),
  make('Hähnchenbrust (gebraten/roh)', 110, 23.1, 0, 1.2, 150, '1 Portion (150 g)', { potassiumMg: 340, magnesiumMg: 28, vitaminB6Mg: 0.5, vitaminB3Mg: 9.5 }),
  make('Rinderhackfleisch (mager)', 176, 21.0, 0, 10.0, 150, '1 Portion (150 g)', { ironMg: 2.4, zincMg: 4.8, vitaminB12Ug: 2.1 }),
  make('Lachs (Filet)', 208, 20.4, 0, 13.4, 150, '1 Filet (150 g)', { vitaminDUg: 16, vitaminB12Ug: 3.2, potassiumMg: 363, seleniumUg: 36 }),
  make('Reis (gekocht)', 130, 2.7, 28.2, 0.3, 180, '1 Portion (180 g)', { magnesiumMg: 12, ironMg: 0.2 }),
  make('Nudeln / Spaghetti (gekocht)', 158, 5.8, 30.9, 0.9, 200, '1 Teller (200 g)', { magnesiumMg: 18, ironMg: 0.5, vitaminB1Mg: 0.09 }),
  make('Kartoffeln (gekocht)', 77, 2.0, 17.0, 0.1, 200, '1 Portion (200 g)', { potassiumMg: 421, vitaminCMg: 13, vitaminB6Mg: 0.3 }),
  make('Haferflocken', 372, 13.5, 58.7, 7.0, 50, '1 Portion (50 g)', { fiberG: 10.0, ironMg: 4.6, magnesiumMg: 134, zincMg: 3.9, vitaminB1Mg: 0.59 }),
  make('Magerquark', 67, 12.0, 4.1, 0.3, 250, '1 Becher (250 g)', { calciumMg: 92, phosphorusMg: 165, vitaminB12Ug: 0.8 }),
  make('Vollei (Hühnerei)', 155, 12.6, 1.1, 11.3, 60, '1 Stück (60 g)', { vitaminDUg: 2.9, vitaminB12Ug: 1.1, ironMg: 1.8, seleniumUg: 30 }),
  make('Vollkornbrot', 213, 7.5, 41.0, 1.2, 50, '1 Scheibe (50 g)', { fiberG: 6.5, ironMg: 2.1, magnesiumMg: 55 }),
  make('Gouda / Schnittkäse', 356, 25.0, 0, 27.0, 30, '1 Scheibe (30 g)', { calciumMg: 700, zincMg: 3.9, vitaminB12Ug: 1.5, vitaminAUg: 260 }),
  make('Olivenöl', 884, 0, 0, 100, 12, '1 EL (12 g)', { monounsaturatedFatG: 73, vitaminEMg: 14.3 }),
  make('Döner Kebab (im Fladenbrot)', 215, 13.5, 20.0, 8.8, 350, '1 Döner (350 g)', { ironMg: 2.1, zincMg: 2.5, sodiumMg: 620 }),
];

export function searchBaseFoods(query: string): SearchProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/).filter((w) => w.length >= 3);
  const direct = BASE_FOODS.filter((item) => {
    const name = item.name.toLowerCase();
    if (name.includes(q) || q.includes(name.split(' ')[0])) return true;
    return words.some((w) => name.includes(w) || (w.length >= 4 && name.includes(w.slice(0, -1))));
  });
  return direct;
}
