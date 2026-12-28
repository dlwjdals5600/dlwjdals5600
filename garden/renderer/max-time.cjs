'use strict';

// One render process per preview. The Python calendar has already validated
// every date and assigned its reveal time. No profile or file paths are accepted.
const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
const {ac, ct, events} = input;
const days = [];
let cumulative = 0, streak = 0;
const byYear = input.years.map(({year, first, begin, end, cells}, i) => {
  const b = {i, year, begin, end, prior: days.length, before: cumulative, events: [], cells: []};
  const start = Date.parse(first + 'T00:00:00Z');
  const january = new Date(first.slice(0, 4) + '-01-01T00:00:00Z');
  const offset = january.getUTCDay();
  const skip = (start - january.getTime()) / 86400000;
  cells.forEach(([count, level, at], j) => {
    const date = new Date(start + 86400000 * j).toISOString().slice(0, 10);
    const col = Math.floor((offset + skip + j) / 7), row = (offset + skip + j) % 7;
    const cell = {date, col, row, count, level, at, x: 55 + 22 * col, y: 590 + 22 * row};
    b.cells.push(cell);
    if (!count) {
      streak = 0;
      return;
    }
    cell.streak = ++streak;
    cell.before = cumulative;
    cumulative += count;
    days.push(cell);
    b.events.push(cell);
  });
  return b;
});

const totals = {active: days.length, contributions: cumulative};
// Unreached beats must stay beyond all samples, including the loop wipe.
const NEVER = 60;
const cat = ac.map(n => n ? days[n - 1]?.at ?? NEVER : 0);
const city = ct.map(n => n ? days.find(d => d.before + d.count >= n)?.at ?? NEVER : 0);
const bothMax = cat.at(-1) < NEVER && city.at(-1) < NEVER;

function state(t) {
  const b = byYear.findLast(y => t >= y.begin) || byYear[0];
  const list = b.events.filter(d => d.at <= t);
  const activity = b.prior + list.length;
  const cumulative = list.reduce((n, d) => n + d.count, b.before);
  const al = ac.filter(n => n <= activity).length;
  const cl = ct.filter(n => n <= cumulative).length;
  return {b, list, activity, cumulative, al, cl};
}

module.exports = {cat, city, byYear, days, state, totals, ac, ct, bothMax, events,
                  isPublic: input.public, still: input.still};
