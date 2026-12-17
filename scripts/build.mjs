import fs from 'node:fs';
import path from 'node:path';
import { SITE, SERVICE, STEPS, REVIEWS, FAQ, PRICE_FACTORS, BED_PRICE_FACTORS, COOP, FACTS } from './content.mjs';
import {
  ROOT, catalog, esc, quoteUa, items, plural, seriesByKey, CAT_ORDER, sizeFmt, variantLabel,
  img, imgUrl, thumb, pickTile, bimg, icon, page, productCard, seriesCard, leadForm, cartData, crumbs, crumbsLd, ORG_LD,
} from './lib.mjs';

const OUT = path.join(ROOT, 'docs');
// BASE_PATH lets the same site run under a sub-path (e.g. GitHub Pages project URL /ramon-meble).
// Production build (no BASE_PATH) is unchanged. Absolute https URLs (canonical, OG, sitemap) are never touched.
const BASE = (process.env.BASE_PATH || '').replace(/\/+$/, '');
const withBase = (html) => {
  if (!BASE) return html;
  return html
    .replace(/(\s(?:href|src|poster|action|data-[a-z-]+)=")\/(?!\/)/g, `$1${BASE}/`)
    .replace(/(\ssrcset=")([^"]*)"/g, (_, a, v) => a + v.replace(/(^|,\s*)\/(?!\/)/g, `$1${BASE}/`) + '"')
    .replace(/&quot;\/(?!\/)/g, `&quot;${BASE}/`)
    .replace(/url\(\/(?!\/)/g, `url(${BASE}/`)
    .replace(/url=\/(?!\/)/g, `url=${BASE}/`)
    .replace(/location\.replace\('\/(?!\/)/g, `location.replace('${BASE}/`)
    .replace('<html lang="uk">', `<html lang="uk" data-base="${BASE}">`);
};
const write = (rel, html) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, rel.endsWith('.html') ? withBase(html) : html);
};
const copyDir = (src, dst) => {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (!fs.existsSync(d) || fs.statSync(d).mtimeMs < fs.statSync(s).mtimeMs || fs.statSync(d).size !== fs.statSync(s).size) fs.copyFileSync(s, d);
  }
};

// clean html output but keep copied assets (faster rebuilds)
if (fs.existsSync(OUT)) for (const e of fs.readdirSync(OUT)) if (e !== 'assets') fs.rmSync(path.join(OUT, e), { recursive: true, force: true });
// Media (img/video/fonts) live directly in docs/assets and are served as-is; only CSS/JS are copied from src.
copyDir(path.join(ROOT, 'src/assets'), path.join(OUT, 'assets'));
copyDir(path.join(ROOT, 'src/static'), OUT);

const products = catalog.products;
const beds = products.filter((p) => p.category === 'beds');
const furniture = products.filter((p) => p.category !== 'beds');
const catCounts = {};
for (const p of furniture) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
const CATS = catalog.categories;
const sitemap = [];
const add = (rel, html, url, prio = '0.6') => { write(rel, html); if (url) sitemap.push([url, prio]); };

const factsStrip = (cls = '') => `<div class="hero__facts ${cls}">${FACTS.map((f) => `<div class="hero__fact"><b>${f.t}</b><span>${f.d}</span></div>`).join('')}</div>`;
const stars = '<span class="stars" aria-hidden="true">★★★★★</span>';
const ratingInline = `<a class="hero__rating" href="${SITE.reviewsUrl}" target="_blank" rel="noopener">${stars}<span><b>${SITE.rating}</b> на Google · ${SITE.reviewsCount} відгуків</span></a>`;

/* ---------------- shared sections ---------------- */
function reviewsSection({ dark = false } = {}) {
  return `<section class="section ${dark ? '' : 'section--paper2'}" id="reviews" aria-labelledby="rev-t">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="reveal" style="display:grid;gap:18px"><p class="eyebrow">Відгуки клієнтів</p><h2 class="h2" id="rev-t">Нам довіряють облаштування <span class="light">найважливішої кімнати</span></h2></div>
      <div class="reveal" style="--d:.1s;display:grid;gap:20px;justify-items:start">
        <div class="rating-bar"><div class="rating-bar__score"><b>${SITE.rating}</b><div>${stars}<div class="small muted">${SITE.reviewsCount} відгуків на Google</div></div></div><img class="rating-bar__g" src="/assets/img/brand/google.png" width="200" height="66" alt="Google" loading="lazy"></div>
        <div class="flex gap-2 ai-c wrap"><a class="link-arrow" href="${SITE.reviewsUrl}" target="_blank" rel="noopener">Усі відгуки на Google ${icon.arrow}</a></div>
      </div>
    </div>
    <div class="carousel" data-carousel>
      <div class="carousel__track" data-track>
        ${REVIEWS.map((r) => `<figure class="review">
          <div class="review__head"><span class="avatar">${r.avatar ? `<img src="/assets/img/brand/${r.avatar}.webp" width="44" height="44" alt="" loading="lazy">` : esc(r.name[0])}</span><div><figcaption class="review__name">${esc(r.name)}</figcaption><span class="review__src">Відгук на Google</span></div></div>
          ${stars}
          <blockquote class="review__text">${esc(r.text)}</blockquote>
          <a class="review__more" href="${r.link}" target="_blank" rel="noopener">Читати повністю →</a>
        </figure>`).join('')}
      </div>
      <div class="flex jc-sb ai-c mt-3"><div class="carousel__nav"><button class="round-btn" type="button" data-prev aria-label="Попередні відгуки">${icon.arrowL}</button><button class="round-btn" type="button" data-next aria-label="Наступні відгуки">${icon.arrow}</button></div><button class="btn btn--ghost btn--sm" type="button" data-modal="lead">Хочу так само</button></div>
    </div>
  </div>
</section>`;
}

function faqSection() {
  return `<section class="section" id="faq" aria-labelledby="faq-t">
  <div class="container faq">
    <div class="faq__aside reveal" style="display:grid;gap:22px;align-content:start">
      <p class="eyebrow">Питання та відповіді</p>
      <h2 class="h2" id="faq-t">Найчастіші <span class="light">запитання</span></h2>
      <p class="lead">Не знайшли відповіді? Менеджер відповість у месенджері за кілька хвилин.</p>
      <div class="flex gap-1 wrap"><button class="btn btn--gold" type="button" data-modal="lead">Поставити запитання</button><a class="btn btn--ghost" href="tel:${SITE.phone}" data-track="phone">${icon.phone}${SITE.phoneHuman}</a></div>
    </div>
    <div class="acc reveal" style="--d:.1s">
      ${FAQ.map((f, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><div class="acc__body">${esc(f.a)}</div></details>`).join('')}
    </div>
  </div>
</section>`;
}
const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };

function finalCta({ title = 'Розрахуємо вартість вашого комплекту <span class="light">за 5 хвилин</span>', text = 'Залиште контакти — менеджер звʼяжеться в Telegram, Viber або зателефонує, уточнить розміри й побажання та надішле індивідуальний розрахунок.', source = 'final_cta' } = {}) {
  return `<section class="section section--tight" aria-labelledby="cta-t">
  <div class="container">
    <div class="cta-band reveal">
      <div class="cta-band__bg">${bimg('meble', [800, 1400], { alt: '', sizes: '100vw' })}</div>
      <div class="cta-band__grid on-dark">
        <div style="display:grid;gap:24px">
          <p class="eyebrow">Індивідуальний розрахунок</p>
          <h2 class="h2" id="cta-t">${title}</h2>
          <p class="lead">${text}</p>
          <div class="contact-lines">
            <a href="tel:${SITE.phone}" data-track="phone">${icon.phone}${SITE.phoneHuman}</a>
            <a href="${SITE.mapUrl}" target="_blank" rel="noopener">${icon.pin}Салон: ${SITE.address}</a>
          </div>
        </div>
        <div class="form-card form-card--dark">${leadForm({ id: 'fc' + source, type: 'order', label: 'Отримати розрахунок', source })}</div>
      </div>
    </div>
  </div>
</section>`;
}

function priceNote(factors = PRICE_FACTORS, t = 'Чому немає фіксованої ціни?') {
  return `<div class="price-note"><p class="price-note__t">${icon.info}${t}</p><p class="small muted">Фінальна вартість залежить від:</p><ol>${factors.map((f) => `<li>${f}</li>`).join('')}</ol><p class="small muted">Надішліть заявку — порахуємо під ваші параметри та безкоштовно візуалізуємо меблі у вашій кімнаті.</p></div>`;
}

const bedsRail = (title = 'Мʼякі ліжка, що пасують до колекції') => `<section class="section section--tight section--white" aria-labelledby="beds-rail-t">
  <div class="container">
    <div class="flex jc-sb ai-c wrap gap-2" style="margin-bottom:32px"><h2 class="h3" id="beds-rail-t">${title}</h2><a class="link-arrow" href="/bed/">Усі ліжка ${icon.arrow}</a></div>
    <div class="rail">${beds.map((b) => productCard(b, { sizes: '(min-width:1180px) 20vw, (min-width:760px) 25vw, 45vw' })).join('')}</div>
  </div>
</section>`;

/* ---------------- HOME ---------------- */
function home() {
  const order = ['bristol', 'tokio', 'bremen', 'modena', 'keln', 'toronto', 'mone', 'kelnonlegs', 'orlean', 'houston', 'milan'];
  const ser = order.map((k) => seriesByKey[k]);
  const cats = CAT_ORDER.filter((c) => catCounts[c] && c !== 'other');
  const body = `
<section class="hero" aria-labelledby="hero-t">
  <div class="hero__media">
    <video data-hero-video muted loop playsinline preload="none" poster="/assets/img/brand/hero-poster-1600.webp" aria-hidden="true" data-src-desktop="/assets/video/hero-desktop.mp4" data-src-mobile="/assets/video/hero-mobile.mp4"></video>
  </div>
  <div class="container hero__inner">
    <div class="hero__content">
      <p class="eyebrow">Виробник меблів для спалень · Тернопіль</p>
      <h1 class="display hero__title" id="hero-t">Колекції меблів для спальні <span class="light">з мʼякими ліжками</span></h1>
      <p class="hero__sub">Виготовляємо та індивідуально адаптуємо під розміри вашої кімнати. Залиште заявку — і <strong>до 5 хвилин</strong> отримайте індивідуальний розрахунок.</p>
      <div class="hero__ctas">
        <button class="btn btn--gold" type="button" data-modal="lead">Отримати розрахунок ${icon.arrow}</button>
        <a class="btn btn--ghost-light" href="/furniture/">Переглянути колекції</a>
      </div>
      ${ratingInline}
    </div>
    ${factsStrip()}
  </div>
  <span class="scroll-cue" aria-hidden="true">Гортайте</span>
</section>

<section class="section" aria-labelledby="entry-t">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="reveal" style="display:grid;gap:18px"><p class="eyebrow">Асортимент</p><h2 class="h2" id="entry-t">Усе для спальні — <span class="light">в одному стилі</span></h2></div>
      <p class="lead reveal" style="--d:.1s">Корпусні меблі та мʼякі ліжка, які поєднуються між собою. А для вітальні — ТВ-тумби, комоди, вітрини та підвісні консолі.</p>
    </div>
    <div class="entry">
      <a class="tile reveal" href="/furniture/">${bimg('bremen', [800, 1600], { alt: 'Корпусні меблі Ramon — шафа з рифленими фасадами', sizes: '(min-width:900px) 58vw, 100vw' })}<div class="tile__body"><span class="tile__count">${catalog.series.length} колекцій · ${furniture.length} виробів</span><p class="tile__title">Корпусні меблі</p><p class="tile__text">Приліжкові тумби, комоди, шафи, ТВ-тумби, туалетні столики та консолі.</p><span class="tile__go">Обрати колекцію ${icon.arrow}</span></div></a>
      <a class="tile reveal" style="--d:.1s" href="/bed/">${bimg('complect', [800, 1400], { alt: 'Мʼяке ліжко Ramon у спальні з приліжковими тумбами', sizes: '(min-width:900px) 42vw, 100vw' })}<div class="tile__body"><span class="tile__count">${beds.length} моделей</span><p class="tile__title">Мʼякі ліжка</p><p class="tile__text">З підйомним механізмом, тканина — на ваш вибір. Ширина 140, 160, 180 см.</p><span class="tile__go">Дивитися ліжка ${icon.arrow}</span></div></a>
    </div>
    <div class="cat-chips reveal">${cats.map((c) => `<a class="chip" href="/catalog/?cat=${c}">${CATS[c]} <span>${catCounts[c]}</span></a>`).join('')}<a class="chip" href="/bed/">Ліжка <span>${beds.length}</span></a></div>
  </div>
</section>

<section class="section section--white" aria-labelledby="col-t">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="reveal" style="display:grid;gap:18px"><p class="eyebrow">Колекції</p><h2 class="h2" id="col-t">${catalog.series.length} колекцій, <span class="light">щоб зібрати комплект</span></h2></div>
      <div class="reveal" style="--d:.1s;display:grid;gap:20px;justify-items:start"><p class="lead">У кожній колекції — тумби, комоди та шафи в єдиному дизайні. Обирайте окремі вироби або цілий комплект для спальні.</p><a class="link-arrow" href="/furniture/">Усі колекції ${icon.arrow}</a></div>
    </div>
    <div class="collections collections--feature">${ser.map((s, i) => seriesCard(s, { sizes: i === 0 ? '(min-width:1100px) 50vw, (min-width:760px) 33vw, 50vw' : undefined })).join('')}${pickTile({ big: true })}</div>
  </div>
</section>

<section class="section" id="about" aria-labelledby="maker-t">
  <div class="container maker">
    <div class="reveal">
      <p class="eyebrow">Про виробника</p>
      <h2 class="h2 mt-3" id="maker-t">Ramon — виробник, що експертно спеціалізується на <span class="light">меблях для спальних кімнат</span></h2>
      <div class="maker__num mt-4"><b>12</b><span>років досвіду в індивідуальних меблях</span></div>
      <div class="maker__photo reveal-img">${bimg('tokio', [800, 1400], { alt: 'Комод і приліжкова тумба колекції Tokyo в інтерʼєрі спальні', sizes: '(min-width:1000px) 40vw, 100vw' })}</div>
    </div>
    <div class="reveal" style="--d:.1s;display:grid;gap:28px;align-content:start">
      <p class="lead">Понад 12 років ми виготовляємо індивідуальні меблі для сучасних будинків та квартир у преміальній і середній ціновій категорії. Напрямок серійного виробництва «RAMON» ми створили, щоб трендові та популярні серед наших замовників моделі стали доступнішими для ще більшої кількості клієнтів.</p>
      <ul class="ticks">
        <li>${icon.truck}<div><b>Доставимо по Україні до дверей будинку</b><p>Перевізником до будинку або у відділення Нової Пошти.</p></div></li>
        <li>${icon.box}<div><b>Меблі приїдуть зібраними та в надійному пакуванні</b><p>Що заощадить вам час та кошти.</p></div></li>
        <li>${icon.leaf}<div><b>Продумані, сучасні та екологічні</b><p>Обробляємо всі торці ДСП — без різкого запаху. <a class="u-link" href="#safety" style="color:var(--gold-text);font-weight:600">Чому це важливо</a></p></div></li>
        <li>${icon.sofa}<div><b>Меблі і для вітальні</b><p>ТВ-тумби, комоди, вітрини та підвісні консолі.</p></div></li>
      </ul>
      <a class="link-arrow" href="/about/">Більше про нас ${icon.arrow}</a>
    </div>
  </div>
</section>

<section class="section section--white" aria-labelledby="steps-t">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="reveal" style="display:grid;gap:18px"><p class="eyebrow">Як ми працюємо</p><h2 class="h2" id="steps-t">Від заявки до готової спальні — <span class="light">4 кроки</span></h2></div>
      <div class="reveal" style="--d:.1s;display:grid;gap:20px;justify-items:start"><p class="lead">Жодних складних форм. Ви залишаєте контакти — ми беремо на себе розрахунок, візуалізацію, виготовлення та доставку.</p><button class="btn btn--gold" type="button" data-modal="lead">Почати з розрахунку ${icon.arrow}</button></div>
    </div>
    <ol class="steps">${STEPS.map((s, i) => `<li class="step reveal" style="--d:${i * 0.08}s"><span class="step__n">0${i + 1}</span><h3 class="step__t">${s.t}</h3><p class="step__d">${s.d}</p></li>`).join('')}</ol>
  </div>
</section>

<section class="section" id="visualisation" aria-labelledby="viz-t">
  <div class="container split">
    <div class="split__media reveal-img" style="aspect-ratio:1">${bimg('visualisation', [800, 1200], { alt: 'Візуалізація меблів Ramon у спальні клієнта', sizes: '(min-width:1000px) 50vw, 100vw' })}<div class="badge-float"><b>0 ₴</b><span>Візуалізація<br>безкоштовно</span></div></div>
    <div class="split__content reveal" style="--d:.1s">
      <p class="eyebrow">Безкоштовна візуалізація</p>
      <h2 class="h2" id="viz-t">Побачте меблі у своїй кімнаті <span class="light">ще до покупки</span></h2>
      <p class="lead">Надішліть фото кімнати — і за лічені хвилини отримайте візуалізацію: у порожньому просторі чи поряд із вашим ліжком, шторами, шпалерами.</p>
      <div class="form-card">${leadForm({ id: 'hv', type: 'visualisation', label: 'Отримати візуалізацію', source: 'home_viz', extra: `<label class="file-drop">${icon.camera}<span><b data-file-label>Додайте фото кімнати</b><small>Необовʼязково · до 10 МБ</small></span><input type="file" name="photo" accept="image/*"></label>` })}</div>
    </div>
  </div>
</section>

<section class="section section--dark fluted" aria-labelledby="srv-t">
  <div class="container">
    <div class="section-head section-head--split on-dark">
      <div class="reveal" style="display:grid;gap:18px"><p class="eyebrow">Сервіс для клієнта</p><h2 class="h2" id="srv-t">Беремо турботи <span class="light">на себе</span></h2></div>
      <p class="lead reveal" style="--d:.1s">Від пакування до відеопідтримки монтажника — щоб ви просто розпакували меблі та користувалися ними.</p>
    </div>
    <div class="service">${SERVICE.map((s, i) => `<div class="service__item reveal" style="--d:${(i % 3) * 0.08}s"><span class="service__icon">${icon[s.icon]}</span><h3 class="service__t">${s.t}</h3><p class="service__d">${s.d}</p></div>`).join('')}</div>
  </div>
</section>

<section class="section" id="safety" aria-labelledby="safe-t">
  <div class="container safety">
    <div class="safety__media reveal-img">${bimg('safety-baner', [700, 1080], { alt: 'Що потрібно перевірити в меблях до покупки: закромковані та незакромковані торці ДСП', sizes: '(min-width:1000px) 38vw, 100vw' })}</div>
    <div style="display:grid;gap:28px">
      <div class="reveal" style="display:grid;gap:20px"><p class="eyebrow">Безпека</p><h2 class="h2" id="safe-t">Безпека, про яку <span class="light">рідко говорять</span></h2>
      <p class="lead">Навіть якісні меблі можуть бути небезпечними, якщо торці ДСП не закрайковані. <b style="color:var(--text)">Формальдегід</b> — токсичний газ, який міститься в клейових смолах ДСП. Для дому безпечними вважаються плити класу E1 або E0.</p></div>
      <div class="callout reveal">❗ Але головний ризик — не клас ДСП, а <b>відкриті торці</b>. Саме з необроблених торців формальдегід виділяється найактивніше, а не з ламінованої поверхні.</div>
      <div class="compare reveal">
        <div class="compare__col compare__col--bad"><h3>${icon.x} Як буває</h3><ul><li>${icon.x}<span>торці не закрайковані</span></li><li>${icon.x}<span>крайка лише з видимих сторін</span></li><li>${icon.x}<span>задні та внутрішні частини залишені «голими»</span></li></ul></div>
        <div class="compare__col compare__col--good"><h3>${icon.shield} Як має бути</h3><ul><li>${icon.check}<span>ламіноване ДСП класу E1 або E0</span></li><li>${icon.check}<span>оброблені всі торці деталей</span></li><li>${icon.check}<span>якісна крайка (ABS або аналог)</span></li></ul></div>
      </div>
      <p class="reveal muted">Крайкування фактично блокує вихід випарів, і при правильній обробці їхній рівень стає мінімальним. Особливо це критично для спальні, де людина проводить <b style="color:var(--text)">6–8 годин щодня</b> у замкненому просторі.</p>
      <div class="callout reveal" style="background:var(--ink);color:#fff;border-color:var(--gold)">✔️ <b>Наш підхід:</b> ми обробляємо <b style="color:var(--gold)">всі торці</b>, а не лише видимі. Тому наші меблі — без різкого запаху і безпечні для щоденного життя.</div>
    </div>
  </div>
</section>

${reviewsSection()}

<section class="section section--dark" aria-labelledby="tour-t">
  <div class="container split">
    <div class="split__content on-dark reveal">
      <span class="live-dot">Live</span>
      <h2 class="h2" id="tour-t">Онлайн-тур <span class="light">салоном</span></h2>
      <p class="lead">Не маєте змоги приїхати в Тернопіль? Оберіть зручний час — покажемо салон наживо по відеозвʼязку, відповімо на запитання та підберемо комплект під вашу спальню.</p>
      <ul class="ticks">
        <li>${icon.video}<div><b>Наживо, по відеозвʼязку</b><p>Покажемо фактури, кольори та механізми зблизька.</p></div></li>
        <li>${icon.pin}<div><b>Або приходьте в салон</b><p>${SITE.address} · <a class="u-link" href="${SITE.mapUrl}" target="_blank" rel="noopener" style="color:var(--gold)">Прокласти маршрут</a></p></div></li>
      </ul>
    </div>
    <div class="form-card form-card--dark reveal on-dark" style="--d:.1s">
      <h3 class="h3" style="margin-bottom:6px">Оберіть зручний час</h3><p class="small" style="color:var(--muted-on-dark);margin-bottom:20px">Вкажіть дату та годину для онлайн-туру</p>
      ${leadForm({ id: 'ht', type: 'online_showroom', label: 'Записатися на онлайн-тур', source: 'home_tour', extra: `<div class="form__row form__row--2"><div class="field field--static"><input id="ht-date" name="preferredDate" type="date" required data-min-today><label for="ht-date">Дата</label></div><div class="field field--static"><input id="ht-time" name="preferredTime" type="time" min="09:00" max="19:00" step="900" value="12:00" required><label for="ht-time">Година</label></div></div>` })}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="cat-t">
  <div class="container catalog-cta">
    <div class="catalog-cta__img reveal-img">${bimg('complect', [800, 1400], { alt: 'Комплект меблів у спальню: мʼяке ліжко та приліжкові тумби', sizes: '(min-width:900px) 50vw, 100vw' })}</div>
    <div class="reveal" style="--d:.1s;display:grid;gap:24px;align-content:center">
      <p class="eyebrow">Каталог</p>
      <h2 class="h2" id="cat-t">Досі шукаєте <span class="light">особливий</span> комплект у спальню?</h2>
      <p class="lead">Отримайте каталог і ознайомтеся з повним переліком наших виробів — надішлемо у месенджер разом із консультацією менеджера.</p>
      <div class="flex gap-1 wrap"><button class="btn btn--gold" type="button" data-modal="catalog">Отримати каталог ${icon.arrow}</button><a class="btn btn--ghost" href="/catalog/">Переглянути онлайн</a></div>
    </div>
  </div>
</section>

${faqSection()}
${finalCta({ source: 'home_final' })}`;
  return page({
    title: 'Ramon Meble — меблі для спальні з мʼякими ліжками від виробника | Тернопіль',
    description: 'Виробник колекцій меблів для спальні з мʼякими ліжками: тумби, комоди, шафи, ТВ-тумби. Адаптуємо під розміри кімнати, доставка зібраними по Україні, оплата частинами. Розрахунок за 5 хвилин.',
    path: '/', body, over: true,
    jsonld: [ORG_LD, faqLd],
    preload: '<link rel="preload" as="image" href="/assets/img/brand/hero-poster-1600.webp" media="(min-width: 700px)"><link rel="preload" as="image" href="/assets/img/brand/hero-poster-m-720.webp" media="(max-width: 699px)">',
  });
}

/* ---------------- FURNITURE INDEX ---------------- */
function furnitureIndex() {
  const body = `
<section class="page-hero">
  <div class="container">
    ${crumbs([['Головна', '/'], ['Колекції меблів', '/furniture/']])}
    <div class="page-hero__grid">
      <div style="display:grid;gap:20px"><p class="eyebrow">Корпусні меблі</p><h1 class="display">Колекції <span class="light">меблів</span></h1></div>
      <div style="display:grid;gap:20px;justify-items:start"><p class="lead">${catalog.series.length} колекцій і ${furniture.length} виробів: приліжкові тумби, комоди, шафи, ТВ-тумби, туалетні столики та консолі. Кожну колекцію адаптуємо під розміри вашої кімнати.</p><div class="flex gap-1 wrap"><button class="btn btn--gold" type="button" data-modal="lead">Підібрати комплект</button><a class="btn btn--ghost" href="/catalog/">Шукати за категорією</a></div></div>
    </div>
  </div>
</section>
<section class="section" style="padding-top:0">
  <div class="container">
    <div class="collections">${catalog.series.map((s, i) => seriesCard(s, { eager: i < 4 })).join('')}${pickTile()}</div>
    <div class="cat-chips mt-5" style="justify-content:center">${CAT_ORDER.filter((c) => catCounts[c] && c !== 'other').map((c) => `<a class="chip" href="/catalog/?cat=${c}">${CATS[c]} <span>${catCounts[c]}</span></a>`).join('')}</div>
  </div>
</section>
${bedsRail('До колекцій пасують мʼякі ліжка')}
${finalCta({ title: 'Не знаєте, яку колекцію обрати? <span class="light">Підкажемо.</span>', text: 'Опишіть кімнату або надішліть фото — менеджер підбере колекцію, розрахує вартість комплекту й запропонує безкоштовну візуалізацію.', source: 'furniture_final' })}`;
  return page({
    title: 'Колекції корпусних меблів для спальні — Ramon Meble',
    description: `${catalog.series.length} колекцій меблів для спальні та вітальні: Bristol, Tokyo, Mone, Keln, Modena, Toronto, Bremen та інші. Тумби, комоди, шафи, ТВ-тумби від виробника.`,
    path: '/furniture/', body, active: 'furniture',
    jsonld: [crumbsLd([['Головна', '/'], ['Колекції меблів', '/furniture/']])],
  });
}

/* ---------------- SERIES ---------------- */
function seriesPage(s) {
  const list = furniture.filter((p) => p.series === s.key);
  const cats = CAT_ORDER.filter((c) => list.some((p) => p.category === c));
  const catSummary = cats.map((c) => CATS[c].toLowerCase()).join(', ');
  const others = catalog.series.filter((x) => x.key !== s.key);
  const body = `
<section class="page-hero page-hero--dark" style="padding-bottom:0;overflow:hidden">
  <div class="container">
    ${crumbs([['Головна', '/'], ['Колекції', '/furniture/'], [s.name, s.url]])}
    <div class="split" style="align-items:end">
      <div class="on-dark" style="display:grid;gap:22px;padding-bottom:clamp(40px,6vw,80px)">
        <p class="eyebrow">Колекція · ${items(list.length)}</p>
        <h1 class="display">${esc(s.name)}</h1>
        <p class="lead">Колекція «${esc(s.nameUa)}»: ${catSummary}. Обирайте окремі вироби або збирайте комплект для спальні — адаптуємо під розміри вашої кімнати.</p>
        <div class="flex gap-1 wrap"><button class="btn btn--gold" type="button" data-modal="lead" data-context="Колекція ${esc(s.name)} — комплект">Розрахувати комплект ${icon.arrow}</button><button class="btn btn--ghost-light" type="button" data-modal="viz" data-context="Колекція ${esc(s.name)}">Візуалізація в моїй кімнаті</button></div>
      </div>
      <div class="split__media" style="aspect-ratio:4/5;border-radius:var(--radius) var(--radius) 0 0">${img(s.cover, { alt: `Колекція ${s.name} в інтерʼєрі`, sizes: '(min-width:1000px) 45vw, 100vw', eager: true, w: 1400 })}</div>
    </div>
  </div>
</section>
${cats.length > 1 ? `<div class="filters"><div class="container"><div class="filters__row" role="toolbar" aria-label="Фільтр за категорією" data-filter-group><button class="chip is-active" type="button" data-filter-cat="all" aria-pressed="true">Усі <span>${list.length}</span></button>${cats.map((c) => `<button class="chip" type="button" data-filter-cat="${c}" aria-pressed="false">${CATS[c]} <span>${list.filter((p) => p.category === c).length}</span></button>`).join('')}</div></div></div>` : ''}
<section class="section" style="padding-top:40px" data-filter-scope>
  <div class="container">
    <div class="grid-products" data-grid>${list.map((p) => productCard(p)).join('')}</div>
    <div class="mt-5" style="display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))">
      ${priceNote()}
      <div class="price-note" style="background:var(--ink);color:#fff;border-color:var(--ink)"><p class="price-note__t" style="color:#fff">${icon.calc}Отримайте розрахунок комплекту</p><p class="small" style="color:var(--muted-on-dark)">Натисніть «+» на виробах, які вам подобаються, — і надішліть добірку на прорахунок одним кліком. Або просто залиште контакти.</p><div class="flex gap-1 wrap"><button class="btn btn--gold btn--sm" type="button" data-cart-open>Мій прорахунок</button><button class="btn btn--ghost-light btn--sm" type="button" data-modal="lead" data-context="Колекція ${esc(s.name)}">Залишити контакти</button></div></div>
    </div>
  </div>
</section>
${bedsRail()}
<section class="section section--tight">
  <div class="container">
    <div class="flex jc-sb ai-c wrap gap-2" style="margin-bottom:32px"><h2 class="h3">Інші колекції</h2><a class="link-arrow" href="/furniture/">Усі колекції ${icon.arrow}</a></div>
    <div class="rail">${others.map((o) => seriesCard(o, { sizes: '(min-width:1180px) 20vw, (min-width:760px) 25vw, 45vw' })).join('')}</div>
  </div>
</section>
${finalCta({ title: `Розрахуємо комплект ${esc(s.name)} <span class="light">за 5 хвилин</span>`, source: `series_${s.key}` })}`;
  return page({
    title: `Колекція ${s.name} (${s.nameUa}) — меблі для спальні | Ramon Meble`,
    description: `Колекція меблів ${s.name} від виробника Ramon: ${catSummary}. ${items(list.length)}. Адаптуємо під розміри кімнати, доставка зібраними по Україні.`,
    path: s.url, body, active: 'furniture', ogImage: imgUrl(s.cover),
    jsonld: [crumbsLd([['Головна', '/'], ['Колекції', '/furniture/'], [s.name, s.url]])],
  });
}

/* ---------------- BEDS ---------------- */
function bedsPage() {
  const body = `
<section class="page-hero">
  <div class="container">
    ${crumbs([['Головна', '/'], ['Ліжка', '/bed/']])}
    <div class="page-hero__grid">
      <div style="display:grid;gap:20px"><p class="eyebrow">${beds.length} моделей</p><h1 class="display">Мʼякі <span class="light">ліжка</span></h1></div>
      <div style="display:grid;gap:20px;justify-items:start"><p class="lead">Ліжка з пневматично-газовим підйомним механізмом. Тканину та текстуру обираєте ви, розміри — від 140×200 до 200×200 см. Поєднуються з будь-якою нашою колекцією корпусних меблів.</p><div class="flex gap-1 wrap"><button class="btn btn--gold" type="button" data-modal="lead" data-context="Мʼяке ліжко">Дізнатися вартість</button><button class="btn btn--ghost" type="button" data-modal="viz" data-context="Мʼяке ліжко">Візуалізація ліжка в моїй кімнаті</button></div></div>
    </div>
  </div>
</section>
<section class="section" style="padding-top:0">
  <div class="container">
    <div class="grid-products">${beds.map((p, i) => productCard(p)).join('')}</div>
    <div class="mt-5" style="display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))">
      ${priceNote(BED_PRICE_FACTORS, 'Від чого залежить вартість ліжка')}
      <div class="price-note"><p class="price-note__t">${icon.check}Що ви отримуєте</p><ul class="ticks" style="border:0">
        <li style="padding:10px 0;border:0">${icon.ruler}<div><b style="font-size:15px">Каркас</b><p>Дерево + фанера або ДСП — залежно від моделі</p></div></li>
        <li style="padding:10px 0;border:0">${icon.box}<div><b style="font-size:15px">Підйомний механізм</b><p>Пневматично-газовий підйомник</p></div></li>
        <li style="padding:10px 0;border:0">${icon.image}<div><b style="font-size:15px">Безкоштовна візуалізація</b><p>Покажемо ліжко у вашій кімнаті</p></div></li>
      </ul></div>
    </div>
  </div>
</section>
<section class="section section--tight section--white">
  <div class="container">
    <div class="flex jc-sb ai-c wrap gap-2" style="margin-bottom:32px"><h2 class="h3">Доповніть ліжко колекцією меблів</h2><a class="link-arrow" href="/furniture/">Усі колекції ${icon.arrow}</a></div>
    <div class="rail">${catalog.series.map((o) => seriesCard(o, { sizes: '(min-width:1180px) 20vw, (min-width:760px) 25vw, 45vw' })).join('')}</div>
  </div>
</section>
${finalCta({ title: 'Розрахуємо вартість ліжка <span class="light">під ваші параметри</span>', text: 'Тканина, розмір матраца, ніжки — менеджер підкаже оптимальний варіант і надішле розрахунок до 5 хвилин.', source: 'beds_final' })}`;
  return page({
    title: 'Мʼякі ліжка з підйомним механізмом — Ramon Meble',
    description: `${beds.length} моделей мʼяких ліжок з підйомним механізмом: Layton, Bilbao, Antica, Floyd, Harlem, Onyx та інші. Тканина на вибір, розміри 140–200 см. Безкоштовна візуалізація.`,
    path: '/bed/', body, active: 'beds',
    jsonld: [crumbsLd([['Головна', '/'], ['Ліжка', '/bed/']])],
  });
}

/* ---------------- CATALOG (all + filters) ---------------- */
function catalogPage() {
  const cats = CAT_ORDER.filter((c) => catCounts[c]);
  const body = `
<section class="page-hero" style="padding-bottom:28px">
  <div class="container">
    ${crumbs([['Головна', '/'], ['Каталог', '/catalog/']])}
    <div class="page-hero__grid">
      <div style="display:grid;gap:20px"><p class="eyebrow">${products.length} виробів</p><h1 class="display">Каталог <span class="light">меблів</span></h1></div>
      <p class="lead">Усі вироби з усіх колекцій в одному місці. Відфільтруйте за категорією чи колекцією та додайте потрібне в прорахунок.</p>
    </div>
  </div>
</section>
<div class="filters"><div class="container"><div class="filters__row" data-filter-group role="toolbar" aria-label="Фільтри каталогу">
  <button class="chip is-active" type="button" data-filter-cat="all" aria-pressed="true">Усі <span>${products.length}</span></button>
  ${cats.map((c) => `<button class="chip" type="button" data-filter-cat="${c}" aria-pressed="false">${CATS[c]} <span>${catCounts[c]}</span></button>`).join('')}
  <button class="chip" type="button" data-filter-cat="beds" aria-pressed="false">Ліжка <span>${beds.length}</span></button>
  <label class="sr-only" for="f-series">Колекція</label>
  <select class="filters__select" id="f-series" data-filter-series><option value="all">Усі колекції</option>${catalog.series.map((s) => `<option value="${s.key}">${esc(s.name)}</option>`).join('')}</select>
</div></div></div>
<section class="section" style="padding-top:0" data-filter-scope>
  <div class="container">
    <div class="result-info"><span data-result-count aria-live="polite">Показано ${products.length} виробів</span><button class="link-arrow" type="button" data-cart-open>${icon.calc} Мій прорахунок</button></div>
    <div class="grid-products" data-grid>${[...furniture, ...beds].map((p) => productCard(p)).join('')}</div>
    <p class="empty-state" data-empty hidden>За цими фільтрами нічого не знайдено. <button class="u-link" type="button" data-filter-reset style="font-weight:600">Скинути фільтри</button></p>
  </div>
</section>
${finalCta({ source: 'catalog_final' })}`;
  return page({
    title: 'Каталог меблів для спальні та вітальні — Ramon Meble',
    description: 'Повний каталог Ramon: приліжкові тумби, комоди, шафи, ТВ-тумби, туалетні столики, консолі та мʼякі ліжка. Фільтр за колекцією та категорією.',
    path: '/catalog/', body, active: 'catalog',
    jsonld: [crumbsLd([['Головна', '/'], ['Каталог', '/catalog/']])],
  });
}

/* ---------------- PRODUCT ---------------- */
const SWATCH = { 'Білий перл': 'bily', 'Глиняний сірий': 'glyna', 'Кашемір': 'kashemir', 'Попелястий': 'popelyasty', 'Антрацит': 'antracyt', 'Шиншила': 'shynshyla', 'Кобальт': 'kobalt', 'Ясен кала': 'yasen-cala', 'Рокфорд гікорі': 'rokford-gikori' };
const SOLID = { 'Чорний': '#1b1a19', 'Білий': '#f8f7f4', 'Сатин': 'linear-gradient(135deg,#efe9df,#d9d0c3)' };
function productPage(p) {
  const isBed = p.category === 'beds';
  const s = seriesByKey[p.series];
  const name = quoteUa(p.name);
  const variant = p.variant !== undefined ? variantLabel(p.variant) : '';
  const seriesLink = isBed ? ['Ліжка', '/bed/'] : [s.name, s.url];
  const trail = isBed ? [['Головна', '/'], ['Ліжка', '/bed/'], [name, p.url]] : [['Головна', '/'], ['Колекції', '/furniture/'], [s.name, s.url], [name, p.url]];
  const slides = p.images.map((k, i) => `<div class="gallery__slide" data-full="${imgUrl(k)}">${img(k, { alt: `${name} — фото ${i + 1}`, sizes: '(min-width:1000px) 55vw, 100vw', eager: i === 0, w: 1400 })}</div>`);
  const thumbs = p.images.map((k, i) => `<button class="gallery__thumb${i === 0 ? ' is-active' : ''}" type="button" data-thumb="${i}" aria-label="Фото ${i + 1}">${thumb(k)}</button>`);
  if (p.video) {
    slides.splice(1, 0, `<div class="gallery__slide gallery__slide--video"><video controls playsinline preload="none" poster="${imgUrl(p.images[0])}" src="${p.video}"></video></div>`);
    thumbs.splice(1, 0, `<button class="gallery__thumb gallery__thumb--video" type="button" data-thumb="1" aria-label="Відеоогляд">${thumb(p.images[0])}</button>`);
    thumbs.forEach((t, i) => { thumbs[i] = t.replace(/data-thumb="\d+"/, `data-thumb="${i}"`); });
  }
  const specs = [];
  if (p.sizes) specs.push([isBed ? 'Розміри, мм' : 'Розміри, мм', sizeFmt(p.sizes).replace(/^/, '')]);
  for (const [k, v] of p.specs) if (k !== 'Колір' || !p.colors.length) specs.push([k, v]);
  const colors = p.colors.map((c) => {
    if (SWATCH[c]) return `<span class="swatch"><i style="background-image:url(/assets/img/swatch/${SWATCH[c]}.webp)"></i>${esc(c)}</span>`;
    if (SOLID[c]) return `<span class="swatch"><i style="background:${SOLID[c]}"></i>${esc(c)}</span>`;
    return `<span class="swatch swatch--text"><i>${esc(c[0])}</i>${esc(c)}</span>`;
  }).join('');
  const related = isBed ? [] : furniture.filter((x) => x.series === p.series && x.id !== p.id).sort((a, b) => (a.category === p.category) - (b.category === p.category)).slice(0, 12);
  const ctx = esc(name + (variant ? ` (${variant})` : ''));
  const body = `
<div class="container">
  <div class="product">
    <div>
      ${crumbs(trail)}
      <div class="gallery" data-gallery>
        <div class="gallery__main">
          <div class="gallery__strip" data-strip>${slides.join('')}</div>
          <button class="gallery__arrow gallery__arrow--prev" type="button" data-g-prev aria-label="Попереднє фото" disabled>${icon.arrowL}</button>
          <button class="gallery__arrow gallery__arrow--next" type="button" data-g-next aria-label="Наступне фото">${icon.arrow}</button>
          <span class="gallery__counter" data-g-count>1 / ${slides.length}</span>
        </div>
        ${slides.length > 1 ? `<div class="gallery__thumbs">${thumbs.join('')}</div>` : ''}
      </div>
    </div>
    <div class="product__info">
      <div>
        <a class="product__series" href="${seriesLink[1]}">${isBed ? 'Мʼякі ліжка' : `Колекція ${esc(s.name)}`}</a>
        <h1 class="product__title mt-1">${esc(name)}</h1>
        ${variant ? `<span class="product__variant">${esc(variant)}</span>` : ''}
      </div>
      <dl class="specs">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${colors ? `<div><p class="h4" style="margin-bottom:14px">Доступні кольори</p><div class="swatches">${colors}</div></div>` : ''}
      <div class="product__ctas">
        <button class="btn btn--gold" type="button" data-add="${cartData(p)}" data-add-open>Дізнатися ціну</button>
        <button class="btn btn--ghost" type="button" data-add="${cartData(p)}">${icon.plus}<span data-add-label>Додати до прорахунку</span></button>
      </div>
      <button class="viz-link" type="button" data-modal="viz" data-context="${ctx}">${icon.image}<span><b>Безкоштовна візуалізація в моїй кімнаті</b><span>Надішліть фото — покажемо, як виріб виглядатиме у вас</span></span></button>
      ${priceNote(isBed ? BED_PRICE_FACTORS : PRICE_FACTORS)}
      <ul class="product__trust">
        <li>${icon.box}<span><b>Приїжджає зібраним</b>${isBed ? 'надійно запаковане' : 'окрім шаф — з відеоінструкцією'}</span></li>
        <li>${icon.truck}<span><b>Доставка по Україні</b>до дверей або у відділення НП</span></li>
        <li>${icon.card}<span><b>Оплата частинами</b>3, 6, 12 платежів без переплат</span></li>
        <li>${icon.shield}<span><b>Гарантія</b>12 місяців на фурнітуру</span></li>
      </ul>
    </div>
  </div>
</div>
${isBed ? `<section class="section section--tight" style="margin-top:56px">
  <div class="container">
    <div class="flex jc-sb ai-c wrap gap-2" style="margin-bottom:32px"><h2 class="h3">До цього ліжка пасуватиме один із комплектів</h2><a class="link-arrow" href="/furniture/">Усі колекції ${icon.arrow}</a></div>
    <div class="rail">${catalog.series.map((o) => seriesCard(o, { sizes: '(min-width:1180px) 20vw, (min-width:760px) 25vw, 45vw' })).join('')}</div>
  </div>
</section>
<section class="section section--tight section--white"><div class="container"><div class="flex jc-sb ai-c wrap gap-2" style="margin-bottom:32px"><h2 class="h3">Інші ліжка</h2><a class="link-arrow" href="/bed/">Усі ліжка ${icon.arrow}</a></div><div class="rail">${beds.filter((b) => b.id !== p.id).map((b) => productCard(b, { sizes: '(min-width:1180px) 20vw, 45vw' })).join('')}</div></div></section>`
  : `<section class="section section--tight" style="margin-top:56px">
  <div class="container">
    <div class="flex jc-sb ai-c wrap gap-2" style="margin-bottom:32px"><h2 class="h3">З цим також обирають — колекція ${esc(s.name)}</h2><a class="link-arrow" href="${s.url}">Уся колекція ${icon.arrow}</a></div>
    <div class="rail">${related.map((r) => productCard(r, { sizes: '(min-width:1180px) 20vw, (min-width:760px) 25vw, 45vw' })).join('')}</div>
  </div>
</section>
${bedsRail('Мʼякі ліжка до комплекту')}`}
${finalCta({ title: `Дізнайтеся вартість <span class="light">за 5 хвилин</span>`, text: `Менеджер розрахує ${esc(name)} з урахуванням кольору, фурнітури та розмірів і за бажанням підготує безкоштовну візуалізацію.`, source: `product_${p.id}` })}`;
  const desc = `${name}${variant ? ` (${variant.toLowerCase()})` : ''}${isBed ? '' : ` з колекції ${s.name}`}. ${p.sizes ? 'Розміри: ' + sizeFmt(p.sizes) + (isBed ? '' : ' мм') + '. ' : ''}Виробник Ramon Meble — доставка зібраними по Україні, оплата частинами, безкоштовна візуалізація.`;
  return page({
    title: `${name}${variant ? ` — ${variant.toLowerCase()}` : ''} | Ramon Meble`,
    description: desc.slice(0, 300),
    path: p.url, body, active: isBed ? 'beds' : 'furniture', ogImage: imgUrl(p.images[0]),
    jsonld: [crumbsLd(trail), { '@context': 'https://schema.org', '@type': 'Product', name, image: p.images.slice(0, 6).map((k) => SITE.url + imgUrl(k)), brand: { '@type': 'Brand', name: 'Ramon' }, category: CATS[p.category], description: desc }],
  });
}

/* ---------------- ABOUT ---------------- */
function aboutPage() {
  const body = `
<section class="page-hero page-hero--dark fluted" style="padding-bottom:clamp(56px,8vw,110px)">
  <div class="container">
    ${crumbs([['Головна', '/'], ['Про нас', '/about/']])}
    <div class="page-hero__grid on-dark">
      <div style="display:grid;gap:22px"><p class="eyebrow">Про Ramon</p><h1 class="display">Меблі для спальні — <span class="light">наша спеціалізація</span></h1></div>
      <div style="display:grid;gap:20px;justify-items:start"><p class="lead">Ramon — виробник, який експертно спеціалізується на виготовленні сучасних меблів для спальних кімнат.</p><button class="btn btn--gold" type="button" data-modal="lead">Отримати розрахунок</button></div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container maker">
    <div class="reveal"><div class="maker__num"><b>12</b><span>років досвіду у виготовленні індивідуальних меблів</span></div><div class="maker__photo reveal-img">${bimg('meble', [800, 1400], { alt: 'Комод Ramon з рифленими фасадами', sizes: '(min-width:1000px) 40vw, 100vw' })}</div></div>
    <div class="reveal prose" style="--d:.1s;display:grid;gap:24px;align-content:start">
      <h2 class="h2">Від індивідуальних проєктів — <span class="light">до серійних колекцій</span></h2>
      <p class="lead">Наша компанія має 12 років досвіду у виготовленні індивідуальних меблів для сучасних будинків та квартир у преміальній та середній ціновій категорії.</p>
      <p class="muted">Зараз ми створили напрямок серійного виробництва «RAMON», метою якого є робити трендові та популярні серед наших замовників моделі меблів доступнішими для ще більшої кількості клієнтів. При цьому колекції ми й надалі індивідуально адаптуємо під розміри вашої кімнати.</p>
      <ul class="ticks">
        <li>${icon.truck}<div><b>Доставимо меблі по Україні до дверей будинку</b></div></li>
        <li>${icon.box}<div><b>Меблі приїдуть зібраними та в надійному пакуванні</b><p>Що заощадить вам час і кошти.</p></div></li>
        <li>${icon.leaf}<div><b>Наші вироби — продумані, сучасні та екологічні</b></div></li>
        <li>${icon.sofa}<div><b>В асортименті є меблі для вітальні</b><p>ТВ-тумби, комоди, вітрини, підвісні консолі.</p></div></li>
      </ul>
    </div>
  </div>
</section>
<section class="section section--dark fluted">
  <div class="container">
    <div class="section-head section-head--split on-dark"><div style="display:grid;gap:18px"><p class="eyebrow">Сервіс</p><h2 class="h2">Наш сервіс <span class="light">для клієнта</span></h2></div><p class="lead">Матеріали: ДСП нових колекцій, МДФ, фурнітура прихованого монтажу з дотягом. Вироби захищені від вологи та сторонніх запахів.</p></div>
    <div class="service">${SERVICE.map((s, i) => `<div class="service__item reveal" style="--d:${(i % 3) * 0.08}s"><span class="service__icon">${icon[s.icon]}</span><h3 class="service__t">${s.t}</h3><p class="service__d">${s.d}</p></div>`).join('')}</div>
  </div>
</section>
<section class="section" id="safety">
  <div class="container safety">
    <div class="safety__media reveal-img">${bimg('safety-baner', [700, 1080], { alt: 'Закромковані та незакромковані торці ДСП', sizes: '(min-width:1000px) 38vw, 100vw' })}</div>
    <div style="display:grid;gap:24px">
      <p class="eyebrow">Безпека</p><h2 class="h2">Безпечні меблі <span class="light">без формальдегіду</span></h2>
      <p class="lead">Навіть якісні меблі можуть бути небезпечними, якщо торці ДСП не закрайковані. Формальдегід — токсичний газ, який міститься в клейових смолах ДСП. Для дому безпечними вважаються плити класу E1 або E0.</p>
      <div class="callout">❗ Головний ризик — не клас ДСП, а <b>відкриті торці</b>: саме з них формальдегід виділяється найактивніше.</div>
      <div class="compare">
        <div class="compare__col compare__col--bad"><h3>${icon.x} Як буває</h3><ul><li>${icon.x}<span>торці не закрайковані</span></li><li>${icon.x}<span>крайка лише з видимих сторін</span></li><li>${icon.x}<span>задні та внутрішні частини «голі»</span></li></ul></div>
        <div class="compare__col compare__col--good"><h3>${icon.shield} Як має бути</h3><ul><li>${icon.check}<span>ламіноване ДСП класу E1 або E0</span></li><li>${icon.check}<span>оброблені всі торці деталей</span></li><li>${icon.check}<span>якісна крайка (ABS або аналог)</span></li></ul></div>
      </div>
      <div class="callout" style="background:var(--ink);color:#fff">✔️ <b>Наш підхід:</b> обробляємо всі торці, а не лише видимі. Тому наші меблі — без різкого запаху і безпечні для щоденного життя.</div>
    </div>
  </div>
</section>
${reviewsSection()}
${finalCta({ source: 'about_final' })}`;
  return page({ title: 'Про виробника Ramon Meble — 12 років досвіду в меблях', description: 'Ramon — виробник сучасних меблів для спальних кімнат з 12-річним досвідом індивідуальних меблів. Ручна збірка, доставка зібраними, обробка всіх торців ДСП.', path: '/about/', body, active: 'about', jsonld: [ORG_LD, crumbsLd([['Головна', '/'], ['Про нас', '/about/']])] });
}

/* ---------------- COOPERATION ---------------- */
function coopPage() {
  const extra = `<div class="field"><input id="co-email" name="email" type="email" autocomplete="email" placeholder=" " required><label for="co-email">E-mail для звʼязку</label><span class="field__err">Вкажіть коректний e-mail</span></div><div class="field"><input id="co-city" name="city" type="text" autocomplete="address-level2" placeholder=" " required><label for="co-city">Ваше місто</label><span class="field__err">Вкажіть місто</span></div>`;
  const body = `
<section class="page-hero page-hero--dark fluted" style="padding-bottom:clamp(56px,8vw,110px)">
  <div class="container">
    ${crumbs([['Головна', '/'], ['Співпраця', '/cooperation/']])}
    <div class="split" style="align-items:start">
      <div class="on-dark" style="display:grid;gap:24px">
        <p class="eyebrow">Для дизайнерів і партнерів</p>
        <h1 class="display">Співпраця <span class="light">з Ramon</span></h1>
        <p class="lead">Працюєте з інтерʼєрами чи продаєте меблі? Надамо все, щоб вашим клієнтам було легко обрати та отримати меблі Ramon.</p>
        <ul class="ticks">${COOP.map((c) => `<li>${icon[c.icon]}<div><b>${c.t}</b><p>${c.d}</p></div></li>`).join('')}</ul>
      </div>
      <div class="form-card" id="coop-form">
        <h2 class="h3">Заповніть форму для співпраці</h2>
        <p class="small muted" style="margin:6px 0 22px">Після отримання заявки надамо прайси та умови.</p>
        <div class="lead-wrap"><form class="form" data-lead="cooperation" data-source="cooperation" novalidate>
          <div class="field"><input id="co-name" name="fullName" type="text" autocomplete="name" placeholder=" " required minlength="2"><label for="co-name">Ваше імʼя</label><span class="field__err">Вкажіть, будь ласка, імʼя</span></div>
          <div class="field field--phone"><input id="co-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder=" " required data-phone><span class="prefix">+380</span><label for="co-phone">Номер телефону</label><span class="field__err">Номер має містити 9 цифр після +380</span></div>
          ${extra}
          <button class="btn btn--gold btn--block" type="submit"><span class="spinner" aria-hidden="true"></span><span class="btn-label">Надіслати заявку</span></button>
          <p class="form-status" role="alert">Не вдалося надіслати. Перевірте дані та спробуйте ще раз або зателефонуйте: <a href="tel:${SITE.phone}"><b>${SITE.phoneHuman}</b></a></p>
          <p class="form__consent">Натискаючи «Надіслати заявку», ви погоджуєтесь на <a href="/privacy/">обробку персональних даних</a>.</p>
        </form><div class="form-success" role="status">${icon.check}<b class="h3">Дякуємо за заявку</b><p class="muted">Ми отримали вашу заявку. Після обробки надамо прайси та умови співпраці.</p></div></div>
      </div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="section-head section-head--split"><div style="display:grid;gap:18px"><p class="eyebrow">Асортимент для ваших проєктів</p><h2 class="h2">${catalog.series.length} колекцій <span class="light">і ${beds.length} моделей ліжок</span></h2></div><a class="link-arrow" href="/furniture/">Переглянути колекції ${icon.arrow}</a></div>
    <div class="collections">${catalog.series.slice(0, 8).map((s) => seriesCard(s)).join('')}</div>
  </div>
</section>`;
  return page({ title: 'Співпраця для дизайнерів і партнерів — Ramon Meble', description: 'Співпраця з виробником меблів Ramon: 3D-моделі всіх виробів, прайси в PDF для клієнтів, схеми з розмірами, доставка у зібраному вигляді.', path: '/cooperation/', body, active: 'coop', jsonld: [crumbsLd([['Головна', '/'], ['Співпраця', '/cooperation/']])] });
}

function models3dPage() {
  const body = `
<section class="page-hero page-hero--dark fluted" style="min-height:56svh;display:flex;align-items:center">
  <div class="container on-dark" style="display:grid;gap:24px;max-width:860px">
    ${crumbs([['Головна', '/'], ['3D-моделі для дизайнерів', '/3d-models/']])}
    <p class="eyebrow">Для дизайнерів</p>
    <h1 class="display">3D-моделі <span class="light">виробів Ramon</span></h1>
    <p class="lead">Доступ до каталогів, товарів та 3D-моделей Ramon надаємо дизайнерам-партнерам. Залиште заявку на співпрацю — і ми надамо доступ, прайси та умови.</p>
    <div class="flex gap-1 wrap"><a class="btn btn--gold" href="/cooperation/#coop-form">Отримати доступ ${icon.arrow}</a><a class="btn btn--ghost-light" href="tel:${SITE.phone}">${icon.phone}${SITE.phoneHuman}</a></div>
  </div>
</section>
<section class="section">
  <div class="container split" style="align-items:start">
    <div class="reveal" style="display:grid;gap:18px"><p class="eyebrow">Що отримують партнери</p><h2 class="h2">Усе для роботи <span class="light">з вашими клієнтами</span></h2><p class="lead">Після заявки на співпрацю надамо доступ, прайси та умови.</p><a class="btn btn--gold" href="/cooperation/#coop-form" style="justify-self:start">Залишити заявку ${icon.arrow}</a></div>
    <ul class="ticks reveal" style="--d:.1s">${COOP.map((c) => `<li>${icon[c.icon]}<div><b>${c.t}</b><p>${c.d}</p></div></li>`).join('')}</ul>
  </div>
</section>
<section class="section section--paper2">
  <div class="container">
    <div class="section-head section-head--split"><div style="display:grid;gap:18px"><p class="eyebrow">Колекції</p><h2 class="h2">${catalog.series.length} колекцій <span class="light">для ваших проєктів</span></h2></div><a class="link-arrow" href="/furniture/">Усі колекції ${icon.arrow}</a></div>
    <div class="collections">${catalog.series.slice(0, 8).map((s) => seriesCard(s)).join('')}</div>
  </div>
</section>`;
  return page({ title: '3D-моделі меблів для дизайнерів — Ramon Meble', description: '3D-моделі всіх виробів Ramon для дизайнерів інтерʼєру: змінюйте розміри, декори та деталі під конкретний інтерʼєр. Доступ — для партнерів.', path: '/3d-models/', body, active: 'coop' });
}

/* ---------------- CONTACTS ---------------- */
function contactsPage() {
  const body = `
<section class="page-hero">
  <div class="container">
    ${crumbs([['Головна', '/'], ['Контакти', '/contacts/']])}
    <div class="page-hero__grid"><div style="display:grid;gap:20px"><p class="eyebrow">Звʼяжіться з нами</p><h1 class="display">Контакти</h1></div><p class="lead">Салон і виробництво — у Тернополі. Доставляємо по всій Україні. Пишіть, телефонуйте або запишіться на онлайн-тур салоном.</p></div>
  </div>
</section>
<section class="section" style="padding-top:0">
  <div class="container split" style="align-items:stretch">
    <div style="display:grid;gap:28px;align-content:start">
      <ul class="ticks">
        <li>${icon.phone}<div><b>Телефон</b><p><a class="u-link" href="tel:${SITE.phone}" data-track="phone" style="color:var(--text);font-size:20px;font-weight:600">${SITE.phoneHuman}</a></p></div></li>
        <li>${icon.mail}<div><b>Електронна пошта</b><p><a class="u-link" href="mailto:${SITE.email}">${SITE.email}</a></p></div></li>
        <li>${icon.pin}<div><b>Салон</b><p>${SITE.address}<br><a class="u-link" href="${SITE.mapUrl}" target="_blank" rel="noopener" style="color:var(--gold-text);font-weight:600">Відкрити в Google Maps</a></p></div></li>
        <li>${icon.instagram}<div><b>Соцмережі</b><p><a class="u-link" href="${SITE.instagram}" target="_blank" rel="noopener">Instagram</a> · <a class="u-link" href="${SITE.facebook}" target="_blank" rel="noopener">Facebook</a></p></div></li>
      </ul>
      <div class="flex gap-1 wrap"><button class="btn btn--gold" type="button" data-modal="lead">Отримати розрахунок</button><button class="btn btn--ghost" type="button" data-modal="tour">Онлайн-тур салоном</button></div>
    </div>
    <div class="split__media" style="min-height:420px"><iframe class="map-embed" src="${SITE.mapEmbed}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Ramon Meble на карті: ${SITE.address}"></iframe></div>
  </div>
</section>
${finalCta({ source: 'contacts_final' })}`;
  return page({ title: 'Контакти Ramon Meble — салон меблів у Тернополі', description: `Ramon Meble: ${SITE.address}. Телефон ${SITE.phoneHuman}, e-mail ${SITE.email}. Доставка меблів по всій Україні, онлайн-тур салоном.`, path: '/contacts/', body, active: 'contacts', jsonld: [ORG_LD, crumbsLd([['Головна', '/'], ['Контакти', '/contacts/']])] });
}

/* ---------------- LEGAL ---------------- */
function legalPage(file, title, p, h1) {
  const raw = fs.readFileSync(path.join(ROOT, 'src/data', file), 'utf8').trim().split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean);
  const isHead = (t) => /^\d+\.\s+[А-ЯІЇЄҐA-Z]/.test(t) && t.length < 80 && !/^\d+\.\d/.test(t);
  const paras = raw.filter((t, i) => !(i < 2 && file === 'oferta.txt')).map((t) => (isHead(t) || (file === 'privacy.txt' && t.length < 45 && !t.endsWith('.')) ? `<h2>${esc(t)}</h2>` : `<p>${esc(t).replace(/(https?:\/\/[^\s]+?)([.,]?)(\s|$)/g, '<a href="$1">$1</a>$2$3').replace(/([\w.]+@[\w.]+\.\w+)/g, '<a href="mailto:$1">$1</a>')}</p>`)).join('\n');
  const sub = file === 'oferta.txt' ? `<p class="lead" style="margin-bottom:32px">${esc(raw[1])}</p>` : '';
  const body = `<section class="section legal"><div class="container">${crumbs([['Головна', '/'], [h1, p]])}<h1 class="h2">${esc(h1)}</h1>${sub}<div class="prose">${paras}</div></div></section>`;
  return page({ title: `${title} — Ramon Meble`, description: `${h1} інтернет-магазину Ramon Meble.`, path: p, body });
}

function notFound() {
  return page({ title: 'Сторінку не знайдено — Ramon Meble', description: 'Сторінку не знайдено.', path: '/404.html', noindex: true, body: `<section class="not-found"><div class="container" style="display:grid;gap:22px;justify-items:center"><b>404</b><h1 class="h2">Такої сторінки <span class="light">не існує</span></h1><p class="lead">Можливо, її перенесли. Перегляньте колекції або поверніться на головну.</p><div class="flex gap-1 wrap" style="justify-content:center"><a class="btn btn--gold" href="/furniture/">Колекції меблів</a><a class="btn btn--ghost" href="/">На головну</a></div></div></section>` });
}

const redirect = (to) => `<!doctype html>\n<html lang="uk"><head><meta charset="utf-8"><title>Ramon Meble</title><link rel="canonical" href="${SITE.url}${to}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}"><script>location.replace('${to}'+location.search)</script></head><body><a href="${to}">Перейти</a></body></html>`;

/* ---------------- write ---------------- */
add('index.html', home(), '/', '1.0');
add('furniture/index.html', furnitureIndex(), '/furniture/', '0.9');
for (const s of catalog.series) add(`furniture/${s.key}/index.html`, seriesPage(s), s.url, '0.8');
add('bed/index.html', bedsPage(), '/bed/', '0.9');
add('catalog/index.html', catalogPage(), '/catalog/', '0.8');
for (const p of products) add(p.url.slice(1) + 'index.html', productPage(p), p.url, '0.7');
add('about/index.html', aboutPage(), '/about/', '0.6');
add('cooperation/index.html', coopPage(), '/cooperation/', '0.6');
add('3d-models/index.html', models3dPage(), '/3d-models/', '0.3');
add('contacts/index.html', contactsPage(), '/contacts/', '0.6');
add('oferta/index.html', legalPage('oferta.txt', 'Договір публічної оферти', '/oferta/', 'Договір публічної оферти'), '/oferta/', '0.2');
add('privacy/index.html', legalPage('privacy.txt', 'Політика конфіденційності', '/privacy/', 'Політика конфіденційності'), '/privacy/', '0.2');
write('404.html', notFound());
// legacy routes of the old SPA
write('filtered-products/index.html', redirect('/catalog/'));
write('furniture/kelnOnLegs/index.html', redirect('/furniture/kelnonlegs/'));
write('kelnOnLegs/index.html', redirect('/furniture/kelnonlegs/'));

const today = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(([u, pr]) => `<url><loc>${SITE.url}${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
console.log(`Built ${sitemap.length} pages → docs/`);
