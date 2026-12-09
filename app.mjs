import { home, about, beforeVisit, prices, shell, icon, photos, photoSource, urlFor, firstWindow, quickDates } from './views.mjs?v=shore4';
import { cost, money, splitPrice, savings, subscribe, getBookings } from './booking-model.mjs?v=shore4';
import { admin, bindAdmin, bookingPage, bindBooking, bookingParams, receipt } from './reservations.mjs?v=shore4';

const page = document.body.dataset.page;
const query = new URLSearchParams(location.search);
const params = page === 'svobodnye-daty' ? bookingParams(query) : null;
const tub = query.get('tub') === '1';
const pages = { home, 'o-bane': about, 'pered-vizitom': beforeVisit, ceny: () => prices(tub), 'svobodnye-daty': () => bookingPage(params.duration, params.tub), zayavka: () => receipt(query.get('id')), raspisanie: () => admin(query) };
const app = document.querySelector('#app');
if (!app.querySelector('main')) app.innerHTML = shell(page, pages[page]());
function refreshDates() {
  const link = document.querySelector('#first-window');
  const slot = firstWindow();
  link.href = slot?.href ?? urlFor('svobodnye-daty');
  link.innerHTML = slot?.html ?? 'Открыть календарь' + icon('right');
  document.querySelector('#nearest-dates').innerHTML = quickDates();
}
if (page === 'home') {
  refreshDates();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshDates(); });
}
if (page === 'svobodnye-daty') {
  if (!document.querySelector('#booking-form')) document.querySelector('#main').innerHTML = pages[page]();
  bindBooking(params);
}
if (page === 'raspisanie') bindAdmin(query);
if (page === 'zayavka' || page === 'home') {
  const refresh = () => {
    if (page === 'home') refreshDates();
    else document.querySelector('#main').innerHTML = pages[page]();
  };
  subscribe(refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
}
if (page === 'ceny') {
  const form = document.querySelector('#price-form');
  form.elements.tub.checked = tub;
  function update() {
    const duration = Number(form.elements.duration.value);
    const tub = form.elements.tub.checked;
    const amount = cost(duration, tub);
    const count = Number(form.elements.guests.value);
    const total = form.querySelector('#price-total');
    if (total.textContent && total.textContent !== money(amount) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      total.getAnimations().forEach(animation => animation.cancel());
      total.animate([{ transform: 'translateY(4px)', opacity: .6 }, { transform: 'none', opacity: 1 }], { duration: 190, easing: 'ease-out' });
    }
    total.textContent = money(amount);
    form.querySelector('#original-total').textContent = money(amount + savings(duration));
    form.querySelector('#benefit').textContent = 'Экономия ' + money(savings(duration));
    form.querySelector('#per-person').textContent = count > 1 ? splitPrice(amount, count) : 'Весь дом для одного гостя';
    document.querySelector('#price-next').href = urlFor('svobodnye-daty', { duration, guests: count, tub: tub ? 1 : null });
  }
  form.addEventListener('change', update);
  update();
  form.inert = false;
}

function showLastVisit() {
  const record = getBookings().at(-1);
  let link = document.querySelector('.last-visit');
  if (!record) { link?.remove(); return; }
  if (!link) {
    link = document.createElement('a');
    link.className = 'last-visit';
    document.querySelector('.header-cta').after(link);
  }
  link.href = urlFor('zayavka', { id: record.id });
  link.innerHTML = icon('calendar') + '<span>Моя заявка</span>';
}
showLastVisit();
subscribe(showLastVisit);
window.addEventListener('pageshow', event => { if (event.persisted) showLastVisit(); });

const stepper = document.querySelector('.stepper');
if (stepper) {
  const field = stepper.querySelector('select');
  const buttons = stepper.querySelectorAll('[data-shift]');
  function updateLimits() {
    buttons.forEach(button => {
      const next = field.selectedIndex + Number(button.dataset.shift);
      button.disabled = next < 0 || next >= field.options.length;
    });
  }
  stepper.addEventListener('click', event => {
    const button = event.target.closest('[data-shift]');
    if (!button || button.disabled) return;
    field.selectedIndex += Number(button.dataset.shift);
    field.dispatchEvent(new Event('change', { bubbles: true }));
  });
  field.addEventListener('change', updateLimits);
  updateLimits();
}

const menu = document.querySelector('.menu-toggle');
const header = document.querySelector('.header');
function menuOpen(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  menu.innerHTML = icon(open ? 'close' : 'menu');
  if (open) header.querySelector('nav a').focus({ preventScroll: true });
}
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget) && header.classList.contains('open')) menuOpen(false);
});
menu.addEventListener('click', () => menuOpen(!header.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) { menuOpen(false); menu.focus(); }
});
document.addEventListener('click', event => {
  if (header.classList.contains('open') && !event.composedPath().includes(header)) menuOpen(false);
});

