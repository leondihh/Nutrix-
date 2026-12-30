import type { Nutrients } from '../types/nutrition';

export interface UserProfile {
  sex: 'male' | 'female';
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: 1.2 | 1.375 | 1.55 | 1.725 | 1.9;
  goal: 'cut' | 'recomp' | 'maintain' | 'bulk';
  customKcalOffset?: number;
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
  goal: 'recomp',
};

export interface CalculatedTargets {
  kcal: number;
  maintenanceKcal: number;
  protein: number;
  carbs: number;
  fat: number;
  micros: Record<keyof Nutrients, number>;
}

export function calculatePersonalTargets(p: UserProfile): CalculatedTargets {
  let bmr: number;
  if (p.inbodyBmrKcal && p.inbodyBmrKcal > 800) {
    bmr = p.inbodyBmrKcal;
  } else if (p.bodyFatPercent && p.bodyFatPercent > 3 && p.bodyFatPercent < 60) {
    const leanMassKg = p.weightKg * (1 - p.bodyFatPercent / 100);
    bmr = 370 + 21.6 * leanMassKg;
  } else {
    bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  }

  const maintenance = Math.round(
    p.inbodyMaintenanceKcal && p.inbodyMaintenanceKcal > 1000
      ? p.inbodyMaintenanceKcal
      : bmr * p.activityLevel
  );

  let kcal = maintenance;
  if (p.customKcalOffset !== undefined && Number.isFinite(p.customKcalOffset)) {
    kcal = maintenance + p.customKcalOffset;
  } else if (p.goal === 'cut') {
    kcal = maintenance - 450;
  } else if (p.goal === 'recomp') {
    kcal = maintenance - 200;
  } else if (p.goal === 'bulk') {
    kcal = maintenance + 300;
  }
  kcal = Math.max(1200, Math.round(kcal));

  const proteinPerKg = p.goal === 'recomp' ? 2.3 : p.goal === 'cut' ? 2.1 : p.goal === 'bulk' ? 1.9 : 1.8;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round(p.weightKg * (p.goal === 'recomp' ? 0.85 : 0.9));
  const remainingKcal = Math.max(0, kcal - protein * 4 - fat * 9);
  const carbs = Math.round(remainingKcal / 4);

  const isMale = p.sex === 'male';
  const micros: Record<keyof Nutrients, number> = {
    caloriesKcal: kcal,
    proteinG: protein,
    carbsG: carbs,
    sugarG: Math.round((kcal * 0.1) / 4),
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

  return { kcal, maintenanceKcal: maintenance, protein, carbs, fat, micros };
}
