import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { LANGS, DEFAULT_LANG } from './i18n.mjs';

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const prefix = (lang) => (lang === DEFAULT_LANG ? '' : `/${lang}`);
/** Site-relative URL for a page path like "/catalog/" in a language. */
export const url = (lang, p = '/') => `${prefix(lang)}${p}`;

export const hash = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);

export function writeFile(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

export function copyDir(src, dst, filter = () => true) {
  if (!fs.existsSync(src)) return;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (!filter(s, entry)) continue;
    if (entry.isDirectory()) copyDir(s, d, filter);
    else {
      fs.mkdirSync(path.dirname(d), { recursive: true });
      fs.copyFileSync(s, d);
    }
  }
}

/** Pick a localized value: {uz,ru,en} objects fall back to uz, then any. */
export function loc(obj, lang) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.uz || obj.ru || obj.en || '';
}

// ---------- numbers & units ----------
const UNIT = {
  kg: { uz: 'kg', ru: 'кг', en: 'kg' },
  t: { uz: 't', ru: 'т', en: 't' },
  mm: { uz: 'mm', ru: 'мм', en: 'mm' },
  m: { uz: 'm', ru: 'м', en: 'm' },
  kW: { uz: 'kVt', ru: 'кВт', en: 'kW' },
  'km/h': { uz: 'km/soat', ru: 'км/ч', en: 'km/h' },
  'm/s': { uz: 'm/s', ru: 'м/с', en: 'm/s' },
  V: { uz: 'V', ru: 'В', en: 'V' },
  Ah: { uz: 'Ah', ru: 'А·ч', en: 'Ah' },
  '%': { uz: '%', ru: '%', en: '%' },
};
export const unit = (u, lang) => (u ? UNIT[u]?.[lang] ?? u : '');

export function num(n, lang, digits = 1) {
  const s = (Math.round(n * 10 ** digits) / 10 ** digits).toString();
  return lang === 'en' ? s : s.replace('.', ',');
}

export function parseNums(values) {
  return (values || [])
    .map((v) => parseFloat(String(v).replace(/\s/g, '').replace(',', '.')))
    .filter((n) => Number.isFinite(n));
}

/** Capacity range in kg from the spec table, or null. */
export function capacityRange(p) {
  const row = (p.specs || []).find((s) => s.key === 'capacity');
  if (!row) return null;
  const nums = parseNums(row.values);
  if (!nums.length) return null;
  const toKg = row.unit === 't' ? 1000 : 1;
  return { min: Math.min(...nums) * toKg, max: Math.max(...nums) * toKg };
}

export function formatCapacity(r, lang) {
  if (!r) return '';
  if (r.max < 1000) {
    const a = num(r.min, lang, 0), b = num(r.max, lang, 0);
    return `${a === b ? a : `${a}–${b}`} ${unit('kg', lang)}`;
  }
  const a = num(r.min / 1000, lang), b = num(r.max / 1000, lang);
  return `${a === b ? a : `${a}–${b}`} ${unit('t', lang)}`;
}

export function liftRange(p) {
  const row = (p.specs || []).find((s) => s.key === 'liftingHeight');
  if (!row) return null;
  const nums = parseNums(row.values);
  if (!nums.length) return null;
  const toMm = row.unit === 'm' ? 1000 : 1;
  return { min: Math.min(...nums) * toMm, max: Math.max(...nums) * toMm };
}

export function formatLift(r, lang) {
  if (!r) return '';
  const a = num(r.min / 1000, lang), b = num(r.max / 1000, lang);
  return `${a === b ? a : `${a}–${b}`} ${unit('m', lang)}`;
}

export function formatPrice(p, lang) {
  if (p.price == null || p.price === '' || !Number.isFinite(Number(p.price))) return '';
  const n = Number(p.price);
  const grouped = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (p.currency === 'UZS') return `${grouped} ${lang === 'ru' ? 'сум' : lang === 'en' ? 'UZS' : 'soʻm'}`;
  return `${grouped} $`;
}

export function formatDate(iso, lang) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return '';
  const locale = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' }[lang];
  try {
    return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return iso;
  }
}

/** Very small text formatter for admin-written descriptions:
 *  blank line = new paragraph, lines starting with "- " = bullet list. */
export function richText(text) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/);
  return blocks
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.every((l) => /^[-•*]\s+/.test(l))) {
        return `<ul>${lines.map((l) => `<li>${esc(l.replace(/^[-•*]\s+/, ''))}</li>`).join('')}</ul>`;
      }
      return `<p>${lines.map(esc).join('<br>')}</p>`;
    })
    .join('\n');
}

export function truncate(s, n) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, cut.lastIndexOf(' ') > n * 0.6 ? cut.lastIndexOf(' ') : cut.length).replace(/[,.;:\s]+$/, '') + '…';
}

// ---------- image dimensions (webp / png / jpeg) ----------
const sizeCache = new Map();
export function imageSize(file) {
  if (sizeCache.has(file)) return sizeCache.get(file);
  let out = null;
  try {
    const b = fs.readFileSync(file);
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const chunk = b.toString('ascii', 12, 16);
      if (chunk === 'VP8 ') out = { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      else if (chunk === 'VP8L') {
        const bits = b.readUInt32LE(21);
        out = { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
      } else if (chunk === 'VP8X') {
        out = { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      }
    } else if (b.readUInt32BE(0) === 0x89504e47) {
      out = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    } else if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        const len = b.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          out = { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
          break;
        }
        i += 2 + len;
      }
    }
  } catch {
    out = null;
  }
  sizeCache.set(file, out);
  return out;
}

export { LANGS };
