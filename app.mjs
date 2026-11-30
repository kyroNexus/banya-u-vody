import { home, about, beforeVisit, prices, shell, icon, photos, photoSource, urlFor, quickDates } from './views.mjs';
import { cost, money, subscribe, getBookings } from './booking-model.mjs';
import { admin, bindAdmin, bookingPage, bindBooking, bookingParams, receipt } from './reservations.mjs';

const page = document.body.dataset.page;
const query = new URLSearchParams(location.search);
const params = page === 'svobodnye-daty' ? bookingParams(query) : null;
const tub = query.get('tub') === '1';
const pages = { home, 'o-bane': about, 'pered-vizitom': beforeVisit, ceny: () => prices(tub), 'svobodnye-daty': () => bookingPage(params.duration, params.tub), zayavka: () => receipt(query.get('id')), raspisanie: () => admin(query) };
const app = document.querySelector('#app');
if (!app.querySelector('main')) app.innerHTML = shell(page, pages[page]());
if (page === 'home') document.querySelector('#nearest-dates').innerHTML = quickDates();
if (page === 'svobodnye-daty') {
  if (!document.querySelector('#booking-form')) document.querySelector('#main').innerHTML = pages[page]();
  bindBooking(params);
}
if (page === 'raspisanie') bindAdmin(query);
if (page === 'zayavka' || page === 'home') {
  const refresh = () => {
    if (page === 'home') document.querySelector('#nearest-dates').innerHTML = quickDates();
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
    document.querySelector('#price-total').textContent = money(cost(duration, tub));
    document.querySelector('#price-next').href = urlFor('svobodnye-daty', { duration, tub: tub ? 1 : null });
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
}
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

  const daylight = document.querySelector('.daylight');
  daylight.addEventListener('click', event => {
    const choice = event.target.closest('[data-light]');
    if (!choice) return;
    const evening = choice.dataset.light === 'evening';
    const photo = daylight.querySelector('.photo');
    daylight.classList.toggle('evening', evening);
    photo.dataset.photo = evening ? 'hero-desktop' : 'house-day';
    photo.setAttribute('aria-label', evening ? 'Открыть фото. Дом вечером' : 'Открыть фото. Дом днём');
    daylight.querySelectorAll('[data-light]').forEach(button => button.setAttribute('aria-pressed', String(button === choice)));
  });
}
const order = ['house-day','steam-room','relaxation-room','terrace-view','steam-detail','hot-tub-evening','hero-desktop'];
let index = 0;
let trigger;
function displayPhoto() {
  const key = order[index];
  dialog.querySelector('img').src = photoSource(key);
  dialog.querySelector('img').alt = photos[key].alt;
  dialog.querySelector('figcaption').textContent = photos[key].title + ' · ' + (index + 1) + ' / ' + order.length;
  for (const thumb of dialog.querySelectorAll('[data-frame]')) {
    thumb.setAttribute('aria-pressed', String(Number(thumb.dataset.frame) === index));
  }
}
function step(amount) {
  index = (index + amount + order.length) % order.length;
  displayPhoto();
  const image = dialog.querySelector('img');
  image.getAnimations().forEach(animation => animation.cancel());
  if (!motion.matches) image.animate([{ opacity: .7, transform: 'translateX(' + amount * 16 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
document.addEventListener('click', event => {
  const target = event.target.closest('[data-photo],[data-video]');
  if (!target) return;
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
  if (thumb) { index = Number(thumb.dataset.frame); displayPhoto(); return; }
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

