/* RAMON MEBLE — site behaviour (no dependencies) */
(() => {
  'use strict';
  const ENDPOINT = 'https://proud-sun-5a75.ramon-zakaz.workers.dev';
  const CART_KEY = 'ramon_quote_v1';
  const BASE = document.documentElement.dataset.base || '';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- analytics helpers ---------------- */
  const track = (event, data = {}) => {
    try { (window.dataLayer = window.dataLayer || []).push({ event, ...data }); } catch (e) { /* noop */ }
  };
  const fbLead = (name, category) => {
    try { if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: name, content_category: category }); } catch (e) { /* noop */ }
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track="phone"]');
    if (a) track('phone_click', { location: location.pathname });
  });

  /* ---------------- header ---------------- */
  const header = $('[data-header]');
  const overHero = header && header.hasAttribute('data-over');
  let lastY = scrollY;
  const mbar = $('[data-mbar]');
  const onScroll = () => {
    const y = scrollY;
    if (header) {
      if (overHero) header.classList.toggle('header--over', y < 40 && !body.classList.contains('menu-open'));
      const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
      if (goingDown && y > 420 && !body.classList.contains('menu-open')) header.classList.add('header--hidden');
      else if (goingUp || y < 100) header.classList.remove('header--hidden');
    }
    if (mbar) mbar.classList.toggle('is-visible', y > 520);
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- mobile menu ---------------- */
  const burger = $('[data-burger]');
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    burger && burger.setAttribute('aria-expanded', String(open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    onScroll();
  };
  burger && burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  $$('[data-mmenu] a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  /* ---------------- reveal on scroll ---------------- */
  const revealEls = $$('.reveal, .reveal-img');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
    revealEls.forEach((el) => io.observe(el));
  } else revealEls.forEach((el) => el.classList.add('is-in'));

  /* ---------------- hero video ---------------- */
  const hv = $('[data-hero-video]');
  if (hv) {
    const mobile = matchMedia('(max-width: 699px)').matches;
    if (mobile) hv.poster = BASE + '/assets/img/brand/hero-poster-m-720.webp';
    const saveData = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
    if (!reduced && !saveData) {
      const start = () => {
        hv.src = mobile ? hv.dataset.srcMobile : hv.dataset.srcDesktop;
        hv.preload = 'auto';
        const p = hv.play();
        if (p && p.catch) p.catch(() => {});
      };
      if (document.readyState === 'complete') setTimeout(start, 300);
      else addEventListener('load', () => setTimeout(start, 300), { once: true });
    }
  }

  /* ---------------- overlay system (modals + drawer) ---------------- */
  const overlay = $('[data-overlay]');
  let openEl = null, lastFocus = null;
  const focusables = (el) => $$('a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', el).filter((x) => x.offsetParent !== null || x === document.activeElement);
  const openLayer = (el) => {
    if (!el) return;
    if (openEl && openEl !== el) closeLayer(true);
    setMenu(false);
    lastFocus = document.activeElement;
    openEl = el;
    el.classList.add('is-open');
    overlay.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
    setTimeout(() => { const f = focusables(el).find((x) => x.tagName === 'INPUT') || focusables(el)[0]; f && f.focus({ preventScroll: true }); }, 60);
  };
  const closeLayer = (silent) => {
    if (!openEl) return;
    openEl.classList.remove('is-open');
    overlay.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    const done = openEl.querySelector('.lead-wrap.is-sent');
    if (done) setTimeout(() => resetForm(done), 400);
    openEl = null;
    if (!silent && lastFocus) lastFocus.focus({ preventScroll: true });
  };
  overlay && overlay.addEventListener('click', () => closeLayer());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (lb && lb.classList.contains('is-open')) closeLb(); else if (openEl) closeLayer(); else if (body.classList.contains('menu-open')) setMenu(false); }
    if (e.key === 'Tab' && openEl) {
      const f = focusables(openEl); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('click', (e) => {
    const close = e.target.closest('[data-close]');
    if (close) { closeLayer(); return; }
    const m = e.target.closest('[data-modal]');
    if (m) {
      e.preventDefault();
      const box = $(`[data-modal-box="${m.dataset.modal}"]`);
      const ctx = m.dataset.context || '';
      if (box) {
        const slot = $('[data-modal-product]', box);
        if (slot) slot.innerHTML = ctx ? `<div class="modal__product"><span>Щодо:</span> <b>${escapeHtml(ctx)}</b></div>` : '';
        box.dataset.context = ctx;
        const hidden = $('input[name="product"]', box);
        if (hidden) hidden.value = ctx;
      }
      openLayer(box);
      track('modal_open', { modal: m.dataset.modal, location: location.pathname });
      return;
    }
    if (e.target.closest('[data-cart-open]')) { e.preventDefault(); openCart(); }
  });
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- cart / quote ---------------- */
  const drawer = $('[data-drawer]');
  const readCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } };
  let cart = readCart();
  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { /* private mode */ } renderCart(); };
  const countEls = $$('[data-cart-count]');
  const cartQty = () => cart.reduce((n, i) => n + i.qty, 0);
  const hintFor = (list) => {
    const n = (re) => list.filter((i) => re.test(i.name.toLowerCase())).reduce((a, i) => a + i.qty, 0);
    const bed = n(/ліжко/), tumb = n(/приліжков|тумба приліжков/), kom = n(/^комод/), wr = n(/^шафа/);
    if (!list.length) return '';
    if (bed && !tumb) return 'Ліжко — чудова основа 🛏️ Для завершеного вигляду додайте приліжкові тумби, а за потреби — комод і шафу.';
    if (tumb === 1 && !kom) return 'Приліжкова тумба — гарний вибір ✨ Комплект можна доповнити другою тумбою та комодом.';
    if (tumb >= 2 && !kom && !wr) return 'Дві приліжкові тумби вже формують відчуття комплекту ✨ Наступним кроком можна додати комод.';
    if (kom && !tumb) return 'Чудово, комод уже є 👌 Додайте приліжкові тумби — і відчуття комплекту зʼявиться одразу.';
    if (wr && !kom && !tumb) return 'Шафа формує основу комплекту. Для цілісного вигляду можна додати комод, а далі — приліжкові тумби.';
    if (tumb && kom && !wr) return 'З тумбами та комодом спальня вже виглядає цілісно ✨ Шафа стане логічним завершенням комплекту.';
    if (tumb && kom && wr) return 'Комплект виглядає завершено 😍 Для деталей можна розглянути туалетний столик, консоль або ТВ-тумбу.';
    return 'За потреби підкажемо варіант базового комплекту — дві приліжкові тумби, комод і шафа ✨';
  };
  function renderCart() {
    const q = cartQty();
    countEls.forEach((el) => { el.textContent = q; el.classList.toggle('is-visible', q > 0); });
    $$('[data-add]').forEach((b) => {
      let d; try { d = JSON.parse(b.dataset.add); } catch (e) { return; }
      const inCart = cart.some((i) => i.id === d.id && i.series === d.series);
      b.classList.toggle('is-added', inCart);
      const lbl = $('[data-add-label]', b);
      if (lbl) lbl.textContent = inCart ? 'У прорахунку' : 'Додати до прорахунку';
    });
    if (!drawer) return;
    const list = $('[data-cart-list]', drawer);
    const hint = $('[data-cart-hint]', drawer);
    if (!cart.length) {
      list.innerHTML = `<div class="cart-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5"/></svg><b style="color:var(--text)">Прорахунок поки порожній</b><p class="small">Додайте вироби кнопкою «+» — або просто залиште контакти нижче, і менеджер допоможе з вибором.</p><a class="btn btn--ghost btn--sm" href="${BASE}/furniture/">Переглянути колекції</a></div>`;
      hint.hidden = true;
    } else {
      list.innerHTML = cart.map((i, idx) => `<div class="cart-item">
        <a href="${i.url}"><img src="${i.img}" alt="" width="76" height="76" loading="lazy"></a>
        <div><a class="cart-item__name" href="${i.url}">${escapeHtml(i.name)}</a>${i.variant ? `<div class="cart-item__meta">${escapeHtml(i.variant)}</div>` : ''}
          <div class="qty"><button type="button" data-q="${idx}" data-d="-1" aria-label="Зменшити кількість">−</button><span>${i.qty}</span><button type="button" data-q="${idx}" data-d="1" aria-label="Збільшити кількість">+</button></div></div>
        <button class="cart-item__rm" type="button" data-rm="${idx}" aria-label="Видалити ${escapeHtml(i.name)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg></button>
      </div>`).join('');
      hint.textContent = hintFor(cart);
      hint.hidden = !hint.textContent;
    }
  }
  drawer && drawer.addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]');
    if (q) { const i = cart[+q.dataset.q]; i.qty = Math.max(1, Math.min(20, i.qty + +q.dataset.d)); saveCart(); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) { cart.splice(+rm.dataset.rm, 1); saveCart(); }
  });
  const openCart = () => { renderCart(); openLayer(drawer); track('quote_open'); };
  const toast = $('[data-toast]');
  let toastT;
  const showToast = (text) => {
    if (!toast) return;
    $('[data-toast-text]', toast).textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('is-visible'), 3600);
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    e.preventDefault();
    let d; try { d = JSON.parse(b.dataset.add); } catch (err) { return; }
    const ex = cart.find((i) => i.id === d.id && i.series === d.series);
    const openAfter = b.hasAttribute('data-add-open');
    if (ex && !openAfter) { cart = cart.filter((i) => i !== ex); saveCart(); showToast('Видалено з прорахунку'); return; }
    if (!ex) { cart.push({ ...d, qty: 1 }); saveCart(); track('add_to_quote', { item_id: d.id, item_name: d.name }); }
    countEls.forEach((el) => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
    if (openAfter) openCart(); else showToast(`«${d.name.replace(/[«»]/g, '')}» додано до прорахунку`);
  });
  addEventListener('storage', (e) => { if (e.key === CART_KEY) { cart = readCart(); renderCart(); } });
  renderCart();

  /* ---------------- forms ---------------- */
  const digits = (v) => v.replace(/\D/g, '');
  const normPhone = (v) => {
    let d = digits(v);
    if (d.startsWith('380')) d = d.slice(3); else if (d.startsWith('80')) d = d.slice(2); else if (d.startsWith('0')) d = d.slice(1);
    return d.slice(0, 9);
  };
  const fmtPhone = (d) => [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
  $$('[data-phone]').forEach((inp) => {
    inp.addEventListener('input', () => { const d = normPhone(inp.value); inp.value = fmtPhone(d); inp.closest('.field').classList.remove('is-invalid'); });
    inp.addEventListener('paste', () => setTimeout(() => { inp.value = fmtPhone(normPhone(inp.value)); }, 0));
  });
  $$('input[required], textarea[required]').forEach((i) => i.addEventListener('input', () => i.closest('.field') && i.closest('.field').classList.remove('is-invalid')));
  const today = new Date(); const iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $$('[data-min-today]').forEach((i) => { i.min = iso; if (!i.value) i.value = iso; });
  $$('input[type=file]').forEach((f) => f.addEventListener('change', () => {
    const lbl = $('[data-file-label]', f.closest('.file-drop'));
    const file = f.files && f.files[0];
    if (!file) { lbl.textContent = 'Додайте фото кімнати'; return; }
    if (!/^image\//.test(file.type) || file.size > 10 * 1048576) { lbl.textContent = 'Оберіть фото до 10 МБ'; f.value = ''; return; }
    lbl.textContent = `✓ ${file.name}`;
  }));

  const validate = (form) => {
    let ok = true;
    $$('input[required], textarea[required]', form).forEach((i) => {
      const fld = i.closest('.field'); if (!fld) return;
      let bad = !i.value.trim();
      if (i.dataset.phone !== undefined) bad = normPhone(i.value).length !== 9;
      else if (i.type === 'email') bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim());
      else if (i.minLength > 0) bad = bad || i.value.trim().length < i.minLength;
      fld.classList.toggle('is-invalid', bad);
      if (bad && ok) { ok = false; i.focus(); }
    });
    return ok;
  };
  const methodText = (m) => (m === 'viber' ? 'Viber' : m === 'call' ? 'Дзвінок' : 'Telegram');
  function resetForm(wrap) {
    wrap.classList.remove('is-sent');
    const f = $('form', wrap); f && f.reset();
    $$('[data-min-today]', wrap).forEach((i) => { i.value = iso; });
    $$('[data-file-label]', wrap).forEach((l) => { l.textContent = 'Додайте фото кімнати'; });
  }
  async function send(form) {
    const type = form.dataset.lead;
    const fd = new FormData(form);
    const fullName = String(fd.get('fullName') || '').trim();
    const phoneNumber = '+380' + normPhone(String(fd.get('phone') || ''));
    const contactMethod = String(fd.get('contactMethod') || 'telegram');
    const source = form.dataset.source || '';
    const page = location.pathname;
    const layer = form.closest('[data-modal-box]');
    const context = (layer && layer.dataset.context) || '';
    let res;
    if (type === 'visualisation') {
      const out = new FormData();
      const product = String(fd.get('product') || context || '');
      out.append('type', 'visualisation'); out.append('fullName', fullName); out.append('phoneNumber', phoneNumber);
      out.append('name', fullName); out.append('phone', phoneNumber);
      out.append('contactMethod', contactMethod); out.append('contactMethodText', methodText(contactMethod));
      if (product) { out.append('product', product); out.append('productName', product); }
      const photo = fd.get('photo'); if (photo && photo.size) out.append('photo', photo, photo.name || 'photo.jpg');
      out.append('source', source); out.append('page', page);
      res = await fetch(ENDPOINT, { method: 'POST', body: out });
    } else {
      let payload = { type, fullName, phoneNumber, contactMethod, contactMethodText: methodText(contactMethod), source, page };
      if (type === 'online_showroom') { payload.preferredDate = fd.get('preferredDate'); payload.preferredTime = fd.get('preferredTime'); }
      if (type === 'cooperation') { payload = { type, fullName, phoneNumber, email: String(fd.get('email') || '').trim(), city: String(fd.get('city') || '').trim(), source, page }; }
      if (type === 'order') {
        const fromCart = source === 'cart';
        const list = fromCart ? cart : [];
        const lines = list.map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ''} — ${i.qty} шт`);
        const productsText = lines.length ? lines.join('\n') : (context ? `Цікавить: ${context}` : 'Товари не обрано — потрібна консультація та прорахунок');
        Object.assign(payload, {
          products: productsText,
          items: list.map((i) => ({ id: i.id, name: i.name, qty: i.qty, seriesKey: i.series, variant: i.variant || '', url: location.origin + i.url })),
          totalPrice: 0, currency: 'UAH', totalFormatted: '', bundleChoice: 'auto', bundleChoiceText: 'Авто',
        });
      }
      res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return type;
  }
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('form[data-lead]');
    if (!form) return;
    e.preventDefault();
    const wrap = form.closest('.lead-wrap');
    const status = $('.form-status', form);
    status && status.classList.remove('is-error');
    if (!validate(form) || wrap.classList.contains('is-loading')) return;
    wrap.classList.add('is-loading');
    $$('button[type=submit]', form).forEach((b) => { b.disabled = true; });
    try {
      const type = await send(form);
      wrap.classList.add('is-sent');
      const names = { order: ['order_form', 'order'], catalog: ['catalog_modal', 'catalog_request'], visualisation: ['visualisation_modal', 'visualisation_request'], online_showroom: ['online_showroom_modal', 'online_showroom_request'], cooperation: ['Cooperation form', 'cooperation'] };
      fbLead(...(names[type] || ['lead', type]));
      track('generate_lead', { form_type: type, form_source: form.dataset.source || '' });
      if (type === 'order' && form.dataset.source === 'cart') { cart = []; saveCart(); }
    } catch (err) {
      status && status.classList.add('is-error');
    } finally {
      wrap.classList.remove('is-loading');
      $$('button[type=submit]', form).forEach((b) => { b.disabled = false; });
    }
  });

  /* ---------------- gallery + lightbox ---------------- */
  const lb = $('[data-lightbox]');
  let lbList = [], lbI = 0;
  const lbShow = () => { $('[data-lb-img]', lb).src = lbList[lbI]; $('[data-lb-count]', lb).textContent = `${lbI + 1} / ${lbList.length}`; };
  const openLb = (list, i) => { lbList = list; lbI = i; lbShow(); lb.classList.add('is-open'); document.documentElement.style.overflow = 'hidden'; $('[data-lb-close]', lb).focus(); };
  function closeLb() { lb.classList.remove('is-open'); document.documentElement.style.overflow = openEl ? 'hidden' : ''; }
  if (lb) {
    $('[data-lb-close]', lb).addEventListener('click', closeLb);
    $('[data-lb-prev]', lb).addEventListener('click', () => { lbI = (lbI - 1 + lbList.length) % lbList.length; lbShow(); });
    $('[data-lb-next]', lb).addEventListener('click', () => { lbI = (lbI + 1) % lbList.length; lbShow(); });
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', (e) => { if (!lb.classList.contains('is-open')) return; if (e.key === 'ArrowLeft') $('[data-lb-prev]', lb).click(); if (e.key === 'ArrowRight') $('[data-lb-next]', lb).click(); });
  }
  $$('[data-gallery]').forEach((g) => {
    const strip = $('[data-strip]', g), slides = $$('.gallery__slide', g), thumbs = $$('[data-thumb]', g);
    const prev = $('[data-g-prev]', g), next = $('[data-g-next]', g), count = $('[data-g-count]', g);
    let i = 0;
    const go = (n) => {
      i = Math.max(0, Math.min(slides.length - 1, n));
      strip.style.transform = `translateX(${-i * 100}%)`;
      thumbs.forEach((t, k) => t.classList.toggle('is-active', k === i));
      const at = thumbs[i]; if (at) at.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      if (prev) prev.disabled = i === 0; if (next) next.disabled = i === slides.length - 1;
      if (count) count.textContent = `${i + 1} / ${slides.length}`;
      $$('video', g).forEach((v) => { if (!v.closest('.gallery__slide').isSameNode(slides[i])) v.pause(); });
    };
    if (slides.length < 2) { prev && (prev.hidden = true); next && (next.hidden = true); if (count) count.hidden = true; }
    prev && prev.addEventListener('click', () => go(i - 1));
    next && next.addEventListener('click', () => go(i + 1));
    thumbs.forEach((t) => t.addEventListener('click', () => go(+t.dataset.thumb)));
    const photos = slides.filter((s) => s.dataset.full);
    const fullList = photos.map((s) => s.dataset.full);
    slides.forEach((s) => s.dataset.full && s.addEventListener('click', () => { if (!moved) openLb(fullList, photos.indexOf(s)); }));
    let x0 = null, y0 = 0, dx = 0, moved = false;
    const main = $('.gallery__main', g);
    main.addEventListener('dragstart', (e) => e.preventDefault());
    main.addEventListener('pointerdown', (e) => { if (e.target.closest('button, video')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; moved = false; });
    main.addEventListener('pointermove', (e) => {
      if (x0 === null) return; dx = e.clientX - x0;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) { moved = true; strip.style.transition = 'none'; strip.style.transform = `translateX(calc(${-i * 100}% + ${dx}px))`; }
    });
    const end = () => { if (x0 === null) return; strip.style.transition = ''; if (moved) { if (dx < -50) go(i + 1); else if (dx > 50) go(i - 1); else go(i); } x0 = null; setTimeout(() => { moved = false; }, 30); };
    main.addEventListener('pointerup', end); main.addEventListener('pointercancel', end); main.addEventListener('pointerleave', end);
    g.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); });
  });

  /* ---------------- carousels ---------------- */
  $$('[data-carousel]').forEach((c) => {
    const track = $('[data-track]', c), prev = $('[data-prev]', c), next = $('[data-next]', c);
    const step = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 16 : 300);
    const upd = () => { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8; };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  });

  /* ---------------- filters ---------------- */
  const scope = $('[data-filter-scope]');
  const group = $('[data-filter-group]');
  if (scope && group) {
    const cards = $$('[data-grid] > .pcard', scope);
    const sel = $('[data-filter-series]');
    const countEl = $('[data-result-count]');
    const empty = $('[data-empty]');
    const params = new URLSearchParams(location.search);
    let cat = params.get('cat') || 'all';
    let ser = params.get('series') || 'all';
    if (!$(`[data-filter-cat="${cat}"]`, group)) cat = 'all';
    if (sel && ![...sel.options].some((o) => o.value === ser)) ser = 'all';
    const apply = (push) => {
      let n = 0;
      cards.forEach((c) => {
        const show = (cat === 'all' || c.dataset.cat === cat) && (ser === 'all' || c.dataset.series === ser);
        c.hidden = !show; if (show) { n++; c.classList.add('is-in'); }
      });
      $$('[data-filter-cat]', group).forEach((b) => { const on = b.dataset.filterCat === cat; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
      if (sel) sel.value = ser;
      if (countEl) countEl.textContent = `Показано ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'виріб' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'вироби' : 'виробів'}`;
      if (empty) empty.hidden = n > 0;
      if (push) {
        const p = new URLSearchParams();
        if (cat !== 'all') p.set('cat', cat); if (ser !== 'all') p.set('series', ser);
        history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
      }
    };
    group.addEventListener('click', (e) => { const b = e.target.closest('[data-filter-cat]'); if (!b) return; cat = b.dataset.filterCat; apply(true); });
    sel && sel.addEventListener('change', () => { ser = sel.value; apply(true); });
    const reset = $('[data-filter-reset]'); reset && reset.addEventListener('click', () => { cat = 'all'; ser = 'all'; apply(true); });
    apply(false);
  }
})();