const dialog = document.createElement('dialog');
dialog.className = 'viewer';
document.body.append(dialog);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
if (page === 'home') {
  const video = document.querySelector('.hero-film');
  const control = document.querySelector('[data-film-toggle]');
  let enabled = !motion.matches;
  let visible = true;
  const sync = () => {
    if (enabled && visible && !document.hidden && !dialog.open) video.play().catch(() => {});
    else video.pause();
  };
  function showState() {
    control.innerHTML = icon(video.paused ? 'play' : 'pause');
    control.setAttribute('aria-label', video.paused ? 'Воспроизвести фоновое видео' : 'Приостановить фоновое видео');
  }
  video.addEventListener('playing', () => { video.classList.add('rolling'); showState(); });
  video.addEventListener('pause', showState);
  video.addEventListener('error', () => { video.classList.remove('rolling'); control.hidden = true; });
  control.addEventListener('click', () => { enabled = video.paused; sync(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(video);
  motion.addEventListener('change', () => { enabled = !motion.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  sync();

  new IntersectionObserver(([entry]) => {
    header.classList.toggle('pinned', !entry.isIntersecting && entry.boundingClientRect.top < 0);
  }).observe(document.querySelector('.hero'));

  const daylight = document.querySelector('.daylight');
  const divider = daylight.querySelector('.divider');
  const photo = daylight.querySelector('.photo');
  function compare(value, animate = false) {
    const day = Math.max(0, Math.min(100, Math.round(value)));
    daylight.classList.toggle('wiping', animate && !motion.matches);
    daylight.style.setProperty('--day', day + '%');
    divider.setAttribute('aria-valuenow', day);
    divider.setAttribute('aria-valuetext', day + '% днём, ' + (100 - day) + '% вечером');
    photo.dataset.photo = day < 50 ? 'hero-desktop' : 'house-day';
    photo.setAttribute('aria-label', 'Открыть фото. ' + (day < 50 ? 'Дом вечером' : 'Дом днём'));
    daylight.querySelector('[data-light=day]').setAttribute('aria-pressed', day === 100);
    daylight.querySelector('[data-light=evening]').setAttribute('aria-pressed', day === 0);
  }
  daylight.addEventListener('click', event => {
    const choice = event.target.closest('[data-light]');
    if (choice) compare(choice.dataset.light === 'day' ? 100 : 0, true);
  });
  divider.addEventListener('pointerdown', event => {
    divider.setPointerCapture(event.pointerId);
    daylight.classList.remove('wiping');
  });
  divider.addEventListener('pointermove', event => {
    if (!divider.hasPointerCapture(event.pointerId)) return;
    const rect = daylight.getBoundingClientRect();
    compare(100 * (event.clientX - rect.left) / rect.width);
  });
  divider.addEventListener('keydown', event => {
    const current = Number(divider.getAttribute('aria-valuenow'));
    const next = { ArrowRight: current + 5, ArrowLeft: current - 5, Home: 0, End: 100 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    compare(next);
  });
}
if (!motion.matches) {
  const appear = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      appear.unobserve(entry.target);
      if (!motion.matches) entry.target.animate([
        { opacity: .43, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 540, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  }, { rootMargin: '0px 0px -3% 0px' });
  document.querySelectorAll('.photo-pair figure, .intro-copy, .rate-menu, .guide-copy, .quick-dates').forEach(el => {
    if (el.getBoundingClientRect().top > innerHeight) appear.observe(el);
  });
}
const order = ['house-day','steam-room','relaxation-room','terrace-view','steam-detail','hot-tub-evening','hero-desktop'];
let index = 0;
let trigger;
function displayPhoto(direction = 0) {
  const key = order[index];
  const image = dialog.querySelector('img');
  image.getAnimations().forEach(animation => animation.cancel());
  image.src = photoSource(key);
  if (direction && !motion.matches) {
    image.decode().then(() => {
      if (!image.isConnected || key !== order[index] || motion.matches) return;
      image.animate([{ opacity: .73, transform: 'translateX(' + direction * 13 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'ease-out' });
    }).catch(() => {});
  }
  dialog.querySelector('img').alt = photos[key].alt;
  dialog.querySelector('figcaption').textContent = photos[key].title + ' · ' + (index + 1) + ' / ' + order.length;
  for (const thumb of dialog.querySelectorAll('[data-frame]')) {
    thumb.setAttribute('aria-pressed', String(Number(thumb.dataset.frame) === index));
  }
}
function step(amount) {
  index = (index + amount + order.length) % order.length;
  displayPhoto(Math.sign(amount));
}
document.addEventListener('click', event => {
  const target = event.target.closest('[data-photo],[data-video]');
  if (!target) return;
  if (target.matches('a') && (event.ctrlKey || event.metaKey || event.shiftKey)) return;
  event.preventDefault();
  trigger = target;
  const gallery = !!target.dataset.photo;
  dialog.setAttribute('aria-label', gallery ? 'Фотогалерея' : 'Видео о бане');
  dialog.innerHTML = '<button class="viewer-close icon-button" aria-label="Закрыть">' + icon('close') + '</button>' + (gallery
    ? '<figure><img alt=""><figcaption aria-live="polite"></figcaption></figure><button class="prev icon-button" aria-label="Предыдущее фото">' + icon('left') + '</button><button class="next icon-button" aria-label="Следующее фото">' + icon('right') + '</button>'
    : '<video controls playsinline poster="/banya-u-vody/assets/hero-desktop-960.webp" src="/banya-u-vody/assets/hero.mp4"></video>');
  dialog.showModal();
  document.body.classList.add('viewing');
  dialog.querySelector('.viewer-close').focus();
  if (gallery) {
    const strip = document.createElement('div');
    strip.className = 'filmstrip';
    strip.setAttribute('role','group');
    strip.setAttribute('aria-label','Выбор фотографии');
    strip.innerHTML = order.map((key, frame) => '<button data-frame="' + frame + '" aria-label="' + photos[key].title + '"><img src="/banya-u-vody/assets/' + key + '-thumb.webp" alt=""></button>').join('');
    dialog.append(strip);
    index = order.indexOf(target.dataset.photo);
    displayPhoto();
  }
  else dialog.querySelector('video').play().catch(() => {});
});
dialog.addEventListener('close', () => {
  dialog.querySelector('video')?.pause();
  dialog.replaceChildren();
  document.body.classList.remove('viewing');
  trigger?.focus({ preventScroll: true });
});
dialog.addEventListener('click', event => {
  const thumb = event.target.closest('[data-frame]');
  if (thumb) { step(Number(thumb.dataset.frame) - index); return; }
  if (event.target.closest('.viewer-close') || event.target === dialog) dialog.close();
  if (event.target.closest('.prev')) step(-1);
  if (event.target.closest('.next')) step(1);
});
dialog.addEventListener('keydown', event => {
  if (!dialog.querySelector('img')) return;
  if (event.key === 'ArrowLeft') step(-1);
  if (event.key === 'ArrowRight') step(1);
});
let touch;
dialog.addEventListener('touchstart', event => { touch = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
dialog.addEventListener('touchend', event => {
  if (!touch || !dialog.querySelector('img')) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touch.clientX;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - touch.clientY)) step(dx < 0 ? 1 : -1);
  touch = null;
}, { passive: true });

