import { addDays, today, lastDay, nextFree, shortDate, prettyDate, interval, money, rate, regularRate, savings, tubRate, durations, hoursLabel } from './booking-model.mjs?v=shore4';

const iconPaths = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  expand: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  guests: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m2-16a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 5v2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  house: '<path d="m3 10 9-7 9 7M5 9v11h14V9m-9 11v-7h4v7"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  bag: '<rect x="5" y="7" width="14" height="14" rx="2"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
};
export const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
export const escapeHTML = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export const urlFor = (page, options = {}) => {
  const query = new URLSearchParams(Object.entries(options).filter(([, value]) => value !== null && value !== undefined));
  return `/banya-u-vody/${page ? `${page}/` : ''}${query.size ? `?${query}` : ''}`;
};

const pages = [['o-bane', 'О бане'], ['ceny', 'Цены и услуги'], ['svobodnye-daty', 'Свободные даты'], ['pered-vizitom', 'Перед визитом']];
const links = page => pages.map(([path, label]) => `<a href="${urlFor(path)}"${page === path ? ' aria-current="page"' : ''}>${label}</a>`).join('');
const logo = `<a class="logo" href="/banya-u-vody/" aria-label="Баня у воды, главная"><span>Баня у воды</span><svg viewBox="0 0 48 13" fill="none" aria-hidden="true"><path d="M1 3c8-6 15 6 23 0s15 6 23 0M9 10c5-4 10 4 15 0s10 4 15 0" stroke="currentColor" stroke-linecap="round"/></svg></a>`;
const bookingLink = (text = 'Выбрать дату', className = 'button primary') => `<a class="${className}" href="/banya-u-vody/svobodnye-daty/">${icon('calendar')}${text}</a>`;

export function shell(page, content) {
  return `<a class="skip" href="#main">К содержанию</a><header class="header ${page === 'home' ? 'over-hero' : ''}"><div class="header-inner wrap">
    ${logo}<nav id="main-nav" aria-label="Главное меню">${links(page)}</nav>
    ${page === 'home' ? '<a href="/banya-u-vody/o-bane/" class="peek" data-photo="steam-room" aria-label="Открыть галерею, 7 фото"><span aria-hidden="true"><img src="/banya-u-vody/assets/terrace-view-thumb.webp" alt=""><img src="/banya-u-vody/assets/steam-room-thumb.webp" alt=""></span>Все фото</a>' : ''}
    <a class="button header-cta" href="/banya-u-vody/svobodnye-daty/">Выбрать дату</a>
    <button type="button" class="icon-button menu-toggle" aria-label="Открыть меню" aria-expanded="false" aria-controls="main-nav">${icon('menu')}</button>
    </div></header><main id="main" tabindex="-1">${content}</main>
    <footer class="footer"><div class="wrap"><div class="footer-main"><div>${logo}<p>Частная баня на дровах у реки</p></div><nav aria-label="Разделы сайта">${links(page)}</nav></div>
    <p class="footer-note">Демонстрационный сайт. Заявки хранятся в вашем браузере.</p></div></footer>`;
}

export const photos = {
  'hero-desktop': { title: 'Дом вечером', description: 'Свет из окон и с террасы отражается в воде.', alt: 'Освещённый банный дом на берегу реки в сумерках', width: 1672, height: 941 },
  'house-day': { title: 'Дом на берегу', description: 'Деревянный дом с крытой террасой стоит у самой воды.', alt: 'Деревянный дом и горячий чан у реки днём', width: 1672, height: 941 },
  'steam-room': { title: 'Парная на дровах', description: 'Два яруса деревянных полков, печь с каменкой и окно на берёзы.', alt: 'Деревянные полки, окно и дровяная печь в парной', width: 1448, height: 1086 },
  'relaxation-room': { title: 'Комната отдыха', description: 'Большой деревянный стол, диван и панорамное окно на реку.', alt: 'Стол и диван в комнате отдыха с видом на реку', width: 1448, height: 1086 },
  'terrace-view': { title: 'Терраса у воды', description: 'После парной можно укутаться в плед и посидеть у реки.', alt: 'Крытая деревянная терраса с двумя креслами на берегу', width: 1672, height: 941 },
  'steam-detail': { title: 'Пар над каменкой', description: 'Медный ковш и горячие камни дровяной печи.', alt: 'Вода льётся из медного ковша на горячие камни', width: 1122, height: 1402 },
  'hot-tub-evening': { title: 'Горячий чан', description: 'Деревянный чан на открытом воздухе рядом с террасой.', alt: 'Пар над деревянным чаном рядом с освещённой террасой', width: 1672, height: 941 },
};

