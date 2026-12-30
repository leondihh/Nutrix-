import type { Nutrients, NutrientValue } from '../types/nutrition';
import { EMPTY_NUTRIENTS } from '../storage/db';

export interface SearchProduct {
  code: string;
  name: string;
  brand?: string;
  servingGrams?: number;
  servingLabel?: string;
  nutrientsPer100g: Nutrients;
}

const num = (v: unknown): NutrientValue => {
  const n = Number(v);
  return v !== undefined && v !== null && v !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n * 1000) / 1000 : null;
};

const toMg = (gVal: unknown): NutrientValue => {
  const n = num(gVal);
  return n === null ? null : Math.round(n * 1000 * 100) / 100;
};

const toUg = (gVal: unknown): NutrientValue => {
  const n = num(gVal);
  return n === null ? null : Math.round(n * 1_000_000 * 100) / 100;
};

function mapNutriments(n: Record<string, unknown> = {}): Nutrients {
  return {
    ...EMPTY_NUTRIENTS,
    caloriesKcal: num(n['energy-kcal_100g']),
    proteinG: num(n['proteins_100g']),
    carbsG: num(n['carbohydrates_100g']),
    sugarG: num(n['sugars_100g']),
    fiberG: num(n['fiber_100g']),
    fatG: num(n['fat_100g']),
    saturatedFatG: num(n['saturated-fat_100g']),
    monounsaturatedFatG: num(n['monounsaturated-fat_100g']),
    polyunsaturatedFatG: num(n['polyunsaturated-fat_100g']),
    sodiumMg: toMg(n['sodium_100g']),
    potassiumMg: toMg(n['potassium_100g']),
    magnesiumMg: toMg(n['magnesium_100g']),
    calciumMg: toMg(n['calcium_100g']),
    ironMg: toMg(n['iron_100g']),
    zincMg: toMg(n['zinc_100g']),
    seleniumUg: toUg(n['selenium_100g']),
    iodineUg: toUg(n['iodine_100g']),
    phosphorusMg: toMg(n['phosphorus_100g']),
    vitaminAUg: toUg(n['vitamin-a_100g']),
    vitaminB1Mg: toMg(n['vitamin-b1_100g']),
    vitaminB2Mg: toMg(n['vitamin-b2_100g']),
    vitaminB3Mg: toMg(n['vitamin-pp_100g'] ?? n['vitamin-b3_100g']),
    vitaminB5Mg: toMg(n['pantothenic-acid_100g'] ?? n['vitamin-b5_100g']),
    vitaminB6Mg: toMg(n['vitamin-b6_100g']),
    vitaminB7Ug: toUg(n['biotin_100g'] ?? n['vitamin-b7_100g']),
    vitaminB9Ug: toUg(n['vitamin-b9_100g']),
    vitaminB12Ug: toUg(n['vitamin-b12_100g']),
    vitaminCMg: toMg(n['vitamin-c_100g']),
    vitaminDUg: toUg(n['vitamin-d_100g']),
    vitaminEMg: toMg(n['vitamin-e_100g']),
    vitaminKUg: toUg(n['vitamin-k_100g']),
  };
}

function parseProduct(p: Record<string, unknown>, fallbackCode = ''): SearchProduct {
  const sq = Number(p.serving_quantity);
  return {
    code: String(p.code || fallbackCode),
    name: String(p.product_name_de || p.product_name || 'Unbekanntes Produkt'),
    brand: p.brands ? String(p.brands) : undefined,
    servingGrams: Number.isFinite(sq) && sq > 0 ? sq : undefined,
    servingLabel: p.serving_size ? String(p.serving_size) : undefined,
    nutrientsPer100g: mapNutriments((p.nutriments as Record<string, unknown>) || {}),
  };
}

export async function fetchByBarcode(barcode: string): Promise<SearchProduct | null> {
  const base = 'https://de.' + 'openfoodfacts.org';
  const res = await fetch(`${base}/api/v2/product/${encodeURIComponent(barcode.trim())}.json`);
  if (!res.ok) return null;
  const data = await res.json();
  if (data.status !== 1 || !data.product) return null;
  return parseProduct(data.product, barcode.trim());
}

export async function searchProducts(query: string): Promise<SearchProduct[]> {
  const base = 'https://de.' + 'openfoodfacts.org';
  const url = `${base}/cgi/search.pl?search_terms=${encodeURIComponent(query.trim())}&search_simple=1&action=process&json=1&page_size=15&lc=de&cc=de`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.products || [])
    .filter((p: Record<string, unknown>) => p.product_name_de || p.product_name)
    .map((p: Record<string, unknown>) => parseProduct(p));
}
