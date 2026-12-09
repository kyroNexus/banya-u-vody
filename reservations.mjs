import { addDays, asDate, dateKey, validDay, today, lastDay, bookable, prettyDate, shortDate, hourLabel, interval, money, splitPrice, guestCount, savings, hoursLabel, cost, opening, closing, durations, timeOptions, nextFree, getBookings, requestBooking, confirmBooking, blocked, subscribe } from './booking-model.mjs?v=shore4';
import { icon, escapeHTML, urlFor, durationSelect, tubToggle } from './views.mjs?v=shore4';

const guestPage = 'svobodnye-daty';
const adminPage = 'raspisanie';
const receiptPage = 'zayavka';
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
const headingDate = day => capital(prettyDate(day));
const pendingText = 'Заявка принята, ожидает подтверждения';
const guestURL = booking => urlFor(guestPage, { day: booking.day, duration: booking.duration, guests: booking.guests, tub: booking.tub ? 1 : null });
const adminURL = booking => urlFor(adminPage, { day: booking.day, id: booking.id });

export function bookingPage(duration, tub) {
  return `<section class="wrap section inner-page booking-page"><div class="booking-intro"><div><h1>Свободные даты</h1><p>Дом целиком до 8 гостей · 2 500 ₽ в час</p></div><img src="/banya-u-vody/assets/house-day-640.webp" width="640" height="360" alt="Банный дом у воды"></div>
    <div id="your-visit"></div><div class="booking-layout"><aside class="panel date-panel"><h2>Выберите день</h2><div id="quick-days" aria-label="Ближайшие свободные дни"></div><details id="month-picker"><summary>Календарь на месяц</summary><div id="calendar"></div></details></aside><div class="panel selection-panel"><div id="visit-day"></div><div class="preferences">${durationSelect(duration)}${tubToggle(tub)}</div><div id="time-selection"></div>
    <div class="total visit-total" aria-live="polite"><div><span>За весь визит</span><small id="visit-breakdown"></small><small id="visit-split"></small></div><div class="booking-amount"><del id="old-amount"></del><strong id="booking-total"></strong></div></div>
    <form id="booking-form" hidden><h2>Пробная заявка</h2><p class="demo-note">Тестовые контакты уже заполнены. Заявка сохранится только в этом браузере.</p>
    <details class="demo-contacts"><summary>Контакты гостя</summary><div class="contact-fields"><label class="field">Имя<input name="guestName" value="Гость демо" autocomplete="off" maxlength="65" required></label><label class="field">Эл. почта<input type="email" name="email" value="guest@example.com" autocomplete="off" maxlength="120" required></label></div></details>
    <button type="submit" class="button primary">Отправить пробную заявку</button></form><p id="booking-error" class="error" role="alert" hidden></p></div></div></section>`;
}