export const photoSource = key => `/banya-u-vody/assets/${key}-${photos[key].width >= 1600 ? '1600' : 'full'}.webp`;
function picture(key, sizes, eager = false) {
  const { alt, width, height } = photos[key];
  return `<img src="/banya-u-vody/assets/${key}-960.webp" srcset="/banya-u-vody/assets/${key}-640.webp 640w, /banya-u-vody/assets/${key}-960.webp 960w, ${photoSource(key)} ${Math.min(width, 1600)}w" sizes="${sizes}" width="${width}" height="${height}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" alt="${alt}">`;
}
function photoButton(key, sizes, eager) {
  return `<button type="button" class="photo" data-photo="${key}" aria-label="Открыть фото. ${photos[key].title}">${picture(key, sizes, eager)}<span class="photo-expand">${icon('expand')}</span></button>`;
}
function figure(key, sizes, eager) {
  const { title, description } = photos[key];
  return `<figure>${photoButton(key, sizes, eager)}<figcaption><h3>${title}</h3><p>${description}</p></figcaption></figure>`;
}

const visitInfo = [
  ['guests', 'Сколько гостей можно пригласить?', 'До 8 человек. На время визита весь дом и терраса в вашем распоряжении.'],
  ['house', 'Что входит в аренду?', 'Парная на дровах, комната отдыха с большим столом и диваном, крытая терраса и полотенца. Горячий чан можно добавить при записи за 2 000 ₽ на весь визит.'],
  ['clock', 'Когда приезжать?', 'К началу выбранного времени. Баню подготовят к вашему приезду, а если вы добавите чан, его прогреют заранее.'],
  ['bag', 'Что взять с собой?', 'Возьмите тапочки, купальные принадлежности для чана и сменную одежду. Можно привезти с собой еду и напитки.'],
];

export function firstWindow() {
  const slot = nextFree(today(), 3);
  if (!slot) return null;
  const when = slot.day === today() ? 'Сегодня' : slot.day === addDays(today(), 1) ? 'Завтра' : shortDate(slot.day);
  return {
    href: urlFor('svobodnye-daty', { day: slot.day, start: slot.start }),
    html: icon('calendar') + '<span><small>Ближайшее время</small><strong>' + when + ' · ' + interval(slot.start, slot.end) + '</strong></span>' + icon('right')
  };
}

export function quickDates() {
  const days = [];
  let from = today();
  while (days.length < 3 && from <= lastDay()) {
    const found = nextFree(from, 3);
    if (!found) break;
    days.push(found);
    from = addDays(found.day, 1);
  }
  return days.length ? `<div class="quick-dates">${days.map(slot => `<a href="${urlFor('svobodnye-daty', { day: slot.day, start: slot.start })}"><span>${prettyDate(slot.day, { weekday: 'long' })}</span><strong>${shortDate(slot.day)}</strong><span>${interval(slot.start, slot.end)}</span></a>`).join('')}</div>` : '<p>На ближайшие дни свободных окон пока нет.</p>';
}

