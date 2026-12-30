import type { FoodEntry, Nutrients } from '../types/nutrition';

const DB_NAME = 'nutrix_db';
const DB_VERSION = 1;
const STORE_ENTRIES = 'food_entries';

export const EMPTY_NUTRIENTS: Nutrients = {
  caloriesKcal: null,
  proteinG: null,
  carbsG: null,
  sugarG: null,
  fiberG: null,
  fatG: null,
  saturatedFatG: null,
  monounsaturatedFatG: null,
  polyunsaturatedFatG: null,
  sodiumMg: null,
  potassiumMg: null,
  magnesiumMg: null,
  calciumMg: null,
  ironMg: null,
  zincMg: null,
  seleniumUg: null,
  iodineUg: null,
  phosphorusMg: null,
  vitaminAUg: null,
  vitaminB1Mg: null,
  vitaminB2Mg: null,
  vitaminB3Mg: null,
  vitaminB5Mg: null,
  vitaminB6Mg: null,
  vitaminB7Ug: null,
  vitaminB9Ug: null,
  vitaminB12Ug: null,
  vitaminCMg: null,
  vitaminDUg: null,
  vitaminEMg: null,
  vitaminKUg: null,
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
        const store = db.createObjectStore(STORE_ENTRIES, { keyPath: 'id' });
        store.createIndex('by_date', 'date', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getEntriesByDate(date: string): Promise<FoodEntry[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ENTRIES, 'readonly');
    const index = tx.objectStore(STORE_ENTRIES).index('by_date');
    const req = index.getAll(date);
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function saveFoodEntry(entry: FoodEntry): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ENTRIES, 'readwrite');
    tx.objectStore(STORE_ENTRIES).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteFoodEntry(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ENTRIES, 'readwrite');
    tx.objectStore(STORE_ENTRIES).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveCustomProduct(product: any): Promise<void> {
  const raw = localStorage.getItem("nutrix_custom_products");
  const list = raw ? JSON.parse(raw) : [];
  const filtered = list.filter((p: any) => p.code !== product.code);
  filtered.unshift(product);
  localStorage.setItem("nutrix_custom_products", JSON.stringify(filtered));
}
export function getSavedCustomProducts(q: string): any[] {
  try {
    const raw = localStorage.getItem("nutrix_custom_products");
    const list = raw ? JSON.parse(raw) : [];
    const term = q.trim().toLowerCase();
    return list.filter((p: any) => p.name.toLowerCase().includes(term) || p.code === q.trim());
  } catch { return []; }
}
