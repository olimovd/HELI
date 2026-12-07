import { LANGS, LOCALES, t } from './i18n.mjs';
import { esc, url, loc, imageSize, capacityRange, formatCapacity, liftRange, formatLift, formatPrice } from './util.mjs';
import { icon } from './icons.mjs';
import { unitsInStock } from './stock.mjs';

export const STOCKS = ['in_stock', 'arriving', 'on_order', 'out_of_stock'];
export const SCHEMA_AVAIL = {
  in_stock: 'https://schema.org/InStock',
  arriving: 'https://schema.org/PreOrder',
  on_order: 'https://schema.org/BackOrder',
  out_of_stock: 'https://schema.org/OutOfStock',
};

const tel = (phone) => 'tel:' + String(phone || '').replace(/[^\d+]/g, '');
const abs = (ctx, p) => (/^https?:/.test(p) ? p : ctx.site.siteUrl + (p.startsWith('/') ? p : '/' + p));

/** <img> with intrinsic size so the layout does not jump. */
export function img(ctx, src, alt, { cls = '', lazy = true, sizes = '', priority = false } = {}) {
  if (!src) return `<img class="${cls}" src="/assets/img/placeholder.svg" alt="${esc(alt)}" width="800" height="600"${lazy ? ' loading="lazy"' : ''}>`;
  const dim = imageSize(ctx.root + '/' + src);
  const wh = dim ? ` width="${dim.w}" height="${dim.h}"` : '';
  return `<img class="${cls}" src="/${esc(src)}" alt="${esc(alt)}"${wh}${lazy ? ' loading="lazy" decoding="async"' : ''}${priority ? ' fetchpriority="high"' : ''}${sizes ? ` sizes="${sizes}"` : ''}>`;
}

export function stockBadge(lang, p, cls = '') {
  const qty = p.stock === 'in_stock' && Number(p.qty) > 0 ? ` · ${t(lang, 'qty_units', { n: p.qty })}` : '';
  return `<span class="badge badge--${p.stock} ${cls}"><i></i>${esc(t(lang, 'stock_' + p.stock))}${esc(qty)}</span>`;
}

export function productUrl(lang, p) {
  return url(lang, `/products/${p.slug}/`);
}
export function categoryUrl(lang, c) {
  return url(lang, `/catalog/${c.slug}/`);
}

export function productCard(ctx, p, { headingTag = 'h3' } = {}) {
  const { lang } = ctx;
  const cat = ctx.catById.get(p.categoryId);
  const cap = capacityRange(p);
  const lift = liftRange(p);
  const price = formatPrice(p, lang);
  const specs = [
    cap && `<li>${icon('weight')}${esc(formatCapacity(cap, lang))}</li>`,
    lift && `<li>${icon('lift')}${esc(formatLift(lift, lang))}</li>`,
    `<li>${icon(p.drive === 'diesel' || p.drive === 'lpg' ? 'fuel' : 'bolt')}${esc(t(lang, 'drive_' + p.drive))}</li>`,
  ].filter(Boolean).join('');
  const href = productUrl(lang, p);
  return `<article class="pcard" data-cat="${p.categoryId}" data-drive="${esc(p.drive)}" data-stock="${esc(p.stock)}" data-capmin="${cap ? cap.min : ''}" data-capmax="${cap ? cap.max : ''}" data-name="${esc(p.name.toLowerCase())}">
  <a class="pcard__media" href="${href}" tabindex="-1" aria-hidden="true">
    ${img(ctx, p.images[0], p.name, { cls: 'pcard__img' })}
  </a>
  <div class="pcard__body">
    <div class="pcard__top">${stockBadge(lang, p)}<span class="pcard__cat">${esc(loc(cat?.name, lang))}</span></div>
    <${headingTag} class="pcard__title"><a href="${href}">${esc(p.name)}</a></${headingTag}>
    <ul class="pcard__specs">${specs}</ul>
    <div class="pcard__foot">
      <span class="pcard__price${price ? '' : ' pcard__price--muted'}">${esc(price || t(lang, 'price_on_request'))}</span>
      <button class="btn btn--dark btn--sm" type="button" data-quote="${esc(p.name)}">${esc(t(lang, 'cta_quote'))}</button>
    </div>
  </div>
</article>`;
}

