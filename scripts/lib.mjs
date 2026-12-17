import fs from 'node:fs';
import path from 'node:path';
import { SITE, FACTS } from './content.mjs';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/catalog.json'), 'utf8'));
export const dims = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/imgdims.json'), 'utf8'));
export const ASSET_V = Date.now().toString(36);

export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const quoteUa = (s = '') => String(s).replace(/"([^"]+)"/g, '«$1»');
export const plural = (n, one, few, many) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
export const items = (n) => `${n} ${plural(n, 'виріб', 'вироби', 'виробів')}`;

export const seriesByKey = Object.fromEntries(catalog.series.map((s) => [s.key, s]));
export const CAT_ORDER = ['nightstands', 'dressers', 'wardrobes', 'tv', 'vanity', 'consoles', 'coffee', 'desks', 'other'];

export function sizeFmt(s = '') {
  return s.replace(/\s*[хxХX]\s*/g, ' × ').replace(/([ШВГ])\s*(\d)/g, '$1 $2').replace(/\s+/g, ' ').trim();
}
export function variantLabel(support = '') {
  const s = support.toLowerCase();
  if (!s) return '';
  if (s === 'цоколь') return 'На цоколі';
  if (s === 'метал') return 'На металевих ніжках';
  if (s.includes('метал/цоколь')) return 'Ніжки або цоколь';
  if (s.includes('підвісн')) return 'Підвісна';
  return support;
}

/* ---------- images ---------- */
export function img(key, { alt = '', sizes = '(min-width: 1180px) 25vw, (min-width: 760px) 33vw, 50vw', eager = false, cls = '', w = 640 } = {}) {
  const d = dims[key] || [1200, 1200];
  const [ow, oh] = d;
  const s640 = `/assets/img/catalog/${key}-640.webp`;
  const s1400 = `/assets/img/catalog/${key}-1400.webp`;
  const ww = Math.min(w, ow), hh = Math.round(oh * ww / ow);
  const srcset = ow > 640 ? `${s640} 640w, ${s1400} ${Math.min(1400, ow)}w` : `${s640} ${ow}w`;
  return `<img src="${w > 640 && ow > 640 ? s1400 : s640}" srcset="${srcset}" sizes="${sizes}" width="${ww}" height="${hh}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${cls ? ` class="${cls}"` : ''}>`;
}
export const imgUrl = (key, w = 1400) => `/assets/img/catalog/${key}-${w}.webp`;
export const thumb = (key, alt = '') => { const [ow, oh] = dims[key] || [1, 1]; return `<img src="/assets/img/catalog/${key}-200.webp" width="200" height="${Math.round(oh * 200 / ow)}" alt="${esc(alt)}" decoding="async">`; };

export const BRAND = {
  complect: [3302, 3302], meble: [3323, 3453], visualisation: [1200, 1200], 'safety-baner': [1080, 1350], bremen: [3456, 5184], tokio: [3456, 5184], bed: [1024, 1024], 'hero-poster': [1600, 898],
};
export function bimg(name, widths, { alt = '', sizes = '100vw', eager = false, cls = '' } = {}) {
  const [ow, oh] = BRAND[name];
  const max = widths[widths.length - 1];
  const srcset = widths.map((w) => `/assets/img/brand/${name}-${w}.webp ${Math.min(w, ow)}w`).join(', ');
  const ww = Math.min(max, ow), hh = Math.round(oh * ww / ow);
  return `<img src="/assets/img/brand/${name}-${widths[0]}.webp" srcset="${srcset}" sizes="${sizes}" width="${ww}" height="${hh}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${cls ? ` class="${cls}"` : ''}>`;
}

