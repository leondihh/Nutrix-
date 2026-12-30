import type { Nutrients } from '../types/nutrition';

export interface UserProfile {
  sex: 'male' | 'female';
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: 1.2 | 1.375 | 1.55 | 1.725 | 1.9;
  goal: 'cut' | 'maintain' | 'bulk';
  // Optionale Fitness First / InBody-Scan Werte
  inbodyBmrKcal?: number;
  inbodyMaintenanceKcal?: number;
  bodyFatPercent?: number;
  skeletalMuscleKg?: number;
  lastScanDate?: string;
}

export const DEFAULT_PROFILE: UserProfile = {
  sex: 'male',
  age: 25,
  heightCm: 180,
  weightKg: 80,
  activityLevel: 1.55,
  goal: 'maintain',
};

export interface CalculatedTargets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  micros: Record<keyof Nutrients, number>;
}

export function calculatePersonalTargets(p: UserProfile): CalculatedTargets {
  // 1. Grundumsatz (BMR): Priorität InBody-Scan -> Katch-McArdle (falls KFA bekannt) -> Mifflin-St. Jeor
  let bmr: number;
  if (p.inbodyBmrKcal && p.inbodyBmrKcal > 800) {
    bmr = p.inbodyBmrKcal;
  } else if (p.bodyFatPercent && p.bodyFatPercent > 3 && p.bodyFatPercent < 60) {
    const leanMassKg = p.weightKg * (1 - p.bodyFatPercent / 100);
    bmr = 370 + 21.6 * leanMassKg;
  } else {
    bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  }

  // 2. Kalorienerhalt (TDEE)
  const maintenance = p.inbodyMaintenanceKcal && p.inbodyMaintenanceKcal > 1000
    ? p.inbodyMaintenanceKcal
    : bmr * p.activityLevel;

  // 3. Ziel-Kalorien
  let kcal = maintenance;
  if (p.goal === 'cut') kcal = maintenance - 400;
  if (p.goal === 'bulk') kcal = maintenance + 300;
  kcal = Math.max(1200, Math.round(kcal));

  // 4. Personalisierte Makros
  const proteinPerKg = p.goal === 'cut' ? 2.1 : p.goal === 'bulk' ? 1.9 : 1.8;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round(p.weightKg * 0.9);
  const remainingKcal = Math.max(0, kcal - protein * 4 - fat * 9);
  const carbs = Math.round(remainingKcal / 4);

  // 5. Personalisierte Richtwerte für alle 27 weiteren Nährstoffe (D-A-CH / EFSA Orientierung)
  const isMale = p.sex === 'male';
  const micros: Record<keyof Nutrients, number> = {
    caloriesKcal: kcal,
    proteinG: protein,
    carbsG: carbs,
    sugarG: Math.round((kcal * 0.1) / 4), // max ~10% der Energie
    fiberG: Math.max(30, Math.round((kcal / 1000) * 14)),
    fatG: fat,
    saturatedFatG: Math.round((kcal * 0.1) / 9),
    monounsaturatedFatG: Math.round(fat * 0.5),
    polyunsaturatedFatG: Math.round(fat * 0.25),
    sodiumMg: 2000,
    potassiumMg: 4000,
    magnesiumMg: isMale ? 350 : 300,
    calciumMg: 1000,
    ironMg: isMale ? 10 : p.age > 50 ? 10 : 15,
    zincMg: isMale ? 14 : 10,
    seleniumUg: isMale ? 70 : 60,
    iodineUg: 200,
    phosphorusMg: 700,
    vitaminAUg: isMale ? 850 : 700,
    vitaminB1Mg: isMale ? 1.2 : 1.0,
    vitaminB2Mg: isMale ? 1.4 : 1.1,
    vitaminB3Mg: isMale ? 15 : 12,
    vitaminB5Mg: 5,
    vitaminB6Mg: isMale ? 1.6 : 1.4,
    vitaminB7Ug: 40,
    vitaminB9Ug: 300,
    vitaminB12Ug: 4.0,
    vitaminCMg: isMale ? 110 : 95,
    vitaminDUg: 20,
    vitaminEMg: isMale ? 14 : 12,
    vitaminKUg: isMale ? 70 : 60,
  };

  return { kcal, protein, carbs, fat, micros };
}