export function categoryCard(ctx, c) {
  const { lang } = ctx;
  const n = ctx.countByCat.get(c.id) || 0;
  return `<a class="ccard" href="${categoryUrl(lang, c)}">
  ${img(ctx, c.image, loc(c.name, lang), { cls: 'ccard__img' })}
  <span class="ccard__body">
    <span class="ccard__title">${esc(loc(c.name, lang))}</span>
    <span class="ccard__meta">${esc(t(lang, 'models_count', { n }))}</span>
  </span>
  <span class="ccard__go">${icon('arrow')}</span>
</a>`;
}

export function breadcrumbs(ctx, items) {
  const { lang } = ctx;
  const all = [{ name: t(lang, 'home'), href: url(lang, '/') }, ...items];
  const html = `<nav class="crumbs" aria-label="Breadcrumb"><ol>${all
    .map((it, i) => (i === all.length - 1 ? `<li aria-current="page">${esc(it.name)}</li>` : `<li><a href="${it.href}">${esc(it.name)}</a></li>`))
    .join('')}</ol></nav>`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(ctx, it.href) })),
  };
  return { html, ld };
}

export function quoteForm(ctx, { id = 'qf', product = '', inline = false } = {}) {
  const { lang } = ctx;
  return `<form class="qform${inline ? ' qform--inline' : ''}" novalidate data-lang="${lang}">
  <div class="qform__fields">
    <label class="field field--full${product || !inline ? '' : ' field--hidden'}" data-product-field>
      <span>${esc(t(lang, 'q_product'))}</span>
      <input name="product" value="${esc(product)}" placeholder="${esc(t(lang, 'q_general'))}" autocomplete="off">
    </label>
    <label class="field"><span>${esc(t(lang, 'q_name'))} *</span><input name="name" required autocomplete="name"></label>
    <label class="field"><span>${esc(t(lang, 'q_phone'))} *</span><input name="phone" type="tel" inputmode="tel" required autocomplete="tel" value="+998 "></label>
    <label class="field"><span>${esc(t(lang, 'q_city'))}</span><input name="city" autocomplete="address-level2"></label>
    <label class="field"><span>${esc(t(lang, 'q_company'))}</span><input name="company" autocomplete="organization"></label>
    <label class="field field--full"><span>${esc(t(lang, 'q_email'))}</span><input name="email" type="email" autocomplete="email"></label>
    <label class="field field--full"><span>${esc(t(lang, 'q_message'))}</span><textarea name="message" rows="3"></textarea></label>
    <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
    <label class="check field--full"><input type="checkbox" name="consent" required><span>${esc(t(lang, 'q_consent'))}</span></label>
  </div>
  <p class="qform__error" role="alert" hidden></p>
  <button class="btn btn--red btn--lg btn--block" type="submit">${icon('send')}<span>${esc(t(lang, 'q_submit'))}</span></button>
  <div class="qform__done" hidden>
    <div class="qform__done-ic">${icon('check')}</div>
    <h3>${esc(t(lang, 'q_ok_title'))}</h3>
    <p>${esc(t(lang, 'q_ok_text'))} <a href="${tel(ctx.site.phone)}">${esc(ctx.site.phone)}</a></p>
  </div>
</form>`;
}

function contactButtons(ctx, product = '') {
  const { lang, site } = ctx;
  const wa = site.whatsapp
    ? `https://wa.me/${site.whatsapp}${product ? '?text=' + encodeURIComponent(t(lang, 'wa_text', { name: product })) : ''}`
    : '';
  return [
    `<a class="cbtn cbtn--phone" href="${tel(site.phone)}">${icon('phone')}<span>${esc(site.phone)}</span></a>`,
    site.telegram && `<a class="cbtn cbtn--tg" href="${esc(site.telegram)}" target="_blank" rel="noopener">${icon('telegram')}<span>Telegram</span></a>`,
    wa && `<a class="cbtn cbtn--wa" href="${esc(wa)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>WhatsApp</span></a>`,
  ].filter(Boolean).join('');
}
export { contactButtons, tel };

