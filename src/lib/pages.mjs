import { t, T, SPEC_LABELS } from './i18n.mjs';
import { esc, url, loc, unit, capacityRange, formatCapacity, liftRange, formatLift, formatPrice, formatDate, richText, truncate } from './util.mjs';
import { icon } from './icons.mjs';
import { formatKg, formatMm, positionTags, positionLabel, etaText, unitsInStock } from './stock.mjs';
import {
  layout, img, productCard, categoryCard, breadcrumbs, quoteForm, stockBadge, organizationLd,
  productUrl, categoryUrl, contactButtons, tel, SCHEMA_AVAIL, STOCKS,
} from './components.mjs';

const sortForDisplay = (list) =>
  [...list].sort((a, b) => STOCKS.indexOf(a.stock) - STOCKS.indexOf(b.stock) || (capacityRange(a)?.max ?? 0) - (capacityRange(b)?.max ?? 0));

/** Products grouped the way the catalog shows them: category order first, then the catalog sort. */
const groupByCategory = (ctx, list) =>
  ctx.categories
    .map((c) => ({ c, items: sortForDisplay(list.filter((p) => p.categoryId === c.id)) }))
    .filter((g) => g.items.length);
const catalogOrder = (ctx, list) => groupByCategory(ctx, list).flatMap((g) => g.items);

// ---------------------------------------------------------------- HOME
export function homePage(ctx) {
  const { lang, products, categories, site } = ctx;
  const stockList = catalogOrder(ctx, products.filter((p) => p.stock === 'in_stock'));
  const inStock = stockList.length;
  const units = unitsInStock(products);
  const strip = stockList.slice(0, 4);
  const stripIds = new Set(strip.map((p) => p.id));
  const rest = products.filter((p) => !stripIds.has(p.id));
  let featured = rest.filter((p) => p.featured);
  if (featured.length < 4) featured = [...featured, ...sortForDisplay(rest.filter((p) => !p.featured))].slice(0, 8);
  featured = sortForDisplay(featured).slice(0, 8);

  const body = `
<section class="hero">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <p class="kicker kicker--line">${esc(t(lang, 'hero_kicker'))}</p>
      <h1 class="hero__title">${esc(t(lang, 'hero_title'))}</h1>
      <p class="hero__text">${esc(t(lang, 'hero_text'))}</p>
      <div class="hero__cta">
        <a class="btn btn--red btn--lg" href="${url(lang, '/catalog/')}">${esc(t(lang, 'hero_catalog'))}${icon('arrow')}</a>
        <button class="btn btn--outline btn--lg" type="button" data-quote="">${esc(t(lang, 'cta_quote'))}</button>
      </div>
      ${inStock ? `<a class="hero__live" href="${url(lang, '/in-stock/')}"><span class="pulse"></span>${esc(t(lang, 'units_in_stock', { n: units }))}${icon('arrow')}</a>` : ''}
    </div>
    <div class="hero__media">
      ${img(ctx, 'assets/img/hero.webp', 'HELI forklift', { cls: 'hero__img', lazy: false, priority: true })}
      <div class="hero__badge">${icon('shield')}<div><b>${esc(t(lang, 'hero_badge_title'))}</b><span>${esc(t(lang, 'hero_badge_text'))}</span></div></div>
    </div>
  </div>
  <div class="wrap">
    <dl class="stats">
      <div><dt>${products.length}+</dt><dd>${esc(t(lang, 'stat_models'))}</dd></div>
      <div><dt>${categories.length}</dt><dd>${esc(t(lang, 'stat_categories'))}</dd></div>
      <div><dt>60+</dt><dd>${esc(t(lang, 'stat_years'))}</dd></div>
      <div><dt>24/7</dt><dd>${esc(t(lang, 'stat_support'))}</dd></div>
    </dl>
  </div>
</section>
${inStock ? `
<section class="sec sec--stock">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="kicker kicker--stock"><span class="pulse"></span>${esc(t(lang, 'home_instock_kicker'))}</p><h2 class="sec__title">${esc(t(lang, 'home_instock_title'))}</h2></div>
      <a class="link-arrow" href="${url(lang, '/in-stock/')}">${esc(t(lang, 'see_all_n', { n: units }))}${icon('arrow')}</a>
    </div>
    <div class="pgrid">${strip.map((p) => productCard(ctx, p)).join('')}</div>
  </div>
</section>` : ''}
<section class="sec">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="kicker">${esc(t(lang, 'cats_kicker'))}</p><h2 class="sec__title">${esc(t(lang, 'cats_title'))}</h2></div>
      <a class="link-arrow" href="${url(lang, '/catalog/')}">${esc(t(lang, 'all_models'))}${icon('arrow')}</a>
    </div>
    <div class="cgrid">${categories.map((c) => categoryCard(ctx, c)).join('')}</div>
  </div>
</section>

<section class="sec sec--paper">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="kicker">${esc(t(lang, 'featured_kicker'))}</p><h2 class="sec__title">${esc(t(lang, 'featured_title'))}</h2></div>
      <a class="link-arrow" href="${url(lang, '/catalog/')}">${esc(t(lang, 'all_models'))}${icon('arrow')}</a>
    </div>
    <div class="pgrid">${featured.map((p) => productCard(ctx, p)).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <p class="kicker">${esc(t(lang, 'steps_kicker'))}</p>
    <h2 class="sec__title">${esc(t(lang, 'steps_title'))}</h2>
    <ol class="steps">
      ${[1, 2, 3].map((i) => `<li class="step"><span class="step__n">0${i}</span><h3>${esc(t(lang, `step${i}_title`))}</h3><p>${esc(t(lang, `step${i}_text`))}</p></li>`).join('')}
    </ol>
  </div>
</section>

<section class="sec sec--dark">
  <div class="wrap svc">
    <div class="svc__intro">
      <p class="kicker kicker--light">${esc(t(lang, 'svc_kicker'))}</p>
      <h2 class="sec__title">${esc(t(lang, 'svc_title'))}</h2>
      <ul class="ticks ticks--light">
        ${[1, 2, 3, 4].map((i) => `<li>${icon('check')}${esc(t(lang, `why_${i}`))}</li>`).join('')}
      </ul>
      <a class="btn btn--red" href="${url(lang, '/service/')}">${esc(t(lang, 'nav_service'))}${icon('arrow')}</a>
    </div>
    <div class="svc__cards">
      ${[['wrench', 'svc1', '#maintenance'], ['gear', 'svc2', '#spare-parts'], ['shield', 'svc3', '#warranty']]
        .map(([ic, k, a]) => `<a class="scard" href="${url(lang, '/service/')}${a}">${icon(ic, 'i scard__ic')}<h3>${esc(t(lang, k + '_title'))}</h3><p>${esc(t(lang, k + '_text'))}</p><span class="scard__go">${icon('arrow')}</span></a>`)
        .join('')}
    </div>
  </div>
</section>

${ctaBand(ctx)}`;

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: t(lang, 'site_name'),
    url: site.siteUrl + url(lang, '/'),
    inLanguage: lang,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${site.siteUrl}${url(lang, '/catalog/')}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
  return layout(ctx, { title: t(lang, 'home_title'), desc: t(lang, 'home_desc'), body, jsonld: [organizationLd(ctx), website], bodyClass: 'page-home' });
}

