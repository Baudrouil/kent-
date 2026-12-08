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


/* ================= v2 ================= */
// --- migration v1 -> v2 (aucune donnée perdue)
const v1 = { v: 1, createdAt: '2026-11-01', settings: { name: 'Clark', theme: 'dark', reminder: '08:00', remDismissed: '', lastBackup: '2026-12-01', backupSnooze: '' },
  categories: [{ id: 'c1', name: 'Études', color: '#fff', icon: '📚' }], goals: [{ id: 'g1', title: 'Lire', type: 'daily', days: [], target: 1, catId: 'c1', createdAt: '2026-11-01' }],
  logs: { 'g1|2026-12-07': 1 }, projects: [{ id: 'p1', name: 'Maths', catId: 'c1', due: '', archived: false }],
  tasks: [{ id: 't1', title: 'Exos', projectId: 'p1', parentId: '', due: '2026-12-10', prio: 2, done: false, doneAt: '', later: false, remember: false }],
  exams: [{ id: 'e1', title: 'Partiel', date: '2026-12-20', projectId: 'p1' }], journal: { '2026-12-07': { mood: 4, text: 'ok' } }, notes: [{ id: 'n1', title: 'a', text: 'b', updated: 1 }],
  focus: [{ id: 'f1', date: '2026-12-07', minutes: 25, projectId: 'p1' }], timer: null };
const snapshot = JSON.stringify(v1);
assert.strictEqual(L.needsMigration(JSON.parse(snapshot)), true);
assert.strictEqual(L.needsMigration({ v: 2 }), false);
const m = L.migrate(JSON.parse(snapshot), T);
assert.strictEqual(m.v, 2);
assert.strictEqual(m.settings.name, 'Clark'); assert.strictEqual(m.settings.theme, 'dark'); assert.strictEqual(m.settings.lastBackup, '2026-12-01');
assert.strictEqual(m.settings.modules.sport, true); assert.strictEqual(m.settings.pomo.work, 25); assert.strictEqual(m.settings.weeklyBackup, true);
assert.deepStrictEqual(m.goals, v1.goals); assert.deepStrictEqual(m.logs, v1.logs); assert.deepStrictEqual(m.journal, v1.journal);
assert.deepStrictEqual(m.exams, v1.exams); assert.deepStrictEqual(m.notes, v1.notes); assert.deepStrictEqual(m.focus, v1.focus);
assert.strictEqual(m.tasks[0].title, 'Exos'); assert.deepStrictEqual(m.tasks[0].tags, []);
['routines', 'trackers', 'workouts', 'cards', 'grades', 'lgoals', 'lists', 'ptpl'].forEach(k => assert.ok(Array.isArray(m[k]), k));
['focusDay', 'routineLog', 'trackLog', 'reviews', 'xpKeys', 'ach'].forEach(k => assert.strictEqual(typeof m[k], 'object', k));
assert.strictEqual(m.xp, 0); assert.strictEqual(m.counters.cards, 0);
assert.deepStrictEqual(L.migrate(JSON.parse(JSON.stringify(m)), T), m); // idempotent
assert.throws(() => L.migrate({ v: 99 }, T)); assert.throws(() => L.migrate(null, T));
assert.strictEqual(L.migrate({ categories: [] }, T).v, 2); // fichier sans version = v1
assert.strictEqual(L.defaults(T).v, L.SCHEMA);

// --- récurrences
assert.strictEqual(L.nextOccurrence({ type: 'daily' }, '2026-12-08'), '2026-12-09');
assert.strictEqual(L.nextOccurrence({ type: 'weekly' }, '2026-12-08'), '2026-12-15');
assert.strictEqual(L.nextOccurrence({ type: 'every', n: 3 }, '2026-12-30'), '2027-01-02');
assert.strictEqual(L.nextOccurrence({ type: 'monthly' }, '2026-01-31'), '2026-02-28');
assert.strictEqual(L.nextOccurrence({ type: 'monthly' }, '2026-12-15'), '2027-01-15');
assert.strictEqual(L.addMonths('2026-03-31', -1), '2026-02-28');
assert.strictEqual(L.nextDue({ type: 'daily' }, '2026-12-08', T), '2026-12-09');
assert.strictEqual(L.nextDue({ type: 'weekly' }, '2026-11-01', T), '2026-12-13'); // en retard : prochaine date future
assert.strictEqual(L.nextDue({ type: 'every', n: 2 }, '', T), '2026-12-10'); // sans échéance : depuis aujourd'hui
assert.strictEqual(L.nextDue({ type: 'daily' }, '2026-12-20', T), '2026-12-21'); // fait en avance
assert.strictEqual(L.recLabel({ type: 'every', n: 4 }), 'Tous les 4 j');

