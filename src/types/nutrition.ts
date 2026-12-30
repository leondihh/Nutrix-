export type NutrientValue = number | null; // null = unbekannt / nicht verfügbar (nie als 0 erfinden)

export interface Nutrients {
  // Energie & Makros
  caloriesKcal: NutrientValue;
  proteinG: NutrientValue;
  carbsG: NutrientValue;
  sugarG: NutrientValue;
  fiberG: NutrientValue;
  fatG: NutrientValue;
  saturatedFatG: NutrientValue;
  monounsaturatedFatG: NutrientValue;
  polyunsaturatedFatG: NutrientValue;

  // Mineralstoffe & Spurenelemente
  sodiumMg: NutrientValue;
  potassiumMg: NutrientValue;
  magnesiumMg: NutrientValue;
  calciumMg: NutrientValue;
  ironMg: NutrientValue;
  zincMg: NutrientValue;
  seleniumUg: NutrientValue;
  iodineUg: NutrientValue;
  phosphorusMg: NutrientValue;

  // Vitamine
  vitaminAUg: NutrientValue;
  vitaminB1Mg: NutrientValue;
  vitaminB2Mg: NutrientValue;
  vitaminB3Mg: NutrientValue;
  vitaminB5Mg: NutrientValue;
  vitaminB6Mg: NutrientValue;
  vitaminB7Ug: NutrientValue;
  vitaminB9Ug: NutrientValue;
  vitaminB12Ug: NutrientValue;
  vitaminCMg: NutrientValue;
  vitaminDUg: NutrientValue;
  vitaminEMg: NutrientValue;
  vitaminKUg: NutrientValue;
}

export type DataSource =
  | 'manual'
  | 'open_food_facts'
  | 'usda'
  | 'photo_estimate';

export interface FoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: 'Frühstück' | 'Mittagessen' | 'Abendessen' | 'Snack';
  name: string;
  brand?: string;
  barcode?: string;
  grams: number;
  isEstimatedPortion: boolean;
  source: DataSource;
  nutrientsPer100g: Nutrients;
  createdAt: number;
}