/* ---------- icons (1.5px line, 24 grid) ---------- */
const I = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${p}</svg>`;
export const icon = {
  arrow: I('<path d="M4 12h15M13 6l6 6-6 6"/>', ' class="arrow"'),
  arrowL: I('<path d="M20 12H5M11 6l-6 6 6 6"/>'),
  chevron: I('<path d="m6 9 6 6 6-6"/>'),
  close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  phone: I('<path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z"/>'),
  mail: I('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 6 8.5 7 8.5-7"/>'),
  pin: I('<path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  bag: I('<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
  calc: I('<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  check: I('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  x: I('<path d="M7 7l10 10M17 7 7 17"/>'),
  trash: I('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
  truck: I('<path d="M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
  box: I('<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>'),
  package: I('<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M3 7l2.5-3.5h13L21 7M10 11h4"/>'),
  video: I('<rect x="2.5" y="6" width="13" height="12" rx="1.5"/><path d="m15.5 10 6-3v10l-6-3"/>'),
  hand: I('<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5v-6a1.5 1.5 0 0 1 3 0V11M14 10V6a1.5 1.5 0 0 1 3 0v7.5a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.8-2.4L3 15a1.5 1.5 0 0 1 2.3-1.9L8 15.5"/>'),
  shield: I('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.4-4.4"/>'),
  leaf: I('<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19c3-4 6-6.5 9.5-8.5"/>'),
  sofa: I('<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2.5 12.5a1.5 1.5 0 0 1 3 0V15h13v-2.5a1.5 1.5 0 0 1 3 0V18h-19v-5.5ZM5 18v2M19 18v2"/>'),
  card: I('<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M2.5 9.5h19M6 15h4"/>'),
  ruler: I('<path d="m3 16.5 13.5-13.5 4.5 4.5L7.5 21 3 16.5Z"/><path d="m7 12.5 2 2M10 9.5l2 2M13 6.5l2 2"/>'),
  cube: I('<path d="M12 2.8 20 7.3v9.4l-8 4.5-8-4.5V7.3l8-4.5Z"/><path d="M4 7.3 12 12l8-4.7M12 12v9.2"/>'),
  doc: I('<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
  camera: I('<path d="M3 8h3.5l1.5-2.5h8L17.5 8H21v11H3V8Z"/><circle cx="12" cy="13.5" r="3.5"/>'),
  image: I('<rect x="3" y="4" width="18" height="16" rx="1.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="m21 16-5-5-9 9"/>'),
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>'),
  star: I('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>'),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  eye: I('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#2AABEE"/><path fill="#fff" d="M6.9 11.8 16.6 8c.5-.2.9.1.7.8l-1.6 7.7c-.1.6-.5.7-1 .4l-2.6-1.9-1.3 1.2c-.1.1-.3.3-.6.3l.2-2.7 4.9-4.4c.2-.2 0-.3-.3-.1l-6 3.8-2.6-.8c-.6-.2-.6-.6.1-.9Z"/></svg>',
  viber: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="10" fill="#7360F2"/><path fill="#fff" d="M16.6 14.4c-.4-.3-.8-.6-1.2-.9-.5-.3-.9-.1-1.1.2l-.4.5c-.2.3-.6.2-.6.2-2.1-.6-2.7-2.7-2.7-2.7s0-.4.2-.6l.5-.4c.3-.2.5-.6.2-1.1-.3-.4-.6-.8-.9-1.2-.3-.4-.8-.4-1.2-.1l-.5.4c-.6.5-.7 1.3-.4 2a10 10 0 0 0 5 5c.4.2.9.3 1.3.1.3-.1.5-.3.7-.6l.4-.5c.3-.4.2-.9-.1-1.2Z"/></svg>',
  callc: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="10" fill="#161412"/><path fill="none" stroke="#d4b062" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M8 7h2l1 2.6-1.3.9a6.6 6.6 0 0 0 3.8 3.8l.9-1.3L17 14v2a.6.6 0 0 1-.6.6A9.6 9.6 0 0 1 7.4 7.6.6.6 0 0 1 8 7Z"/></svg>',
  instagram: I('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>'),
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5H16l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9Z"/></svg>',
};

/* ---------- forms ---------- */
export function contactPick(name) {
  const o = [['telegram', 'Telegram', icon.telegram], ['viber', 'Viber', icon.viber], ['call', 'Дзвінок', icon.callc]];
  return `<fieldset class="contact-pick" style="border:0;padding:0;margin:0">
  <legend class="contact-pick__label">Куди менеджеру написати вам?</legend>
  <div class="contact-pick__opts">${o.map(([v, l, ic], i) => `<span><input type="radio" id="${name}-${v}" name="contactMethod" value="${v}"${i === 0 ? ' checked' : ''}><label for="${name}-${v}">${ic}${l}</label></span>`).join('')}</div>