export function home(dates = '') {
  return `<section class="hero" aria-labelledby="hero-title">
    <picture class="hero-image"><source media="(max-width: 620px)" srcset="/banya-u-vody/assets/hero-mobile-640.webp 640w, /banya-u-vody/assets/hero-mobile-full.webp 941w" sizes="100vw"><img src="/banya-u-vody/assets/hero-desktop-1600.webp" srcset="/banya-u-vody/assets/hero-desktop-960.webp 960w, /banya-u-vody/assets/hero-desktop-1600.webp 1600w" sizes="100vw" width="1672" height="941" alt="${photos['hero-desktop'].alt}" fetchpriority="high"></picture>
    <video class="hero-film" muted loop playsinline aria-hidden="true" preload="none"><source media="(max-width:620px)" src="/banya-u-vody/assets/hero-portrait.mp4" type="video/mp4"><source src="/banya-u-vody/assets/hero.mp4" type="video/mp4"></video>
    <div class="hero-shade"></div><div class="wrap hero-content"><svg class="river-mark" viewBox="0 0 96 44" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <path d="M28 24a20 20 0 0 1 40 0M3 25q10-4 22 0t23 0 23 0 22 0M15 32q8-3 19 0t20 0 23 0M30 39q6-2 14 0t19 0"/>
    </svg><h1 id="hero-title">Баня у воды</h1><p>Частная баня на дровах у тихой реки</p><div class="hero-actions">${bookingLink('Выбрать дату', 'button light')}<a class="hero-price" href="/banya-u-vody/ceny/"><del>${money(regularRate)}</del> <b>${money(rate)}</b> в час</a></div></div><button class="film-toggle icon-button" data-film-toggle aria-label="Воспроизвести фоновое видео">${icon('play')}</button>
    </section>
    <section class="facts" aria-label="Условия аренды"><div class="wrap facts-inner">
      <div>${icon('guests')}<span><strong>До 8 гостей</strong><small>Дом целиком</small></span></div>
      <div>${icon('clock')}<span><strong>От 3 часов</strong><small>От ${money(3 * rate)} за визит</small></span></div>
      <a id="first-window" href="/banya-u-vody/svobodnye-daty/">Ближайшее время ${icon('right')}</a>
    </div></section>
    <section class="wrap section spaces"><div class="intro-grid"><div class="intro-copy"><h2>Дом у реки<br>только для вас</h2><p>Пока в печи потрескивают дрова, заварите чай у большого окна. От стола до кресел на террасе всего пара шагов.</p><a class="text-link" href="/banya-u-vody/o-bane/">Заглянуть в дом</a></div><div class="daylight"><button class="photo daylight-picture" data-photo="house-day" aria-label="Открыть фото. Дом днём">${picture('house-day','(max-width:760px) 95vw, 58vw')}${picture('hero-desktop','(max-width:760px) 95vw, 58vw')}<span class="photo-expand">${icon('expand')}</span></button><div class="divider" role="slider" tabindex="0" aria-label="Доля дневного снимка" aria-valuemin="0" aria-valuemax="100" aria-valuenow="57"><span>‹&nbsp; ›</span></div><div class="light-switch" role="group" aria-label="Вид на дом"><button type="button" data-light="day" aria-pressed="false">Днём</button><button type="button" data-light="evening" aria-pressed="false">Вечером</button></div></div></div>
    <div class="section-heading"><h2>Из парной на террасу</h2><a class="text-link" href="/banya-u-vody/o-bane/">Все фото</a></div>
    <div class="photo-pair">${figure('steam-room', '(max-width: 600px) 95vw, 47vw')}${figure('relaxation-room', '(max-width: 600px) 95vw, 47vw')}</div>
    <div class="photo-pair terrace-pair">${figure('terrace-view', '(max-width: 760px) 95vw, 64vw')}${figure('steam-detail', '(max-width: 760px) 45vw, 31vw')}</div></section>
    <section class="evening-rates"><div class="rate-image">${picture('hot-tub-evening','(max-width:760px) 100vw, 55vw')}</div><div class="rate-menu"><h2>Аренда дома</h2><p>Парная на дровах, комната отдыха и крытая терраса. Стоимость за три часа для всей компании.</p>
    <a href="/banya-u-vody/ceny/"><span>Дом целиком</span><strong><del>${money(3 * regularRate)}</del> ${money(3 * rate)}</strong></a>
    <a href="/banya-u-vody/ceny/?tub=1"><span>Дом с горячим чаном</span><strong><del>${money(3 * regularRate + tubRate)}</del> ${money(3 * rate + tubRate)}</strong></a><a class="text-link" href="/banya-u-vody/ceny/">Рассчитать свой визит</a></div></section>
    <section class="wrap section home-dates"><div><h2>Свободные даты</h2><p>Выберите интервал на три часа или откройте календарь для других дат.</p>${bookingLink('Открыть календарь')}</div><div id="nearest-dates">${dates}</div></section>
    <section class="river-guide"><div class="guide-photo">${picture('terrace-view','(max-width:760px) 100vw, 52vw')}</div><div class="guide-copy"><h2>Перед визитом</h2><div class="visit-faq">${visitInfo.slice(1).map(([symbol,question,answer], i) => `<details${i === 0 ? ' open' : ''}><summary>${icon(symbol)}<span>${question}</span></summary><p>${answer}</p></details>`).join('')}</div><a class="text-link" href="/banya-u-vody/pered-vizitom/">Все вопросы перед поездкой</a></div></section>`;
}