function header(ctx, path) {
  const { lang, site } = ctx;
  const nInStock = unitsInStock(ctx.products);
  const nav = [
    ['/catalog/', 'nav_catalog'],
    ['/in-stock/', 'nav_instock', nInStock],
    ['/service/', 'nav_service'],
    ['/automation/', 'nav_automation'],
    ['/about/', 'nav_about'],
    ['/contact/', 'nav_contact'],
  ];
  const isActive = (p) => (path === p || (p !== '/' && path.startsWith(p)) || (p === '/catalog/' && path.startsWith('/products/')));
  const langPath = path === '/404.html' ? '/' : path;
  const langs = LANGS.map(
    (l) => `<a href="${url(l, langPath)}" hreflang="${l}" lang="${l}" data-setlang="${l}"${l === lang ? ' class="is-active" aria-current="true"' : ''}>${l.toUpperCase()}</a>`,
  ).join('');
  const ann = site.announcement?.enabled && loc(site.announcement, lang)
    ? `<div class="ann"><div class="wrap">${esc(loc(site.announcement, lang))}</div></div>`
    : '';
  return `<a class="skip" href="#main">${esc(t(lang, 'skip'))}</a>
${ann}<header class="hdr" data-hdr>
  <div class="wrap hdr__in">
    <a class="brand" href="${url(lang, '/')}" aria-label="${esc(t(lang, 'site_name'))}">
      <img src="/assets/img/logo-red.png" alt="HELI" width="537" height="92">
      <span class="brand__txt"><b>${esc(t(lang, 'site_name').replace(/^HELI\s*/, ''))}</b><small>${esc(t(lang, 'dealer'))}</small></span>
    </a>
    <nav class="nav" id="site-nav" aria-label="${esc(t(lang, 'menu'))}">
      <ul class="nav__list">${nav
        .map(([p, k, n]) => n === undefined
          ? `<li><a href="${url(lang, p)}"${isActive(p) ? ' aria-current="page"' : ''}>${esc(t(lang, k))}</a></li>`
          : `<li><a class="nav__stock" href="${url(lang, p)}"${isActive(p) ? ' aria-current="page"' : ''}><i class="nav__dot${n ? '' : ' is-off'}"></i>${esc(t(lang, k))}${n ? `<span class="nav__count">${n}</span>` : ''}</a></li>`)
        .join('')}</ul>
      <div class="nav__extra">
        <div class="lang" aria-label="Language">${langs}</div>
        <div class="nav__contacts">${contactButtons(ctx)}</div>
      </div>
    </nav>
    <div class="hdr__actions">
      <div class="lang lang--hdr" aria-label="Language">${langs}</div>
      <a class="hdr__phone" href="${tel(site.phone)}">${icon('phone')}<span>${esc(site.phone)}</span></a>
      <button class="btn btn--red btn--sm hdr__cta" type="button" data-quote="">${esc(t(lang, 'cta_quote'))}</button>
      <button class="burger" type="button" aria-controls="site-nav" aria-expanded="false" aria-label="${esc(t(lang, 'menu'))}"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>`;
}