</fieldset>`;
}
export const fName = (id) => `<div class="field"><input id="${id}-name" name="fullName" type="text" autocomplete="name" placeholder=" " required minlength="2"><label for="${id}-name">Ваше імʼя</label><span class="field__err">Вкажіть, будь ласка, імʼя</span></div>`;
export const fPhone = (id) => `<div class="field field--phone"><input id="${id}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder=" " required data-phone><span class="prefix">+380</span><label for="${id}-phone">Номер телефону</label><span class="field__err">Номер має містити 9 цифр після +380</span></div>`;
export const consent = (label = 'Надіслати') => `<p class="form__consent">Натискаючи «${label}», ви погоджуєтесь на <a href="/privacy/">обробку персональних даних</a>.</p>`;
export const submitBtn = (label, cls = 'btn--gold') => `<button class="btn ${cls} btn--block" type="submit"><span class="spinner" aria-hidden="true"></span><span class="btn-label">${label}</span></button>`;
export const successBlock = (t = 'Дякуємо! Заявку надіслано', d = 'Наш менеджер звʼяжеться з вами найближчим часом — зазвичай до 5 хвилин у робочий час.') =>
  `<div class="form-success" role="status">${icon.check}<b class="h3">${t}</b><p class="muted">${d}</p></div>`;
export const errBlock = () => `<p class="form-status" role="alert">Не вдалося надіслати заявку. Спробуйте ще раз або зателефонуйте: <a href="tel:${SITE.phone}"><b>${SITE.phoneHuman}</b></a></p>`;

export function leadForm({ id, type = 'order', label = 'Отримати розрахунок', btnCls = 'btn--gold', source = '', extra = '' }) {
  return `<div class="lead-wrap"><form class="form" data-lead="${type}" data-source="${esc(source)}" novalidate>
  ${fName(id)}${fPhone(id)}${extra}${contactPick(id)}${submitBtn(label, btnCls)}${errBlock()}${consent(label)}
</form>${successBlock()}</div>`;
}

/* ---------- product card ---------- */
export function cartData(p) {
  return esc(JSON.stringify({ id: p.id, name: quoteUa(p.name), img: imgUrl(p.images[0], 200), url: p.url, series: p.series, variant: variantLabel(p.variant ?? '') || '' }));
}
export function productCard(p, { sizes } = {}) {
  const s = seriesByKey[p.series];
  const variant = p.variant !== undefined ? variantLabel(p.variant) : '';
  const name = quoteUa(p.name);
  return `<article class="pcard reveal" data-cat="${p.category}" data-series="${p.series}">
  <div class="pcard__mwrap"><a class="pcard__media" href="${p.url}" tabindex="-1" aria-hidden="true">${variant ? `<span class="pcard__tag">${esc(variant)}</span>` : ''}${img(p.images[0], { alt: name, sizes })}${p.images[1] ? img(p.images[1], { alt: '', sizes }) : ''}</a>
  <button class="pcard__add" type="button" data-add="${cartData(p)}" aria-label="Додати «${esc(name)}» до прорахунку">${icon.plus}</button></div>
  <p class="pcard__series">${s ? esc(s.name) : 'Ліжка'}</p>
  <h3 class="pcard__name"><a href="${p.url}">${esc(name)}</a></h3>
  <p class="pcard__meta">${esc(sizeFmt(p.sizes))}${p.sizes && p.category !== 'beds' ? ' мм' : ''}</p>
</article>`;
}

export function pickTile({ big = false } = {}) {
  return `<div class="col-card col-card--cta reveal${big ? ' col-card--wide' : ''}">
  <div style="display:grid;gap:14px"><p class="eyebrow">Підбір комплекту</p><p class="col-card__name" style="font-size:clamp(1.3rem,2vw,1.9rem)">Не знаєте, яку колекцію обрати?</p><p class="small" style="color:var(--muted-on-dark)">Надішліть фото кімнати — підберемо колекцію та розрахуємо комплект за 5 хвилин.</p></div>
  <div class="flex gap-1 wrap"><button class="btn btn--gold btn--sm" type="button" data-modal="lead" data-context="Підбір колекції">Підібрати комплект</button>${big ? '<button class="btn btn--ghost-light btn--sm" type="button" data-modal="viz">Візуалізація</button>' : ''}</div>
</div>`;
}
export function seriesCard(s, { sizes = '(min-width:1100px) 25vw, (min-width:760px) 33vw, 50vw', eager = false } = {}) {
  return `<a class="col-card reveal" href="${s.url}">
  <div class="col-card__img">${img(s.cover, { alt: `Колекція меблів ${s.name} (${s.nameUa})`, sizes, eager })}</div>
  <div class="col-card__body"><div><p class="col-card__name">${esc(s.name)}</p><span class="col-card__ua">${esc(s.nameUa)}</span></div><span class="col-card__count">${items(s.count)}</span></div>
</a>`;
}

