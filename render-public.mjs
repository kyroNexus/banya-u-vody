import { readFile, writeFile } from 'node:fs/promises';
import { shell, home, about, beforeVisit, prices } from './views.mjs';
import { bookingPage } from './reservations.mjs';

// Keep personal bookings and current availability exclusively in the visitor's browser.
const routes = {
  home, 'o-bane': about, 'pered-vizitom': beforeVisit,
  ceny: () => prices(false).replace('id="price-form"', 'id="price-form" inert'),
  'svobodnye-daty': () => bookingPage(3, false).split('<div id="your-visit">')[0] + '</section>'
};
for (const [page, content] of Object.entries(routes)) {
  const file = new URL('./' + (page === 'home' ? '' : page + '/') + 'index.html', import.meta.url);
  const document = await readFile(file, 'utf8');
  const start = document.indexOf('<div id="app">');
  const end = document.indexOf('<noscript>', start);
  if (start < 0 || end < 0) throw new Error('Missing document shell for ' + page);
  await writeFile(file, document.slice(0, start) + '<div id="app">' + shell(page, content()).replace(/^[ \t]+$/gm, '') + '</div>' + document.slice(end));
}