function moveMonth(month, delta) {
  const date = asDate(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return dateKey(date).slice(0, 7);
}

function calendarMarkup(month, selected, duration, records) {
  const first = `${month}-01`;
  const leading = (asDate(first).getUTCDay() + 6) % 7;
  const nextMonth = `${moveMonth(month, 1)}-01`;
  const days = asDate(addDays(nextMonth, -1)).getUTCDate();
  const start = today();
  const finish = lastDay();
  let cells = '<span aria-hidden="true"></span>'.repeat(leading);
  for (let count = 0; count < days; count += 1) {
    const day = addDays(first, count);
    const selectable = day >= start && day <= finish;
    const free = selectable && timeOptions(day, duration, records).some(slot => slot.status === 'free');
    const hint = selectable ? (free ? ', есть время' : ', нет свободного времени') : ', вне периода записи';
    cells += `<button class="calendar-day${free ? ' has-time' : ''}" type="button" data-day="${day}" aria-label="${prettyDate(day)}${hint}" aria-pressed="${day === selected}"${selectable ? '' : ' disabled'}>${count + 1}</button>`;
  }
  return `<div class="calendar-heading"><button class="icon-button" type="button" data-month="-1" aria-label="Предыдущий месяц"${first <= start ? ' disabled' : ''}>${icon('left')}</button><h2>${capital(prettyDate(first, { month: 'long', year: 'numeric' }))}</h2><button class="icon-button" type="button" data-month="1" aria-label="Следующий месяц"${nextMonth > finish ? ' disabled' : ''}>${icon('right')}</button></div>
    <div class="calendar-grid">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(text => `<span class="weekday">${text}</span>`).join('')}${cells}</div><p class="calendar-legend"><span></span> Есть время для выбранной длительности</p>`;
}

export function bindBooking({ day, start, duration, tub, guests }) {
  const calendar = document.querySelector('#calendar');
  const timePanel = document.querySelector('#time-selection');
  const form = document.querySelector('#booking-form');
  const error = document.querySelector('#booking-error');
  const submit = form.querySelector('[type="submit"]');
  const durationField = document.querySelector('#duration');
  const tubField = document.querySelector('[name="tub"]');
  const selectedTotal = document.querySelector('#booking-total');
  const quickDays = document.querySelector('#quick-days');
  const monthPicker = document.querySelector('#month-picker');
  monthPicker.open = matchMedia('(min-width:761px)').matches;
  let month = day.slice(0, 7);

  function render(focusSelector) {
    const records = getBookings();
    const latest = records.filter(record => record.day === day).at(-1);
    document.querySelector('#your-visit').innerHTML = latest
      ? `<a class="visit-reminder" href="${urlFor(receiptPage,{id:latest.id})}">${icon(latest.status === 'confirmed' ? 'check' : 'clock')}<span><strong>${latest.status === 'confirmed' ? 'Ваша бронь подтверждена' : 'Ваша заявка ожидает подтверждения'}</strong><small>${shortDate(latest.day)} · ${interval(latest.start,latest.end)} · ${money(latest.cost)}</small></span><span class="reminder-link">Посмотреть</span></a>` : '';
    const options = timeOptions(day, duration, records);
    const selected = options.find(slot => slot.start === start && slot.status === 'free');
    const available = options.some(slot => slot.status === 'free');
    if (!selected) start = null;
    const shortcuts = [];
    for (let cursor = today(); shortcuts.length < 3 && cursor <= lastDay(); cursor = addDays(cursor, 1)) {
      if (timeOptions(cursor, duration, records).some(option => option.status === 'free')) shortcuts.push(cursor);
    }
    quickDays.innerHTML = shortcuts.map(date => `<button type="button" data-quick="${date}" aria-label="${headingDate(date)}" aria-pressed="${day === date}"><small>${prettyDate(date, { weekday:'short' })}</small><strong>${asDate(date).getUTCDate()}</strong><small>${prettyDate(date, {day:'numeric', month:'short'}).split(' ').slice(1).join(' ')}</small></button>`).join('');
    calendar.innerHTML = calendarMarkup(month, day, duration, records);
    const statuses = { busy: 'Занято', passed: 'Прошло' };
    document.querySelector('#visit-day').innerHTML = `<h2>${headingDate(day)}</h2><small>Время московское</small>`;
    const freeSlots = options.filter(slot => slot.status === 'free');
    const unavailable = options.filter(slot => slot.status !== 'free');
    timePanel.innerHTML = `<h3>Выберите время начала</h3>${available ? '' : '<p class="time-hint">На выбранную длительность свободных часов нет.</p>'}
      <div class="slots" aria-label="Свободное время">${freeSlots.map(slot => `<button type="button" class="slot" data-start="${slot.start}" aria-label="${interval(slot.start, slot.end)}" aria-pressed="${slot.start === start}">${hourLabel(slot.start)}<small>до ${hourLabel(slot.end)}</small></button>`).join('')}</div>`;
    if (!available) {
      const alternative = nextFree(addDays(day, 1), duration, records);
      timePanel.insertAdjacentHTML('beforeend', alternative
        ? `<button class="nearest" type="button" data-next-day="${alternative.day}" data-next-start="${alternative.start}"><span>Ближайшее свободное время</span><strong>${shortDate(alternative.day)}, ${interval(alternative.start, alternative.end)}</strong>${icon('right')}</button>`
        : '<p class="time-hint">Попробуйте выбрать более ранний день или сократить визит.</p>');
    }
    if (unavailable.length) timePanel.insertAdjacentHTML('beforeend', `<details class="unavailable"><summary>Недоступное время (${unavailable.length})</summary><div class="busy-list">${unavailable.map(slot => `<button disabled data-start="${slot.start}">${interval(slot.start,slot.end)} · ${statuses[slot.status]}</button>`).join('')}</div></details>`);
    form.hidden = !selected;
    document.querySelector('#old-amount').textContent = money(cost(duration, tub) + savings(duration));
    document.querySelector('#visit-split').textContent = guests ? splitPrice(cost(duration, tub), guests) + ' при делении на ' + guests : '';
    selectedTotal.textContent = money(cost(duration, tub));
    document.querySelector('#visit-breakdown').textContent = [selected ? interval(selected.start,selected.end) : '',hoursLabel(duration) + ' × ' + money(cost(1,false)),tub ? 'чан + ' + money(cost(0,true)) : ''].filter(Boolean).join(' · ');
    history.replaceState(null, '', urlFor(guestPage, { day, start, duration: duration === 3 ? null : duration, guests, tub: tub ? 1 : null }));
    if (focusSelector) document.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  const clearError = () => { error.hidden = true; };
  quickDays.addEventListener('click', event => {
    const button = event.target.closest('[data-quick]');
    if (!button) return;
    clearError();
    day = button.dataset.quick;
    month = day.slice(0,7);
    start = null;
    render(`[data-quick="${day}"]`);
  });
  calendar.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    clearError();
    if (button.dataset.month) {
      month = moveMonth(month, Number(button.dataset.month));
      render();
      const arrow = calendar.querySelector(`[data-month="${button.dataset.month}"]:not(:disabled)`);
      (arrow ?? calendar.querySelector('[data-day]:not(:disabled)'))?.focus({ preventScroll: true });
    } else if (button.dataset.day) {
      day = button.dataset.day;
      start = null;
      render(`[data-day="${day}"]`);
    }
  });
  timePanel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    clearError();
    if (button.dataset.nextDay) {
      day = button.dataset.nextDay;
      month = day.slice(0, 7);
      start = Number(button.dataset.nextStart);
    } else if (button.dataset.start) {
      start = Number(button.dataset.start);
    }
    render(`[data-start="${start}"]`);
  });
  durationField.addEventListener('change', () => {
    clearError();
    duration = Number(durationField.value);
    render();
  });
  tubField.addEventListener('change', () => {
    tub = tubField.checked;
    render();
  });
  const nameField = form.elements.guestName;
  const emailField = form.elements.email;
  form.addEventListener('invalid', () => { form.querySelector('.demo-contacts').open = true; }, true);
  nameField.addEventListener('input', () => nameField.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearError();
    const name = nameField.value.trim();
    if (!name) {
      form.querySelector('.demo-contacts').open = true;
      nameField.setCustomValidity('Введите имя.');
      nameField.reportValidity();
      return;
    }
    submit.disabled = true;
    try {
      const booking = await requestBooking({ day, start, duration, tub, guests, name, email: emailField.value.trim() });
      location.assign(urlFor(receiptPage, { id: booking.id }));
    } catch (failure) {
      render();
      error.textContent = failure.name === 'Error' ? failure.message : 'Браузер не смог сохранить заявку. Разрешите хранение данных и попробуйте снова.';
      error.hidden = false;
      submit.disabled = false;
    }
  });
  subscribe(render);
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  render();
}

