/* HELI Uzbekistan — progressive enhancements. The site works without JS; this adds
   menus, quote form, catalog filters and the photo viewer. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var lang = document.documentElement.lang || 'uz';
  var MSG = {
    uz: { err: 'Yuborib bo‘lmadi. Iltimos, qo‘ng‘iroq qiling yoki Telegram orqali yozing.', name: 'Ismingizni kiriting', phone: 'Telefon raqamni to‘liq kiriting', consent: 'Roziligingizni belgilang', sending: 'Yuborilmoqda…' },
    ru: { err: 'Не удалось отправить. Пожалуйста, позвоните или напишите в Telegram.', name: 'Введите имя', phone: 'Введите номер полностью', consent: 'Отметьте согласие', sending: 'Отправка…' },
    en: { err: 'Could not send. Please call us or write on Telegram.', name: 'Enter your name', phone: 'Enter the full phone number', consent: 'Please tick the consent box', sending: 'Sending…' }
  }[lang] || {};

  // ---------- remember language choice ----------
  $$('[data-setlang]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('heli-lang', a.getAttribute('data-setlang')); } catch (e) {} });
  });

  // ---------- header ----------
  var hdr = $('[data-hdr]');
  var onScroll = function () { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = $('.burger');
  var nav = $('#site-nav');
  function setMenu(open) {
    if (!burger || !nav) return;
    burger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }
  if (burger) burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // ---------- dialogs ----------
  function openDialog(d) {
    if (!d) return;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    document.documentElement.style.overflow = 'hidden';
  }
  function closeDialog(d) {
    if (!d) return;
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  }
  $$('dialog').forEach(function (d) {
    d.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-close]')) closeDialog(d);
    });
  });

  // ---------- quote modal ----------
  var modal = $('#quote-modal');
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-quote]');
    if (!btn || !modal) return;
    e.preventDefault();
    var form = $('form', modal);
    resetForm(form);
    var product = btn.getAttribute('data-quote') || '';
    form.elements.product.value = product;
    var waText = { uz: 'Assalomu alaykum! ', ru: 'Здравствуйте! ', en: 'Hello! ' }[lang] + (product || '');
    $$('[data-fast] .cbtn--wa', modal).forEach(function (a) {
      a.href = a.href.split('?')[0] + (product ? '?text=' + encodeURIComponent(waText) : '');
    });
    openDialog(modal);
    setTimeout(function () { (form.elements.name || form).focus(); }, 60);
  });

  function resetForm(form) {
    if (!form) return;
    form.classList.remove('is-done');
    $('.qform__error', form).hidden = true;
    $$('.is-invalid', form).forEach(function (el) { el.classList.remove('is-invalid'); });
    $('.qform__done', form).hidden = true;
  }

  // ---------- phone mask (+998 XX XXX XX XX) ----------
  function formatPhone(v) {
    var d = v.replace(/\D/g, '');
    if (d.indexOf('998') !== 0) d = '998' + d.replace(/^998/, '');
    var l = d.slice(3, 12);
    var parts = [l.slice(0, 2), l.slice(2, 5), l.slice(5, 7), l.slice(7, 9)].filter(Boolean);
    return '+998 ' + parts.join(' ');
  }
  $$('input[name="phone"]').forEach(function (inp) {
    inp.addEventListener('input', function () { inp.value = formatPhone(inp.value); });
    inp.addEventListener('focus', function () { if (!inp.value.trim()) inp.value = '+998 '; });
  });

  // ---------- quote form submit (EmailJS REST API) ----------
  var ejs = {};
  try { ejs = JSON.parse(document.body.getAttribute('data-emailjs') || '{}'); } catch (e) {}
  $$('form.qform').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var err = $('.qform__error', form);
      var fail = function (msg, field) {
        err.textContent = msg; err.hidden = false;
        if (field) { field.closest('.field') && field.closest('.field').classList.add('is-invalid'); field.focus(); }
      };
      $$('.is-invalid', form).forEach(function (el) { el.classList.remove('is-invalid'); });
      err.hidden = true;
      if (f.website.value) return; // bot
      if (!f.name.value.trim()) return fail(MSG.name, f.name);
      var digits = f.phone.value.replace(/\D/g, '');
      if (digits.length !== 12) return fail(MSG.phone, f.phone);
      if (!f.consent.checked) return fail(MSG.consent);

      var btn = $('button[type="submit"]', form);
      var label = $('span', btn);
      var old = label.textContent;
      btn.disabled = true; label.textContent = MSG.sending;
      var params = {
        title: f.product.value || 'Website request',
        product: f.product.value || '—',
        fname: f.name.value.trim(),
        company: f.company.value.trim(),
        phone: f.phone.value.trim(),
        city: f.city.value.trim(),
        email: f.email.value.trim(),
        message: f.message.value.trim(),
        page: location.href,
        lang: lang
      };
      fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service_id: ejs.serviceId, template_id: ejs.templateId, user_id: ejs.publicKey, template_params: params })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        form.classList.add('is-done');
        $('.qform__done', form).hidden = false;
        form.reset();
        f.phone.value = '+998 ';
        if (window.gtag) window.gtag('event', 'generate_lead', { item_name: params.product });
      }).catch(function () {
        fail(MSG.err);
      }).then(function () {
        btn.disabled = false; label.textContent = old;
      });
    });
  });

  // ---------- catalog filters ----------
  var cat = $('[data-catalog]');
  if (cat) initCatalog(cat);

  function initCatalog(form) {
    var grid = $('[data-grid]', form);
    var cards = $$('.pcard', grid);
    cards.forEach(function (c, i) { c._i = i; });
    var resultsEl = $('[data-results]', form);
    var empty = $('[data-empty]', form);
    var tpl = [];
    try { tpl = JSON.parse(form.getAttribute('data-results-tpl')); } catch (e) {}
    var panel = $('#filters', form);
    var scrim = null;
    var ORDER = { in_stock: 0, arriving: 1, on_order: 2, out_of_stock: 3 };

    function plural(n) {
      var f = tpl;
      if (!f.length) return String(n);
      var s;
      if (lang === 'ru') {
        var m10 = n % 10, m100 = n % 100;
        s = (m10 === 1 && m100 !== 11) ? f[0] : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) ? f[1] : f[2];
      } else if (lang === 'en') s = n === 1 ? f[0] : f[1];
      else s = f[0];
      return s.replace('{n}', n);
    }
    function val(name) {
      var el = form.elements[name];
      if (!el) return '';
      if (el.type === 'checkbox') return el.checked ? '1' : '';
      return el.value || '';
    }
    function setVal(name, v) {
      var el = form.elements[name];
      if (!el) return;
      if (el.type === 'checkbox') el.checked = v === '1';
      else if (el.length && !el.tagName) { $$('input[name="' + name + '"]', form).forEach(function (r) { r.checked = r.value === v; }); }
      else el.value = v;
    }

    var params = new URLSearchParams(location.search);
    // The old "in stock only" switch became its own page.
    if (params.get('stock') === '1') { location.replace((lang === 'uz' ? '' : '/' + lang) + '/in-stock/'); return; }
    ['q', 'cat', 'drive', 'cap', 'sort'].forEach(function (k) { if (params.has(k)) setVal(k, params.get(k)); });

    function apply() {
      var q = val('q').trim().toLowerCase().replace(/\s+/g, ' ');
      var c = val('cat'), drive = val('drive'), cap = val('cap'), sort = val('sort') || 'default';
      var range = cap ? cap.split('-').map(Number) : null;
      var shown = 0;
      cards.forEach(function (el) {
        var d = el.dataset;
        var ok = true;
        if (q) {
          var hay = d.name + ' ' + d.name.replace(/[\s-]/g, '');
          ok = q.split(' ').every(function (w) { return hay.indexOf(w) !== -1 || hay.indexOf(w.replace(/[\s-]/g, '')) !== -1; });
        }
        if (ok && c) ok = d.cat === c;
        if (ok && drive) ok = d.drive === drive;
        if (ok && range) {
          var mn = parseFloat(d.capmin), mx = parseFloat(d.capmax);
          ok = !isNaN(mn) && mx >= range[0] && mn < range[1];
        }
        el.classList.toggle('is-hidden', !ok);
        if (ok) shown++;
      });
      var sorted = cards.slice().sort(function (a, b) {
        var ca = parseFloat(a.dataset.capmax) || 0, cb = parseFloat(b.dataset.capmax) || 0;
        if (sort === 'cap-asc') return ca - cb || a._i - b._i;
        if (sort === 'cap-desc') return cb - ca || a._i - b._i;
        if (sort === 'name') return a.dataset.name.localeCompare(b.dataset.name);
        return (ORDER[a.dataset.stock] - ORDER[b.dataset.stock]) || a._i - b._i;
      });
      sorted.forEach(function (el) { grid.appendChild(el); });
      resultsEl.textContent = plural(shown);
      empty.hidden = shown !== 0;
      grid.hidden = shown === 0;

      var out = new URLSearchParams();
      if (q) out.set('q', val('q').trim());
      if (c) out.set('cat', c);
      if (drive) out.set('drive', drive);
      if (cap) out.set('cap', cap);
      if (sort !== 'default') out.set('sort', sort);
      var qs = out.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }

    var timer;
    form.addEventListener('input', function (e) {
      clearTimeout(timer);
      timer = setTimeout(apply, e.target.name === 'q' ? 120 : 0);
    });
    form.addEventListener('change', apply);
    form.addEventListener('reset', function () { setTimeout(function () { setVal('sort', 'default'); apply(); }, 0); });

    function drawer(open) {
      if (!panel) return;
      panel.classList.toggle('is-open', open);
      if (open) {
        scrim = document.createElement('div');
        scrim.className = 'scrim';
        scrim.addEventListener('click', function () { drawer(false); });
        document.body.appendChild(scrim);
        document.documentElement.style.overflow = 'hidden';
      } else {
        if (scrim) scrim.remove();
        scrim = null;
        document.documentElement.style.overflow = '';
      }
    }
    $$('[data-filters-open]', form).forEach(function (b) { b.addEventListener('click', function () { drawer(true); }); });
    $$('[data-filters-close]', form).forEach(function (b) { b.addEventListener('click', function () { drawer(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && scrim) drawer(false); });

    apply();
  }

  // ---------- product gallery & lightbox ----------
  var lb = $('[data-lightbox]');
  var lbImg = lb && $('[data-lightbox-img]', lb);
  var gallery = $('[data-gallery]');
  var srcs = [];
  var idx = 0;
  if (gallery) {
    var main = $('.gallery__img', gallery);
    var thumbs = $$('.gallery__thumb', gallery);
    srcs = thumbs.length ? thumbs.map(function (t) { return t.getAttribute('data-src'); }) : [main.getAttribute('src')];
    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        idx = i;
        main.src = srcs[i];
        thumbs.forEach(function (x) { x.classList.toggle('is-active', x === t); });
      });
    });
    $('[data-zoom]', gallery).addEventListener('click', function () { showLb(idx); });
  }
  var cert = $('[data-cert]');
  if (cert) {
    srcs = [$('img', cert).getAttribute('src')];
    cert.addEventListener('click', function () { showLb(0); });
  }
  function showLb(i) {
    if (!lb) return;
    idx = (i + srcs.length) % srcs.length;
    lbImg.src = srcs[idx];
    if (!lb.open) openDialog(lb);
  }
  if (lb) {
    var prev = $('[data-prev]', lb), next = $('[data-next]', lb);
    if (prev) prev.addEventListener('click', function (e) { e.stopPropagation(); showLb(idx - 1); });
    if (next) next.addEventListener('click', function (e) { e.stopPropagation(); showLb(idx + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') showLb(idx - 1);
      if (e.key === 'ArrowRight') showLb(idx + 1);
    });
  }
})();