export function about() {
  return `<section class="wrap section inner-page"><div class="page-intro"><h1>О бане</h1><p>Деревянный дом у воды для компании до восьми гостей. Из парной можно выйти прямо на террасу. За стеклянной дверью — два кресла и река.</p></div>
    <nav class="room-index" aria-label="Открыть фотографию помещения">${['steam-room','relaxation-room','terrace-view','hot-tub-evening'].map(key => `<button data-photo="${key}">${photos[key].title}</button>`).join('')}</nav><figure class="about-cover">${photoButton('house-day', '(max-width: 760px) 95vw, 86vw', true)}<figcaption><h3>Дом на берегу</h3><p>${photos['house-day'].description}</p></figcaption></figure>
    <div class="photo-pair">${figure('steam-room', '(max-width: 600px) 95vw, 47vw')}${figure('relaxation-room', '(max-width: 600px) 95vw, 47vw')}</div>
    <div class="photo-pair terrace-pair">${figure('terrace-view', '(max-width: 760px) 95vw, 64vw')}${figure('steam-detail', '(max-width: 760px) 45vw, 31vw')}</div>
    <div class="photo-pair">${figure('hot-tub-evening', '(max-width: 600px) 95vw, 47vw')}${figure('hero-desktop', '(max-width: 600px) 95vw, 47vw')}</div>
    <div class="page-end">${bookingLink()}</div></section>`;
}

export function durationSelect(duration) {
  return `<div class="duration-control"><label for="duration">Длительность</label><div class="stepper"><button type="button" data-shift="-1" aria-label="На час меньше">−</button><select id="duration" name="duration">${durations.map(hours => `<option value="${hours}"${hours === duration ? ' selected' : ''}>${hoursLabel(hours)}</option>`).join('')}</select><button type="button" data-shift="1" aria-label="На час больше">+</button></div></div>`;
}

export function tubToggle(tub) {
  return `<label class="tub-toggle"><input type="checkbox" name="tub"${tub ? ' checked' : ''}><span><strong>Горячий чан</strong><small>+ ${money(tubRate)} за визит</small></span></label>`;
}

export function prices(tub) {
  return `<section class="wrap section inner-page"><div class="page-intro"><h1>Цены и услуги</h1><p><del>${money(regularRate)}</del> <b>${money(rate)} в час</b> за весь дом. От 3&nbsp;часов.</p></div><div class="price-layout"><div>${photoButton('hot-tub-evening', '(max-width: 760px) 95vw, 52vw', true)}<div class="price-details"><p><strong>Аренда дома</strong><span>${money(3 * rate)} за 3 часа</span></p><p><strong>Горячий чан у террасы</strong><span>+ ${money(tubRate)} за визит</span></p></div></div>
    <form id="price-form" class="panel price-form"><h2>Стоимость визита</h2>${durationSelect(3)}${tubToggle(tub)}<div class="split-control"><label for="guests">Разделить на компанию</label><select id="guests" name="guests">${Array.from({ length: 8 }, (_, i) => '<option value="' + (i+1) + '"' + (i === 5 ? ' selected' : '') + '>' + (i+1) + ' чел.</option>').join('')}</select></div>
    <div class="invoice" aria-live="polite"><div class="total"><span>За весь визит</span><div><del id="original-total"></del> <strong id="price-total"></strong></div></div>
    <p id="benefit"></p><p id="per-person"></p></div><a class="button primary" id="price-next" href="/banya-u-vody/svobodnye-daty/">Выбрать время</a></form></div></section>`;
}

export function beforeVisit() {
  return `<section class="wrap section inner-page"><div class="page-intro"><h1>Перед визитом</h1><p>Что есть в доме и как подготовиться к поездке.</p></div><div class="visit-layout"><div class="visit-faq">${visitInfo.map(([symbol, question, answer], i) => `<details ${i === 0 ? 'open' : ''}><summary>${icon(symbol)}<span>${question}</span></summary><p>${answer}</p></details>`).join('')}${bookingLink()}</div>${photoButton('terrace-view', '(max-width: 760px) 95vw, 42vw', true)}</div></section>`;
}