/* ---------- head / header / footer ---------- */
export function head({ title, description, path: p, ogImage = '/assets/img/brand/meble-1400.webp', jsonld = [], noindex = false, preload = '' }) {
  const url = SITE.url + p;
  const ld = jsonld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n');
  return `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#161412">
<meta property="og:type" content="website">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="Ramon Meble">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.url}${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/montserrat-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
${preload}
<link rel="stylesheet" href="/assets/css/main.css?v=${ASSET_V}">
<script>document.documentElement.classList.add('js')</script>
<!-- Google Tag Manager -->
<script>${SITE.gtm.map((id) => `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`).join('')}</script>
<!-- Meta Pixel -->
<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${SITE.pixel}');fbq('track','PageView');</script>
${ld}
</head>`;
}

export function header({ over = false, active = '' } = {}) {
  const series = catalog.series;
  const catCounts = {};
  for (const p of catalog.products) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
  const cats = CAT_ORDER.filter((c) => catCounts[c] && c !== 'other');
  const nav = [
    ['beds', '/bed/', 'Ліжка'],
    ['catalog', '/catalog/', 'Каталог'],
    ['about', '/about/', 'Про нас'],
    ['coop', '/cooperation/', 'Співпраця'],
    ['contacts', '/contacts/', 'Контакти'],
  ];
  const cur = (k) => (active === k ? ' aria-current="page"' : '');
  return `<a class="skip-link" href="#main">Перейти до змісту</a>
<header class="header${over ? ' header--over' : ''}" data-header${over ? ' data-over' : ''}>
  <div class="container header__inner">
    <a class="logo" href="/" aria-label="Ramon Meble — на головну"><img class="logo--black" src="/assets/img/brand/logo-black.png" width="397" height="112" alt="Ramon Meble"><img class="logo--white" src="/assets/img/brand/logo-white.png" width="394" height="112" alt="Ramon Meble"></a>
    <nav class="nav" aria-label="Головна навігація">
      <ul class="nav__list">
        <li class="nav__item nav__item--mega"><a class="nav__link" href="/furniture/"${cur('furniture')}>Колекції меблів ${icon.chevron}</a>
          <div class="mega">
            <div><p class="mega__title">Колекції</p><div class="mega__series">${series.map((s) => `<a href="${s.url}">${esc(s.name)} <span>${s.count}</span></a>`).join('')}</div></div>
            <div><p class="mega__title">Категорії</p><div class="mega__cats">${cats.map((c) => `<a href="/catalog/?cat=${c}">${catalog.categories[c]} <span>${catCounts[c]}</span></a>`).join('')}<a href="/bed/">Ліжка <span>${catCounts.beds}</span></a></div></div>
            <div class="mega__foot"><span class="small muted">Не знаєте, що обрати? Підберемо комплект під вашу кімнату.</span><a class="btn btn--sm btn--ghost" href="/furniture/">Усі колекції ${icon.arrow}</a></div>
          </div>
        </li>
        ${nav.map(([k, h, l]) => `<li class="nav__item"><a class="nav__link" href="${h}"${cur(k)}>${l}</a></li>`).join('')}
      </ul>
    </nav>
    <div class="header__actions">
      <a class="header__phone" href="tel:${SITE.phone}" data-track="phone"><small>Тернопіль · вся Україна</small>${SITE.phoneHuman}</a>
      <button class="icon-btn" type="button" data-cart-open aria-label="Мій прорахунок">${icon.calc}<span class="cart-count" data-cart-count>0</span></button>
      <button class="btn btn--gold btn--sm header__cta" type="button" data-modal="lead">Отримати прорахунок</button>
      <button class="burger" type="button" data-burger aria-label="Меню" aria-expanded="false" aria-controls="mmenu"><span></span></button>
    </div>
  </div>
</header>
<div class="mmenu" id="mmenu" data-mmenu>
  <nav class="mmenu__nav" aria-label="Мобільна навігація">
    <details><summary>Колекції меблів ${icon.chevron}</summary><div class="mmenu__sub">${series.map((s) => `<a href="${s.url}">${esc(s.name)}</a>`).join('')}<a href="/furniture/" style="color:var(--gold)">Усі колекції →</a></div></details>
    <a href="/bed/">Ліжка <span>${catCounts.beds}</span></a>
    <a href="/catalog/">Каталог <span>${catalog.products.length}</span></a>
    <a href="/about/">Про нас</a>
    <a href="/cooperation/">Співпраця</a>
    <a href="/contacts/">Контакти</a>
  </nav>
  <div class="mmenu__contacts">
    <button class="btn btn--gold btn--block" type="button" data-modal="lead">Отримати прорахунок за 5 хв</button>
    <a class="phone" href="tel:${SITE.phone}">${SITE.phoneHuman}</a>
    <span class="small" style="color:var(--muted-on-dark)">${SITE.address}</span>
    <div class="socials"><a href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${icon.instagram}</a><a href="${SITE.facebook}" target="_blank" rel="noopener" aria-label="Facebook">${icon.facebook}</a></div>
  </div>
</div>`;
}

