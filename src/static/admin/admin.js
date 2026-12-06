/* HELI Uzbekistan — admin panel.
 * A static page that edits the site's data through the GitHub API:
 * every "Saqlash" becomes one commit to data/*.json (+ uploaded images),
 * then GitHub Actions rebuilds and publishes the site automatically. */
(function () {
  'use strict';

  const CONFIG = {
    owner: 'olimovd',
    repo: 'HELI',
    branch: 'main',
    files: { products: 'data/products.json', categories: 'data/categories.json', site: 'data/site.json' },
    maxImage: 1600,
  };
  const API = 'https://api.github.com';
  const RAW = `https://raw.githubusercontent.com/${CONFIG.owner}/${CONFIG.repo}/${CONFIG.branch}/`;
  const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const TOKEN_KEY = 'heli-admin-token';

  const STOCK = {
    in_stock: 'Omborda bor',
    arriving: 'Yo‘lda',
    on_order: 'Buyurtma asosida',
    out_of_stock: 'Sotuvda yo‘q',
  };
  const DRIVE = { electric: 'Elektr', diesel: 'Dizel', lpg: 'Gaz (LPG)', manual: 'Qo‘lda' };
  const SPECS = {
    capacity: ['Yuk ko‘tarish quvvati', 'kg'],
    loadCenter: ['Yuk markazi', 'mm'],
    liftingHeight: ['Ko‘tarish balandligi', 'mm'],
    length: ['Uzunligi', 'mm'],
    width: ['Kengligi', 'mm'],
    height: ['Balandligi', 'mm'],
    turnRadius: ['Burilish radiusi', 'mm'],
    tires: ['Shinalar', ''],
    enginePower: ['Dvigatel quvvati', 'kW'],
    engineModel: ['Dvigatel modeli', ''],
    battery: ['Akkumulyator', ''],
    operatingWeight: ['O‘z og‘irligi', 'kg'],
    travelSpeed: ['Harakat tezligi', 'km/h'],
    liftSpeed: ['Ko‘tarish tezligi', 'm/s'],
    gradeability: ['Qiyalikka chiqish', '%'],
    forkLength: ['Vilka uzunligi', 'mm'],
  };
  const LANGS = { uz: 'UZ', ru: 'RU', en: 'EN' };

  // ------------------------------------------------------------------ helpers
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
  const raw = (s) => new Raw(s);
  const fmt = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(fmt).join('') : v == null || v === false ? '' : esc(v));
  const html = (strings, ...vals) => raw(strings.reduce((a, s, i) => a + s + (i < vals.length ? fmt(vals[i]) : ''), ''));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const today = () => new Date().toISOString().slice(0, 10);
  const serialize = (o) => JSON.stringify(o, null, 2) + '\n';
  const kb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');

  const ICONS = {
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01"/>',
  };
  const icon = (n) => raw(`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`);
  const starSvg = raw('<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z"/></svg>');

  const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ы: 'i', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
  function slugify(s) {
    return String(s || '').toLowerCase().replace(/[а-яёўқғҳ]/g, (c) => CYR[c] || '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }
  function uniqueSlug(base, taken) {
    let s = base || 'model';
    let i = 2;
    while (taken.has(s)) s = `${base}-${i++}`;
    return s;
  }

  function b64ToText(b64) {
    const bin = atob(b64.replace(/\n/g, ''));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }
  const blobToB64 = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });

  // ------------------------------------------------------------------ state
  const S = {
    token: null,
    demo: false,
    user: null,
    baseSha: null,
    original: {},        // file key -> original text
    products: [],
    categories: [],
    site: {},
    uploads: new Map(),  // repo path -> { blob, url, before, after }
    tab: 'products',
    filter: { q: '', cat: '', stock: '', vis: '' },
    selected: new Set(),
    saving: false,
  };

  // ------------------------------------------------------------------ GitHub API
  async function gh(path, opts = {}) {
    const res = await fetch(API + path, {
      ...opts,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${S.token}`,
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (!res.ok) {
      let msg = '';
      try { msg = (await res.json()).message || ''; } catch { /* ignore */ }
      const e = new Error(msg || `GitHub API ${res.status}`);
      e.status = res.status;
      throw e;
    }
    return res.status === 204 ? null : res.json();
  }
  const repoPath = `/repos/${CONFIG.owner}/${CONFIG.repo}`;

  async function readFileAt(path, sha) {
    if (S.demo) {
      const r = await fetch(`/__data/${path.replace(/^data\//, '')}`, { cache: 'no-store' });
      if (!r.ok) throw new Error('Demo data not found: ' + path);
      return r.text();
    }
    const j = await gh(`${repoPath}/contents/${path}?ref=${sha}`);
    if (j.content) return b64ToText(j.content);
    const blob = await gh(`${repoPath}/git/blobs/${j.sha}`);
    return b64ToText(blob.content);
  }

  async function loadData() {
    let sha = 'demo';
    if (!S.demo) {
      const ref = await gh(`${repoPath}/git/ref/heads/${CONFIG.branch}`);
      sha = ref.object.sha;
    }
    const texts = {};
    for (const [k, p] of Object.entries(CONFIG.files)) texts[k] = await readFileAt(p, sha);
    S.baseSha = sha;
    S.original = texts;
    S.products = JSON.parse(texts.products);
    S.categories = JSON.parse(texts.categories);
    S.site = JSON.parse(texts.site);
    S.uploads.clear();
    S.selected.clear();
  }

  // ------------------------------------------------------------------ change tracking
  function origList(key) { return JSON.parse(S.original[key]); }
  function changes() {
    const out = [];
    const oldP = new Map(origList('products').map((p) => [p.id, p]));
    const newP = new Map(S.products.map((p) => [p.id, p]));
    for (const p of S.products) {
      const o = oldP.get(p.id);
      if (!o) { out.push(`+ Yangi mahsulot: ${p.name}`); continue; }
      const a = { ...o, updatedAt: null }, b = { ...p, updatedAt: null };
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
      const parts = [];
      if (o.stock !== p.stock) parts.push(`holat: ${STOCK[o.stock]} → ${STOCK[p.stock]}`);
      if ((o.qty ?? null) !== (p.qty ?? null)) parts.push(`soni: ${o.qty ?? '—'} → ${p.qty ?? '—'}`);
      if (o.visible !== p.visible) parts.push(p.visible ? 'saytga qo‘shildi' : 'saytdan yashirildi');
      if (o.featured !== p.featured) parts.push(p.featured ? 'bosh sahifaga' : 'bosh sahifadan olindi');
      if ((o.price ?? null) !== (p.price ?? null) || o.currency !== p.currency) parts.push('narx');
      if (JSON.stringify(o.images) !== JSON.stringify(p.images)) parts.push('rasmlar');
      const rest = ['name', 'slug', 'categoryId', 'drive', 'shortDesc', 'fullDesc', 'variants', 'specs'].some((k) => JSON.stringify(o[k]) !== JSON.stringify(p[k]));
      if (rest) parts.push('ma’lumotlar');
      out.push(`${p.name}: ${parts.join(', ') || 'tahrirlandi'}`);
    }
    for (const o of oldP.values()) if (!newP.has(o.id)) out.push(`− O‘chirildi: ${o.name}`);
    if (serialize(S.categories) !== S.original.categories) out.push('Turkumlar o‘zgardi');
    if (serialize(S.site) !== S.original.site) out.push('Sozlamalar (kontaktlar) o‘zgardi');
    return out;
  }
  function changedProductIds() {
    const oldP = new Map(origList('products').map((p) => [p.id, JSON.stringify(p)]));
    return new Set(S.products.filter((p) => oldP.get(p.id) !== JSON.stringify(p)).map((p) => p.id));
  }
  const isDirty = () => changes().length > 0;

  // ------------------------------------------------------------------ image helpers
  function imgUrl(path) {
    if (!path) return '/assets/img/placeholder.svg';
    const up = S.uploads.get(path);
    if (up) return up.url;
    return '/' + path;
  }
  // existing image not yet on the deployed site -> try raw.githubusercontent
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (el.tagName !== 'IMG' || el.dataset.fallback || !el.dataset.path) return;
    el.dataset.fallback = '1';
    el.src = RAW + el.dataset.path;
  }, true);
  const imgTag = (path, cls, alt = '') => html`<img class="${cls}" src="${imgUrl(path)}" data-path="${path || ''}" alt="${alt}" loading="lazy">`;

  async function processImage(file, prefix) {
    let src;
    try {
      src = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      src = await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => rej(new Error('Rasmni o‘qib bo‘lmadi: ' + file.name));
        im.src = URL.createObjectURL(file);
      });
    }
    const w0 = src.width, h0 = src.height;
    const k = Math.min(1, CONFIG.maxImage / Math.max(w0, h0));
    const w = Math.round(w0 * k), h = Math.round(h0 * k);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, w, h);
    let blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.82));
    let ext = 'webp';
    if (!blob || blob.type !== 'image/webp') {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.86));
      ext = 'jpg';
    }
    const path = `assets/uploads/${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.${ext}`;
    S.uploads.set(path, { blob, url: URL.createObjectURL(blob), before: file.size, after: blob.size });
    return path;
  }

  // ------------------------------------------------------------------ UI primitives
  const app = $('#app');
  function toast(msg, kind = '') {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast' + (kind ? ` toast--${kind}` : '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.remove(), kind === 'bad' ? 7000 : 3500);
  }

  function dialog(inner, { cls = 'dlg', onOpen } = {}) {
    const d = document.createElement('dialog');
    d.className = cls;
    d.innerHTML = String(inner);
    document.body.appendChild(d);
    d.addEventListener('close', () => setTimeout(() => d.remove(), 50));
    d.showModal();
    if (onOpen) onOpen(d);
    return d;
  }

  function confirmBox({ title, text = '', ok = 'Ha', danger = false, list = null }) {
    return new Promise((resolve) => {
      const d = dialog(html`<div class="dlg__body"><h3>${title}</h3>${text ? html`<p>${text}</p>` : ''}${list ? html`<ul class="changes">${list.map((x) => html`<li>${x}</li>`)}</ul>` : ''}</div>
        <div class="dlg__foot"><button class="btn" data-r="0" type="button">Bekor qilish</button><button class="btn ${danger ? 'btn--red' : 'btn--dark'}" data-r="1" type="button">${ok}</button></div>`);
      let val = false;
      d.addEventListener('click', (e) => {
        const b = e.target.closest('[data-r]');
        if (b) { val = b.dataset.r === '1'; d.close(); }
      });
      d.addEventListener('close', () => resolve(val));
    });
  }

  // ------------------------------------------------------------------ login
  function renderLogin(error = '') {
    app.className = '';
    app.innerHTML = String(html`<div class="login"><div class="login__card">
      <img class="login__logo" src="/assets/img/logo-red.png" alt="HELI">
      <h1>Admin panel</h1>
      <p class="sub">Mahsulotlar, omborda borligi, rasmlar va kontaktlarni boshqarish.</p>
      <form id="login">
        ${error ? html`<div class="err">${error}</div>` : ''}
        <label class="label"><span>GitHub token</span>
          <input class="input" name="token" type="password" autocomplete="current-password" placeholder="github_pat_…" required>
        </label>
        <label class="toggle"><input type="checkbox" name="remember" checked><span class="toggle__ui"></span>Shu qurilmada eslab qolish</label>
        <button class="btn btn--red btn--lg" type="submit">Kirish</button>
      </form>
      ${IS_LOCAL ? html`<button class="btn btn--block demo" type="button" id="demo">Lokal demo rejimi (GitHub’ga yozmaydi)</button>` : ''}
      <details class="howto"><summary>Token qanday olinadi? (bir marta)</summary>
        <ol>
          <li>Repozitoriy egasi (<b>${CONFIG.owner}</b>) GitHub’ga kiradi va <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Fine-grained token yaratish</a> sahifasini ochadi.</li>
          <li><b>Repository access</b> → <i>Only select repositories</i> → <b>${CONFIG.repo}</b>.</li>
          <li><b>Permissions</b>: <b>Contents — Read and write</b>, <b>Actions — Read-only</b> (sayt yangilanish holatini ko‘rsatish uchun).</li>
          <li>Muddatini tanlab, <b>Generate token</b> bosing va tokenni shu yerga qo‘ying.</li>
        </ol>
        <p class="hint" style="margin-top:10px">Token faqat shu brauzerda saqlanadi. Uni boshqalarga bermang; yo‘qolsa — GitHub’da o‘chirib, yangisini yarating.</p>
      </details>
    </div></div>`);
    $('#login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const token = f.token.value.trim();
      const btn = $('button[type=submit]', f);
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span> Tekshirilmoqda…';
      S.token = token;
      try {
        await signIn();
        (f.remember.checked ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
      } catch (err) {
        S.token = null;
        renderLogin(err.status === 401 ? 'Token noto‘g‘ri yoki muddati tugagan.' : err.status === 404 ? `Token “${CONFIG.repo}” repozitoriyasiga ruxsat bermaydi.` : 'Xatolik: ' + err.message);
      }
    });
    const demo = $('#demo');
    if (demo) demo.addEventListener('click', async () => {
      S.demo = true;
      S.token = 'demo';
      try { await signIn(); } catch (err) { S.demo = false; renderLogin('Demo: ' + err.message); }
    });
  }

  async function signIn() {
    if (!S.demo) {
      const repo = await gh(repoPath);
      if (repo.permissions && repo.permissions.push === false) {
        const e = new Error('Bu akkauntda yozish huquqi yo‘q');
        e.status = 403;
        throw e;
      }
      try { S.user = (await gh('/user')).login; } catch { S.user = null; }
    }
    app.className = 'boot';
    app.innerHTML = '<div class="boot__spin"></div>';
    await loadData();
    renderShell();
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    S.token = null;
    S.demo = false;
    renderLogin();
  }

  // ------------------------------------------------------------------ shell
  function renderShell() {
    app.className = '';
    app.innerHTML = String(html`
    <header class="top"><div class="top__in">
      <div class="top__brand"><img src="/assets/img/logo-red.png" alt="HELI"><span>Admin panel</span></div>
      <nav class="tabs" role="tablist">
        <button role="tab" data-tab="products">Mahsulotlar</button>
        <button role="tab" data-tab="categories">Turkumlar</button>
        <button role="tab" data-tab="settings">Sozlamalar</button>
      </nav>
      <div class="top__right">
        ${S.demo ? html`<span class="demo-badge">DEMO</span>` : ''}
        <a class="btn btn--sm" href="/" target="_blank" rel="noopener">${icon('ext')}<span>Saytni ochish</span></a>
        <button class="btn btn--sm btn--ghost" data-act="logout" title="Chiqish">${icon('logout')}<span>${S.user || 'Chiqish'}</span></button>
      </div>
    </div></header>
    <main class="main" id="view"></main>
    <div id="savebar"></div>`);
    $('.tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (b) { S.tab = b.dataset.tab; renderView(); }
    });
    $('[data-act="logout"]').addEventListener('click', async () => {
      if (isDirty() && !(await confirmBox({ title: 'Saqlanmagan o‘zgarishlar bor', text: 'Chiqsangiz, ular yo‘qoladi.', ok: 'Baribir chiqish', danger: true }))) return;
      logout();
    });
    renderView();
  }

  function renderView() {
    $$('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === S.tab)));
    if (S.tab === 'products') renderProducts();
    else if (S.tab === 'categories') renderCategories();
    else renderSettings();
    renderSavebar();
  }

  function renderSavebar() {
    const box = $('#savebar');
    if (!box) return;
    const list = changes();
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = String(html`<div class="savebar">
      <div class="savebar__txt">${list.length} ta saqlanmagan o‘zgarish<small>Saqlaganingizdan so‘ng sayt 1–2 daqiqada yangilanadi</small></div>
      <button class="btn btn--ghost" data-act="discard" type="button">Bekor qilish</button>
      <button class="btn btn--red" data-act="save" type="button" ${S.saving ? 'disabled' : ''}>${S.saving ? raw('<span class="spin"></span> Saqlanmoqda…') : 'Saqlash va chiqarish'}</button>
    </div>`);
    $('[data-act="save"]', box).addEventListener('click', save);
    $('[data-act="discard"]', box).addEventListener('click', async () => {
      if (!(await confirmBox({ title: 'O‘zgarishlarni bekor qilasizmi?', text: 'Oxirgi saqlangan holatga qaytadi.', ok: 'Bekor qilish', danger: true }))) return;
      S.products = JSON.parse(S.original.products);
      S.categories = JSON.parse(S.original.categories);
      S.site = JSON.parse(S.original.site);
      S.selected.clear();
      renderView();
    });
  }
  window.addEventListener('beforeunload', (e) => {
    if (S.token && isDirty()) { e.preventDefault(); e.returnValue = ''; }
  });

  // ------------------------------------------------------------------ products list
  const catName = (id) => S.categories.find((c) => c.id === id)?.name?.uz || '—';

  function filteredProducts() {
    const f = S.filter;
    const q = f.q.trim().toLowerCase();
    const order = new Map(S.categories.map((c, i) => [c.id, i]));
    return S.products
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => (!q || p.name.toLowerCase().includes(q) || p.slug.includes(q))
        && (!f.cat || String(p.categoryId) === f.cat)
        && (!f.stock || p.stock === f.stock)
        && (!f.vis || (f.vis === 'on' ? p.visible : !p.visible)))
      .sort((a, b) => (order.get(a.p.categoryId) ?? 99) - (order.get(b.p.categoryId) ?? 99) || a.i - b.i)
      .map(({ p }) => p);
  }

  function renderProducts() {
    const view = $('#view');
    const all = S.products;
    const count = (fn) => all.filter(fn).length;
    const f = S.filter;
    const stat = (label, n, key, val, color) => html`<button class="stat ${f[key] === val && val ? 'is-active' : ''}" data-stat="${key}:${val}">${color ? raw(`<i style="background:${color}"></i>`) : ''}${label} <b>${n}</b></button>`;
    view.innerHTML = String(html`
      <div class="head"><h2>Mahsulotlar</h2>
        <button class="btn btn--red" data-act="new" type="button">${icon('plus')}Yangi mahsulot</button></div>
      <div class="stats">
        ${stat('Jami', all.length, 'vis', '', '')}
        ${stat('Saytda', count((p) => p.visible), 'vis', 'on', '#121418')}
        ${stat('Yashirin', count((p) => !p.visible), 'vis', 'off', '#d5d2ca')}
        ${Object.entries(STOCK).map(([k, v]) => stat(v, count((p) => p.stock === k), 'stock', k, `var(--${{ in_stock: 'green', arriving: 'blue', on_order: 'amber', out_of_stock: 'grey' }[k]})`))}
      </div>
      <div class="filters">
        <input class="input" type="search" placeholder="Model nomi bo‘yicha qidirish…" data-f="q" value="${f.q}">
        <select class="select" data-f="cat"><option value="">Barcha turkumlar</option>${S.categories.map((c) => html`<option value="${c.id}" ${String(c.id) === f.cat ? 'selected' : ''}>${c.name.uz}</option>`)}</select>
        <select class="select" data-f="stock"><option value="">Har qanday holat</option>${Object.entries(STOCK).map(([k, v]) => html`<option value="${k}" ${k === f.stock ? 'selected' : ''}>${v}</option>`)}</select>
        <select class="select" data-f="vis"><option value="">Ko‘rinadigan va yashirin</option><option value="on" ${f.vis === 'on' ? 'selected' : ''}>Faqat saytdagilar</option><option value="off" ${f.vis === 'off' ? 'selected' : ''}>Faqat yashirinlar</option></select>
      </div>
      <div id="bulk"></div>
      <div class="card plist" id="plist"></div>`);
    renderProductRows();

    view.querySelector('[data-act="new"]').addEventListener('click', () => openProductEditor(null));
    $$('[data-stat]', view).forEach((b) => b.addEventListener('click', () => {
      const [k, v] = b.dataset.stat.split(':');
      if (!v) { f.vis = ''; f.stock = ''; f.cat = ''; f.q = ''; }
      else f[k] = f[k] === v ? '' : v;
      renderProducts();
    }));
    $$('[data-f]', view).forEach((el) => el.addEventListener('input', () => {
      f[el.dataset.f] = el.value;
      renderProductRows();
    }));
  }

  function renderProductRows() {
    const list = filteredProducts();
    const changed = changedProductIds();
    const box = $('#plist');
    let lastCat = null;
    const rows = list.map((p) => {
      const head = p.categoryId !== lastCat ? html`<div class="group-h">${catName(p.categoryId)}</div>` : '';
      lastCat = p.categoryId;
      const warn = !p.images.length ? html` · <span class="prow__warn">rasm yo‘q</span>` : '';
      return html`${head}<div class="prow ${changed.has(p.id) ? 'is-changed' : ''} ${p.visible ? '' : 'is-off'}" data-id="${p.id}">
        <input class="prow__check" type="checkbox" data-sel ${S.selected.has(p.id) ? 'checked' : ''} aria-label="Tanlash">
        ${imgTag(p.images[0], 'prow__thumb', p.name)}
        <div class="prow__name"><b data-act="edit">${p.name || '(nomsiz)'}</b><span>${p.variants.length ? p.variants.length + ' ta modifikatsiya' : 'modifikatsiya yo‘q'}${p.price ? ` · ${p.price} ${p.currency === 'UZS' ? 'so‘m' : '$'}` : ''}${warn}</span></div>
        <div class="prow__ctrl">
          <select class="select stock stock--${p.stock}" data-field="stock" aria-label="Holat">${Object.entries(STOCK).map(([k, v]) => html`<option value="${k}" ${k === p.stock ? 'selected' : ''}>${v}</option>`)}</select>
          <input class="input qty" type="number" min="0" step="1" placeholder="soni" data-field="qty" value="${p.qty ?? ''}" title="Omborda nechta (ixtiyoriy)">
          <label class="toggle" title="Saytda ko‘rinsin"><input type="checkbox" data-field="visible" ${p.visible ? 'checked' : ''}><span class="toggle__ui"></span></label>
          <button class="star ${p.featured ? 'is-on' : ''}" data-field="featured" title="Bosh sahifada ko‘rsatish" type="button">${starSvg}</button>
          <span class="prow__actions">
            <button class="btn btn--icon btn--ghost" data-act="edit" title="Tahrirlash" type="button">${icon('edit')}</button>
            <button class="btn btn--icon btn--ghost" data-act="dup" title="Nusxa olish" type="button">${icon('copy')}</button>
            <a class="btn btn--icon btn--ghost" href="/products/${p.slug}/" target="_blank" rel="noopener" title="Saytda ko‘rish">${icon('eye')}</a>
            <button class="btn btn--icon btn--ghost btn--danger" data-act="del" title="O‘chirish" type="button">${icon('trash')}</button>
          </span>
        </div>
      </div>`;
    });
    box.innerHTML = list.length ? String(html`${rows}`) : '<div class="empty">Hech narsa topilmadi</div>';
    box.onchange = onRowChange;
    box.onclick = onRowClick;
    renderBulk();
  }

  function productById(id) { return S.products.find((p) => p.id === id); }

  function onRowChange(e) {
    const row = e.target.closest('.prow');
    if (!row) return;
    const p = productById(Number(row.dataset.id));
    const el = e.target;
    if (el.matches('[data-sel]')) {
      if (el.checked) S.selected.add(p.id); else S.selected.delete(p.id);
      renderBulk();
      return;
    }
    const field = el.dataset.field;
    if (field === 'stock') p.stock = el.value;
    else if (field === 'qty') {
      p.qty = el.value === '' ? null : Math.max(0, parseInt(el.value, 10) || 0);
      // A warehouse count only makes sense for "in stock"; switch it so the item shows up on /in-stock/.
      if (p.qty > 0 && (p.stock === 'on_order' || p.stock === 'out_of_stock')) {
        p.stock = 'in_stock';
        toast('Holat “Omborda bor” ga o‘zgartirildi — mahsulot saytdagi “Omborda bor” bo‘limida chiqadi.', 'ok');
      }
    } else if (field === 'visible') p.visible = el.checked;
    else return;
    if (field === 'visible' && p.visible && !p.images.length) toast('Diqqat: bu mahsulotda rasm yo‘q — saytda bo‘sh rasm ko‘rinadi.', '');
    renderProducts();
    renderSavebar();
  }

  async function onRowClick(e) {
    const row = e.target.closest('.prow');
    if (!row) return;
    const p = productById(Number(row.dataset.id));
    const star = e.target.closest('[data-field="featured"]');
    if (star) { p.featured = !p.featured; renderProducts(); renderSavebar(); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'edit') openProductEditor(p);
    if (act === 'dup') {
      const c = clone(p);
      c.id = Math.max(0, ...S.products.map((x) => x.id)) + 1;
      c.name = p.name + ' (nusxa)';
      c.slug = '';
      c.featured = false;
      openProductEditor(c, { isNew: true });
    }
    if (act === 'del') {
      const ok = await confirmBox({
        title: `“${p.name}” o‘chirilsinmi?`,
        text: 'Maslahat: vaqtincha olib tashlash uchun o‘chirish o‘rniga “Saytda ko‘rinsin” tugmasini o‘chiring. O‘chirish faqat “Saqlash”dan keyin kuchga kiradi.',
        ok: 'O‘chirish',
        danger: true,
      });
      if (!ok) return;
      S.products = S.products.filter((x) => x.id !== p.id);
      S.selected.delete(p.id);
      renderProducts();
      renderSavebar();
    }
  }

  function renderBulk() {
    const box = $('#bulk');
    if (!box) return;
    const n = S.selected.size;
    if (!n) { box.innerHTML = ''; return; }
    box.innerHTML = String(html`<div class="bulk"><b>${n} ta tanlandi</b>
      <select class="select" data-bulk="stock"><option value="">Holatni o‘zgartirish…</option>${Object.entries(STOCK).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select>
      <button class="btn btn--sm" data-bulk="show" type="button">Saytda ko‘rsatish</button>
      <button class="btn btn--sm" data-bulk="hide" type="button">Yashirish</button>
      <button class="btn btn--sm" data-bulk="all" type="button">Ro‘yxatdagi hammasini tanlash</button>
      <button class="btn btn--sm" data-bulk="clear" type="button">Bekor</button></div>`);
    const apply = (fn) => { S.products.filter((p) => S.selected.has(p.id)).forEach(fn); renderProducts(); renderSavebar(); };
    $('[data-bulk="stock"]', box).addEventListener('change', (e) => { if (e.target.value) apply((p) => { p.stock = e.target.value; }); });
    $('[data-bulk="show"]', box).addEventListener('click', () => apply((p) => { p.visible = true; }));
    $('[data-bulk="hide"]', box).addEventListener('click', () => apply((p) => { p.visible = false; }));
    $('[data-bulk="all"]', box).addEventListener('click', () => { filteredProducts().forEach((p) => S.selected.add(p.id)); renderProductRows(); });
    $('[data-bulk="clear"]', box).addEventListener('click', () => { S.selected.clear(); renderProductRows(); });
  }

  // ------------------------------------------------------------------ product editor
  function blankProduct() {
    return {
      id: Math.max(0, ...S.products.map((x) => x.id)) + 1,
      slug: '',
      categoryId: S.categories[0]?.id ?? 1,
      name: '',
      drive: 'electric',
      stock: 'in_stock',
      qty: null,
      price: null,
      currency: 'USD',
      featured: false,
      visible: true,
      images: [],
      shortDesc: { uz: '', ru: '', en: '' },
      fullDesc: { uz: '', ru: '', en: '' },
      variants: [],
      specs: [{ key: 'capacity', unit: 'kg', values: [] }, { key: 'liftingHeight', unit: 'mm', values: [] }],
      updatedAt: today(),
    };
  }

  function openProductEditor(product, { isNew = !product } = {}) {
    const d0 = clone(product || blankProduct());
    const d = d0;
    d.shortDesc = { uz: '', ru: '', en: '', ...d.shortDesc };
    d.fullDesc = { uz: '', ru: '', en: '', ...d.fullDesc };
    let lang = 'uz';
    let slugTouched = !isNew || !!d.slug;
    const takenSlugs = () => new Set(S.products.filter((p) => p.id !== d.id).map((p) => p.slug));

    const dlg = dialog(html`<div class="drawer__head">
        <h3>${isNew ? 'Yangi mahsulot' : d.name}</h3>
        <button class="btn btn--icon btn--ghost" data-x type="button" aria-label="Yopish">${icon('x')}</button>
      </div>
      <form class="drawer__body" id="pe" novalidate></form>
      <div class="drawer__foot">
        <button class="btn" data-x type="button">Bekor qilish</button>
        <button class="btn btn--dark" data-ok type="button">${icon('check')}Tayyor</button>
      </div>`, { cls: 'drawer' });
    const form = $('#pe', dlg);
    form.addEventListener('submit', (e) => e.preventDefault());

    function render() {
      const imgs = d.images.map((path, i) => {
        const up = S.uploads.get(path);
        return html`<div class="imgc" data-i="${i}">
          ${i === 0 ? html`<span class="imgc__main">Asosiy</span>` : ''}
          ${up ? html`<span class="imgc__new" title="${kb(up.before)} → ${kb(up.after)}">yangi · ${kb(up.after)}</span>` : ''}
          ${imgTag(path, '', d.name)}
          <div class="imgc__bar">
            <span><button class="btn btn--icon btn--ghost btn--sm" data-img="left" type="button" ${i === 0 ? 'disabled' : ''} title="Chapga">${icon('left')}</button><button class="btn btn--icon btn--ghost btn--sm" data-img="right" type="button" ${i === d.images.length - 1 ? 'disabled' : ''} title="O‘ngga">${icon('right')}</button></span>
            <button class="btn btn--icon btn--ghost btn--sm btn--danger" data-img="del" type="button" title="Olib tashlash">${icon('trash')}</button>
          </div></div>`;
      });
      const nV = d.variants.length;
      form.innerHTML = String(html`
      <section class="card sect">
        <h4>Asosiy ma’lumot</h4>
        <div class="grid2">
          <label class="label span2"><span>Model nomi *</span><input class="input" name="name" value="${d.name}" placeholder="Masalan: HELI CPD15-38 H4" required></label>
          <label class="label"><span>Turkum *</span><select class="select" name="categoryId">${S.categories.map((c) => html`<option value="${c.id}" ${c.id === d.categoryId ? 'selected' : ''}>${c.name.uz}</option>`)}</select></label>
          <label class="label"><span>Yuritma turi</span><select class="select" name="drive">${Object.entries(DRIVE).map(([k, v]) => html`<option value="${k}" ${k === d.drive ? 'selected' : ''}>${v}</option>`)}</select></label>
          <label class="label span2"><span>Sahifa manzili (URL) <small>— avtomatik, faqat lotin harflari va “-”</small></span>
            <input class="input" name="slug" value="${d.slug}" pattern="[a-z0-9-]+" placeholder="heli-cpd15-38-h4"><small class="hint">heliuzbekistan.uz/products/<b data-slugpreview>${d.slug || '…'}</b>/</small></label>
        </div>
        <div class="row-toggles">
          <label class="toggle"><input type="checkbox" name="visible" ${d.visible ? 'checked' : ''}><span class="toggle__ui"></span>Saytda ko‘rinsin</label>
          <label class="toggle"><input type="checkbox" name="featured" ${d.featured ? 'checked' : ''}><span class="toggle__ui"></span>Bosh sahifada (mashhur)</label>
        </div>
      </section>

      <section class="card sect">
        <h4>Mavjudlik va narx</h4>
        <div class="seg">${Object.entries(STOCK).map(([k, v]) => html`<label><input type="radio" name="stock" value="${k}" ${k === d.stock ? 'checked' : ''}><span class="s-${k}">${v}</span></label>`)}</div>
        <div class="grid2">
          <label class="label"><span>Omborda soni <small>(ixtiyoriy — “Omborda bor” bo‘lsa, saytda “3 dona” bo‘lib chiqadi)</small></span><input class="input" type="number" min="0" name="qty" value="${d.qty ?? ''}"></label>
          <label class="label"><span>Narx <small>(bo‘sh bo‘lsa — “Narx so‘rov bo‘yicha”)</small></span>
            <span style="display:flex;gap:8px"><input class="input" type="number" min="0" step="any" name="price" value="${d.price ?? ''}" placeholder="—">
            <select class="select" name="currency" style="width:110px">${['USD', 'UZS'].map((c) => html`<option ${c === d.currency ? 'selected' : ''}>${c}</option>`)}</select></span></label>
        </div>
      </section>

      <section class="card sect">
        <h4>Rasmlar <small>— birinchisi asosiy rasm. Avtomatik siqiladi (WebP).</small></h4>
        <label class="drop" data-drop>${icon('upload')}Rasmlarni shu yerga tashlang yoki bosib tanlang<small>JPG, PNG, WebP · bir nechtasini birdan · Ctrl+V bilan ham qo‘yish mumkin</small>
          <input type="file" accept="image/*" multiple hidden data-file></label>
        ${d.images.length ? html`<div class="imgs">${imgs}</div>` : html`<p class="hint">Hali rasm yo‘q. Rasmsiz mahsulot saytda bo‘sh rasm bilan chiqadi.</p>`}
      </section>

      <section class="card sect">
        <h4>Tavsif</h4>
        <div class="ltabs" role="tablist">${Object.entries(LANGS).map(([k, v]) => html`<button type="button" data-lang="${k}" aria-selected="${k === lang}" class="${!d.shortDesc[k] && !d.fullDesc[k] ? 'is-empty' : ''}">${v}</button>`)}</div>
        <label class="label"><span>Qisqa tavsif (${LANGS[lang]}) <small>— kartochka va Google natijasida ko‘rinadi</small></span><input class="input" name="short" maxlength="220" value="${d.shortDesc[lang]}"></label>
        <label class="label"><span>To‘liq tavsif (${LANGS[lang]})</span><textarea class="textarea" name="full" rows="8">${d.fullDesc[lang]}</textarea>
          <small class="hint">Bo‘sh qator — yangi xatboshi. “- ” bilan boshlangan qatorlar ro‘yxat bo‘lib chiqadi. Tarjima bo‘sh bo‘lsa, saytda o‘zbekcha matn ko‘rinadi.</small></label>
      </section>

      <section class="card sect">
        <h4>Texnik xususiyatlar <small>— ustunlar: modifikatsiyalar (masalan CPD15, CPD18)</small></h4>
        <div class="specwrap"><table class="spect">
          <thead><tr><th>Parametr</th><th>Birlik</th>${d.variants.map((v, i) => html`<th class="v"><span class="vhead"><input class="input" data-variant="${i}" value="${v}" placeholder="Model"><button class="btn btn--icon btn--ghost btn--sm" type="button" data-delvar="${i}" title="Ustunni o‘chirish">${icon('x')}</button></span></th>`)}<th><button class="btn btn--sm" type="button" data-addvar>${icon('plus')}Modifikatsiya</button></th></tr></thead>
          <tbody>${d.specs.map((s, r) => html`<tr>
            <td><select class="select" data-skey="${r}">${Object.entries(SPECS).map(([k, [label]]) => html`<option value="${k}" ${k === s.key ? 'selected' : ''}>${label}</option>`)}${SPECS[s.key] ? '' : html`<option value="${s.key}" selected>${s.key}</option>`}</select></td>
            <td class="u"><input class="input" data-sunit="${r}" value="${s.unit || ''}"></td>
            ${d.variants.map((_, i) => html`<td class="v"><input class="input" data-sval="${r}:${i}" value="${s.values[i] ?? ''}"></td>`)}
            <td><button class="btn btn--icon btn--ghost btn--sm btn--danger" type="button" data-delrow="${r}" title="Qatorni o‘chirish">${icon('trash')}</button></td>
          </tr>`)}</tbody>
        </table></div>
        <div><button class="btn btn--sm" type="button" data-addrow>${icon('plus')}Parametr qo‘shish</button></div>
        ${nV ? '' : html`<p class="hint">Jadval saytda chiqishi uchun kamida bitta modifikatsiya qo‘shing.</p>`}
      </section>`);
    }

    function sync() {
      const f = form.elements;
      d.name = f.name.value.trim();
      d.categoryId = Number(f.categoryId.value);
      d.drive = f.drive.value;
      d.visible = f.visible.checked;
      d.featured = f.featured.checked;
      d.stock = form.querySelector('input[name=stock]:checked')?.value || d.stock;
      d.qty = f.qty.value === '' ? null : Math.max(0, parseInt(f.qty.value, 10) || 0);
      d.price = f.price.value === '' ? null : Math.max(0, Number(f.price.value));
      d.currency = f.currency.value;
      d.slug = f.slug.value.trim();
      d.shortDesc[lang] = f.short.value.trim();
      d.fullDesc[lang] = f.full.value.replace(/\s+$/, '');
      $$('[data-variant]', form).forEach((el) => { d.variants[Number(el.dataset.variant)] = el.value.trim(); });
      $$('[data-skey]', form).forEach((el) => { d.specs[Number(el.dataset.skey)].key = el.value; });
      $$('[data-sunit]', form).forEach((el) => { d.specs[Number(el.dataset.sunit)].unit = el.value.trim(); });
      $$('[data-sval]', form).forEach((el) => {
        const [r, i] = el.dataset.sval.split(':').map(Number);
        d.specs[r].values[i] = el.value.trim();
      });
    }

    async function addFiles(files) {
      const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (!list.length) return;
      sync();
      const prefix = 'products/' + (slugify(d.slug || d.name) || 'model');
      const drop = $('[data-drop]', form);
      drop.innerHTML = '<span class="spin"></span> Rasmlar tayyorlanmoqda…';
      for (const file of list) {
        try {
          d.images.push(await processImage(file, prefix));
        } catch (err) {
          toast(err.message, 'bad');
        }
      }
      render();
    }

    form.addEventListener('input', (e) => {
      if (e.target.name === 'qty' && Number(e.target.value) > 0) {
        const cur = form.querySelector('input[name=stock]:checked');
        if (cur && (cur.value === 'on_order' || cur.value === 'out_of_stock')) form.querySelector('input[name=stock][value=in_stock]').checked = true;
      }
      if (e.target.name === 'name' && !slugTouched) {
        const s = uniqueSlug(slugify(e.target.value), takenSlugs());
        form.elements.slug.value = s;
        $('[data-slugpreview]', form).textContent = s || '…';
      }
      if (e.target.name === 'slug') {
        slugTouched = true;
        e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-');
        $('[data-slugpreview]', form).textContent = e.target.value || '…';
      }
      if (e.target.matches('[data-skey]')) {
        const r = Number(e.target.dataset.skey);
        const unit = SPECS[e.target.value]?.[1] ?? '';
        const u = $(`[data-sunit="${r}"]`, form);
        if (u) u.value = unit;
      }
    });
    form.addEventListener('change', (e) => {
      if (e.target.matches('[data-file]')) { addFiles(e.target.files); e.target.value = ''; }
    });
    form.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.lang) { sync(); lang = t.dataset.lang; render(); return; }
      if (t.dataset.img) {
        sync();
        const i = Number(t.closest('[data-i]').dataset.i);
        if (t.dataset.img === 'del') d.images.splice(i, 1);
        if (t.dataset.img === 'left' && i > 0) [d.images[i - 1], d.images[i]] = [d.images[i], d.images[i - 1]];
        if (t.dataset.img === 'right' && i < d.images.length - 1) [d.images[i + 1], d.images[i]] = [d.images[i], d.images[i + 1]];
        render();
        return;
      }
      if ('addvar' in t.dataset) { sync(); d.variants.push(''); render(); $(`[data-variant="${d.variants.length - 1}"]`, form)?.focus(); return; }
      if (t.dataset.delvar !== undefined) { sync(); const i = Number(t.dataset.delvar); d.variants.splice(i, 1); d.specs.forEach((s) => s.values.splice(i, 1)); render(); return; }
      if ('addrow' in t.dataset) {
        sync();
        const used = new Set(d.specs.map((s) => s.key));
        const key = Object.keys(SPECS).find((k) => !used.has(k)) || 'capacity';
        d.specs.push({ key, unit: SPECS[key][1], values: [] });
        render();
        return;
      }
      if (t.dataset.delrow !== undefined) { sync(); d.specs.splice(Number(t.dataset.delrow), 1); render(); }
    });
    const dropZone = () => $('[data-drop]', form);
    form.addEventListener('dragover', (e) => { if (e.target.closest('[data-drop]')) { e.preventDefault(); dropZone().classList.add('is-over'); } });
    form.addEventListener('dragleave', (e) => { if (e.target.closest('[data-drop]')) dropZone().classList.remove('is-over'); });
    form.addEventListener('drop', (e) => { if (e.target.closest('[data-drop]')) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
    const onPaste = (e) => {
      const files = Array.from(e.clipboardData?.files || []);
      if (files.length) { e.preventDefault(); addFiles(files); }
    };
    document.addEventListener('paste', onPaste);
    dlg.addEventListener('close', () => document.removeEventListener('paste', onPaste));

    dlg.addEventListener('cancel', (e) => { e.preventDefault(); askClose(); });
    async function askClose() {
      sync();
      const changed = JSON.stringify(d) !== JSON.stringify(d0Snapshot);
      if (changed && !(await confirmBox({ title: 'Kiritilgan o‘zgarishlar qo‘llanmaydi', text: 'Oynani yopsangiz, bu mahsulotdagi tahrirlar bekor bo‘ladi.', ok: 'Yopish', danger: true }))) return;
      dlg.close();
    }
    $$('[data-x]', dlg).forEach((b) => b.addEventListener('click', askClose));
    $('[data-ok]', dlg).addEventListener('click', () => {
      sync();
      const errs = [];
      if (!d.name) errs.push('Model nomini kiriting');
      if (!d.slug) d.slug = uniqueSlug(slugify(d.name), takenSlugs());
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) errs.push('URL faqat lotin kichik harflar, raqamlar va “-” dan iborat bo‘lsin');
      if (takenSlugs().has(d.slug)) errs.push('Bu URL boshqa mahsulotda bor — boshqasini yozing');
      if (!S.categories.some((c) => c.id === d.categoryId)) errs.push('Turkumni tanlang');
      if (errs.length) { toast(errs[0], 'bad'); return; }
      d.variants = d.variants.map((v, i) => v || `#${i + 1}`);
      d.specs = d.specs.map((s) => ({ key: s.key, unit: s.unit, values: d.variants.map((_, i) => s.values[i] ?? '') }));
      const idx = S.products.findIndex((p) => p.id === d.id);
      if (idx >= 0) S.products[idx] = d; else S.products.push(d);
      dlg.close();
      renderView();
      toast(isNew ? 'Mahsulot qo‘shildi — endi “Saqlash”ni bosing' : 'O‘zgarishlar qo‘llandi — “Saqlash”ni unutmang');
    });

    render();
    const d0Snapshot = clone(d);
    if (isNew) setTimeout(() => form.elements.name.focus(), 50);
  }

  // ------------------------------------------------------------------ categories
  function renderCategories() {
    const view = $('#view');
    const count = (id, vis) => S.products.filter((p) => p.categoryId === id && (!vis || p.visible)).length;
    view.innerHTML = String(html`
      <div class="head"><h2>Turkumlar</h2><button class="btn btn--red" data-act="newcat" type="button">${icon('plus')}Yangi turkum</button></div>
      <p class="hint" style="margin:-6px 0 14px">Saytda faqat yoqilgan va kamida bitta ko‘rinadigan mahsuloti bor turkumlar chiqadi. Tartibni ↑ ↓ bilan o‘zgartiring.</p>
      <div class="clist">${S.categories.map((c, i) => html`<div class="card crow" data-id="${c.id}">
        ${imgTag(c.image, '', c.name.uz)}
        <div><b>${c.name.uz}</b><span>${count(c.id, true)} ta saytda · jami ${count(c.id)} ta${c.visible === false ? ' · o‘chirilgan' : count(c.id, true) ? '' : ' · saytda ko‘rinmaydi (mahsulot yo‘q)'}</span></div>
        <div class="crow__ctrl">
          <label class="toggle" title="Yoqilgan"><input type="checkbox" data-cvis ${c.visible !== false ? 'checked' : ''}><span class="toggle__ui"></span></label>
          <button class="btn btn--icon btn--ghost" data-c="up" type="button" ${i === 0 ? 'disabled' : ''} title="Yuqoriga">${icon('up')}</button>
          <button class="btn btn--icon btn--ghost" data-c="down" type="button" ${i === S.categories.length - 1 ? 'disabled' : ''} title="Pastga">${icon('down')}</button>
          <button class="btn btn--sm" data-c="edit" type="button">${icon('edit')}Tahrirlash</button>
          <button class="btn btn--icon btn--ghost btn--danger" data-c="del" type="button" title="O‘chirish">${icon('trash')}</button>
        </div></div>`)}</div>`);
    view.querySelector('[data-act="newcat"]').addEventListener('click', () => openCategoryEditor(null));
    view.querySelector('.clist').addEventListener('change', (e) => {
      if (!e.target.matches('[data-cvis]')) return;
      const c = S.categories.find((x) => x.id === Number(e.target.closest('[data-id]').dataset.id));
      c.visible = e.target.checked;
      renderCategories(); renderSavebar();
    });
    view.querySelector('.clist').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-c]');
      if (!b) return;
      const id = Number(b.closest('[data-id]').dataset.id);
      const i = S.categories.findIndex((x) => x.id === id);
      const c = S.categories[i];
      if (b.dataset.c === 'up' && i > 0) [S.categories[i - 1], S.categories[i]] = [S.categories[i], S.categories[i - 1]];
      if (b.dataset.c === 'down' && i < S.categories.length - 1) [S.categories[i + 1], S.categories[i]] = [S.categories[i], S.categories[i + 1]];
      if (b.dataset.c === 'edit') return openCategoryEditor(c);
      if (b.dataset.c === 'del') {
        if (count(id)) { toast(`Avval bu turkumdagi ${count(id)} ta mahsulotni boshqa turkumga o‘tkazing yoki o‘chiring.`, 'bad'); return; }
        if (!(await confirmBox({ title: `“${c.name.uz}” turkumi o‘chirilsinmi?`, ok: 'O‘chirish', danger: true }))) return;
        S.categories.splice(i, 1);
      }
      renderCategories(); renderSavebar();
    });
  }

  function openCategoryEditor(cat) {
    const isNew = !cat;
    const d = clone(cat || { id: Math.max(0, ...S.categories.map((c) => c.id)) + 1, slug: '', visible: true, image: '', name: { uz: '', ru: '', en: '' }, desc: { uz: '', ru: '', en: '' } });
    const dlg = dialog(html`<div class="drawer__head"><h3>${isNew ? 'Yangi turkum' : d.name.uz}</h3><button class="btn btn--icon btn--ghost" data-x type="button">${icon('x')}</button></div>
      <form class="drawer__body" id="ce" novalidate></form>
      <div class="drawer__foot"><button class="btn" data-x type="button">Bekor qilish</button><button class="btn btn--dark" data-ok type="button">${icon('check')}Tayyor</button></div>`, { cls: 'drawer' });
    const form = $('#ce', dlg);
    form.addEventListener('submit', (e) => e.preventDefault());
    const render = () => {
      form.innerHTML = String(html`<section class="card sect"><h4>Nomi va tavsifi</h4>
        <div class="grid2">${Object.entries(LANGS).map(([k, v]) => html`<label class="label"><span>Nomi (${v})${k === 'uz' ? ' *' : ''}</span><input class="input" name="name_${k}" value="${d.name[k] || ''}"></label>`)}
        <label class="label"><span>URL</span><input class="input" name="slug" value="${d.slug}" placeholder="electric-forklifts"></label></div>
        ${Object.entries(LANGS).map(([k, v]) => html`<label class="label"><span>Tavsif (${v})</span><input class="input" name="desc_${k}" value="${d.desc[k] || ''}"></label>`)}
      </section>
      <section class="card sect"><h4>Rasm <small>— 3:2 nisbatdagi rasm eng yaxshi chiqadi</small></h4>
        ${d.image ? html`<div class="imgs"><div class="imgc">${imgTag(d.image, '', '')}</div></div>` : ''}
        <label class="drop">${icon('upload')}Rasm tanlash<input type="file" accept="image/*" hidden data-file></label>
      </section>`);
    };
    const sync = () => {
      const f = form.elements;
      for (const k of Object.keys(LANGS)) { d.name[k] = f['name_' + k].value.trim(); d.desc[k] = f['desc_' + k].value.trim(); }
      d.slug = f.slug.value.trim().toLowerCase();
    };
    form.addEventListener('change', async (e) => {
      if (!e.target.matches('[data-file]') || !e.target.files[0]) return;
      sync();
      try { d.image = await processImage(e.target.files[0], 'categories/' + (slugify(d.slug || d.name.uz) || 'category')); } catch (err) { toast(err.message, 'bad'); }
      render();
    });
    $$('[data-x]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
    $('[data-ok]', dlg).addEventListener('click', () => {
      sync();
      if (!d.name.uz) return toast('Nomini (UZ) kiriting', 'bad');
      if (!d.slug) d.slug = slugify(d.name.en || d.name.uz);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) return toast('URL faqat lotin kichik harflar, raqamlar va “-”', 'bad');
      if (S.categories.some((c) => c.id !== d.id && c.slug === d.slug)) return toast('Bu URL band', 'bad');
      const i = S.categories.findIndex((c) => c.id === d.id);
      if (i >= 0) S.categories[i] = d; else S.categories.push(d);
      dlg.close();
      renderView();
    });
    render();
  }

  // ------------------------------------------------------------------ settings
  function renderSettings() {
    const s = S.site;
    s.address = { uz: '', ru: '', en: '', ...s.address };
    s.hours = { uz: '', ru: '', en: '', ...s.hours };
    s.announcement = { enabled: false, uz: '', ru: '', en: '', ...s.announcement };
    s.geo = s.geo || { lat: '', lng: '' };
    const view = $('#view');
    const L = Object.entries(LANGS);
    view.innerHTML = String(html`<div class="head"><h2>Kontaktlar va sozlamalar</h2></div>
      <form id="st">
      <section class="card form-card"><h3>Telefon va aloqa</h3><div class="grid2">
        <label class="label"><span>Asosiy telefon</span><input class="input" name="phone" value="${s.phone}"></label>
        <label class="label"><span>Qo‘shimcha telefon <small>(ixtiyoriy)</small></span><input class="input" name="phone2" value="${s.phone2 || ''}"></label>
        <label class="label"><span>Email</span><input class="input" name="email" type="email" value="${s.email}"></label>
        <label class="label"><span>WhatsApp raqami <small>(faqat raqamlar, 998…)</small></span><input class="input" name="whatsapp" value="${s.whatsapp || ''}"></label>
        <label class="label"><span>Telegram havolasi</span><input class="input" name="telegram" value="${s.telegram || ''}" placeholder="https://t.me/…"></label>
        <label class="label"><span>Instagram havolasi</span><input class="input" name="instagram" value="${s.instagram || ''}" placeholder="https://instagram.com/…"></label>
      </div></section>
      <section class="card form-card"><h3>Manzil va ish vaqti</h3><div class="grid2">
        ${L.map(([k, v]) => html`<label class="label"><span>Manzil (${v})</span><input class="input" name="address_${k}" value="${s.address[k]}"></label>`)}
        ${L.map(([k, v]) => html`<label class="label"><span>Ish vaqti (${v}) <small>masalan: Du–Sha 9:00–18:00</small></span><input class="input" name="hours_${k}" value="${s.hours[k]}"></label>`)}
        <label class="label"><span>Xarita: kenglik (lat)</span><input class="input" name="lat" value="${s.geo.lat}"></label>
        <label class="label"><span>Xarita: uzunlik (lng)</span><input class="input" name="lng" value="${s.geo.lng}"></label>
      </div><p class="hint">Koordinatani Google Maps’da joyni o‘ng tugma bilan bosib nusxalash mumkin.</p></section>
      <section class="card form-card"><h3>Saytning tepasidagi e’lon</h3>
        <label class="toggle"><input type="checkbox" name="ann_on" ${s.announcement.enabled ? 'checked' : ''}><span class="toggle__ui"></span>E’lonni ko‘rsatish (masalan aksiya yoki bayram ish tartibi)</label>
        <div class="grid2">${L.map(([k, v]) => html`<label class="label ${k === 'en' ? 'span2' : ''}"><span>E’lon matni (${v})</span><input class="input" name="ann_${k}" value="${s.announcement[k]}"></label>`)}</div>
      </section>
      </form>`);
    $('#st').addEventListener('submit', (e) => e.preventDefault());
    $('#st').addEventListener('input', () => {
      const f = $('#st').elements;
      s.phone = f.phone.value.trim();
      s.phone2 = f.phone2.value.trim();
      s.email = f.email.value.trim();
      s.whatsapp = f.whatsapp.value.replace(/\D/g, '');
      s.telegram = f.telegram.value.trim();
      s.instagram = f.instagram.value.trim();
      for (const [k] of L) {
        s.address[k] = f['address_' + k].value.trim();
        s.hours[k] = f['hours_' + k].value.trim();
        s.announcement[k] = f['ann_' + k].value.trim();
      }
      s.announcement.enabled = f.ann_on.checked;
      const lat = parseFloat(f.lat.value), lng = parseFloat(f.lng.value);
      s.geo = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
      renderSavebar();
    });
  }

  // ------------------------------------------------------------------ save (one commit)
  function referencedUploads(products, categories) {
    const set = new Set();
    products.forEach((p) => p.images.forEach((x) => x.startsWith('assets/uploads/') && set.add(x)));
    categories.forEach((c) => c.image && c.image.startsWith('assets/uploads/') && set.add(c.image));
    return set;
  }

  async function save() {
    if (S.saving) return;
    const list = changes();
    if (!list.length) return;
    const okGo = await confirmBox({ title: 'Saytga chiqarilsinmi?', text: 'Quyidagi o‘zgarishlar saqlanadi va sayt 1–2 daqiqada yangilanadi:', list, ok: 'Saqlash va chiqarish' });
    if (!okGo) return;

    // stamp the date on edited products
    const changedIds = changedProductIds();
    S.products.forEach((p) => { if (changedIds.has(p.id)) p.updatedAt = today(); });

    const files = {
      products: serialize(S.products),
      categories: serialize(S.categories),
      site: serialize(S.site),
    };
    const nowRefs = referencedUploads(S.products, S.categories);
    const wasRefs = referencedUploads(JSON.parse(S.original.products), JSON.parse(S.original.categories));
    const newUploads = [...nowRefs].filter((p) => S.uploads.has(p));
    const removed = [...wasRefs].filter((p) => !nowRefs.has(p));

    S.saving = true;
    renderSavebar();
    try {
      if (S.demo) {
        await new Promise((r) => setTimeout(r, 600));
        console.log('[demo] would commit', { files, newUploads, removed });
        dialog(html`<div class="dlg__body"><h3>Demo: commit tayyor</h3><p>Haqiqiy rejimda quyidagilar GitHub’ga yoziladi:</p>
          <ul class="changes">${Object.entries(CONFIG.files).filter(([k]) => files[k] !== S.original[k]).map(([, p]) => html`<li>${p}</li>`)}
          ${newUploads.map((p) => html`<li>${p} (${kb(S.uploads.get(p).after)})</li>`)}${removed.map((p) => html`<li>o‘chiriladi: ${p}</li>`)}</ul></div>
          <div class="dlg__foot"><button class="btn btn--dark" type="button" onclick="this.closest('dialog').close()">OK</button></div>`);
        S.original = { ...S.original, ...files };
      } else {
        const sha = await commit(files, newUploads, removed, list);
        S.original = { ...S.original, ...files };
        S.baseSha = sha;
        trackDeploy(sha);
      }
      for (const p of newUploads) { /* keep object URLs alive for previews until reload */ S.uploads.get(p).committed = true; }
      toast('Saqlandi ✓', 'ok');
    } catch (err) {
      console.error(err);
      if (err.conflict) toast(err.message, 'bad');
      else toast('Saqlab bo‘lmadi: ' + (err.status === 403 || err.status === 404 ? 'tokenda “Contents: Read and write” ruxsati yo‘q' : err.message), 'bad');
    } finally {
      S.saving = false;
      renderView();
    }
  }

  async function commit(files, newUploads, removed, summary, attempt = 1) {
    const ref = await gh(`${repoPath}/git/ref/heads/${CONFIG.branch}`);
    const head = ref.object.sha;
    if (head !== S.baseSha) {
      // someone else committed meanwhile — make sure they did not change the same data
      for (const [k, path] of Object.entries(CONFIG.files)) {
        if (files[k] === S.original[k]) continue;
        const remote = await readFileAt(path, head);
        if (remote !== S.original[k]) {
          const e = new Error('Ma’lumotlar boshqa joyda (boshqa qurilma yoki odam) o‘zgartirilgan. Sahifani yangilab, qaytadan kiriting.');
          e.conflict = true;
          throw e;
        }
      }
    }
    const headCommit = await gh(`${repoPath}/git/commits/${head}`);
    const tree = [];
    for (const [k, path] of Object.entries(CONFIG.files)) {
      if (files[k] !== S.original[k]) tree.push({ path, mode: '100644', type: 'blob', content: files[k] });
    }
    for (const path of newUploads) {
      const up = S.uploads.get(path);
      if (!up.blobSha) {
        const b = await gh(`${repoPath}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: await blobToB64(up.blob), encoding: 'base64' }) });
        up.blobSha = b.sha;
      }
      tree.push({ path, mode: '100644', type: 'blob', sha: up.blobSha });
    }
    if (removed.length) {
      const existing = await gh(`${repoPath}/git/trees/${headCommit.tree.sha}?recursive=1`);
      const have = new Set(existing.tree.map((x) => x.path));
      removed.filter((p) => have.has(p)).forEach((path) => tree.push({ path, mode: '100644', type: 'blob', sha: null }));
    }
    const newTree = await gh(`${repoPath}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: headCommit.tree.sha, tree }) });
    const title = summary.length === 1 ? summary[0] : `${summary.length} ta o‘zgarish`;
    const message = `Admin: ${title}`.slice(0, 120) + (summary.length > 1 ? '\n\n' + summary.map((x) => '- ' + x).join('\n') : '');
    const c = await gh(`${repoPath}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: newTree.sha, parents: [head] }) });
    try {
      await gh(`${repoPath}/git/refs/heads/${CONFIG.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha, force: false }) });
    } catch (err) {
      if (err.status === 422 && attempt < 3) return commit(files, newUploads, removed, summary, attempt + 1);
      throw err;
    }
    return c.sha;
  }

  // ------------------------------------------------------------------ deploy status
  let deployTimer = null;
  function trackDeploy(sha) {
    clearTimeout(deployTimer);
    let box = $('.deploy');
    if (!box) { box = document.createElement('div'); box.className = 'deploy'; document.body.appendChild(box); }
    const show = (cls, title, text, link) => {
      box.className = 'deploy ' + cls;
      box.innerHTML = String(html`<button class="btn btn--icon btn--ghost btn--sm x" type="button" aria-label="Yopish">${icon('x')}</button><b>${cls === 'is-busy' ? raw('<span class="spin"></span>') : ''}${title}</b><p>${text}${link ? html` <a href="${link}" target="_blank" rel="noopener">Batafsil</a>` : ''}</p>`);
      $('.x', box).onclick = () => { clearTimeout(deployTimer); box.remove(); };
    };
    show('is-busy', 'Sayt yangilanmoqda…', 'O‘zgarishlar saqlandi. Sayt odatda 1–2 daqiqada yangilanadi.');
    const started = Date.now();
    const poll = async () => {
      try {
        const r = await gh(`${repoPath}/actions/runs?head_sha=${sha}&per_page=5`);
        const run = r.workflow_runs && r.workflow_runs[0];
        if (run && run.status === 'completed') {
          if (run.conclusion === 'success') show('is-ok', 'Saytda yangilandi ✓', 'Agar eski holat ko‘rinsa, sahifani yangilang (Ctrl+F5).', '/');
          else show('is-bad', 'Saytni yangilashda xatolik', 'Ma’lumotlar saqlangan, lekin sayt yig‘ilmadi. Dasturchiga xabar bering.', run.html_url);
          return;
        }
        if (run) show('is-busy', run.status === 'queued' ? 'Navbatda…' : 'Sayt yig‘ilmoqda…', 'Bir oz kuting, sahifani yopsangiz ham jarayon davom etadi.');
      } catch (err) {
        if (err.status === 403 || err.status === 404) {
          show('is-ok', 'Saqlandi ✓', 'Sayt 1–2 daqiqada yangilanadi. (Holatni ko‘rish uchun tokenga “Actions: Read” ruxsatini bering.)');
          return;
        }
      }
      if (Date.now() - started < 8 * 60 * 1000) deployTimer = setTimeout(poll, 6000);
      else show('is-ok', 'Saqlandi', 'Sayt yangilanishi odatdagidan uzoq davom etmoqda — birozdan so‘ng tekshiring.');
    };
    deployTimer = setTimeout(poll, 4000);
  }

  // ------------------------------------------------------------------ boot
  (async function boot() {
    const saved = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    if (!saved) return renderLogin();
    S.token = saved;
    try {
      await signIn();
    } catch (err) {
      S.token = null;
      if (err.status === 401) { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); }
      renderLogin(err.status === 401 ? 'Token muddati tugagan yoki bekor qilingan. Yangisini kiriting.' : 'Yuklab bo‘lmadi: ' + err.message);
    }
  })();
})();
