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
  make("Eier (Aldi / Lidl Freilandhaltung, 1 Stück = 60 g)", 143, 12.6, 0.7, 9.5, 60, "1 Ei (60 g)", { vitaminDUg: 2.9, vitaminB12Ug: 1.3, vitaminAUg: 160, ironMg: 1.8, zincMg: 1.3, seleniumUg: 30, phosphorusMg: 198 }),
  make("Rührei / Spiegelei (gebraten)", 175, 12.2, 0.8, 13.5, 120, "2 Eier (120 g)", { vitaminDUg: 2.8, vitaminB12Ug: 1.2, ironMg: 1.7, zincMg: 1.2 }),
  make("Pfirsichtee / Früchtetee (warm, ungesüßt)", 2, 0.0, 0.4, 0.0, 250, "1 Tasse (250 ml)", { potassiumMg: 15 }),
  make("Pfefferminztee / Kamillentee (ungesüßt)", 1, 0.0, 0.2, 0.0, 250, "1 Tasse (250 ml)", {}),
  make("Rindernudelsuppe / Balkan-Suppe (zubereitet)", 38, 1.8, 5.2, 1.0, 300, "1 Teller (300 ml)", { sodiumMg: 950, potassiumMg: 120, ironMg: 0.4 }),
  make("Hühnersuppe mit Nudeln (zubereitet)", 42, 2.5, 4.8, 1.3, 300, "1 Teller (300 ml)", { sodiumMg: 890, potassiumMg: 140, zincMg: 0.4 }),
  make("Kürbiskerne", 559, 30.2, 10.7, 49.0, 30, "1 Handvoll (30 g)", { ironMg: 8.8, magnesiumMg: 592, zincMg: 7.8, potassiumMg: 809, polyunsaturatedFatG: 20.9, monounsaturatedFatG: 16.2 }),
  make("Walnüsse", 654, 15.2, 13.7, 65.2, 30, "1 Handvoll (30 g)", { polyunsaturatedFatG: 47.2, magnesiumMg: 158, ironMg: 2.9, zincMg: 3.1, vitaminB6Mg: 0.54 }),
  make("Mandeln", 579, 21.2, 21.6, 49.9, 30, "1 Handvoll (30 g)", { monounsaturatedFatG: 31.6, magnesiumMg: 270, calciumMg: 269, vitaminEMg: 25.6, ironMg: 3.7 }),
  make("Skyr Natur", 63, 11.0, 4.0, 0.2, 200, "1 Portion (200 g)", { calciumMg: 150, potassiumMg: 140, vitaminB12Ug: 0.7 }),
  make("Wassermelone", 30, 0.6, 7.6, 0.2, 250, "1 großes Stück (250 g)", { vitaminCMg: 8.1, vitaminAUg: 28, potassiumMg: 112, magnesiumMg: 10 }),
  make("Honigmelone", 36, 0.5, 9.1, 0.1, 200, "1 Stück (200 g)", { vitaminCMg: 18, potassiumMg: 228 }),
  make("Weintrauben", 69, 0.7, 18.1, 0.2, 150, "1 Handvoll (150 g)", { potassiumMg: 191, vitaminKUg: 14.6, vitaminCMg: 3.2 }),
  make("Birne", 57, 0.4, 15.2, 0.1, 160, "1 Stück (160 g)", { fiberG: 3.1, potassiumMg: 116, vitaminCMg: 4.3 }),
  make("Pfirsich / Nektarine", 44, 1.0, 10.1, 0.3, 140, "1 Stück (140 g)", { vitaminCMg: 6.6, potassiumMg: 190, vitaminAUg: 16 }),
  make("Mango", 60, 0.8, 15.0, 0.4, 200, "1/2 Mango (200 g)", { vitaminCMg: 36.4, vitaminAUg: 54, vitaminB9Ug: 43, potassiumMg: 168 }),
  make("Ananas", 50, 0.5, 13.1, 0.1, 150, "2 Scheiben (150 g)", { vitaminCMg: 47.8, potassiumMg: 109, magnesiumMg: 12 }),
  make("Heidelbeeren / Blaubeeren", 57, 0.7, 14.5, 0.3, 125, "1 Schale (125 g)", { fiberG: 2.4, vitaminCMg: 9.7, vitaminKUg: 19.3 }),
  make("Himbeeren", 52, 1.2, 11.9, 0.7, 125, "1 Schale (125 g)", { fiberG: 6.5, vitaminCMg: 26.2, magnesiumMg: 22, ironMg: 0.7 }),
  make("Kirschen", 63, 1.1, 16.0, 0.2, 150, "1 Schale (150 g)", { potassiumMg: 222, vitaminCMg: 7.0 }),
  make("Mandarine / Clementine", 53, 0.8, 13.3, 0.3, 80, "1 Stück (80 g)", { vitaminCMg: 26.7, potassiumMg: 166, vitaminAUg: 34 }),
  make("Avocado", 160, 2.0, 8.5, 14.7, 100, "1/2 Avocado (100 g)", { fiberG: 6.7, potassiumMg: 485, magnesiumMg: 29, vitaminEMg: 2.1, vitaminB9Ug: 81 }),
  make("Brokkoli", 34, 2.8, 6.6, 0.4, 200, "1 Portion (200 g)", { vitaminCMg: 89.2, vitaminKUg: 102, potassiumMg: 316, ironMg: 0.7, calciumMg: 47 }),
  make("Paprika", 31, 1.0, 6.0, 0.3, 150, "1 Schote (150 g)", { vitaminCMg: 128, vitaminAUg: 157, potassiumMg: 211, vitaminB6Mg: 0.3 }),
  make("Karotte / Möhre", 41, 0.9, 9.6, 0.2, 100, "1 große Möhre (100 g)", { vitaminAUg: 835, potassiumMg: 320, fiberG: 2.8 }),
  make("Spinat", 23, 2.9, 3.6, 0.4, 150, "1 Portion (150 g)", { ironMg: 2.7, magnesiumMg: 79, calciumMg: 99, vitaminAUg: 469, vitaminKUg: 483 }),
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
  const words = q.split(/\s+/);
  return BASE_FOODS
    .map((item) => {
      const name = item.name.toLowerCase();
      let score = 0;
      if (name === q) score += 100;
      if (name.startsWith(q)) score += 60;
      if (name.includes(q)) score += 40;
      for (const w of words) { if (w.length >= 2 && name.includes(w)) score += 15; }
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}
