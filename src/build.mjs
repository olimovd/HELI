#!/usr/bin/env node
// Static site generator for heliuzbekistan.uz — no dependencies.
// Reads /data/*.json and writes the complete site into /_site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS } from './lib/i18n.mjs';
import { applyPositions } from './lib/stock.mjs';
import { url, hash, writeFile, copyDir, esc } from './lib/util.mjs';
import {
  homePage, inStockPage, catalogPage, categoryPage, productPage, servicePage, automationPage, aboutPage, contactPage, notFoundPage,
} from './lib/pages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

const t0 = Date.now();
const site = readJson('data/site.json');
const allCategories = readJson('data/categories.json');
const allProducts = readJson('data/products.json');
const positions = fs.existsSync(path.join(ROOT, 'data/stock.json')) ? readJson('data/stock.json') : [];

// ---------- validate & select what is public ----------
const problems = [];
const slugSeen = new Set();
for (const p of allProducts) {
  if (!p.slug || !/^[a-z0-9-]+$/.test(p.slug)) problems.push(`product ${p.id}: bad slug "${p.slug}"`);
  if (slugSeen.has(p.slug)) problems.push(`product ${p.id}: duplicate slug "${p.slug}"`);
  slugSeen.add(p.slug);
  p.images = (p.images || []).filter((src) => {
    const ok = fs.existsSync(path.join(ROOT, src));
    if (!ok) console.warn(`  ! product ${p.slug}: image not found, skipped: ${src}`);
    return ok;
  });
  p.specs = p.specs || [];
  p.variants = p.variants || [];
  p.drive = p.drive || 'electric';
  p.stock = ['in_stock', 'arriving', 'on_order', 'out_of_stock'].includes(p.stock) ? p.stock : 'on_order';
}
for (const x of positions) {
  if (x.image && !fs.existsSync(path.join(ROOT, x.image))) { console.warn(`  ! stock ${x.id}: image not found, skipped: ${x.image}`); x.image = null; }
}
for (const w of applyPositions(allProducts, positions)) console.warn('  ! ' + w);
if (problems.length) {
  console.error('Data errors:\n  ' + problems.join('\n  '));
  process.exit(1);
}

// A category is public when it is switched on AND has at least one visible product,
// so empty categories never show up as blank pages.
const catIds = new Set(allCategories.filter((c) => c.visible !== false).map((c) => c.id));
const products = allProducts.filter((p) => p.visible !== false && catIds.has(p.categoryId));
const countByCat = new Map();
for (const p of products) countByCat.set(p.categoryId, (countByCat.get(p.categoryId) || 0) + 1);
const categories = allCategories.filter((c) => catIds.has(c.id) && countByCat.get(c.id) > 0);
const catById = new Map(categories.map((c) => [c.id, c]));

// ---------- prepare output ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), (f) => !f.endsWith('.mp4'));
copyDir(path.join(ROOT, 'src/static'), OUT);
for (const f of ['CNAME', 'favicon.ico', ...fs.readdirSync(ROOT).filter((f) => /^google[0-9a-f]+\.html$/.test(f))]) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}
const v = {
  css: hash(fs.readFileSync(path.join(OUT, 'css/site.css'))),
  js: hash(fs.readFileSync(path.join(OUT, 'js/site.js'))),
};

const pages = []; // { path, lastmod }
const emit = (lang, p, html) => writeFile(path.join(OUT, url(lang, p), 'index.html'), html);
const lastmodAll = allProducts.map((p) => p.updatedAt).filter(Boolean).sort().pop();

for (const lang of LANGS) {
  const base = { lang, site, categories, products, catById, countByCat, v, root: ROOT };
  const ctx = (p) => ({ ...base, path: p });

  emit(lang, '/', homePage(ctx('/')));
  emit(lang, '/catalog/', catalogPage(ctx('/catalog/')));
  emit(lang, '/in-stock/', inStockPage(ctx('/in-stock/')));
  for (const c of categories) emit(lang, `/catalog/${c.slug}/`, categoryPage(ctx(`/catalog/${c.slug}/`), c));
  for (const p of products) emit(lang, `/products/${p.slug}/`, productPage(ctx(`/products/${p.slug}/`), p));
  emit(lang, '/service/', servicePage(ctx('/service/')));
  emit(lang, '/automation/', automationPage(ctx('/automation/')));
  emit(lang, '/about/', aboutPage(ctx('/about/')));
  emit(lang, '/contact/', contactPage(ctx('/contact/')));
  if (lang === 'uz') writeFile(path.join(OUT, '404.html'), notFoundPage(ctx('/404.html')));
}