function footer(ctx) {
  const { lang, site } = ctx;
  const year = new Date().getFullYear();
  const cats = ctx.categories.map((c) => `<li><a href="${categoryUrl(lang, c)}">${esc(loc(c.name, lang))}</a></li>`).join('');
  const socials = [
    site.telegram && `<a href="${esc(site.telegram)}" target="_blank" rel="noopener" aria-label="Telegram">${icon('telegram')}</a>`,
    site.instagram && `<a href="${esc(site.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${icon('instagram')}</a>`,
    site.whatsapp && `<a href="https://wa.me/${esc(site.whatsapp)}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('whatsapp')}</a>`,
  ].filter(Boolean).join('');
  return `<footer class="ftr">
  <div class="wrap ftr__grid">
    <div class="ftr__brand">
      <img src="/assets/img/logo-white.png" alt="HELI" width="537" height="92" loading="lazy">
      <p>${esc(t(lang, 'footer_tagline'))}</p>
      <div class="socials">${socials}</div>
    </div>
    <div>
      <h2 class="ftr__h">${esc(t(lang, 'footer_catalog'))}</h2>
      <ul class="ftr__list">${cats}</ul>
    </div>
    <div>
      <h2 class="ftr__h">${esc(t(lang, 'footer_company'))}</h2>
      <ul class="ftr__list">
        <li><a href="${url(lang, '/catalog/')}">${esc(t(lang, 'all_models'))}</a></li>
        <li><a href="${url(lang, '/in-stock/')}">${esc(t(lang, 'nav_instock'))}</a></li>
        <li><a href="${url(lang, '/service/')}">${esc(t(lang, 'nav_service'))}</a></li>
        <li><a href="${url(lang, '/service/')}#spare-parts">${esc(t(lang, 'spare_title'))}</a></li>
        <li><a href="${url(lang, '/automation/')}">${esc(t(lang, 'nav_automation'))}</a></li>
        <li><a href="${url(lang, '/about/')}">${esc(t(lang, 'nav_about'))}</a></li>
        <li><a href="${url(lang, '/contact/')}">${esc(t(lang, 'nav_contact'))}</a></li>
      </ul>
    </div>
    <div>
      <h2 class="ftr__h">${esc(t(lang, 'footer_contacts'))}</h2>
      <ul class="ftr__list ftr__contacts">
        <li><a href="${tel(site.phone)}">${icon('phone')}${esc(site.phone)}</a></li>
        ${site.phone2 ? `<li><a href="${tel(site.phone2)}">${icon('phone')}${esc(site.phone2)}</a></li>` : ''}
        <li><a href="mailto:${esc(site.email)}">${icon('mail')}${esc(site.email)}</a></li>
        <li><span>${icon('pin')}${esc(loc(site.address, lang))}</span></li>
        ${loc(site.hours, lang) ? `<li><span>${icon('clock')}${esc(loc(site.hours, lang))}</span></li>` : ''}
      </ul>
    </div>
  </div>
  <div class="wrap ftr__bottom">
    <span>© ${year} ${esc(t(lang, 'site_name'))}. ${esc(t(lang, 'footer_rights'))}</span>
    <span class="ftr__langs">${LANGS.map((l) => `<a href="${url(l, ctx.path === '/404.html' ? '/' : ctx.path)}" hreflang="${l}" data-setlang="${l}">${esc(t(l, 'lang_name'))}</a>`).join('')}</span>
  </div>
</footer>
<dialog class="modal" id="quote-modal" aria-labelledby="quote-title">
  <div class="modal__box">
    <button class="modal__close" type="button" data-close aria-label="${esc(t(lang, 'close'))}">${icon('x')}</button>
    <h2 id="quote-title" class="modal__title">${esc(t(lang, 'q_title'))}</h2>
    <p class="modal__sub">${esc(t(lang, 'q_sub'))}</p>
    ${quoteForm(ctx)}
    <div class="modal__fast"><span>${esc(t(lang, 'q_fast'))}</span><div class="cbtns" data-fast>${contactButtons(ctx)}</div></div>
  </div>
</dialog>
<div class="fab" aria-hidden="false">
  <a class="fab__btn fab__btn--tg" href="${esc(site.telegram || '#')}" target="_blank" rel="noopener" aria-label="Telegram">${icon('telegram')}</a>
  <a class="fab__btn fab__btn--phone" href="${tel(site.phone)}" aria-label="${esc(t(lang, 'cta_call'))}">${icon('phone')}</a>
</div>`;
}

export function organizationLd(ctx) {
  const { site, lang } = ctx;
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': site.siteUrl + '/#org',
    name: t(lang, 'site_name'),
    alternateName: ['HELI Uzbekistan', 'HELI Oʻzbekiston', 'HELI Узбекистан'],
    url: site.siteUrl + url(lang, '/'),
    logo: site.siteUrl + '/assets/img/logo-red.png',
    image: site.siteUrl + '/assets/img/og-default.jpg',
    description: t(lang, 'home_desc'),
    telephone: site.phone.replace(/\s/g, ''),
    email: site.email,
    address: { '@type': 'PostalAddress', addressLocality: lang === 'ru' ? 'Ташкент' : 'Tashkent', addressCountry: 'UZ', streetAddress: loc(site.address, lang) },
    ...(site.geo ? { geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng } } : {}),
    areaServed: { '@type': 'Country', name: 'Uzbekistan' },
    brand: { '@type': 'Brand', name: 'HELI' },
    sameAs: [site.instagram, site.telegram].filter(Boolean),
  };
}

export function layout(ctx, { title, desc, body, image, jsonld = [], noindex = false, bodyClass = '' }) {
  const { lang, site, path } = ctx;
  const canonical = site.siteUrl + url(lang, path);
  const ogImage = abs(ctx, image || '/assets/img/og-default.jpg');
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${site.siteUrl + url(l, path)}">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${site.siteUrl + url('uz', path)}">`;
  const ld = jsonld.filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">\n${alternates}`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(t(lang, 'site_name'))}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:locale" content="${LOCALES[lang]}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e50012">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Unbounded:wght@500;600;700&display=swap">
<link rel="stylesheet" href="/css/site.css?v=${ctx.v.css}">
<script defer src="/js/site.js?v=${ctx.v.js}"></script>
${ld}
</head>
<body class="${bodyClass}" data-emailjs='${esc(JSON.stringify(site.emailjs || {}))}'>
${header(ctx, path)}
<main id="main">
${body}
</main>
${footer(ctx)}
</body>
</html>
`;
}
