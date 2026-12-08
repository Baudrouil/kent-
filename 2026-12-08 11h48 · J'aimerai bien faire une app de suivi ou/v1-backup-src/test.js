const L = require('./logic.js'); const assert = require('assert');
// dates
assert.strictEqual(L.weekStart('2026-12-08'), '2026-12-07'); // mardi -> lundi
assert.strictEqual(L.weekStart('2026-12-13'), '2026-12-07'); // dimanche
assert.strictEqual(L.weekStart('2026-12-14'), '2026-12-14');
assert.strictEqual(L.addDays('2026-12-31', 1), '2027-01-01');
assert.strictEqual(L.addDays('2026-03-28', 2), '2026-03-30'); // passage heure d'été
assert.strictEqual(L.diffDays('2026-10-24', '2026-10-27'), 3);
const T = '2026-12-08';
const g = { id: 'a', type: 'daily', days: [], createdAt: '2026-11-01' };
let logs = {};
for (const d of ['2026-12-08','2026-12-07','2026-12-06']) logs[L.key('a', d)] = 1;
assert.strictEqual(L.dailyStreak(logs, g, T), 3);
// aujourd'hui non fait ne casse pas
delete logs[L.key('a', T)]; assert.strictEqual(L.dailyStreak(logs, g, T), 2);
// 1 jour de grâce : 06 fait, 05 raté, 04 fait
logs = {}; for (const d of ['2026-12-07','2026-12-06','2026-12-04','2026-12-03']) logs[L.key('a', d)] = 1;
assert.strictEqual(L.dailyStreak(logs, g, T), 4); // 07,06,(05 grâce),04,03
// 2 ratés d'affilée cassent
logs = {}; for (const d of ['2026-12-07','2026-12-03']) logs[L.key('a', d)] = 1;
assert.strictEqual(L.dailyStreak(logs, g, T), 1);
// jours choisis (lun, mer)
const g2 = { id: 'b', type: 'daily', days: [0, 2], createdAt: '2026-11-01' };
assert.ok(L.isScheduled(g2, '2026-12-07')); assert.ok(!L.isScheduled(g2, '2026-12-08'));
logs = {}; logs[L.key('b','2026-12-07')] = 1; logs[L.key('b','2026-12-02')] = 1; logs[L.key('b','2026-11-30')] = 1;
assert.strictEqual(L.dailyStreak(logs, g2, T), 3);
// hebdo
const w = { id: 'w', type: 'weekly', target: 3, createdAt: '2026-11-01' };
logs = {}; logs[L.key('w','2026-12-07')] = 1; logs[L.key('w','2026-12-08')] = 1;
assert.strictEqual(L.weekCount(logs, w, '2026-12-07'), 2);
assert.strictEqual(L.weekCount(logs, w, '2026-12-14'), 0); // remise à zéro la semaine suivante
logs[L.key('w','2026-11-30')] = 3; logs[L.key('w','2026-11-23')] = 3;
assert.strictEqual(L.weeklyStreak(logs, w, T), 2); // semaine en cours non atteinte ne casse pas
const h = L.weekHistory(logs, w, T, 4); assert.strictEqual(h[0].count, 2); assert.strictEqual(h[1].count, 3);
// taux
logs = {}; for (const d of ['2026-12-08','2026-12-06','2026-12-05','2026-12-04']) logs[L.key('a', d)] = 1;
assert.ok(Math.abs(L.rate(logs, [g], '2026-12-02', '2026-12-08') - 4/7) < 1e-9);
assert.strictEqual(L.rate({}, [], '2026-12-02', T), null);
assert.strictEqual(L.missedYesterday({}, g, T), true);
console.log('Tous les tests logique passent.');