export function bookingParams(query) {
  const duration = durations.includes(Number(query.get('duration'))) ? Number(query.get('duration')) : 3;
  return { duration, guests: guestCount(query.get('guests')), tub: query.get('tub') === '1', day: bookable(query.get('day')) ? query.get('day') : nextFree(today(), duration)?.day ?? today(), start: query.has('start') ? Number(query.get('start')) : null };
}

export function receipt(id) {
  const booking = getBookings().find(record => record.id === id);
  if (!booking) return `<section class="wrap section inner-page"><div class="page-intro"><h1>Заявка не найдена</h1><p>Пробные заявки доступны в браузере, в котором их оставили.</p></div><a class="button primary" href="/banya-u-vody/svobodnye-daty/">Открыть свободные даты</a></section>`;
  const { day, start, end, duration, tub } = booking;
  return `<section class="wrap section inner-page receipt-page"><div class="panel receipt"><div class="visit-ticket"><img src="/banya-u-vody/assets/terrace-view-640.webp" width="640" height="360" alt="Терраса банного дома у реки"><div><span>${prettyDate(day,{month:'long',year:'numeric'})}</span><strong>${asDate(day).getUTCDate()}</strong><span>${prettyDate(day,{weekday:'long'})}</span></div></div><h1>${booking.status === 'confirmed' ? 'Бронь подтверждена' : pendingText}</h1>
    <dl class="receipt-details"><div><dt>Дата</dt><dd>${headingDate(day)}</dd></div><div><dt>Время</dt><dd>${interval(start, end)}</dd></div><div><dt>Визит</dt><dd>${hoursLabel(duration)}${tub ? ' с горячим чаном' : ''}</dd></div><div><dt>Стоимость</dt><dd>${money(booking.cost)}</dd></div>${booking.guests ? `<div><dt>На компанию из ${booking.guests} чел.</dt><dd>${splitPrice(booking.cost, booking.guests)}</dd></div>` : ''}</dl>
    <a class="button primary" href="${adminURL(booking)}">Посмотреть глазами администратора</a><a class="text-link" href="${guestURL(booking)}">Вернуться к календарю</a></div></section>`;
}

