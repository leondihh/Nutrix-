const MEM_KEY = 'nutrix_visual_memory';

interface VisualSample {
  label: string;
  hist: number[]; // 16-bin Farb- & Helligkeits-Fingerabdruck
}

export function getImageFingerprint(canvas: HTMLCanvasElement): number[] {
  const small = document.createElement('canvas');
  small.width = 32;
  small.height = 32;
  const ctx = small.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(canvas, 0, 0, 32, 32);
  const data = ctx.getImageData(0, 0, 32, 32).data;

  // 12 Farb-Bins + 4 Kontrast/Kern-Bins
  const bins = new Array(16).fill(0);
  let greenPixels = 0;
  let darkSpecks = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const brightness = (r + g + b) / 3;
    bins[Math.min(3, Math.floor(r / 64))]++;
    bins[4 + Math.min(3, Math.floor(g / 64))]++;
    bins[8 + Math.min(3, Math.floor(b / 64))]++;
    if (g > r + 8 && g > b + 15 && brightness > 55 && brightness < 210) greenPixels++;
    if (brightness < 55) darkSpecks++;
  }

  bins[12] = greenPixels;
  bins[13] = darkSpecks;
  const total = 32 * 32;
  return bins.map((v) => Math.round((v / total) * 1000) / 1000);
}

export function detectKiwiPattern(fp: number[]): boolean {
  if (fp.length < 14) return false;
  const greenRatio = fp[12];
  const darkRatio = fp[13];
  return greenRatio > 0.14 && darkRatio > 0.02 && darkRatio < 0.25;
}

export function rememberFoodVisual(fp: number[], label: string): void {
  if (!fp.length || !label.trim()) return;
  try {
    const raw = localStorage.getItem(MEM_KEY);
    const list: VisualSample[] = raw ? JSON.parse(raw) : [];
    list.unshift({ label: label.trim(), hist: fp });
    localStorage.setItem(MEM_KEY, JSON.stringify(list.slice(0, 80)));
  } catch {}
}

export function matchVisualMemory(fp: number[]): string | null {
  if (!fp.length) return null;
  try {
    const raw = localStorage.getItem(MEM_KEY);
    const list: VisualSample[] = raw ? JSON.parse(raw) : [];
    let bestLabel: string | null = null;
    let bestDist = 0.28; // Schwellenwert für Ähnlichkeit
    for (const item of list) {
      let dist = 0;
      for (let i = 0; i < Math.min(fp.length, item.hist.length); i++) {
        dist += Math.abs(fp[i] - item.hist[i]);
      }
      if (dist < bestDist) {
        bestDist = dist;
        bestLabel = item.label;
      }
    }
    return bestLabel;
  } catch {
    return null;
  }
}
