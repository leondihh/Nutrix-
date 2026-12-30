import { getSavedCustomProducts } from "../storage/db";
import Tesseract from "tesseract.js";
import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import type { FoodEntry } from '../types/nutrition';
import { fetchByBarcode, searchProducts, type SearchProduct } from '../services/openFoodFacts';
import { findCustomByBarcode, searchCustomFoods } from '../storage/customFoods';
import { searchBaseFoods } from '../constants/baseFoods';
import { formatNutrient } from '../utils/nutritionCalc';

interface Props {
  selectedDate: string;
  mealType: FoodEntry['mealType'];
  onSaveEntry: (entry: FoodEntry) => Promise<void>;
}

export function FoodSearchAndScan({ selectedDate, mealType, onSaveEntry }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [scanning, setScanning] = useState(false);
  const scanOcr = async (file?: File) => {
    if (!file) return;
    setStatusMsg("Lese Nährwerttabelle aus...");
    try {
      const { data } = await Tesseract.recognize(file, "deu+eng");
      const txt = data.text.replace(/\s+/g, " ");
      const kcal = (txt.match(/(?:energie|brennwert|energy)[^\d]{0,30}(\d{2,4})\s*kcal/i) || txt.match(/(\d{2,4})\s*kcal/i))?.[1];
      const fat = txt.match(/(?:fett|fat)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i)?.[1]?.replace(",", ".");
      const carb = txt.match(/(?:kohlenhydrate|carbohydrates)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i)?.[1]?.replace(",", ".");
      const prot = txt.match(/(?:eiweiß|protein)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i)?.[1]?.replace(",", ".");
      setStatusMsg("Ausgelesen: " + (kcal || "?") + " kcal | " + (prot || "?") + "g E | " + (carb || "?") + "g KH | " + (fat || "?") + "g Fett");
    } catch { setStatusMsg("Tabelle nicht lesbar."); }
  };
  const [amountMap, setAmountMap] = useState<Record<string, string>>({});
  const [unitMap, setUnitMap] = useState<Record<string, 'g' | 'serving'>>({});
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const stopScanner = async () => {
    if (scannerRef.current) {
      try { await scannerRef.current.stop(); } catch {}
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => () => { void stopScanner(); }, []);

  const initSelectionDefaults = (items: SearchProduct[]) => {
    const nextUnits: Record<string, 'g' | 'serving'> = {};
    const nextAmounts: Record<string, string> = {};
    items.forEach((item, idx) => {
      const k = `${item.code}-${idx}`;
      if (item.servingGrams) {
        nextUnits[k] = 'serving';
        nextAmounts[k] = '1';
      } else {
        nextUnits[k] = 'g';
        nextAmounts[k] = '100';
      }
    });
    setUnitMap(nextUnits);
    setAmountMap(nextAmounts);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setStatusMsg('');
    try {
      const isBarcode = /^\d{8,14}$/.test(query.trim());
      if (isBarcode) {
        const localHit = findCustomByBarcode(query.trim());
        const item = localHit || (await fetchByBarcode(query.trim()));
        const list = item ? [item] : [];
        setResults(list);
        initSelectionDefaults(list);
        if (!item) setStatusMsg('Kein Produkt zu diesem Barcode gefunden. Unten einmalig eintragen – dann merkt ihn sich NUTRIX!');
      } else {
        const localHits = searchCustomFoods(query.trim());
        const onlineHits = await searchProducts(query.trim());
        const baseHits = [...getSavedCustomProducts(query.trim()), ...searchBaseFoods(query.trim())];
        const combined = [...localHits, ...baseHits, ...onlineHits];
        setResults(combined);
        initSelectionDefaults(combined);
        if (combined.length === 0) setStatusMsg('Keine Treffer gefunden.');
      }
    } catch {
      setStatusMsg('Netzwerkfehler bei Open Food Facts.');
    }
    setLoading(false);
  };

  const startBarcodeCamera = async () => {
    setStatusMsg('');
    setScanning(true);
    setTimeout(async () => {
      try {
        const qr = new Html5Qrcode('nutrix-qr-reader');
        scannerRef.current = qr;
        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 140 } },
          async (decodedText) => {
            await stopScanner();
            setQuery(decodedText);
            setLoading(true);
            const localHit = findCustomByBarcode(decodedText);
            const item = localHit || (await fetchByBarcode(decodedText));
            const list = item ? [item] : [];
            setResults(list);
            initSelectionDefaults(list);
            setStatusMsg(item ? `Barcode ${decodedText} erkannt!` : `Barcode ${decodedText} unbekannt – unten anlegen zum Merken.`);
            setLoading(false);
          },
          () => {}
        );
      } catch {
        setScanning(false);
        setStatusMsg('Kamerazugriff blockiert oder nicht verfügbar.');
      }
    }, 100);
  };

  const handleSelectProduct = async (item: SearchProduct, key: string) => {
    const raw = Number((amountMap[key] || '1').replace(',', '.'));
    if (!Number.isFinite(raw) || raw <= 0) return;
    const unit = unitMap[key] || 'g';
    const servingG = item.servingGrams || 1;
    const finalGrams = unit === 'serving' ? Math.round(raw * servingG * 100) / 100 : raw;
    await onSaveEntry({
      id: crypto.randomUUID(),
      date: selectedDate,
      mealType,
      name: item.brand ? `${item.name} (${item.brand})` : item.name,
      brand: item.brand,
      barcode: item.code || undefined,
      grams: finalGrams,
      isEstimatedPortion: unit === 'serving' && !item.servingGrams,
      source: 'open_food_facts',
      nutrientsPer100g: item.nutrientsPer100g,
      createdAt: Date.now(),
    });
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        {!scanning ? (
          <button type="button" className="icon-btn" style={{ flex: 1, padding: 11, borderColor: '#00f59b', color: '#00f59b' }} onClick={startBarcodeCamera}>
            📷 Barcode mit Kamera scannen
          </button>
        ) : (
          <button type="button" className="del-btn" style={{ flex: 1, padding: 11 }} onClick={stopScanner}>
            Kamera stoppen
          </button>
        )}
      </div>

      {scanning && <div id="nutrix-qr-reader" style={{ width: '100%', borderRadius: 12, overflow: 'hidden', marginBottom: 10 }} />}

      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input className="input" onPaste={(e) => scanOcr(e.clipboardData.files[0])} placeholder="Produktname oder Barcode suchen..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="submit" className="icon-btn" style={{ padding: '0 14px' }}>{loading ? '...' : 'Suchen'}</button>
      </form>

      {statusMsg && <p style={{ fontSize: 12, color: '#fbbf24', margin: '6px 0' }}>{statusMsg}</p>}

      {results.map((item, idx) => {
        const key = `${item.code}-${idx}`;
        const unit = unitMap[key] || 'g';
        return (
          <div key={key} className="entry-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div>
              <strong>{item.name}</strong> {item.brand && <span style={{ fontSize: 12, color: '#94a3b8' }}>({item.brand})</span>}
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                Pro 100g: {formatNutrient(item.nutrientsPer100g.caloriesKcal, 'kcal')} · P: {formatNutrient(item.nutrientsPer100g.proteinG, 'g')} · KH: {formatNutrient(item.nutrientsPer100g.carbsG, 'g')} · F: {formatNutrient(item.nutrientsPer100g.fatG, 'g')}
              </div>
              {item.servingLabel && <div style={{ fontSize: 11, color: '#00f59b', marginTop: 2 }}>Portion laut Packung: {item.servingLabel}</div>}
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8, alignItems: 'center' }}>
              <input
                type="number"
                step="0.1"
                className="gram-input"
                value={amountMap[key] ?? (unit === 'serving' ? '1' : '100')}
                onChange={(e) => setAmountMap({ ...amountMap, [key]: e.target.value })}
              />
              <select
                className="gram-input"
                style={{ width: 115, textAlign: 'left' }}
                value={unit}
                onChange={(e) => {
                  const nextU = e.target.value as 'g' | 'serving';
                  setUnitMap({ ...unitMap, [key]: nextU });
                  setAmountMap({ ...amountMap, [key]: nextU === 'serving' ? '1' : '100' });
                }}
              >
                <option value="serving">Stk. / Portion</option>
                <option value="g">Gramm (g)</option>
              </select>
              <button type="button" className="primary-btn" style={{ padding: '8px 10px', fontSize: 13 }} onClick={() => handleSelectProduct(item, key)}>
                + Hinzufügen
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
