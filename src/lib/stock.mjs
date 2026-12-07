// Warehouse positions (data/stock.json): concrete units of a model in a given configuration,
// e.g. "CPD15 · 1.5 t · 3.0 m · duplex · side shift — 2 units".
// When a product has positions, its public stock status is derived from them.
import { num, unit, formatDate } from './util.mjs';

export const POS_STATUSES = ['in_stock', 'arriving', 'reserved'];

export const MASTS = {
  duplex: { uz: '2 seksiyali machta', ru: 'Мачта дуплекс', en: '2-stage mast' },
  duplex_ffl: { uz: '2 seksiyali, to‘liq erkin ko‘tarish', ru: 'Дуплекс со свободным ходом', en: '2-stage, full free lift' },
  triplex: { uz: '3 seksiyali machta', ru: 'Мачта триплекс', en: '3-stage mast' },
};

export const OPTIONS = {
  sideshift: { uz: 'Yon siljitish (side shift)', ru: 'Боковое смещение каретки', en: 'Side shift' },
  positioner: { uz: 'Vilka pozitsioneri', ru: 'Позиционер вил', en: 'Fork positioner' },
  longforks: { uz: 'Uzaytirilgan vilkalar', ru: 'Удлинённые вилы', en: 'Extended forks' },
  solid: { uz: 'Quyma shinalar', ru: 'Цельнолитые шины', en: 'Solid tyres' },
  nonmarking: { uz: 'Iz qoldirmaydigan shinalar', ru: 'Немаркие шины', en: 'Non-marking tyres' },
  lithium: { uz: 'Litiy batareya', ru: 'Литиевая АКБ', en: 'Lithium battery' },
  cabin: { uz: 'Kabina', ru: 'Кабина', en: 'Cabin' },
  bluelight: { uz: 'Ko‘k xavfsizlik chirog‘i', ru: 'Синий фонарь безопасности', en: 'Blue safety light' },
};

const isNum = (v) => v !== null && v !== '' && Number.isFinite(Number(v));

/** "1,5 t" / "800 kg" */
export function formatKg(kg, lang) {
  if (!isNum(kg)) return '';
  const n = Number(kg);
  return n < 1000 ? `${num(n, lang, 0)} ${unit('kg', lang)}` : `${num(n / 1000, lang, 2)} ${unit('t', lang)}`;
}
/** "3 m" / "4,5 m" */
export function formatMm(mm, lang) {
  if (!isNum(mm)) return '';
  return `${num(Number(mm) / 1000, lang, 2)} ${unit('m', lang)}`;
}

/** Short tags for one position, in display order. */
export function positionTags(pos, lang) {
  return [
    pos.variant || '',
    pos.mast && MASTS[pos.mast] ? MASTS[pos.mast][lang] : '',
    ...(pos.options || []).filter((k) => OPTIONS[k]).map((k) => OPTIONS[k][lang]),
    isNum(pos.year) ? { uz: `${pos.year}-yil`, ru: `${pos.year} г.`, en: `${pos.year}` }[lang] : '',
  ].filter(Boolean);
}

/** One-line description used for the quote form and WhatsApp. */
export function positionLabel(product, pos, lang) {
  const parts = [pos.variant, formatKg(pos.capacity, lang), formatMm(pos.liftHeight, lang), pos.mast && MASTS[pos.mast]?.[lang]].filter(Boolean);
  return `${product.name} — ${parts.join(' · ')}`;
}

export function etaText(pos, lang) {
  return pos.status === 'arriving' && pos.eta ? formatDate(pos.eta, lang) : '';
}

/**
 * Normalise positions and attach them to products (in place):
 *   p.positions  — visible positions with qty > 0 that are in stock or arriving, sorted
 *   p.stock/qty  — derived from positions when the product has any position at all
 * Returns a list of warnings.
 */
export function applyPositions(products, positions) {
  const warnings = [];
  const byId = new Map(products.map((p) => [p.id, p]));
  for (const p of products) { p.positions = []; p.hasPositions = false; }
  for (const raw of positions) {
    const p = byId.get(raw.productId);
    if (!p) { warnings.push(`stock ${raw.id}: product ${raw.productId} not found, skipped`); continue; }
    const pos = {
      ...raw,
      qty: Math.max(0, parseInt(raw.qty, 10) || 0),
      status: POS_STATUSES.includes(raw.status) ? raw.status : 'in_stock',
      options: Array.isArray(raw.options) ? raw.options : [],
      note: raw.note || {},
    };
    p.hasPositions = true;
    if (pos.updatedAt && (!p.updatedAt || pos.updatedAt > p.updatedAt)) p.updatedAt = pos.updatedAt;
    if (pos.visible === false || pos.qty === 0 || pos.status === 'reserved') continue;
    p.positions.push(pos);
  }
  for (const p of products) {
    p.positions.sort((a, b) => (a.status === b.status ? 0 : a.status === 'in_stock' ? -1 : 1)
      || (Number(a.capacity) || 0) - (Number(b.capacity) || 0)
      || (Number(a.liftHeight) || 0) - (Number(b.liftHeight) || 0));
    if (!p.hasPositions) continue;
    const inStock = p.positions.filter((x) => x.status === 'in_stock');
    if (inStock.length) {
      p.stock = 'in_stock';
      p.qty = inStock.reduce((s, x) => s + x.qty, 0);
    } else {
      p.qty = null;
      if (p.positions.length) p.stock = 'arriving';
      else if (p.stock === 'in_stock' || p.stock === 'arriving') p.stock = 'on_order';
    }
  }
  return warnings;
}

/** Units on the shelf: positions' quantities, or 1 per product marked "in stock" by hand. */
export function unitsInStock(products) {
  return products.filter((p) => p.stock === 'in_stock').reduce((s, p) => s + (p.qty > 0 ? p.qty : 1), 0);
}