// --- Leitner (5 boîtes)
let card = { id: 'c', box: 1, due: T };
card = L.leitner(card, true, T); assert.strictEqual(card.box, 2); assert.strictEqual(card.due, '2026-12-10');
card = L.leitner(card, true, '2026-12-10'); assert.strictEqual(card.box, 3); assert.strictEqual(card.due, '2026-12-14');
card = L.leitner(card, true, '2026-12-14'); assert.strictEqual(card.box, 4); assert.strictEqual(card.due, '2026-12-22');
card = L.leitner(card, true, '2026-12-22'); assert.strictEqual(card.box, 5); assert.strictEqual(card.due, '2027-01-07');
card = L.leitner(card, true, '2027-01-07'); assert.strictEqual(card.box, 5); // plafonné
card = L.leitner(card, false, '2027-01-08'); assert.strictEqual(card.box, 1); assert.strictEqual(card.due, '2027-01-09'); assert.strictEqual(card.lapses, 1);
const orig = { box: 3, due: T }; L.leitner(orig, true, T); assert.strictEqual(orig.box, 3); // pas de mutation
const cs = [{ id: 1, projectId: 'p', due: '2026-12-07' }, { id: 2, projectId: 'p', due: '2026-12-09' }, { id: 3, projectId: 'q', due: T }];
assert.deepStrictEqual(L.dueCards(cs, T).map(c => c.id), [1, 3]); assert.deepStrictEqual(L.dueCards(cs, T, 'p').map(c => c.id), [1]);
// charge de révision
const load = L.revisionLoad([{ box: 1 }, { box: 1 }, { box: 4 }, { box: 5 }], 2, 10); // 4+4+1+1 = 10 révisions
assert.strictEqual(load.reviews, 10); assert.strictEqual(load.minutes, Math.round(10 * 0.75 + 40)); assert.strictEqual(load.perDay, Math.ceil(load.minutes / 10));
assert.strictEqual(L.revisionLoad([], 0, 0).perDay, 0); assert.strictEqual(L.revisionLoad([{ box: 1 }], 0, 0).days, 1);
// moyenne
assert.strictEqual(L.average([]), null);
assert.ok(Math.abs(L.average([{ value: 10, max: 20, coef: 1 }, { value: 15, max: 20, coef: 3 }]) - 13.75) < 1e-9);
assert.ok(Math.abs(L.average([{ value: 8, max: 10, coef: 0 }]) - 16) < 1e-9);

