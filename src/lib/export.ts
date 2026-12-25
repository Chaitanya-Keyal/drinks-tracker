import type { Entry } from './drinks';
// A leading =, +, - or @ would run as a formula in a spreadsheet.
const cell = (value: string | number) => {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
export function csv(entries: Entry[]) {
  const head = ['Date', 'Time', 'Brand', 'Drink', 'ml', 'Caffeine (mg)', 'Sugar (g)', 'Price (₹)'];
  const round = (n: number) => Math.round(n * 100) / 100;
  const rows = entries.map(({ date, time, drink: d, fraction: f, price }) => [
    date,
    time,
    d.brand,
    d.name,
    round(d.ml * f),
    round(d.caffeine * f),
    round(d.sugar * f),
    price,
  ]);
  // The first character tells Excel it's UTF-8, or ₹ turns to noise.
  return '\ufeff' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
export function download(name: string, content: BlobPart, type: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
