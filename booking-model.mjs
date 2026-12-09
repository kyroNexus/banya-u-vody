export const opening = 10;
export const closing = 22;
export const minimum = 3;
export const rate = 2500;
export const regularRate = 3000;
export const savings = hours => (regularRate - rate) * hours;
export const tubRate = 2000;
export const durations = Array.from({ length: closing - opening - minimum + 1 }, (_, index) => index + minimum);
const bookingWindow = 60;
const storageKey = 'banya-u-vody.bookings.v1';
const zone = 'Europe/Moscow';
const calendarTime = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
const clockTime = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const today = () => calendarTime.format(new Date());
export const dateKey = date => date.toISOString().slice(0, 10);
export const asDate = day => new Date(`${day}T12:00:00Z`);
export const addDays = (day, count) => {
  const date = asDate(day);
  date.setUTCDate(date.getUTCDate() + count);
  return dateKey(date);
};
export const lastDay = () => addDays(today(), bookingWindow - 1);
export const prettyDate = (day, options = { day: 'numeric', month: 'long', weekday: 'long' }) =>
  asDate(day).toLocaleDateString('ru-RU', { ...options, timeZone: 'UTC' });
export const shortDate = day => prettyDate(day, { day: 'numeric', month: 'long' });
export const hourLabel = hour => `${String(hour).padStart(2, '0')}:00`;
export const interval = (start, end) => `${hourLabel(start)}–${hourLabel(end)}`;
export function guestCount(value) {
  const count = Number(value);
  return Number.isInteger(count) && count >= 1 && count <= 8 ? count : null;
}

export function splitPrice(amount, count) {
  if (!guestCount(count)) return '';
  const prefix = amount % count ? '≈ ' : '';
  return prefix + money(Math.round(amount / count)) + ' с человека';
}

export const money = amount => `${amount.toLocaleString('ru-RU')} ₽`;
export const hoursLabel = hours => `${hours} ${new Intl.PluralRules('ru').select(hours) === 'few' ? 'часа' : 'часов'}`;
export const cost = (duration, tub) => rate * duration + (tub ? tubRate : 0);
export const validDay = day => /^\d{4}-\d{2}-\d{2}$/.test(day ?? '') && Number.isFinite(+asDate(day)) && dateKey(asDate(day)) === day;
export const bookable = day => validDay(day) && day >= today() && day <= lastDay();

export function getBookings() {
  try {
    const records = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

export function blocked(day, records = getBookings()) {
  const weekday = Math.floor(+asDate(day) / 86400000);
  const examples = weekday % 7 === 0 ? [[opening, closing]] : weekday % 3 === 0 ? [[14, 17]] : weekday % 3 === 1 ? [[16, 19]] : [];
  const existing = examples.map(([start, end]) => ({ start, end }));
  return existing.concat(records.filter(record => record.day === day && record.status === 'confirmed'));
}

const overlaps = (start, end, busy) => start < busy.end && end > busy.start;
const elapsed = (day, hour) => day < today() || (day === today() && hourLabel(hour) < clockTime.format(new Date()));

export function timeOptions(day, duration, records) {
  const busy = blocked(day, records);
  return Array.from({ length: closing - opening - duration + 1 }, (_, index) => {
    const start = opening + index;
    const end = start + duration;
    const status = elapsed(day, start) ? 'passed' : busy.some(period => overlaps(start, end, period)) ? 'busy' : 'free';
    return { start, end, status };
  });
}

export function nextFree(day, duration, records) {
  const end = lastDay();
  for (let date = day < today() ? today() : day; date <= end; date = addDays(date, 1)) {
    const slot = timeOptions(date, duration, records).find(option => option.status === 'free');
    if (slot) return { day: date, ...slot };
  }
  return null;
}

function updateRecords(change) {
  const update = () => {
    const records = getBookings();
    const result = change(records);
    localStorage.setItem(storageKey, JSON.stringify(records));
    return result;
  };
  return navigator.locks ? navigator.locks.request(storageKey, update) : Promise.resolve().then(update);
}

export const subscribe = callback => window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) callback();
});

export function requestBooking({ day, start, duration, tub, guests, name, email }) {
  return updateRecords(records => {
    const slot = bookable(day) && durations.includes(duration) && timeOptions(day, duration, records).find(option => option.start === start && option.status === 'free');
    if (!slot) throw new Error('Это время уже недоступно. Выберите другое.');
    const booking = { id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`, day, start, end: slot.end, duration, tub, guests: guestCount(guests), name, email, cost: cost(duration, tub), status: 'pending' };
    records.push(booking);
    return booking;
  });
}

export function confirmBooking(id) {
  return updateRecords(records => {
    const booking = records.find(record => record.id === id);
    if (!booking) throw new Error('Заявка не найдена в этом браузере.');
    if (booking.status === 'confirmed') return booking;
    if (blocked(booking.day, records).some(period => overlaps(booking.start, booking.end, period))) {
      throw new Error('Это время уже занято другой бронью.');
    }
    booking.status = 'confirmed';
    return booking;
  });
}
