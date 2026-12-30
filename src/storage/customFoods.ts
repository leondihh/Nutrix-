import type { SearchProduct } from '../services/openFoodFacts';

const KEY = 'nutrix_custom_foods';

export function getCustomFoods(): SearchProduct[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomFood(item: SearchProduct): void {
  const list = getCustomFoods().filter((x) => !(item.code && x.code === item.code) && x.name.toLowerCase() !== item.name.toLowerCase());
  list.unshift(item);
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 300)));
}

export function findCustomByBarcode(barcode: string): SearchProduct | null {
  return getCustomFoods().find((x) => x.code === barcode.trim()) || null;
}

export function searchCustomFoods(query: string): SearchProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return getCustomFoods().filter((x) => x.name.toLowerCase().includes(q) || (x.brand && x.brand.toLowerCase().includes(q)));
}