pages.push({ path: '/', lastmod: lastmodAll, priority: '1.0' });
pages.push({ path: '/catalog/', lastmod: lastmodAll, priority: '0.9' });
pages.push({ path: '/in-stock/', lastmod: products.filter((p) => p.stock === 'in_stock').map((p) => p.updatedAt).filter(Boolean).sort().pop() || lastmodAll, priority: '0.9' });
for (const c of categories) {
  const lm = products.filter((p) => p.categoryId === c.id).map((p) => p.updatedAt).filter(Boolean).sort().pop();
  pages.push({ path: `/catalog/${c.slug}/`, lastmod: lm, priority: '0.8' });
}
for (const p of products) pages.push({ path: `/products/${p.slug}/`, lastmod: p.updatedAt, priority: '0.7' });
for (const p of ['/service/', '/automation/', '/about/', '/contact/']) pages.push({ path: p, priority: '0.5' });

// ---------- sitemap.xml & robots.txt ----------
const sm = ['<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
for (const pg of pages) {
  for (const lang of LANGS) {
    sm.push('  <url>');
    sm.push(`    <loc>${site.siteUrl}${url(lang, pg.path)}</loc>`);
    for (const l of LANGS) sm.push(`    <xhtml:link rel="alternate" hreflang="${l}" href="${site.siteUrl}${url(l, pg.path)}"/>`);
    sm.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${site.siteUrl}${url('uz', pg.path)}"/>`);
    if (pg.lastmod) sm.push(`    <lastmod>${pg.lastmod}</lastmod>`);
    sm.push(`    <priority>${pg.priority}</priority>`);
    sm.push('  </url>');
  }
}
sm.push('</urlset>');
writeFile(path.join(OUT, 'sitemap.xml'), sm.join('\n') + '\n');
writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${site.siteUrl}/sitemap.xml\n`);

// ---------- old URLs from the previous site -> new pages ----------
const productMap = Object.fromEntries(products.map((p) => [p.id, p.slug]));
const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c.slug]));
function redirectStub(file, target, script = '') {
  const js = script || `location.replace(p+${JSON.stringify(target)}+location.hash)`;
  writeFile(path.join(OUT, file), `<!doctype html><html><head><meta charset="utf-8"><title>HELI Uzbekistan</title><meta name="robots" content="noindex">
<link rel="canonical" href="${site.siteUrl}${target}"><meta http-equiv="refresh" content="1;url=${target}">
<script>var l=null;try{l=localStorage.getItem('heli-lang')}catch(e){}var p=(l==='ru'||l==='en')?'/'+l:'';${js}</script>
</head><body><a href="${target}">${esc(site.siteUrl + target)}</a></body></html>\n`);
}
for (const [file, target] of Object.entries({
  'catalogs.html': '/catalog/',
  'about.html': '/about/',
  'contact.html': '/contact/',
  'automation.html': '/automation/',
  'service.html': '/service/',
  'service-maintenance.html': '/service/#maintenance',
  'service-spare-parts.html': '/service/#spare-parts',
  'service-warranty.html': '/service/#warranty',
})) redirectStub(file, target);
redirectStub('product.html', '/catalog/',
  `var m=${JSON.stringify(productMap)};var s=m[new URLSearchParams(location.search).get('id')];location.replace(p+(s?'/products/'+s+'/':'/catalog/'))`);
redirectStub('catalog-item.html', '/catalog/',
  `var m=${JSON.stringify(categoryMap)};var s=m[new URLSearchParams(location.search).get('type')];location.replace(p+(s?'/catalog/'+s+'/':'/catalog/'))`);

const count = pages.length * LANGS.length;
console.log(`Built ${count} pages (${products.length}/${allProducts.length} products visible, ${categories.length} categories) in ${Date.now() - t0} ms → _site/`);
