const nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

/** 1500000 → "1.500.000" */
export const formatNumber = (n: number): string => nf.format(Math.round(n || 0));

/** 1500000 → "1.500.000 ₫" */
export const formatVND = (n: number): string => `${formatNumber(n)} ₫`;

/** 436350000 → "436,4 tr" (or "436,4 triệu" when long) */
export function formatShort(n: number, long = false): string {
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1e9) return `${sign}${nf1.format(a / 1e9)} tỷ`;
  if (a >= 1e6) return `${sign}${nf1.format(a / 1e6)} ${long ? 'triệu' : 'tr'}`;
  if (a >= 1e3) return `${sign}${nf1.format(a / 1e3)}${long ? ' nghìn' : 'k'}`;
  return `${sign}${nf.format(a)} ₫`;
}

const MULTIPLIERS: Record<string, number> = {
  'tỷ': 1e9,
  'tỉ': 1e9,
  ty: 1e9,
  ti: 1e9,
  b: 1e9,
  'triệu': 1e6,
  trieu: 1e6,
  tr: 1e6,
  m: 1e6,
  'nghìn': 1e3,
  nghin: 1e3,
  'ngàn': 1e3,
  ngan: 1e3,
  k: 1e3,
};

/**
 * Parse a VND amount the way people type it:
 * "1.500.000", "500k", "5tr", "1,5 tỷ", "3 triệu", "450000đ".
 * Returns null when the text is not a number.
 */
export function parseMoney(input: string): number | null {
  const s = input
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/(₫|vnđ|vnd|đồng|dong|đ)$/u, '');
  if (s === '') return 0;
  const m = /^(\d[\d.,]*)(\p{L}*)$/u.exec(s);
  if (!m) return null;
  const [, numPart, suffix] = m;
  let mult = 1;
  if (suffix) {
    if (!(suffix in MULTIPLIERS)) return null;
    mult = MULTIPLIERS[suffix];
  }
  let value: number;
  if (mult > 1 && /^\d+[.,]\d{1,2}$/.test(numPart)) {
    // decimal with a unit: "1,5tr", "2.25 tỷ"
    value = parseFloat(numPart.replace(',', '.'));
  } else {
    // vi-VN grouping uses '.', some people use ','
    value = Number(numPart.replace(/[.,]/g, ''));
  }
  if (!Number.isFinite(value)) return null;
  return Math.round(value * mult);
}