export function footer() {
  return `<footer class="footer">
  <div class="container">
    <div class="footer__top">
      <div class="footer__brand">
        <img src="/assets/img/brand/logo-white.png" width="394" height="112" alt="Ramon Meble" loading="lazy">
        <p>Виробник сучасних меблів для спалень з мʼякими ліжками. Індивідуально адаптуємо під розміри вашої кімнати.</p>
        <div class="socials"><a href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Instagram Ramon Meble">${icon.instagram}</a><a href="${SITE.facebook}" target="_blank" rel="noopener" aria-label="Facebook Ramon Meble">${icon.facebook}</a></div>
      </div>
      <div><h3>Колекції</h3><ul class="footer__links footer__cols2">${catalog.series.map((s) => `<li><a href="${s.url}">${esc(s.name)}</a></li>`).join('')}</ul></div>
      <div><h3>Покупцям</h3><ul class="footer__links">
        <li><a href="/catalog/">Каталог меблів</a></li><li><a href="/bed/">Мʼякі ліжка</a></li><li><a href="/about/">Про нас</a></li><li><a href="/cooperation/">Дизайнерам і партнерам</a></li><li><a href="/oferta/">Договір оферти</a></li><li><a href="/privacy/">Політика конфіденційності</a></li>
      </ul></div>
      <div><h3>Контакти</h3><div class="contact-lines">
        <a href="tel:${SITE.phone}" data-track="phone">${icon.phone}${SITE.phoneHuman}</a>
        <a href="mailto:${SITE.email}">${icon.mail}${SITE.email}</a>
        <a href="${SITE.mapUrl}" target="_blank" rel="noopener">${icon.pin}${SITE.address}</a>
      </div>
      <button class="btn btn--gold mt-3" type="button" data-modal="lead">Отримати прорахунок</button></div>
    </div>
    <div class="footer__bottom"><span>© ${new Date().getFullYear()} Ramon Meble · ${SITE.legal}. Усі права захищені.</span><span><a href="/oferta/">Оферта</a> · <a href="/privacy/">Конфіденційність</a></span></div>
    <div class="footer__mega" aria-hidden="true">RAMON</div>
  </div>
</footer>`;
}

