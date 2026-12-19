// Generates src/data/holidays.json (Israel schedule) from @hebcal/core at build time.
// The app ships the result, so holidays work offline and cost nothing.
import { HebrewCalendar, flags } from '@hebcal/core';
import { writeFileSync } from 'node:fs';

const groups = [
  { key: 'rosh', he: 'ראש השנה', en: 'Rosh Hashana', match: (d) => d.startsWith('Rosh Hashana') && !d.includes('LaBehemot') },
  { key: 'sukkot', he: 'סוכות', en: 'Sukkot', match: (d) => d.startsWith('Sukkot') || d === 'Shmini Atzeret' || d === 'Simchat Torah' },
  { key: 'chanukah', he: 'חנוכה', en: 'Hanukkah', match: (d) => d.startsWith('Chanukah') },
  { key: 'purim', he: 'פורים', en: 'Purim', match: (d) => d === 'Purim' },
  { key: 'pesach', he: 'פסח', en: 'Passover', match: (d) => d.startsWith('Pesach') && d !== 'Pesach Sheni' },
  { key: 'shavuot', he: 'שבועות', en: 'Shavuot', match: (d) => d.startsWith('Shavuot') },
];
const out = [];
for (let year = 2026; year <= 2033; year++) {
  const evs = HebrewCalendar.calendar({ year, isHebrewYear: false, il: true, mask: flags.CHAG | flags.CHOL_HAMOED | flags.MINOR_HOLIDAY | flags.EREV });
  for (const g of groups) {
    const dates = evs.filter((e) => g.match(e.getDesc())).map((e) => e.getDate().greg().toISOString().slice(0, 10)).sort();
    if (!dates.length) continue;
    // split into contiguous runs (Hanukkah can span the Gregorian new year)
    let run = [dates[0]];
    const flush = () => out.push({ key: g.key, he: g.he, en: g.en, start: run[0], end: run[run.length - 1] });
    for (let i = 1; i < dates.length; i++) {
      const gap = (new Date(dates[i]) - new Date(run[run.length - 1])) / 864e5;
      if (gap <= 1) run.push(dates[i]); else { flush(); run = [dates[i]]; }
    }
    flush();
  }
}
const uniq = [...new Map(out.map((h) => [h.key + h.start, h])).values()].sort((a, b) => a.start.localeCompare(b.start));
writeFileSync(new URL('../src/data/holidays.json', import.meta.url), JSON.stringify(uniq, null, 1));
console.log(uniq.length, 'holidays', uniq.slice(0, 8));