function ctaBand(ctx, { title, text, btn, product = '' } = {}) {
  const { lang } = ctx;
  return `<section class="cta">
  <div class="wrap cta__in">
    <div>
      <h2 class="cta__title">${esc(title || t(lang, 'cta_title'))}</h2>
      <p>${esc(text || t(lang, 'cta_text'))}</p>
    </div>
    <div class="cta__actions">
      <button class="btn btn--white btn--lg" type="button" data-quote="${esc(product)}">${esc(btn || t(lang, 'cta_btn'))}${icon('arrow')}</button>
      <div class="cbtns cbtns--light">${contactButtons(ctx)}</div>
    </div>
  </div>
</section>`;
}

// ---------------------------------------------------------------- CATALOG / CATEGORY
function filtersPanel(ctx, activeCat) {
  const { lang, categories } = ctx;
  const drives = [...new Set(ctx.products.map((p) => p.drive))];
  const chip = (name, value, label, checked, type = 'radio') =>
    `<label class="chip"><input type="${type}" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}><span>${esc(label)}</span></label>`;
  return `<aside class="filters" id="filters" aria-label="${esc(t(lang, 'filters'))}">
  <div class="filters__head"><b>${esc(t(lang, 'filters'))}</b><button class="filters__close" type="button" data-filters-close aria-label="${esc(t(lang, 'close'))}">${icon('x')}</button></div>
  ${activeCat ? '' : `<fieldset class="fgroup"><legend>${esc(t(lang, 'filter_category'))}</legend><div class="chips chips--col">
    ${chip('cat', '', t(lang, 'filter_all'), true)}
    ${categories.map((c) => chip('cat', c.id, `${loc(c.name, lang)}`, false)).join('')}
  </div></fieldset>`}
  ${drives.length > 1 ? `<fieldset class="fgroup"><legend>${esc(t(lang, 'filter_drive'))}</legend><div class="chips">
    ${chip('drive', '', t(lang, 'filter_all'), true)}
    ${drives.map((d) => chip('drive', d, t(lang, 'drive_' + d), false)).join('')}
  </div></fieldset>` : ''}
  <fieldset class="fgroup"><legend>${esc(t(lang, 'filter_capacity'))}</legend><div class="chips">
    ${chip('cap', '', t(lang, 'filter_all'), true)}
    ${chip('cap', '0-1500', t(lang, 'cap_1'), false)}
    ${chip('cap', '1500-3000', t(lang, 'cap_2'), false)}
    ${chip('cap', '3000-5000', t(lang, 'cap_3'), false)}
    ${chip('cap', '5000-999999', t(lang, 'cap_4'), false)}
  </div></fieldset>
  <div class="filters__foot">
    <button class="btn btn--ghost btn--sm" type="reset">${esc(t(lang, 'filter_reset'))}</button>
    <button class="btn btn--dark btn--sm filters__apply" type="button" data-filters-close>${esc(t(lang, 'show_results'))}</button>
  </div>
</aside>`;
}

function catalogBody(ctx, list, { activeCat = null } = {}) {
  const { lang } = ctx;
  const sorted = sortForDisplay(list);
  return `<form class="catalog" data-catalog data-lang="${lang}" data-results-tpl='${esc(JSON.stringify([].concat(T[lang].results)))}' onsubmit="return false">
  ${filtersPanel(ctx, activeCat)}
  <div class="catalog__main">
    <div class="toolbar">
      <label class="search">${icon('search')}<input type="search" name="q" placeholder="${esc(t(lang, 'filter_search'))}" aria-label="${esc(t(lang, 'filter_search'))}"></label>
      <button class="btn btn--ghost btn--sm toolbar__filters" type="button" data-filters-open>${icon('filter')}${esc(t(lang, 'filters'))}</button>
      <label class="select"><span class="sr">${esc(t(lang, 'sort_label'))}</span>
        <select name="sort" aria-label="${esc(t(lang, 'sort_label'))}">
          <option value="default">${esc(t(lang, 'sort_default'))}</option>
          <option value="cap-asc">${esc(t(lang, 'sort_cap_asc'))}</option>
          <option value="cap-desc">${esc(t(lang, 'sort_cap_desc'))}</option>
          <option value="name">${esc(t(lang, 'sort_name'))}</option>
        </select>${icon('chevron')}
      </label>
    </div>
    <p class="results" aria-live="polite" data-results>${esc(t(lang, 'results', { n: sorted.length }))}</p>
    <div class="pgrid pgrid--catalog" data-grid>${sorted.map((p) => productCard(ctx, p, { headingTag: 'h2' })).join('')}</div>
    <div class="empty" data-empty hidden>
      ${icon('search', 'i empty__ic')}
      <h2>${esc(t(lang, 'no_results_title'))}</h2>
      <p>${esc(t(lang, 'no_results_text'))}</p>
      <button class="btn btn--red" type="button" data-quote="">${esc(t(lang, 'cta_quote'))}</button>
    </div>
  </div>
</form>`;
}