/* global overlays: lead modal, catalog modal, visualisation modal, tour modal, cart drawer, lightbox, toast, mobile bar */
export function overlays() {
  const tourExtra = `<div class="form__row form__row--2"><div class="field field--static"><input id="tm-date" name="preferredDate" type="date" required data-min-today><label for="tm-date">Дата</label></div><div class="field field--static"><input id="tm-time" name="preferredTime" type="time" min="09:00" max="19:00" step="900" value="12:00" required><label for="tm-time">Година</label></div></div>`;
  const vizExtra = `<input type="hidden" name="product" value=""><label class="file-drop">${icon.camera}<span><b data-file-label>Додайте фото кімнати</b><small>Необовʼязково · JPG, PNG, HEIC до 10 МБ</small></span><input type="file" name="photo" accept="image/*"></label>`;
  const modal = (id, title, sub, body) => `<div class="modal" id="modal-${id}" role="dialog" aria-modal="true" aria-labelledby="modal-${id}-t" data-modal-box="${id}">
  <button class="modal__close" type="button" data-close aria-label="Закрити">${icon.close}</button>
  <div class="modal__head"><h2 class="modal__title" id="modal-${id}-t">${title}</h2><p class="modal__sub">${sub}</p></div>
  ${body}
</div>`;
  return `<div class="overlay" data-overlay></div>
${modal('lead', 'Розрахуємо вартість за 5 хвилин', 'Залиште контакти — менеджер звʼяжеться у зручному месенджері, уточнить побажання та розміри.', `<div data-modal-product></div>${leadForm({ id: 'ml', type: 'order', label: 'Отримати розрахунок', source: 'modal_lead' })}`)}
${modal('catalog', 'Отримайте каталог', 'Повний перелік наших виробів і консультація менеджера — надішлемо у месенджер.', leadForm({ id: 'mc', type: 'catalog', label: 'Отримати каталог', source: 'modal_catalog' }))}
${modal('viz', 'Безкоштовна візуалізація', 'Покажемо, як меблі виглядатимуть у вашій кімнаті — у порожній чи поряд із ліжком, шторами, шпалерами.', `<div data-modal-product></div>${leadForm({ id: 'mv', type: 'visualisation', label: 'Отримати візуалізацію', source: 'modal_viz', extra: vizExtra })}`)}
${modal('tour', 'Онлайн-тур салоном', 'Заплануємо live-візит у салон по відеозвʼязку: покажемо меблі, відповімо на питання, допоможемо з вибором.', leadForm({ id: 'mt', type: 'online_showroom', label: 'Записатися на онлайн-тур', source: 'modal_tour', extra: tourExtra }))}
<aside class="drawer" id="cart" role="dialog" aria-modal="true" aria-labelledby="cart-t" data-drawer>
  <button class="drawer__close" type="button" data-close aria-label="Закрити">${icon.close}</button>
  <div class="drawer__head"><h2 id="cart-t">Мій прорахунок</h2><p>Оберіть меблі — розрахуємо вартість комплекту до 5 хвилин</p></div>
  <div class="drawer__body"><div data-cart-list></div><div class="hint" data-cart-hint hidden></div></div>
  <div class="drawer__foot" data-cart-foot>
    <div class="cart-perks"><span>Приїжджають зібраними</span><span>Оплата частинами</span><span>Доставка по Україні</span></div>
    ${leadForm({ id: 'cart', type: 'order', label: 'Надіслати на прорахунок', source: 'cart' })}
  </div>
</aside>
<div class="lightbox" data-lightbox role="dialog" aria-modal="true" aria-label="Перегляд фото">
  <img alt="" data-lb-img>
  <button class="lightbox__close" type="button" data-lb-close aria-label="Закрити">${icon.close}</button>
  <button class="lightbox__prev" type="button" data-lb-prev aria-label="Попереднє фото">${icon.arrowL}</button>
  <button class="lightbox__next" type="button" data-lb-next aria-label="Наступне фото">${icon.arrow}</button>
  <span class="lightbox__count" data-lb-count></span>
</div>
<div class="toast" data-toast role="status" aria-live="polite"><span data-toast-text></span><button type="button" data-cart-open>Переглянути</button></div>
<div class="mbar" data-mbar>
  <a class="mbar__call" href="tel:${SITE.phone}" aria-label="Подзвонити" data-track="phone">${icon.phone}</a>
  <button class="btn btn--gold" type="button" data-modal="lead">Отримати прорахунок за 5 хв</button>
</div>`;
}

export function page({ title, description, path: p, body, over = false, active = '', jsonld = [], ogImage, noindex, preload }) {
  return `${head({ title, description, path: p, jsonld, ogImage, noindex, preload })}
<body class="has-mbar">
${SITE.gtm.map((id) => `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`).join('')}
${header({ over, active })}
<main id="main">
${body}
</main>
${footer()}
${overlays()}
<script src="/assets/js/main.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

export const ORG_LD = {
  '@context': 'https://schema.org',
  '@type': 'FurnitureStore',
  name: 'Ramon Meble',
  url: SITE.url,
  logo: `${SITE.url}/assets/img/brand/logo-black.png`,
  image: `${SITE.url}/assets/img/brand/meble-1400.webp`,
  telephone: SITE.phone,
  email: SITE.email,
  address: { '@type': 'PostalAddress', streetAddress: 'вул. Оболоня, 49', addressLocality: 'Тернопіль', addressCountry: 'UA' },
  geo: { '@type': 'GeoCoordinates', latitude: SITE.geo.lat, longitude: SITE.geo.lng },
  sameAs: [SITE.instagram, SITE.facebook],
  areaServed: 'UA',
};

export const crumbsLd = (list) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE.url + url })),
});
export const crumbs = (list) => `<nav aria-label="Навігаційний ланцюжок"><ol class="crumbs">${list.map(([n, u], i) => `<li>${i === list.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="${u}">${esc(n)}</a>`}</li>`).join('')}</ol></nav>`;

export { FACTS };
