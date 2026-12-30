import { useState } from 'react';
import Tesseract from 'tesseract.js';
import type { CalculatedTargets, UserProfile } from '../utils/profileCalc';

interface Props {
  profile: UserProfile;
  targets: CalculatedTargets;
  onChangeProfile: (next: UserProfile) => void;
}

export function ProfileAndScan({ profile, targets, onChangeProfile }: Props) {
  const [ocrStatus, setOcrStatus] = useState('');
  const [scanning, setScanning] = useState(false);

  const update = <K extends keyof UserProfile>(key: K, val: UserProfile[K]) => {
    onChangeProfile({ ...profile, [key]: val });
  };

  const handleScanUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setOcrStatus('Lese Fitness First / InBody-Scan aus (0 € lokal)...');
    try {
      const { data } = await Tesseract.recognize(file, 'deu+eng');
      const txt = data.text.replace(/\s+/g, ' ');
      const next: UserProfile = { ...profile, lastScanDate: new Date().toISOString().slice(0, 10) };
      let foundCount = 0;

      const bmrMatch = txt.match(/(?:grundumsatz|bmr|basal metabolic)[^\d]{0,20}(\d{3,4})/i);
      if (bmrMatch) { next.inbodyBmrKcal = Number(bmrMatch[1]); foundCount++; }

      const tdeeMatch = txt.match(/(?:gesamtumsatz|kalorienerhalt|empfohlene kalorien|tdee)[^\d]{0,20}(\d{3,4})/i);
      if (tdeeMatch) { next.inbodyMaintenanceKcal = Number(tdeeMatch[1]); foundCount++; }

      const bfMatch = txt.match(/(?:körperfettanteil|körperfett|pbf|body fat)[^\d]{0,20}(\d{1,2}(?:[.,]\d)?)\s*%?/i);
      if (bfMatch) { next.bodyFatPercent = Number(bfMatch[1].replace(',', '.')); foundCount++; }

      const smmMatch = txt.match(/(?:skelettmuskelmasse|smm|muskelmasse)[^\d]{0,20}(\d{2,3}(?:[.,]\d)?)/i);
      if (smmMatch) { next.skeletalMuscleKg = Number(smmMatch[1].replace(',', '.')); foundCount++; }

      const weightMatch = txt.match(/(?:gewicht|weight)[^\d]{0,15}(\d{2,3}(?:[.,]\d)?)\s*kg/i);
      if (weightMatch) { next.weightKg = Number(weightMatch[1].replace(',', '.')); foundCount++; }

      onChangeProfile(next);
      setOcrStatus(foundCount > 0
        ? `${foundCount} Wert(e) aus deinem Scan übernommen – bitte unten kurz prüfen!`
        : 'Screenshot geladen, aber Zahlen nicht eindeutig erkannt – bitte unten per Hand eintragen.');
    } catch {
      setOcrStatus('Screenshot konnte nicht gelesen werden – bitte Werte manuell eintragen.');
    }
    setScanning(false);
  };

  return (
    <div className="fade-in">
      <section className="card">
        <h2>Deine Körperdaten & Ziel</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Geschlecht</label>
            <select className="input" value={profile.sex} onChange={(e) => update('sex', e.target.value as 'male' | 'female')}>
              <option value="male">Männlich</option>
              <option value="female">Weiblich</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Alter (Jahre)</label>
            <input className="input" type="number" value={profile.age} onChange={(e) => update('age', Math.max(12, Number(e.target.value) || 25))} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Größe (cm)</label>
            <input className="input" type="number" value={profile.heightCm} onChange={(e) => update('heightCm', Math.max(120, Number(e.target.value) || 175))} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Gewicht (kg)</label>
            <input className="input" type="number" step="0.1" value={profile.weightKg} onChange={(e) => update('weightKg', Math.max(30, Number(e.target.value) || 75))} />
          </div>
        </div>

        <div style={{ marginBottom: 10 }}>
          <label style={{ fontSize: 11, color: '#94a3b8' }}>Aktivitätslevel (Alltag + Training)</label>
          <select className="input" value={profile.activityLevel} onChange={(e) => update('activityLevel', Number(e.target.value) as UserProfile['activityLevel'])}>
            <option value={1.2}>Wenig Bewegung (Büro, kaum Sport)</option>
            <option value={1.375}>Leicht aktiv (1–2× Sport / Woche)</option>
            <option value={1.55}>Moderat aktiv (3–4× Kraft/Ausdauer)</option>
            <option value={1.725}>Sehr aktiv (5–6× intensives Training)</option>
            <option value={1.9}>Extrem aktiv (täglich hartes Training / körperlicher Job)</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: 11, color: '#94a3b8' }}>Aktuelles Ziel</label>
          <select className="input" value={profile.goal} onChange={(e) => update('goal', e.target.value as UserProfile['goal'])}>
            <option value="recomp">Body Recomp (KFA runter + Muskelaufbau)</option>
            <option value="cut">Fettabbau / Definition (-450 kcal)</option>
            <option value="maintain">Gewicht & Form halten (Erhalt)</option>
            <option value="bulk">Muskelaufbau (+300 kcal)</option>
          </select>
        </div>
      </section>

      <section className="card">
        <h2>Fitness First / InBody-Scan (Optional)</h2>
        <label className="icon-btn" style={{ display: 'block', textAlign: 'center', padding: 12, borderColor: '#00f59b', color: '#00f59b', cursor: 'pointer', marginBottom: 10 }}>
          {scanning ? '⏳ Lese Scan-Daten...' : '📄 InBody / Fitness-First Screenshot einlesen'}
          <input type="file" accept="image/*" onChange={handleScanUpload} style={{ display: 'none' }} />
        </label>
        {ocrStatus && <p style={{ fontSize: 12, color: '#38bdf8', margin: '0 0 10px' }}>{ocrStatus}</p>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Grundumsatz Scan (kcal)</label>
            <input className="input" type="number" placeholder="z.B. 1850" value={profile.inbodyBmrKcal ?? ''} onChange={(e) => update('inbodyBmrKcal', e.target.value ? Number(e.target.value) : undefined)} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Kalorienerhalt Scan (kcal)</label>
            <input className="input" type="number" placeholder="z.B. 2650" value={profile.inbodyMaintenanceKcal ?? ''} onChange={(e) => update('inbodyMaintenanceKcal', e.target.value ? Number(e.target.value) : undefined)} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Körperfettanteil (%)</label>
            <input className="input" type="number" step="0.1" placeholder="z.B. 14.5" value={profile.bodyFatPercent ?? ''} onChange={(e) => update('bodyFatPercent', e.target.value ? Number(e.target.value) : undefined)} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Skelettmuskelmasse (kg)</label>
            <input className="input" type="number" step="0.1" placeholder="z.B. 38.2" value={profile.skeletalMuscleKg ?? ''} onChange={(e) => update('skeletalMuscleKg', e.target.value ? Number(e.target.value) : undefined)} />
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Berechnete Tagesziele für deinen Körper</h2>
        <div className="macro-grid">
          <div className="macro-box"><span className="macro-label">Ziel-Kalorien</span><span className="macro-val" style={{ color: '#00f59b' }}>{targets.kcal} kcal</span></div>
          <div className="macro-box"><span className="macro-label">Protein</span><span className="macro-val" style={{ color: '#38bdf8' }}>{targets.protein} g</span></div>
          <div className="macro-box"><span className="macro-label">Kohlenhydrate</span><span className="macro-val" style={{ color: '#facc15' }}>{targets.carbs} g</span></div>
          <div className="macro-box"><span className="macro-label">Fett</span><span className="macro-val" style={{ color: '#f472b6' }}>{targets.fat} g</span></div>
        </div>
        <p style={{ fontSize: 11, color: '#64748b', marginTop: 10, marginBottom: 0 }}>
          Alle 27 Mikronährstoff-Balken im Nährwerte-Tab werden automatisch an dein Profil angepasst.
        </p>
      </section>
    </div>
  );
}