function itemListLd(ctx, list) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: ctx.site.siteUrl + productUrl(ctx.lang, p), name: p.name })),
  };
}

export function catalogPage(ctx) {
  const { lang, products } = ctx;
  const crumbs = breadcrumbs(ctx, [{ name: t(lang, 'nav_catalog'), href: url(lang, '/catalog/') }]);
  const body = `
<section class="phead">
  <div class="wrap">
    ${crumbs.html}
    <h1 class="phead__title">${esc(t(lang, 'catalog_title'))}</h1>
    <p class="phead__text">${esc(t(lang, 'catalog_intro'))}</p>
    <nav class="catnav" aria-label="${esc(t(lang, 'filter_category'))}">
      ${ctx.categories.map((c) => `<a href="${categoryUrl(lang, c)}">${esc(loc(c.name, lang))}<small>${ctx.countByCat.get(c.id) || 0}</small></a>`).join('')}
    </nav>
  </div>
</section>
<section class="sec sec--tight">
  <div class="wrap">${catalogBody(ctx, products)}</div>
</section>`;
  return layout(ctx, {
    title: t(lang, 'catalog_seo_title'),
    desc: t(lang, 'catalog_seo_desc'),
    body,
    jsonld: [crumbs.ld, itemListLd(ctx, sortForDisplay(products))],
    bodyClass: 'page-catalog',
  });
}

export function categoryPage(ctx, c) {
  const { lang } = ctx;
  const list = ctx.products.filter((p) => p.categoryId === c.id);
  const name = loc(c.name, lang);
  const crumbs = breadcrumbs(ctx, [
    { name: t(lang, 'nav_catalog'), href: url(lang, '/catalog/') },
    { name, href: categoryUrl(lang, c) },
  ]);
  const body = `
<section class="phead phead--cat">
  <div class="wrap phead__grid">
    <div>
      ${crumbs.html}
      <h1 class="phead__title">${esc(name)}</h1>
      <p class="phead__text">${esc(loc(c.desc, lang))}</p>
      <p class="phead__meta">${esc(t(lang, 'models_count', { n: list.length }))}</p>
    </div>
    <div class="phead__media">${img(ctx, c.image, name, { lazy: false, priority: true })}</div>
  </div>
</section>
<section class="sec sec--tight">
  <div class="wrap">
    ${list.length ? catalogBody(ctx, list, { activeCat: c }) : `<div class="empty"><p>${esc(t(lang, 'cat_empty'))}</p><button class="btn btn--red" type="button" data-quote="${esc(name)}">${esc(t(lang, 'cta_quote'))}</button></div>`}
  </div>
</section>
${ctaBand(ctx, { product: name })}`;
  return layout(ctx, {
    title: t(lang, 'cat_seo_title', { name }),
    desc: truncate(t(lang, 'cat_seo_desc', { name, n: t(lang, 'models_count', { n: list.length }), desc: loc(c.desc, lang) }), 300),
    body,
    image: c.image,
    jsonld: [crumbs.ld, list.length ? itemListLd(ctx, sortForDisplay(list)) : null],
    bodyClass: 'page-category',
  });
}

