import { useState } from 'react';
import { Camera, Check, Plus } from 'lucide-react';
import Tesseract from 'tesseract.js';
import type { FoodEntry } from '../types/nutrition';
import { EMPTY_NUTRIENTS, saveCustomProduct } from '../storage/db';
import type { SearchProduct } from '../services/openFoodFacts';

interface Props {
  selectedDate: string;
  mealType: FoodEntry['mealType'];
  onSaveEntry: (entry: FoodEntry) => Promise<void>;
}

export function CustomFoodCreator({ selectedDate, mealType, onSaveEntry }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [sugar, setSugar] = useState('');
  const [fat, setFat] = useState('');
  const [satFat, setSatFat] = useState('');
  const [salt, setSalt] = useState('');
  const [servingGrams, setServingGrams] = useState('100');
  const [servingLabel, setServingLabel] = useState('1 Portion');
  const [alsoLogToday, setAlsoLogToday] = useState(true);

  const handleLabelPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatus('KI liest Nährwerttabelle aus (0 € lokal)...');
    try {
      const { data } = await Tesseract.recognize(file, 'deu+eng');
      const txt = data.text.replace(/\s+/g, ' ');

      const kcalM = txt.match(/(?:energie|brennwert|energy)[^\d]{0,35}(\d{2,4})\s*kcal/i) || txt.match(/(\d{2,4})\s*kcal/i);
      const fatM = txt.match(/(?:fett|fat)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i);
      const satM = txt.match(/(?:gesättigte fettsäuren|saturates)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i);
      const carbM = txt.match(/(?:kohlenhydrate|carbohydrates)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i);
      const sugM = txt.match(/(?:davon zucker|zucker|sugars)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i);
      const protM = txt.match(/(?:eiweiß|protein)[^\d]{0,18}(\d{1,2}(?:[.,]\d)?)/i);
      const saltM = txt.match(/(?:salz|salt)[^\d]{0,18}(\d{1,2}(?:[.,]\d{1,2})?)/i);

      if (kcalM) setKcal(kcalM[1]);
      if (fatM) setFat(fatM[1].replace(',', '.'));
      if (satM) setSatFat(satM[1].replace(',', '.'));
      if (carbM) setCarbs(carbM[1].replace(',', '.'));
      if (sugM) setSugar(sugM[1].replace(',', '.'));
      if (protM) setProtein(protM[1].replace(',', '.'));
      if (saltM) setSalt(saltM[1].replace(',', '.'));

      const hits = [kcalM, fatM, satM, carbM, sugM, protM, saltM].filter(Boolean).length;
      setStatus(hits > 0
        ? `${hits} Werte pro 100 g aus Tabelle übernommen – bitte kurz prüfen & Namen eintragen!`
        : 'Tabelle schwer lesbar – bitte kurz schärfer abfotografieren oder ergänzen.');
    } catch {
      setStatus('Texterkennung fehlgeschlagen – bitte Werte eintragen.');
    }
    setBusy(false);
  };

  const numOrNull = (v: string) => {
    if (!v.trim()) return null;
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const code = barcode.trim() || `custom-${Date.now()}`;
    const sGrams = Math.max(1, Number(servingGrams.replace(',', '.')) || 100);
    const saltVal = numOrNull(salt);

    const product: SearchProduct = {
      code,
      name: name.trim(),
      brand: 'Eigene Datenbank',
      servingGrams: sGrams,
      servingLabel: `${servingLabel.trim() || '1 Portion'} (${sGrams} g)`,
      nutrientsPer100g: {
        ...EMPTY_NUTRIENTS,
        caloriesKcal: numOrNull(kcal),
        proteinG: numOrNull(protein),
        carbsG: numOrNull(carbs),
        sugarG: numOrNull(sugar),
        fatG: numOrNull(fat),
        saturatedFatG: numOrNull(satFat),
        sodiumMg: saltVal !== null ? Math.round(saltVal * 400) : null,
      },
    };

    await saveCustomProduct(product);

    if (alsoLogToday) {
      await onSaveEntry({
        id: crypto.randomUUID(),
        date: selectedDate,
        mealType,
        name: product.name,
        brand: product.brand,
        barcode: code,
        grams: sGrams,
        isEstimatedPortion: false,
        source: 'manual',
        nutrientsPer100g: product.nutrientsPer100g,
        createdAt: Date.now(),
      });
    } else {
      setStatus(`„${product.name}“ dauerhaft in deiner Datenbank gespeichert!`);
      setName(''); setBarcode(''); setKcal(''); setProtein(''); setCarbs(''); setSugar(''); setFat(''); setSatFat(''); setSalt('');
    }
  };

  return (
    <article style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen(!open)}
        style={{ width: '100%', padding: 12, borderColor: '#00f59b', color: '#00f59b', justifyContent: 'center' }}
      >
        <Plus size={16} /> {open ? 'Tabellen-Creator schließen' : 'Neues Lebensmittel per Nährwerttabelle anlegen'}
      </button>

      {open && (
        <form onSubmit={handleSave} style={{ display: 'grid', gap: 10, marginTop: 12, background: 'rgba(255,255,255,0.02)', padding: 14, borderRadius: 16, border: '1px solid rgba(255,255,255,0.07)' }}>
          <label className="icon-btn" style={{ padding: 11, borderColor: '#38bdf8', color: '#38bdf8', cursor: 'pointer', justifyContent: 'center' }}>
            <Camera size={16} /> {busy ? 'KI liest Tabelle...' : 'Nährwerttabelle fotografieren (Auto-Fill)'}
            <input type="file" accept="image/*" capture="environment" onChange={handleLabelPhoto} style={{ display: 'none' }} />
          </label>

          {status && <p style={{ fontSize: 12, color: '#00f59b', margin: 0 }}>{status}</p>}

          <input className="input" placeholder="Name des Lebensmittels (z. B. Schafskäse)" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="input" placeholder="Barcode (optional, z. B. 4251871706072)" value={barcode} onChange={(e) => setBarcode(e.target.value)} />

          <strong style={{ fontSize: 11, color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Nährwerte pro 100 g (von KI ausgefüllt):</strong>
          <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input className="input" type="number" step="0.1" placeholder="Kalorien (kcal)" value={kcal} onChange={(e) => setKcal(e.target.value)} required />
            <input className="input" type="number" step="0.1" placeholder="Eiweiß (g)" value={protein} onChange={(e) => setProtein(e.target.value)} />
            <input className="input" type="number" step="0.1" placeholder="Kohlenhydrate (g)" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
            <input className="input" type="number" step="0.1" placeholder="davon Zucker (g)" value={sugar} onChange={(e) => setSugar(e.target.value)} />
            <input className="input" type="number" step="0.1" placeholder="Fett (g)" value={fat} onChange={(e) => setFat(e.target.value)} />
            <input className="input" type="number" step="0.1" placeholder="gesättigte Fettsäuren (g)" value={satFat} onChange={(e) => setSatFat(e.target.value)} />
            <input className="input" type="number" step="0.01" placeholder="Salz (g)" value={salt} onChange={(e) => setSalt(e.target.value)} />
          </section>

          <strong style={{ fontSize: 11, color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Standard-Portion festlegen:</strong>
          <section style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
            <input className="input" placeholder="Portionsname (z. B. 1 Packung)" value={servingLabel} onChange={(e) => setServingLabel(e.target.value)} />
            <input className="input" type="number" step="1" placeholder="Gramm" value={servingGrams} onChange={(e) => setServingGrams(e.target.value)} />
          </section>

          <label style={{ fontSize: 12, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={alsoLogToday} onChange={(e) => setAlsoLogToday(e.target.checked)} />
            Direkt als 1 Portion für heute eintragen
          </label>

          <button type="submit" className="primary-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Check size={16} /> In Datenbank speichern
          </button>
        </form>
      )}
    </article>
  );
}
