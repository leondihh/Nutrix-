import { useEffect, useState } from 'react';
import './App.css';
import type { FoodEntry } from './types/nutrition';
import { EMPTY_NUTRIENTS, deleteFoodEntry, getEntriesByDate, saveFoodEntry } from './storage/db';
import { calculateDailyTotals, formatNutrient, scaleNutrient } from './utils/nutritionCalc';
import { MICRO_FIELDS } from './constants/nutrients';
import { formatHeaderDate, getTodayStr, getWeekDays, shiftDate } from './utils/dateUtils';
import { WhoopRing } from './components/WhoopRing';
import { FoodSearchAndScan } from './components/FoodSearchAndScan';
import { PhotoFoodScanner } from './components/PhotoFoodScanner';

const MEALS: FoodEntry['mealType'][] = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snack'];

export default function App() {
  const today = getTodayStr();
  const [selectedDate, setSelectedDate] = useState(today);
  const [tab, setTab] = useState<'day' | 'add' | 'micros'>('day');
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [targets, setTargets] = useState(() => {
    const saved = localStorage.getItem('nutrix_targets');
    return saved ? JSON.parse(saved) : { kcal: 2400, protein: 160, carbs: 260, fat: 75 };
  });
  const [editTargets, setEditTargets] = useState(false);

  const [name, setName] = useState('');
  const [mealType, setMealType] = useState<FoodEntry['mealType']>('Mittagessen');
  const [grams, setGrams] = useState('100');
  const [isEstimated, setIsEstimated] = useState(false);
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  const loadEntries = async () => {
    const data = await getEntriesByDate(selectedDate);
    setEntries(data.sort((a, b) => b.createdAt - a.createdAt));
  };

  useEffect(() => { loadEntries(); }, [selectedDate]);

  const updateTarget = (key: 'kcal' | 'protein' | 'carbs' | 'fat', val: string) => {
    const n = Math.max(1, Number(val) || 0);
    const next = { ...targets, [key]: n };
    setTargets(next);
    localStorage.setItem('nutrix_targets', JSON.stringify(next));
  };

  const parseOpt = (v: string): number | null => {
    if (!v.trim()) return null;
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const g = Number(grams.replace(',', '.'));
    if (!name.trim() || !Number.isFinite(g) || g <= 0) return;
    await saveFoodEntry({
      id: crypto.randomUUID(),
      date: selectedDate,
      mealType,
      name: name.trim(),
      grams: g,
      isEstimatedPortion: isEstimated,
      source: 'manual',
      nutrientsPer100g: {
        ...EMPTY_NUTRIENTS,
        caloriesKcal: parseOpt(kcal),
        proteinG: parseOpt(protein),
        carbsG: parseOpt(carbs),
        fatG: parseOpt(fat),
      },
      createdAt: Date.now(),
    });
    setName(''); setKcal(''); setProtein(''); setCarbs(''); setFat(''); setIsEstimated(false);
    await loadEntries();
    setTab('day');
  };

  const updateGrams = async (entry: FoodEntry, val: string) => {
    const g = Number(val.replace(',', '.'));
    if (!Number.isFinite(g) || g <= 0) return;
    await saveFoodEntry({ ...entry, grams: g });
    await loadEntries();
  };

  const { totals, hasMissingData } = calculateDailyTotals(entries);
  const weekDays = getWeekDays(selectedDate);

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <h1 className="logo">NUTRIX</h1>
          <div className="date-controls">
            <button type="button" className="icon-btn" onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}>◀</button>
            <input type="date" className="date-pill" value={selectedDate} onChange={(e) => e.target.value && setSelectedDate(e.target.value)} />
            <button type="button" className="icon-btn" onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}>▶</button>
            {selectedDate !== today && (
              <button type="button" className="icon-btn" onClick={() => setSelectedDate(today)}>Heute</button>
            )}
          </div>
        </div>
        <div className="week-strip">
          {weekDays.map((d) => (
            <button key={d.date} type="button" onClick={() => setSelectedDate(d.date)} className={`day-btn ${d.date === selectedDate ? 'active' : ''} ${d.date === today ? 'today' : ''}`}>
              <span style={{ fontSize: 11 }}>{d.dayShort}</span>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{d.dayNum}</span>
            </button>
          ))}
        </div>
      </header>

      {tab === 'day' && (
        <div className="fade-in" key={selectedDate}>
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>{formatHeaderDate(selectedDate)}</h2>
              <button type="button" className="icon-btn" onClick={() => setEditTargets(!editTargets)}>{editTargets ? 'Fertig' : 'Ziele'}</button>
            </div>
            {editTargets && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                <input className="input" type="number" value={targets.kcal} onChange={(e) => updateTarget('kcal', e.target.value)} placeholder="kcal Ziel" />
                <input className="input" type="number" value={targets.protein} onChange={(e) => updateTarget('protein', e.target.value)} placeholder="Protein Ziel (g)" />
                <input className="input" type="number" value={targets.carbs} onChange={(e) => updateTarget('carbs', e.target.value)} placeholder="Carbs Ziel (g)" />
                <input className="input" type="number" value={targets.fat} onChange={(e) => updateTarget('fat', e.target.value)} placeholder="Fett Ziel (g)" />
              </div>
            )}
            <div className="rings-grid">
              <WhoopRing label="Kalorien" value={totals.caloriesKcal} target={targets.kcal} unit="kcal" color="#00f59b" hasMissing={hasMissingData.caloriesKcal} />
              <WhoopRing label="Protein" value={totals.proteinG} target={targets.protein} unit="g" color="#38bdf8" hasMissing={hasMissingData.proteinG} />
              <WhoopRing label="Kohlenhydrate" value={totals.carbsG} target={targets.carbs} unit="g" color="#facc15" hasMissing={hasMissingData.carbsG} />
              <WhoopRing label="Fett" value={totals.fatG} target={targets.fat} unit="g" color="#f472b6" hasMissing={hasMissingData.fatG} />
            </div>
            <p style={{ fontSize: 11, color: '#64748b', marginTop: 10, marginBottom: 0 }}>* Nicht verfügbare Werte werden nie als 0 erfunden.</p>
          </section>

          <section className="card">
            <h2>Mahlzeiten ({entries.length})</h2>
            {entries.length === 0 && <p style={{ color: '#64748b', fontSize: 14 }}>Keine Einträge für diesen Tag.</p>}
            {MEALS.map((meal) => {
              const mealItems = entries.filter((e) => e.mealType === meal);
              if (mealItems.length === 0) return null;
              return (
                <div key={meal} className="meal-group">
                  <div className="meal-title">{meal}</div>
                  {mealItems.map((entry) => (
                    <div key={entry.id} className="entry-row">
                      <div>
                        <strong>{entry.name}</strong>
                        {entry.isEstimatedPortion && <span className="badge">geschätzt</span>}
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                          {formatNutrient(scaleNutrient(entry.nutrientsPer100g.caloriesKcal, entry.grams), 'kcal')} · P: {formatNutrient(scaleNutrient(entry.nutrientsPer100g.proteinG, entry.grams), 'g')} · {entry.source}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <input type="number" className="gram-input" value={entry.grams} onChange={(e) => updateGrams(entry, e.target.value)} />
                        <span style={{ fontSize: 12, color: '#64748b' }}>g</span>
                        <button type="button" className="del-btn" onClick={async () => { await deleteFoodEntry(entry.id); await loadEntries(); }}>✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </section>
        </div>
      )}

      {tab === 'add' && (
        <section className="card fade-in">
          <h2>Eintragen · {formatHeaderDate(selectedDate)}</h2>
          <PhotoFoodScanner selectedDate={selectedDate} mealType={mealType} onSaveEntry={async (entry) => { await saveFoodEntry(entry); await loadEntries(); setTab('day'); }} />
          <FoodSearchAndScan selectedDate={selectedDate} mealType={mealType} onSaveEntry={async (entry) => { await saveFoodEntry(entry); await loadEntries(); setTab('day'); }} />
          <hr style={{ border: 'none', borderTop: '1px solid #1e242d', margin: '16px 0' }} />
          <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>Oder manuell eintragen:</p>
          <form onSubmit={handleAdd} style={{ display: 'grid', gap: 10 }}>
            <input className="input" placeholder="Lebensmittel (z. B. Hähnchenbrust)" value={name} onChange={(e) => setName(e.target.value)} required />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
              <select className="input" value={mealType} onChange={(e) => setMealType(e.target.value as FoodEntry['mealType'])}>
                {MEALS.map((m) => <option key={m}>{m}</option>)}
              </select>
              <input className="input" type="number" step="1" placeholder="Gramm" value={grams} onChange={(e) => setGrams(e.target.value)} required />
            </div>
            <label style={{ fontSize: 13, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={isEstimated} onChange={(e) => setIsEstimated(e.target.checked)} /> Portionsgröße ist geschätzt
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input className="input" type="number" step="0.1" placeholder="kcal / 100g (optional)" value={kcal} onChange={(e) => setKcal(e.target.value)} />
              <input className="input" type="number" step="0.1" placeholder="Protein g / 100g" value={protein} onChange={(e) => setProtein(e.target.value)} />
              <input className="input" type="number" step="0.1" placeholder="Kohlenhydrate g / 100g" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
              <input className="input" type="number" step="0.1" placeholder="Fett g / 100g" value={fat} onChange={(e) => setFat(e.target.value)} />
            </div>
            <button type="submit" className="primary-btn">Für diesen Tag speichern</button>
          </form>
        </section>
      )}

      {tab === 'micros' && (
        <section className="card fade-in">
          <h2>Mikronährstoffe · {formatHeaderDate(selectedDate)}</h2>
          {MICRO_FIELDS.map((f) => (
            <div key={f.key} className="micro-row">
              <span style={{ color: '#94a3b8' }}>{f.label}</span>
              <strong>{formatNutrient(totals[f.key], f.unit)}</strong>
            </div>
          ))}
        </section>
      )}

      <nav className="nav-bar">
        <div className="nav-inner">
          <button type="button" className={`nav-btn ${tab === 'day' ? 'active' : ''}`} onClick={() => setTab('day')}>● Tag</button>
          <button type="button" className={`nav-btn ${tab === 'add' ? 'active' : ''}`} onClick={() => setTab('add')}>+ Eintragen</button>
          <button type="button" className={`nav-btn ${tab === 'micros' ? 'active' : ''}`} onClick={() => setTab('micros')}>≡ Nährwerte</button>
        </div>
      </nav>
    </div>
  );
}