// ---------------------------------------------------------------- IN STOCK
/** One warehouse position: capacity, lift height, equipment, quantity, price, quote button. */
function cfgRow(ctx, p, pos) {
  const { lang } = ctx;
  const tags = positionTags(pos, lang);
  const note = loc(pos.note, lang);
  const price = formatPrice(pos, lang);
  const label = positionLabel(p, pos, lang);
  const eta = etaText(pos, lang);
  const cap = formatKg(pos.capacity, lang);
  const lift = formatMm(pos.liftHeight, lang);
  return `<li class="cfg${pos.status === 'arriving' ? ' cfg--arriving' : ''}">
    ${pos.image ? `<a class="cfg__photo" href="/${esc(pos.image)}" target="_blank" rel="noopener" title="${esc(t(lang, 'cfg_photo'))}">${img(ctx, pos.image, label, { cls: 'cfg__img' })}</a>` : ''}
    <div class="cfg__spec">
      ${cap ? `<span title="${esc(t(lang, 'key_capacity'))}">${icon('weight')}<b>${esc(cap)}</b></span>` : ''}
      ${lift ? `<span title="${esc(t(lang, 'key_lift'))}">${icon('lift')}<b>${esc(lift)}</b></span>` : ''}
    </div>
    <div class="cfg__info">
      ${tags.length ? `<ul class="cfg__tags">${tags.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${note ? `<p class="cfg__note">${esc(note)}</p>` : ''}
    </div>
    <div class="cfg__side">
      ${pos.status === 'arriving' ? `<span class="badge badge--arriving"><i></i>${esc(eta ? t(lang, 'cfg_eta', { date: eta }) : t(lang, 'stock_arriving'))}</span>` : ''}
      <span class="cfg__qty">${esc(t(lang, 'qty_units', { n: pos.qty }))}</span>
      <span class="cfg__price${price ? '' : ' cfg__price--muted'}">${esc(price || t(lang, 'price_on_request'))}</span>
      <button class="btn btn--dark btn--sm" type="button" data-quote="${esc(label)}">${esc(t(lang, 'cta_quote'))}</button>
    </div>
  </li>`;
}

/** A model with its positions; models marked "in stock" by hand (no positions) get one plain row. */
function stockItem(ctx, p, status) {
  const { lang } = ctx;
  const href = productUrl(lang, p);
  const rows = p.positions.filter((x) => x.status === status);
  const units = rows.reduce((s, x) => s + x.qty, 0) || (status === 'in_stock' && p.qty > 0 ? p.qty : 0);
  const sub = [t(lang, 'drive_' + p.drive), rows.length ? t(lang, 'cfg_count', { n: rows.length }) : '', units ? t(lang, 'qty_units', { n: units }) : ''].filter(Boolean).join(' · ');
  const price = formatPrice(p, lang);
  const plain = `<li class="cfg cfg--plain">
    <div class="cfg__info"><p class="cfg__note">${esc(t(lang, 'cfg_ask'))}</p></div>
    <div class="cfg__side">
      ${status === 'arriving' ? `<span class="badge badge--arriving"><i></i>${esc(t(lang, 'stock_arriving'))}</span>` : ''}
      <span class="cfg__price${price ? '' : ' cfg__price--muted'}">${esc(price || t(lang, 'price_on_request'))}</span>
      <button class="btn btn--dark btn--sm" type="button" data-quote="${esc(p.name)}">${esc(t(lang, 'cta_quote'))}</button>
    </div>
  </li>`;
  return `<article class="sitem">
    <a class="sitem__media" href="${href}" tabindex="-1" aria-hidden="true">${img(ctx, p.images[0], p.name, { cls: 'sitem__img' })}</a>
    <div class="sitem__head">
      <div><h3 class="sitem__title"><a href="${href}">${esc(p.name)}</a></h3><p class="sitem__sub">${esc(sub)}</p></div>
      <a class="link-arrow link-arrow--sm" href="${href}">${esc(t(lang, 'details'))}${icon('arrow')}</a>
    </div>
    <ul class="cfgs">${rows.length ? rows.map((pos) => cfgRow(ctx, p, pos)).join('') : plain}</ul>
  </article>`;
}

const unitsOf = (p) => (p.qty > 0 ? p.qty : 1);

export function inStockPage(ctx) {
  const { lang } = ctx;
  const groups = groupByCategory(ctx, ctx.products.filter((p) => p.stock === 'in_stock'));
  const list = groups.flatMap((g) => g.items);
  const units = unitsInStock(ctx.products);
  const arriving = catalogOrder(ctx, ctx.products.filter((p) => p.positions.some((x) => x.status === 'arriving') || (!p.hasPositions && p.stock === 'arriving')));
  const updated = list.map((p) => p.updatedAt).filter(Boolean).sort().pop();
  const crumbs = breadcrumbs(ctx, [{ name: t(lang, 'nav_instock'), href: url(lang, '/in-stock/') }]);
  const groupUnits = (g) => g.items.reduce((s, p) => s + unitsOf(p), 0);

  const groupHtml = (g) => {
    const name = loc(g.c.name, lang);
    return `<section class="sgroup" id="${esc(g.c.slug)}" aria-labelledby="g-${esc(g.c.slug)}">
      <div class="sgroup__head">
        <h2 class="sgroup__title" id="g-${esc(g.c.slug)}">${esc(name)}<small>${esc(t(lang, 'qty_units', { n: groupUnits(g) }))}</small></h2>
        <a class="link-arrow link-arrow--sm" href="${categoryUrl(lang, g.c)}">${esc(t(lang, 'instock_cat_link'))}${icon('arrow')}</a>
      </div>
      <div class="slist">${g.items.map((p) => stockItem(ctx, p, 'in_stock')).join('')}</div>
    </section>`;
  };

  const body = `
<section class="phead phead--stock">
  <div class="wrap">
    ${crumbs.html}
    <h1 class="phead__title">${esc(t(lang, 'instock_title'))}</h1>
    <p class="phead__text">${esc(t(lang, 'instock_intro'))}</p>
    <div class="stockmeta">
      ${units ? `<span class="stockmeta__n"><span class="pulse"></span>${esc(t(lang, 'units_in_stock', { n: units }))}</span>` : ''}
      ${updated ? `<span class="stockmeta__date">${icon('clock')}${esc(t(lang, 'instock_updated', { date: formatDate(updated, lang) }))}</span>` : ''}
    </div>
    ${groups.length > 1 ? `<nav class="catnav" aria-label="${esc(t(lang, 'filter_category'))}">
      ${groups.map((g) => `<a href="#${esc(g.c.slug)}">${esc(loc(g.c.name, lang))}<small>${groupUnits(g)}</small></a>`).join('')}
    </nav>` : ''}
  </div>
</section>
<section class="sec sec--tight">
  <div class="wrap">
    ${groups.length ? groups.map(groupHtml).join('') : `<div class="empty">
      ${icon('box', 'i empty__ic')}
      <h2>${esc(t(lang, 'instock_empty_title'))}</h2>
      <p>${esc(t(lang, 'instock_empty_text'))}</p>
      <div class="empty__btns">
        <button class="btn btn--red" type="button" data-quote="">${esc(t(lang, 'cta_quote'))}</button>
        <a class="btn btn--outline" href="${url(lang, '/catalog/')}">${esc(t(lang, 'nav_catalog'))}</a>
      </div>
    </div>`}
  </div>
</section>
${arriving.length ? `<section class="sec sec--paper">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="kicker">${esc(t(lang, 'arriving_kicker'))}</p><h2 class="sec__title">${esc(t(lang, 'arriving_title'))}</h2><p class="lead">${esc(t(lang, 'arriving_text'))}</p></div>
    </div>
    <div class="slist">${arriving.map((p) => stockItem(ctx, p, 'arriving')).join('')}</div>
  </div>
</section>` : ''}
${ctaBand(ctx, { title: t(lang, 'instock_cta_title'), text: t(lang, 'instock_cta_text') })}`;

  return layout(ctx, {
    title: t(lang, 'instock_seo_title'),
    desc: list.length ? t(lang, 'instock_seo_desc', { n: t(lang, 'models_count', { n: list.length }) }) : t(lang, 'instock_intro'),
    body,
    jsonld: [crumbs.ld, list.length ? itemListLd(ctx, list) : null],
    bodyClass: 'page-instock',
  });
}

// ---------------------------------------------------------------- PRODUCT
export function productPage(ctx, p) {
  const { lang, site } = ctx;
  const cat = ctx.catById.get(p.categoryId);
  const catName = loc(cat?.name, lang);
  const short = loc(p.shortDesc, lang);
  const full = loc(p.fullDesc, lang);
  const cap = capacityRange(p);
  const lift = liftRange(p);
  const price = formatPrice(p, lang);
  const crumbs = breadcrumbs(ctx, [
    { name: t(lang, 'nav_catalog'), href: url(lang, '/catalog/') },
    ...(cat ? [{ name: catName, href: categoryUrl(lang, cat) }] : []),
    { name: p.name, href: productUrl(lang, p) },
  ]);
  const images = p.images.length ? p.images : [null];
  const related = sortForDisplay(ctx.products.filter((x) => x.categoryId === p.categoryId && x.id !== p.id)).slice(0, 4);
  const notify = p.stock === 'out_of_stock';
  const stockRows = p.positions.filter((x) => x.status === 'in_stock');
  const waHref = site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(t(lang, 'wa_text', { name: p.name }))}` : '';

  const keyspecs = [
    cap && ['weight', t(lang, 'key_capacity'), formatCapacity(cap, lang)],
    lift && ['lift', t(lang, 'key_lift'), formatLift(lift, lang)],
    [p.drive === 'diesel' || p.drive === 'lpg' ? 'fuel' : 'bolt', t(lang, 'key_drive'), t(lang, 'drive_' + p.drive)],
    p.variants?.length && ['layers', t(lang, 'key_variants'), String(p.variants.length)],
  ].filter(Boolean);

  const specTable = p.specs?.length && p.variants?.length
    ? `<div class="table-wrap"><table class="spec">
        <thead><tr><th scope="col">${esc(t(lang, 'prod_model'))}</th>${p.variants.map((v) => `<th scope="col">${esc(v)}</th>`).join('')}</tr></thead>
        <tbody>${p.specs.map((s) => `<tr><th scope="row">${esc(SPEC_LABELS[s.key]?.[lang] || s.label || s.key)}${s.unit ? `, <span class="spec__u">${esc(unit(s.unit, lang))}</span>` : ''}</th>${p.variants.map((_, i) => `<td>${esc(s.values[i] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`
    : '';

  const body = `
<section class="sec sec--tight prod-top">
  <div class="wrap">
    ${crumbs.html}
    <div class="prod">
      <div class="gallery" data-gallery>
        <button class="gallery__main" type="button" data-zoom aria-label="${esc(t(lang, 'prod_gallery'))}">
          ${img(ctx, images[0], p.name, { cls: 'gallery__img', lazy: false, priority: true })}
          <span class="gallery__zoom">${icon('zoom')}</span>
        </button>
        ${images.length > 1 ? `<div class="gallery__thumbs">${images.map((src, i) => `<button type="button" class="gallery__thumb${i === 0 ? ' is-active' : ''}" data-src="/${esc(src)}" aria-label="${i + 1}">${img(ctx, src, `${p.name} — ${i + 1}`)}</button>`).join('')}</div>` : ''}
      </div>
      <div class="prod__info">
        <p class="kicker">${esc(catName)}</p>
        <h1 class="prod__title">${esc(p.name)}</h1>
        <div class="prod__status">${stockBadge(lang, p, 'badge--lg')}${stockRows.length ? `<a class="link-arrow link-arrow--sm" href="#stock">${esc(t(lang, 'prod_stock_link', { n: stockRows.length }))}${icon('chevron')}</a>` : p.stock === 'in_stock' ? `<a class="link-arrow link-arrow--sm" href="${url(lang, '/in-stock/')}">${esc(t(lang, 'prod_instock_more'))}${icon('arrow')}</a>` : ''}</div>
        ${short ? `<p class="prod__lead">${esc(short)}</p>` : ''}
        <dl class="keyspecs">${keyspecs.map(([ic, k, v]) => `<div>${icon(ic)}<dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="prod__buy">
          <div class="prod__price${price ? '' : ' prod__price--muted'}">${esc(price || t(lang, 'price_on_request'))}</div>
          <div class="prod__btns">
            <button class="btn btn--red btn--lg" type="button" data-quote="${esc(p.name)}">${icon(notify ? 'bell' : 'send')}${esc(t(lang, notify ? 'prod_notify' : 'cta_quote'))}</button>
            ${waHref ? `<a class="btn btn--wa btn--lg" href="${esc(waHref)}" target="_blank" rel="noopener">${icon('whatsapp')}${esc(t(lang, 'prod_whatsapp'))}</a>` : ''}
            ${site.telegram ? `<a class="btn btn--tg btn--lg" href="${esc(site.telegram)}" target="_blank" rel="noopener">${icon('telegram')}${esc(t(lang, 'prod_telegram'))}</a>` : ''}
          </div>
          <a class="prod__call" href="${tel(site.phone)}">${icon('phone')}${esc(site.phone)}</a>
        </div>
        <ul class="benefits">
          <li>${icon('shield')}${esc(t(lang, 'prod_benefit_1'))}</li>
          <li>${icon('wrench')}${esc(t(lang, 'prod_benefit_2'))}</li>
          <li>${icon('truck')}${esc(t(lang, 'prod_benefit_3'))}</li>
        </ul>
      </div>
    </div>
  </div>
</section>

${p.positions.length ? `<section class="sec sec--tight pstock" id="stock">
  <div class="wrap">
    <h2 class="sec__title sec__title--sm">${esc(t(lang, stockRows.length ? 'prod_stock_title' : 'arriving_title'))}</h2>
    <p class="pstock__text">${esc(t(lang, 'prod_stock_text'))}</p>
    <ul class="cfgs cfgs--wide">${p.positions.map((pos) => cfgRow(ctx, p, pos)).join('')}</ul>
  </div>
</section>` : ''}

${full || specTable ? `<section class="sec sec--paper">
  <div class="wrap prod-details${full && specTable ? '' : ' prod-details--single'}">
    ${full ? `<div class="prose"><h2 class="sec__title sec__title--sm">${esc(t(lang, 'prod_desc'))}</h2>${richText(full)}</div>` : ''}
    ${specTable ? `<div class="prod-specs"><h2 class="sec__title sec__title--sm">${esc(t(lang, 'prod_specs'))}</h2>${specTable}</div>` : ''}
  </div>
  ${p.updatedAt ? `<p class="wrap updated">${esc(t(lang, 'prod_updated', { date: formatDate(p.updatedAt, lang) }))}</p>` : ''}
</section>` : ''}

${related.length ? `<section class="sec">
  <div class="wrap">
    <div class="sec__head"><h2 class="sec__title sec__title--sm">${esc(t(lang, 'prod_related'))}</h2>${cat ? `<a class="link-arrow" href="${categoryUrl(lang, cat)}">${esc(catName)}${icon('arrow')}</a>` : ''}</div>
    <div class="pgrid">${related.map((r) => productCard(ctx, r)).join('')}</div>
  </div>
</section>` : ''}

<div class="buybar">
  <div class="buybar__txt"><b>${esc(p.name)}</b><span>${esc(price || t(lang, 'price_on_request'))}</span></div>
  <a class="buybar__ic" href="${tel(site.phone)}" aria-label="${esc(t(lang, 'cta_call'))}">${icon('phone')}</a>
  <button class="btn btn--red" type="button" data-quote="${esc(p.name)}">${esc(t(lang, notify ? 'prod_notify' : 'cta_quote'))}</button>
</div>
<dialog class="lightbox" data-lightbox aria-label="${esc(p.name)}">
  <button class="lightbox__close" type="button" data-close aria-label="${esc(t(lang, 'close'))}">${icon('x')}</button>
  ${images.length > 1 ? `<button class="lightbox__nav lightbox__nav--prev" type="button" data-prev aria-label="‹">${icon('arrowLeft')}</button><button class="lightbox__nav lightbox__nav--next" type="button" data-next aria-label="›">${icon('arrow')}</button>` : ''}
  <img alt="${esc(p.name)}" data-lightbox-img>
</dialog>`;

  const priced = stockRows.filter((x) => x.price != null && x.price !== '' && Number.isFinite(Number(x.price)));
  const cur = priced.length && priced.every((x) => (x.currency || 'USD') === (priced[0].currency || 'USD')) ? (priced[0].currency === 'UZS' ? 'UZS' : 'USD') : null;
  const aggOffer = cur ? {
    '@type': 'AggregateOffer',
    priceCurrency: cur,
    lowPrice: Math.min(...priced.map((x) => Number(x.price))),
    highPrice: Math.max(...priced.map((x) => Number(x.price))),
    offerCount: priced.reduce((s, x) => s + x.qty, 0),
    availability: SCHEMA_AVAIL.in_stock,
  } : null;
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: p.slug,
    mpn: p.name.replace(/^HELI\s+/i, ''),
    model: p.name.replace(/^HELI\s+/i, ''),
    brand: { '@type': 'Brand', name: 'HELI' },
    category: catName,
    description: truncate(short ? `${short} ${full}` : full, 600) || p.name,
    image: p.images.map((s) => `${site.siteUrl}/${s}`),
    url: site.siteUrl + productUrl(lang, p),
    ...(!price && aggOffer ? { offers: aggOffer } : {}),
    ...(price
      ? {
          offers: {
            '@type': 'Offer',
            price: Number(p.price),
            priceCurrency: p.currency === 'UZS' ? 'UZS' : 'USD',
            availability: SCHEMA_AVAIL[p.stock],
            itemCondition: 'https://schema.org/NewCondition',
            url: site.siteUrl + productUrl(lang, p),
            seller: { '@id': site.siteUrl + '/#org' },
          },
        }
      : {}),
  };
  const desc = truncate(t(lang, 'prod_seo_desc', { name: p.name, short: short ? short.replace(/\.?$/, '.') : '' }), 300);
  return layout(ctx, {
    title: t(lang, 'prod_seo_title', { name: p.name, cat: catName }),
    desc,
    body,
    image: p.images[0],
    jsonld: [crumbs.ld, productLd],
    bodyClass: 'page-product',
  });
}

// ---------------------------------------------------------------- SERVICE
export function servicePage(ctx) {
  const { lang } = ctx;
  const crumbs = breadcrumbs(ctx, [{ name: t(lang, 'nav_service'), href: url(lang, '/service/') }]);
  const list = (items) => `<ul class="ticks">${items.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>`;
  const body = `
<section class="phead phead--dark">
  <div class="wrap phead__grid">
    <div>
      ${crumbs.html}
      <h1 class="phead__title">${esc(t(lang, 'service_title'))}</h1>
      <p class="phead__text">${esc(t(lang, 'service_sub'))}</p>
      <nav class="anchors">
        <a href="#maintenance">${icon('wrench')}${esc(t(lang, 'maint_title'))}</a>
        <a href="#spare-parts">${icon('gear')}${esc(t(lang, 'spare_title'))}</a>
        <a href="#warranty">${icon('shield')}${esc(t(lang, 'warranty_title'))}</a>
      </nav>
    </div>
    <div class="phead__media">${img(ctx, 'assets/img/service.webp', t(lang, 'service_title'), { lazy: false, priority: true })}</div>
  </div>
</section>

<section class="sec" id="maintenance">
  <div class="wrap split">
    <div><p class="kicker">01</p><h2 class="sec__title">${esc(t(lang, 'maint_title'))}</h2><p class="lead">${esc(t(lang, 'maint_intro'))}</p>
      <button class="btn btn--red" type="button" data-quote="${esc(t(lang, 'maint_title'))}">${esc(t(lang, 'maint_btn'))}${icon('arrow')}</button></div>
    <div class="panel">${list(t(lang, 'maint_list'))}</div>
  </div>
</section>

<section class="sec sec--paper" id="spare-parts">
  <div class="wrap split">
    <div><p class="kicker">02</p><h2 class="sec__title">${esc(t(lang, 'spare_title'))}</h2><p class="lead">${esc(t(lang, 'spare_intro'))}</p>
      ${list(t(lang, 'spare_why'))}
      <button class="btn btn--red" type="button" data-quote="${esc(t(lang, 'spare_title'))}">${esc(t(lang, 'spare_btn'))}${icon('arrow')}</button></div>
    <div class="panel"><div class="tags">${t(lang, 'spare_list').map((x) => `<span class="tag">${icon('box')}${esc(x)}</span>`).join('')}</div></div>
  </div>
</section>

<section class="sec" id="warranty">
  <div class="wrap split">
    <div><p class="kicker">03</p><h2 class="sec__title">${esc(t(lang, 'warranty_title'))}</h2><p class="lead">${esc(t(lang, 'warranty_intro'))}</p>
      ${list(t(lang, 'warranty_list'))}
      <button class="btn btn--red" type="button" data-quote="${esc(t(lang, 'warranty_title'))}">${esc(t(lang, 'warranty_btn'))}${icon('arrow')}</button></div>
    <div class="panel panel--dark"><h3>${esc(t(lang, 'warranty_cond_title'))}</h3><ol class="nums">${t(lang, 'warranty_cond').map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
  </div>
</section>
${ctaBand(ctx)}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: t(lang, 'service_title'),
    provider: { '@id': ctx.site.siteUrl + '/#org' },
    areaServed: { '@type': 'Country', name: 'Uzbekistan' },
    description: t(lang, 'service_seo_desc'),
  };
  return layout(ctx, { title: t(lang, 'service_seo_title'), desc: t(lang, 'service_seo_desc'), body, image: 'assets/img/service.webp', jsonld: [crumbs.ld, ld], bodyClass: 'page-service' });
}

// ---------------------------------------------------------------- AUTOMATION
export function automationPage(ctx) {
  const { lang } = ctx;
  const crumbs = breadcrumbs(ctx, [{ name: t(lang, 'nav_automation'), href: url(lang, '/automation/') }]);
  const icons = ['cpu', 'layers', 'conveyor', 'chart'];
  const body = `
<section class="phead phead--dark">
  <div class="wrap phead__grid">
    <div>
      ${crumbs.html}
      <h1 class="phead__title">${esc(t(lang, 'auto_title'))}</h1>
      <p class="phead__text">${esc(t(lang, 'auto_sub'))}</p>
      <button class="btn btn--red btn--lg" type="button" data-quote="${esc(t(lang, 'auto_title'))}">${esc(t(lang, 'auto_cta_btn'))}${icon('arrow')}</button>
    </div>
    <div class="phead__media">${img(ctx, 'assets/img/automation.webp', t(lang, 'auto_title'), { lazy: false, priority: true })}</div>
  </div>
</section>
<section class="sec">
  <div class="wrap split">
    <div><h2 class="sec__title">${esc(t(lang, 'auto_intro_title'))}</h2></div>
    <div class="prose"><p class="lead">${esc(t(lang, 'auto_intro_1'))}</p><p>${esc(t(lang, 'auto_intro_2'))}</p></div>
  </div>
  <div class="wrap">
    <div class="fgrid">${t(lang, 'auto_items').map(([h, p], i) => `<div class="feature">${icon(icons[i], 'i feature__ic')}<h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
  </div>
</section>
${ctaBand(ctx, { title: t(lang, 'auto_cta_title'), text: t(lang, 'auto_cta_text'), btn: t(lang, 'auto_cta_btn'), product: t(lang, 'auto_title') })}`;
  return layout(ctx, { title: t(lang, 'auto_seo_title'), desc: t(lang, 'auto_seo_desc'), body, image: 'assets/img/automation.webp', jsonld: [crumbs.ld], bodyClass: 'page-automation' });
}

// ---------------------------------------------------------------- ABOUT
export function aboutPage(ctx) {
  const { lang } = ctx;
  const crumbs = breadcrumbs(ctx, [{ name: t(lang, 'nav_about'), href: url(lang, '/about/') }]);
  const vIcons = ['award', 'cpu', 'users'];
  const body = `
<section class="phead">
  <div class="wrap phead__grid">
    <div>
      ${crumbs.html}
      <h1 class="phead__title">${esc(t(lang, 'about_title'))}</h1>
      <p class="phead__text">${esc(t(lang, 'about_sub'))}</p>
    </div>
    <div class="phead__media">${img(ctx, 'assets/img/about.webp', t(lang, 'about_title'), { lazy: false, priority: true })}</div>
  </div>
</section>
<section class="sec">
  <div class="wrap split">
    <div><p class="kicker">${esc(t(lang, 'about_who'))}</p><h2 class="sec__title">${esc(t(lang, 'about_mission_text'))}</h2></div>
    <div class="prose"><p class="lead">${esc(t(lang, 'about_who_1'))}</p><p>${esc(t(lang, 'about_who_2'))}</p></div>
  </div>
  <div class="wrap">
    <div class="fgrid fgrid--3">${t(lang, 'about_values').map(([h, p], i) => `<div class="feature">${icon(vIcons[i], 'i feature__ic')}<h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
  </div>
</section>
<section class="sec sec--paper">
  <div class="wrap split split--center">
    <div>
      <p class="kicker">${esc(t(lang, 'about_timeline'))}</p>
      <ol class="timeline">${t(lang, 'about_years').map(([y, x]) => `<li><b>${esc(y)}</b><p>${esc(x)}</p></li>`).join('')}</ol>
    </div>
    <figure class="cert">
      <button type="button" class="cert__btn" data-cert aria-label="${esc(t(lang, 'about_cert'))}">${img(ctx, 'assets/img/certificate.webp', t(lang, 'about_cert'))}</button>
      <figcaption><b>${esc(t(lang, 'about_cert'))}</b><span>${esc(t(lang, 'about_cert_text'))}</span></figcaption>
    </figure>
  </div>
</section>
<dialog class="lightbox" data-lightbox aria-label="${esc(t(lang, 'about_cert'))}">
  <button class="lightbox__close" type="button" data-close aria-label="${esc(t(lang, 'close'))}">${icon('x')}</button>
  <img alt="${esc(t(lang, 'about_cert'))}" data-lightbox-img>
</dialog>
${ctaBand(ctx)}`;
  return layout(ctx, { title: t(lang, 'about_seo_title'), desc: t(lang, 'about_seo_desc'), body, image: 'assets/img/about.webp', jsonld: [crumbs.ld, organizationLd(ctx)], bodyClass: 'page-about' });
}

// ---------------------------------------------------------------- CONTACT
export function contactPage(ctx) {
  const { lang, site } = ctx;
  const crumbs = breadcrumbs(ctx, [{ name: t(lang, 'nav_contact'), href: url(lang, '/contact/') }]);
  const geo = site.geo ? `${site.geo.lat},${site.geo.lng}` : encodeURIComponent(loc(site.address, lang));
  const items = [
    ['phone', t(lang, 'contact_phone'), `<a href="${tel(site.phone)}">${esc(site.phone)}</a>${site.phone2 ? `<br><a href="${tel(site.phone2)}">${esc(site.phone2)}</a>` : ''}`],
    ['mail', t(lang, 'contact_email'), `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`],
    ['pin', t(lang, 'contact_address'), `${esc(loc(site.address, lang))}<br><a class="link-arrow" href="https://www.google.com/maps/dir/?api=1&destination=${geo}" target="_blank" rel="noopener">${esc(t(lang, 'contact_route'))}${icon('arrow')}</a>`],
    loc(site.hours, lang) && ['clock', t(lang, 'contact_hours'), esc(loc(site.hours, lang))],
  ].filter(Boolean);
  const body = `
<section class="phead">
  <div class="wrap">
    ${crumbs.html}
    <h1 class="phead__title">${esc(t(lang, 'contact_title'))}</h1>
    <p class="phead__text">${esc(t(lang, 'contact_sub'))}</p>
  </div>
</section>
<section class="sec sec--tight">
  <div class="wrap contact">
    <div class="contact__info">
      <ul class="clist">${items.map(([ic, k, v]) => `<li>${icon(ic, 'i clist__ic')}<div><span>${esc(k)}</span><p>${v}</p></div></li>`).join('')}</ul>
      <div class="cbtns">${contactButtons(ctx)}</div>
      <div class="map"><iframe title="Map" src="https://www.google.com/maps?q=${geo}&z=15&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
    </div>
    <div class="contact__form panel">
      <h2 class="sec__title sec__title--sm">${esc(t(lang, 'contact_form_title'))}</h2>
      ${quoteForm(ctx, { inline: true })}
    </div>
  </div>
</section>`;
  return layout(ctx, { title: t(lang, 'contact_seo_title'), desc: t(lang, 'contact_seo_desc'), body, jsonld: [crumbs.ld, organizationLd(ctx)], bodyClass: 'page-contact' });
}

// ---------------------------------------------------------------- 404
export function notFoundPage(ctx) {
  const { lang } = ctx;
  const body = `<section class="sec nf"><div class="wrap nf__in">
  <p class="nf__code">404</p>
  <h1 class="sec__title">${esc(t(lang, 'nf_title'))}</h1>
  <p>${esc(t(lang, 'nf_text'))}</p>
  <div class="hero__cta"><a class="btn btn--red" href="${url(lang, '/')}">${esc(t(lang, 'nf_btn'))}</a><a class="btn btn--outline" href="${url(lang, '/catalog/')}">${esc(t(lang, 'nav_catalog'))}</a></div>
  <p class="nf__langs"><a href="/ru/">Русский</a> · <a href="/en/">English</a></p>
</div></section>`;
  return layout(ctx, { title: `404 — ${t(lang, 'nf_title')} | ${t(lang, 'site_name')}`, desc: t(lang, 'nf_text'), body, noindex: true, bodyClass: 'page-404' });
}