// --- XP et niveaux
assert.strictEqual(L.level(0).n, 1); assert.strictEqual(L.level(0).title, 'Fermier du Kansas');
assert.strictEqual(L.level(149).n, 1); assert.strictEqual(L.level(150).title, 'Lycéen de Smallville');
assert.strictEqual(L.level(400).title, 'Reporter du Talon'); assert.strictEqual(L.level(800).title, 'Journaliste du Daily Planet');
assert.strictEqual(L.level(1400).title, 'Gardien de la Forteresse'); assert.strictEqual(L.level(3200).title, 'Héros de Metropolis');
assert.strictEqual(L.level(99999).pct, 1); assert.strictEqual(L.level(99999).next, null); assert.strictEqual(L.level(-5).xp, 0);
assert.ok(Math.abs(L.level(275).pct - 0.5) < 1e-9);
const xd = { xp: 0, xpKeys: {} };
assert.strictEqual(L.award(xd, 'g|a|2026-12-08', 10), 10); assert.strictEqual(L.award(xd, 'g|a|2026-12-08', 10), 0); // une seule fois
assert.strictEqual(xd.xp, 10); L.award(xd, 'x', 8); assert.strictEqual(xd.xp, 18); // ne diminue jamais
// succès
const ad = L.defaults(T); ad.createdAt = '2026-10-01';
assert.deepStrictEqual(L.achievements(ad, T), []);
ad.tasks.push({ id: 'x', done: true, doneAt: '2026-12-01' }); assert.ok(L.achievements(ad, T).includes('premier-pas'));
for (let i = 0; i < 7; i++) ad.focus.push({ date: L.addDays('2026-12-02', i), minutes: 25 });
assert.ok(L.achievements(ad, T).includes('sept-jours')); assert.ok(!L.achievements(ad, T).includes('forteresse'));
for (let i = 0; i < 3; i++) ad.focus.push({ date: '2026-12-08', minutes: 25 }); assert.ok(L.achievements(ad, T).includes('forteresse')); // 10 sessions
assert.ok(!L.achievements(ad, T).includes('cristal-vert')); // 8 jours actifs seulement
for (let i = 0; i < 30; i++) ad.journal[L.addDays('2026-10-01', i)] = { text: 'x' }; assert.ok(L.achievements(ad, T).includes('daily-planet'));
assert.ok(L.achievements(ad, T).includes('cristal-vert')); // >= 10 jours actifs, > 30 jours
assert.strictEqual(L.longestRun(['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06']), 3);
// "ne jamais rater deux fois"
const rd = L.defaults(T); rd.goals.push({ id: 'g', type: 'daily', days: [], createdAt: '2026-11-01' });
['2026-11-10', '2026-11-12', '2026-11-20', '2026-11-22', '2026-12-01', '2026-12-03'].forEach(x => { rd.logs['g|' + x] = 1; });
['2026-11-09', '2026-11-19', '2026-11-30'].forEach(x => { rd.logs['g|' + x] = 1; });
assert.strictEqual(L.recoveries(rd), 3); assert.ok(L.achievements(rd, T).includes('jamais-deux-fois'));
assert.strictEqual(L.lgProgress({ milestones: [{ done: true }, { done: false }, { done: true }, { done: true }] }), 0.75); assert.strictEqual(L.lgProgress({ milestones: [] }), 0);

// --- calendrier
const grid = L.monthGrid('2026-12'); assert.strictEqual(grid[0], '2026-11-30'); assert.strictEqual(grid.length % 7, 0); assert.strictEqual(grid[grid.length - 1], '2027-01-03');
assert.strictEqual(L.monthGrid('2026-02').length, 35); // février 2026 commence un dimanche : 5 semaines
assert.strictEqual(L.monthGrid('2026-02')[0], '2026-01-26');
const dd = L.defaults(T); dd.tasks.push({ id: 'a', due: '2026-12-10', parentId: '' }); dd.exams.push({ id: 'e', date: '2026-12-10', title: 'x' }); dd.lgoals.push({ id: 'l', title: 'l', milestones: [{ id: 'm', text: 't', date: '2026-12-10' }] });
const it = L.dayItems(dd, '2026-12-10'); assert.strictEqual(it.tasks.length, 1); assert.strictEqual(it.exams.length, 1); assert.strictEqual(it.milestones.length, 1);

// --- revue hebdo
const wd = L.defaults(T); wd.goals.push({ id: 'g', type: 'daily', days: [], createdAt: '2026-11-01' });
wd.logs['g|2026-12-07'] = 1; wd.tasks.push({ id: 't', done: true, doneAt: '2026-12-08' }, { id: 'u', done: true, doneAt: '2026-11-20' });
wd.focus.push({ date: '2026-12-08', minutes: 30 }); wd.journal['2026-12-07'] = { text: 'a' }; wd.workouts.push({ id: 'w', date: '2026-12-08' });
const ws = L.weekStats(wd, '2026-12-07', T); assert.strictEqual(ws.tasksDone, 1); assert.strictEqual(ws.focusMin, 30); assert.strictEqual(ws.workouts, 1); assert.strictEqual(ws.journalDays, 1); assert.strictEqual(ws.habitRate, 0.5);

