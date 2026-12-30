export interface ParsedPortion {
  cleanQuery: string;
  grams: number | null;
  isEstimated: boolean;
  label?: string;
}

const UNIT_WEIGHTS: { regex: RegExp; defaultG: number; perItemG?: number; label: string }[] = [
  { regex: /(\d+(?:[.,]\d+)?|eine|ein|ne)?\s*handvoll/i, defaultG: 30, perItemG: 30, label: 'Handvoll (~30 g)' },
  { regex: /(\d+(?:[.,]\d+)?|zwei|drei|vier|fünf|ein|eine)?\s*esslöffel|\bel\b/i, defaultG: 12, perItemG: 12, label: 'EL (~12 g)' },
  { regex: /(\d+(?:[.,]\d+)?|zwei|drei|ein|eine)?\s*teelöffel|\btl\b/i, defaultG: 5, perItemG: 5, label: 'TL (~5 g)' },
  { regex: /(\d+(?:[.,]\d+)?)\s*(?:stück|stk|kerne|nüsse|mandeln|beeren|scheiben)/i, defaultG: 15, perItemG: 0.45, label: 'Stück (geschätzt)' },
  { regex: /(\d+(?:[.,]\d+)?|eine|ein|ne)?\s*(?:schüssel|schale|teller|portion)/i, defaultG: 200, perItemG: 200, label: 'Portion (~200 g)' },
  { regex: /(?:halbe|halber|1\/2)\s*/i, defaultG: 75, label: '1/2 Portion (geschätzt)' },
];

const WORD_NUMS: Record<string, number> = { ein: 1, eine: 1, ne: 1, zwei: 2, drei: 3, vier: 4, fünf: 5 };

export function parseSmartPortion(rawInput: string): ParsedPortion {
  let text = rawInput.trim();
  const gramMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gramm)\b/i);
  if (gramMatch) {
    const g = Number(gramMatch[1].replace(',', '.'));
    return {
      cleanQuery: text.replace(gramMatch[0], '').trim() || text,
      grams: g > 0 ? Math.round(g) : null,
      isEstimated: false,
    };
  }

  for (const u of UNIT_WEIGHTS) {
    const m = text.match(u.regex);
    if (m) {
      const rawCount = (m[1] || '').toLowerCase();
      const count = WORD_NUMS[rawCount] ?? (rawCount ? Number(rawCount.replace(',', '.')) : 1);
      const isKerne = /kürbiskern|sonnenblumenkern|beere/i.test(text);
      const isNuss = /walnuss|mandel|cashew|haselnuss/i.test(text);
      let unitG = u.perItemG ?? u.defaultG;
      if (/stück|stk|kerne|nüsse|mandeln|scheiben/i.test(m[0])) {
        if (isKerne) unitG = 0.35;
        else if (isNuss) unitG = 1.5;
        else if (/scheibe/i.test(m[0])) unitG = 35;
        else if (/ei/i.test(text)) unitG = 60;
        else unitG = 100;
      }
      const totalG = Math.max(1, Math.round((Number.isFinite(count) ? count : 1) * unitG));
      const clean = text.replace(m[0], '').replace(/^(?:von|an)\s+/i, '').trim() || text;
      return { cleanQuery: clean, grams: totalG, isEstimated: true, label: u.label };
    }
  }

  return { cleanQuery: text, grams: null, isEstimated: false };
}