export function admin(query) {
  const day = validDay(query.get('day')) ? query.get('day') : today();
  return `<section class="wrap section inner-page"><div class="page-intro"><h1>Расписание администратора</h1><p>Подтвердите пробную заявку, чтобы закрыть время в гостевом календаре.</p></div><div id="admin-schedule" class="panel admin-schedule"></div><p class="error" id="admin-error" role="alert" hidden></p><p class="admin-return"><a class="button primary" id="return-to-guest" href="${urlFor(guestPage, { day })}">Вернуться в гостевой календарь</a></p></section>`;
}

export function bindAdmin(query) {
  const panel = document.querySelector('#admin-schedule');
  const returnLink = document.querySelector('#return-to-guest');
  const error = document.querySelector('#admin-error');
  const id = query.get('id');
  let day = validDay(query.get('day')) ? query.get('day') : today();

  function render() {
    const records = getBookings();
    const entries = records.filter(record => record.day === day).sort((first, second) => first.start - second.start);
    const active = entries.find(record => record.id === id);
    const busy = blocked(day, records);
    const periods = [];
    for (let hour = opening; hour < closing; hour++) {
      const state = busy.some(item => item.start <= hour && item.end > hour) ? 'busy' : entries.some(item => item.start <= hour && item.end > hour) ? 'pending' : 'free';
      const previous = periods.at(-1);
      if (previous?.state === state) previous.end = hour + 1;
      else periods.push({ start:hour, end:hour + 1, state });
    }
    const labels = { busy: 'Занято', pending: 'Ожидает подтверждения', free: 'Свободно' };
    const timeline = periods.map(period => `<li class="${period.state}"><strong>${interval(period.start,period.end)}</strong><span>${labels[period.state]}</span></li>`).join('');
    panel.innerHTML = `<div class="admin-heading"><h2>${headingDate(day)}</h2><label class="field">День расписания<input id="admin-day" type="date" value="${day}"></label></div>
      <h3 class="applications-title">Заявки на этот день</h3>
      ${entries.length ? entries.map(booking => `<article class="admin-entry ${booking === active ? 'highlight' : ''}"><div><strong>${interval(booking.start, booking.end)}</strong><p>${escapeHTML(booking.name)} · ${escapeHTML(booking.email)}</p><small>${hoursLabel(booking.duration)}${booking.tub ? ' с чаном' : ''} · ${money(booking.cost)}</small></div><div class="admin-actions"><span class="status ${booking.status === 'confirmed' ? 'confirmed' : ''}">${booking.status === 'confirmed' ? 'Подтверждена' : 'Ожидает подтверждения'}</span>${booking.status === 'pending' ? `<button type="button" class="button primary" data-confirm="${escapeHTML(booking.id)}">Подтвердить бронь</button>` : ''}</div></article>`).join('') : '<p>На этот день пробных заявок пока нет.</p>'}
      <details class="day-plan" open><summary>Занятость дома</summary><ul class="agenda" aria-label="Интервалы дня">${timeline}</ul></details>`;
    returnLink.href = active ? guestURL(active) : urlFor(guestPage, { day });
  }

  panel.addEventListener('change', event => {
    if (event.target.id !== 'admin-day' || !validDay(event.target.value)) return;
    error.hidden = true;
    day = event.target.value;
    history.replaceState(null, '', urlFor(adminPage, { day, id }));
    render();
  });
  panel.addEventListener('click', async event => {
    const confirm = event.target.closest('[data-confirm]');
    if (!confirm) return;
    error.hidden = true;
    confirm.disabled = true;
    try {
      await confirmBooking(confirm.dataset.confirm);
      render();
      returnLink.focus({ preventScroll: true });
    } catch (failure) {
      error.textContent = failure.name === 'Error' ? failure.message : 'Не удалось сохранить статус. Проверьте настройки браузера.';
      error.hidden = false;
      confirm.disabled = false;
    }
  });
  subscribe(render);
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  render();
}