// --- trackers
const td = L.defaults(T), tr = { id: 'k', mode: 'sum' }; td.trackLog['k|2026-12-07'] = 1.5; td.trackLog['k|2026-12-08'] = 2;
assert.strictEqual(L.trackValue(td, tr, T), 2); assert.strictEqual(L.trackValue(td, tr, '2026-12-01'), null);
assert.strictEqual(L.trackSeries(td, tr, T, 3).map(p => p.v).join(','), ',1.5,2'); assert.strictEqual(L.trackLast(td, tr, '2026-12-09'), 2);

// --- sport : records
const ws1 = [{ id: 'a', date: '2026-12-01', exercises: [{ name: 'Squat', sets: [{ reps: 5, w: 60 }, { reps: 8, w: 50 }] }] }];
assert.strictEqual(L.records(ws1).squat.w, 60);
const nw = { id: 'b', date: T, exercises: [{ name: ' squat', sets: [{ reps: 5, w: 62.5 }] }, { name: 'Pompes', sets: [{ reps: 20, w: 0 }] }] };
assert.deepStrictEqual(L.newRecords(ws1, nw), [' squat']); // pompes : premier enregistrement, pas un "nouveau" record
assert.deepStrictEqual(L.newRecords(ws1, { id: 'c', exercises: [{ name: 'Squat', sets: [{ reps: 5, w: 60 }] }] }), []); // égalité
assert.strictEqual(L.workoutVolume({ exercises: [{ sets: [{ reps: 5, w: 60 }, { reps: 10, w: 20 }] }] }), 500);

// --- recherche, exports
const sd = L.defaults(T); sd.tasks.push({ id: 't', title: 'Réviser la Théorie', tags: ['école'], done: false }); sd.notes.push({ id: 'n', title: 'Idée', text: 'Kansas' }); sd.journal['2026-12-01'] = { text: 'Belle journée', grat: ['Café'] };
sd.lists.push({ id: 'l', name: 'Films', items: [{ id: 'i', text: 'Metropolis', done: false }] }); sd.projects.push({ id: 'p', name: 'Théâtre' });
assert.strictEqual(L.search(sd, 'theorie')[0].type, 'task'); assert.strictEqual(L.search(sd, 'ECOLE').length, 1); assert.strictEqual(L.search(sd, 'kansas')[0].type, 'note');
assert.strictEqual(L.search(sd, 'cafe')[0].type, 'journal'); assert.strictEqual(L.search(sd, 'metropolis')[0].sub, 'Films'); assert.strictEqual(L.search(sd, 'a').length, 0); assert.strictEqual(L.search(sd, 'theatre')[0].type, 'project');
assert.strictEqual(L.csv([['a', 'b;c', 'd"e']]), 'a;"b;c";"d""e"');
assert.ok(L.csvTasks(sd).split('\r\n')[1].startsWith('Réviser la Théorie;'));
assert.ok(L.toMarkdown(sd, T).includes('# Export Kent') && L.toMarkdown(sd, T).includes('- [ ] Réviser la Théorie'));
assert.ok(L.csvWorkouts({ workouts: ws1 }).includes('Squat'));
// verrou
assert.strictEqual(L.hashPin('1234', 's'), L.hashPin('1234', 's')); assert.notStrictEqual(L.hashPin('1234', 's'), L.hashPin('1235', 's')); assert.notStrictEqual(L.hashPin('1234', 's'), L.hashPin('1234', 't'));
// contenus
const C = require('./content.js'); assert.ok(C.QUOTES.length >= 40); assert.ok(new Set(C.QUOTES).size === C.QUOTES.length); assert.ok(C.quote('2026-12-08').length > 10); assert.strictEqual(C.quote('2026-12-08'), C.quote('2026-12-08'));
Object.keys(C.svg).forEach(k => assert.ok(C.svg[k](20).startsWith('<svg'), k)); assert.ok(C.wheat().startsWith('<svg'));
console.log('Tous les tests logique passent (v1 + v2).');
