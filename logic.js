/* Kent - logique pure (dates, séries, semaines, taux). Testable avec Node. */
(function (root) {
  'use strict';
  var L = {};
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // Dates en "YYYY-MM-DD" (heure locale, midi pour éviter les soucis d'heure d'été)
  L.fmt = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  L.parse = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0); };
  L.addDays = function (s, n) { var d = L.parse(s); d.setDate(d.getDate() + n); return L.fmt(d); };
  L.diffDays = function (a, b) { return Math.round((L.parse(b) - L.parse(a)) / 86400000); };
  // 0 = lundi ... 6 = dimanche
  L.dow = function (s) { return (L.parse(s).getDay() + 6) % 7; };
  L.weekStart = function (s) { return L.addDays(s, -L.dow(s)); };

  L.key = function (goalId, date) { return goalId + '|' + date; };
  L.count = function (logs, goalId, date) { return logs[L.key(goalId, date)] || 0; };

  // Objectif quotidien prévu ce jour-là ?
  L.isScheduled = function (g, date) {
    if (g.type !== 'daily') return false;
    if (g.createdAt && date < g.createdAt) return false;
    var days = g.days && g.days.length ? g.days : [0, 1, 2, 3, 4, 5, 6];
    return days.indexOf(L.dow(date)) !== -1;
  };

  L.weekCount = function (logs, g, weekStart) {
    var n = 0;
    for (var i = 0; i < 7; i++) n += L.count(logs, g.id, L.addDays(weekStart, i));
    return n;
  };

  // Série indulgente (quotidien) : 1 jour de grâce, jamais 2 jours prévus ratés d'affilée.
  // Le jour en cours non fait ne casse rien.
  L.dailyStreak = function (logs, g, today) {
    var streak = 0, misses = 0, d = today, limit = 800;
    var start = g.createdAt || L.addDays(today, -limit);
    while (d >= start && limit-- > 0) {
      if (L.isScheduled(g, d)) {
        if (L.count(logs, g.id, d) > 0) { streak++; misses = 0; }
        else if (d !== today) { misses++; if (misses >= 2) break; }
      }
      d = L.addDays(d, -1);
    }
    return streak;
  };

  // Série hebdomadaire : semaines consécutives où la cible est atteinte, 1 semaine de grâce.
  L.weeklyStreak = function (logs, g, today) {
    var ws = L.weekStart(today), cur = ws, streak = 0, misses = 0, n = 0;
    var first = g.createdAt ? L.weekStart(g.createdAt) : L.addDays(ws, -7 * 200);
    while (cur >= first && n++ < 300) {
      var ok = L.weekCount(logs, g, cur) >= (g.target || 1);
      if (ok) { streak++; misses = 0; }
      else if (cur !== ws) { misses++; if (misses >= 2) break; }
      cur = L.addDays(cur, -7);
    }
    return streak;
  };
  L.streak = function (logs, g, today) {
    return g.type === 'weekly' ? L.weeklyStreak(logs, g, today) : L.dailyStreak(logs, g, today);
  };

  // Vrai si hier était prévu et raté (=> message "ne jamais rater deux fois")
  L.missedYesterday = function (logs, g, today) {
    if (g.type !== 'daily') return false;
    var y = L.addDays(today, -1);
    return L.isScheduled(g, y) && L.count(logs, g.id, y) === 0 && L.isScheduled(g, today) && L.count(logs, g.id, today) === 0;
  };

  // Historique hebdomadaire (remise à zéro automatique : chaque semaine repart de 0)
  L.weekHistory = function (logs, g, today, n) {
    var out = [], ws = L.weekStart(today);
    for (var i = 0; i < n; i++) {
      var w = L.addDays(ws, -7 * i);
      if (g.createdAt && L.addDays(w, 6) < g.createdAt) break;
      var c = L.weekCount(logs, g, w);
      var tgt = g.type === 'weekly' ? (g.target || 1) : (g.days && g.days.length ? g.days.length : 7);
      out.push({ week: w, count: c, target: tgt });
    }
    return out;
  };

  // Taux de réussite d'une liste d'objectifs entre from et to inclus (0..1 ou null s'il n'y a rien de prévu)
  L.rate = function (logs, goals, from, to) {
    var done = 0, exp = 0, days = L.diffDays(from, to) + 1;
    goals.forEach(function (g) {
      if (g.type === 'daily') {
        for (var i = 0; i < days; i++) {
          var d = L.addDays(from, i);
          if (L.isScheduled(g, d)) { exp++; if (L.count(logs, g.id, d) > 0) done++; }
        }
      } else {
        var start = g.createdAt && g.createdAt > from ? g.createdAt : from;
        var dd = L.diffDays(start, to) + 1;
        if (dd <= 0) return;
        var e = (g.target || 1) * dd / 7, s = 0;
        for (var j = 0; j < dd; j++) s += L.count(logs, g.id, L.addDays(start, j));
        exp += e; done += Math.min(s, e);
      }
    });
    return exp > 0 ? done / exp : null;
  };

  // Tendance : compare les 7 derniers jours aux 7 précédents
  L.trend = function (logs, goals, today) {
    var a = L.rate(logs, goals, L.addDays(today, -6), today);
    var b = L.rate(logs, goals, L.addDays(today, -13), L.addDays(today, -7));
    if (a === null || b === null) return 'stable';
    if (a - b > 0.05) return 'hausse';
    if (b - a > 0.05) return 'baisse';
    return 'stable';
  };

  // Intensité 0..1 d'un jour pour la grille (part des objectifs du jour accomplis)
  L.dayIntensity = function (logs, goals, date) {
    var exp = 0, done = 0;
    goals.forEach(function (g) {
      if (g.type === 'daily') { if (L.isScheduled(g, date)) { exp++; if (L.count(logs, g.id, date)) done++; } }
      else { if (!g.createdAt || date >= g.createdAt) { exp++; if (L.count(logs, g.id, date)) done++; } }
    });
    return exp ? done / exp : -1; // -1 = rien de prévu
  };

  // Compte à rebours en jours
  L.daysUntil = function (date, today) { return L.diffDays(today, date); };


  /* ================= v2 ================= */
  L.SCHEMA = 2;
  var NORM_RE = /[̀-ͯ]/g;
  L.norm = function (s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(NORM_RE, ''); };
  L.MODULES = ['focus', 'calendar', 'routines', 'trackers', 'sport', 'study', 'lgoals', 'review', 'lists', 'level', 'quotes'];

  L.defaults = function (today) {
    var mods = {}; L.MODULES.forEach(function (m) { mods[m] = true; });
    return {
      v: L.SCHEMA, createdAt: today,
      settings: { name: '', theme: 'auto', reminder: '', remDismissed: '', lastBackup: '', backupSnooze: '',
        modules: mods, pin: '', pinSalt: '', splash: true, weeklyBackup: true, zen: false,
        pomo: { work: 25, short: 5, long: 15, every: 4, auto: true } },
      categories: [
        { id: 'c-etudes', name: 'Études', color: '#2F6FDB', icon: '📚' },
        { id: 'c-sport', name: 'Sport', color: '#C8102E', icon: '🏃' },
        { id: 'c-projets', name: 'Projets', color: '#3E8E7E', icon: '🛠' }
      ],
      goals: [], logs: {}, projects: [], tasks: [], exams: [], journal: {}, notes: [], focus: [], timer: null,
      focusDay: {}, routines: [], routineLog: {}, trackers: [], trackLog: {}, workouts: [], cards: [], grades: [],
      lgoals: [], reviews: {}, lists: [], xp: 0, xpKeys: {}, ach: {}, ptpl: [], counters: { cards: 0 }
    };
  };
  // Migrations successives. Chaque bloc "if (d.v < n)" fait passer de n-1 à n. Ne supprime jamais de données.
  L.needsMigration = function (d) { return !!d && typeof d === 'object' && (typeof d.v !== 'number' ? 1 : d.v) < L.SCHEMA; };
  L.migrate = function (d, today) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('format invalide');
    if (typeof d.v !== 'number') d.v = 1;
    if (d.v > L.SCHEMA) throw new Error('données issues d’une version plus récente de Kent');
    var base = L.defaults(today || L.fmt(new Date()));
    Object.keys(base).forEach(function (k) { if (d[k] === undefined || (d[k] === null && k !== 'timer')) d[k] = base[k]; });
    if (!d.settings || typeof d.settings !== 'object') d.settings = base.settings;
    Object.keys(base.settings).forEach(function (k) { if (d.settings[k] === undefined) d.settings[k] = base.settings[k]; });
    if (!d.settings.modules || typeof d.settings.modules !== 'object') d.settings.modules = base.settings.modules;
    L.MODULES.forEach(function (m) { if (d.settings.modules[m] === undefined) d.settings.modules[m] = true; });
    if (!d.settings.pomo || typeof d.settings.pomo !== 'object') d.settings.pomo = base.settings.pomo;
    Object.keys(base.settings.pomo).forEach(function (k) { if (d.settings.pomo[k] === undefined) d.settings.pomo[k] = base.settings.pomo[k]; });
    ['categories', 'goals', 'projects', 'tasks', 'exams', 'notes', 'focus', 'routines', 'trackers', 'workouts', 'cards', 'grades', 'lgoals', 'lists', 'ptpl'].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    ['logs', 'journal', 'focusDay', 'routineLog', 'trackLog', 'reviews', 'xpKeys', 'ach', 'counters'].forEach(function (k) { if (!d[k] || typeof d[k] !== 'object' || Array.isArray(d[k])) d[k] = {}; });
    if (typeof d.counters.cards !== 'number') d.counters.cards = 0;
    if (typeof d.xp !== 'number') d.xp = 0;
    // v1 -> v2 : les tâches reçoivent des tags (tableau vide) ; les récurrences restent absentes (= pas de répétition)
    if (d.v < 2) d.tasks.forEach(function (t) { if (!Array.isArray(t.tags)) t.tags = []; });
    d.v = L.SCHEMA;
    return d;
  };

  /* ---- récurrences ---- */
  L.addMonths = function (s, n) {
    var p = s.split('-'), m = +p[1] - 1 + n, y = +p[0] + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
    var last = new Date(y, mm + 1, 0).getDate();
    return y + '-' + pad(mm + 1) + '-' + pad(Math.min(+p[2], last));
  };
  L.nextOccurrence = function (rec, from) {
    if (!rec) return '';
    if (rec.type === 'daily') return L.addDays(from, 1);
    if (rec.type === 'weekly') return L.addDays(from, 7);
    if (rec.type === 'monthly') return L.addMonths(from, 1);
    if (rec.type === 'every') return L.addDays(from, Math.max(1, +rec.n || 1));
    return '';
  };
  // Prochaine échéance strictement après aujourd'hui
  L.nextDue = function (rec, due, today) {
    var n = L.nextOccurrence(rec, due || today), g = 0;
    while (n && n <= today && g++ < 800) n = L.nextOccurrence(rec, n);
    return n;
  };
  L.recLabel = function (rec) {
    if (!rec) return '';
    return rec.type === 'daily' ? 'Chaque jour' : rec.type === 'weekly' ? 'Chaque semaine' : rec.type === 'monthly' ? 'Chaque mois' : 'Tous les ' + (rec.n || 1) + ' j';
  };

  /* ---- Leitner (5 boîtes) ---- */
  L.LEITNER = [1, 2, 4, 8, 16];
  L.leitner = function (card, ok, today) {
    var c = {}; Object.keys(card).forEach(function (k) { c[k] = card[k]; });
    c.box = ok ? Math.min(5, (card.box || 1) + 1) : 1;
    c.due = L.addDays(today, ok ? L.LEITNER[c.box - 1] : 1);
    c.last = today; c.reps = (card.reps || 0) + 1;
    if (!ok) c.lapses = (card.lapses || 0) + 1;
    return c;
  };
  L.dueCards = function (cards, today, projectId) {
    return cards.filter(function (c) { return (c.due || '') <= today && (!projectId || c.projectId === projectId); });
  };
  // Estimation de la charge de révision avant un examen (hypothèses : 0,75 min par révision de carte, 20 min par tâche ouverte)
  L.revisionLoad = function (cards, openTasks, daysLeft) {
    var reviews = 0; cards.forEach(function (c) { reviews += Math.max(1, 5 - (c.box || 1)); });
    var minutes = Math.round(reviews * 0.75 + (openTasks || 0) * 20), days = Math.max(1, daysLeft);
    return { reviews: reviews, minutes: minutes, days: days, perDay: Math.ceil(minutes / days), cardsPerDay: Math.ceil(reviews / days) };
  };
  L.average = function (grades) {
    var s = 0, c = 0;
    grades.forEach(function (g) { if (!(g.max > 0)) return; var w = g.coef > 0 ? +g.coef : 1; s += g.value / g.max * 20 * w; c += w; });
    return c ? s / c : null;
  };

  /* ---- XP et niveaux (l'XP ne diminue jamais ; chaque clé n'est récompensée qu'une fois) ---- */
  L.XP = { habit: 10, task: 8, focus: 12, journal: 5, routine: 15, workout: 15, review: 30, cards: 10, tracker: 3, milestone: 20 };
  L.LEVELS = [[0, 'Fermier du Kansas'], [150, 'Lycéen de Smallville'], [400, 'Reporter du Talon'], [800, 'Journaliste du Daily Planet'],
    [1400, 'Gardien de la Forteresse'], [2200, 'Protecteur de Metropolis'], [3200, 'Héros de Metropolis'], [4500, 'Étoile de Metropolis']];
  L.award = function (d, key, amt) {
    if (!d.xpKeys) d.xpKeys = {};
    if (d.xpKeys[key]) return 0;
    d.xpKeys[key] = 1; d.xp = (d.xp || 0) + amt; return amt;
  };
  L.level = function (xp) {
    var i = 0; xp = Math.max(0, xp || 0);
    while (i + 1 < L.LEVELS.length && xp >= L.LEVELS[i + 1][0]) i++;
    var cur = L.LEVELS[i][0], nx = L.LEVELS[i + 1];
    return { n: i + 1, title: L.LEVELS[i][1], xp: xp, cur: cur, next: nx ? nx[0] : null, nextTitle: nx ? nx[1] : '', pct: nx ? (xp - cur) / (nx[0] - cur) : 1 };
  };

  /* ---- jours actifs et succès ---- */
  L.activeDays = function (d) {
    var set = {};
    Object.keys(d.logs || {}).forEach(function (k) { set[k.split('|')[1]] = 1; });
    (d.tasks || []).forEach(function (t) { if (t.doneAt) set[t.doneAt] = 1; });
    (d.focus || []).forEach(function (f) { set[f.date] = 1; });
    (d.workouts || []).forEach(function (w) { set[w.date] = 1; });
    Object.keys(d.journal || {}).forEach(function (k) { var j = d.journal[k]; if (j && (j.text || j.mood)) set[k] = 1; });
    return Object.keys(set).sort();
  };
  L.longestRun = function (days) {
    var best = 0, run = 0, prev = '';
    days.forEach(function (x) { run = prev && L.diffDays(prev, x) === 1 ? run + 1 : 1; if (run > best) best = run; prev = x; });
    return best;
  };
  // "Ne jamais rater deux fois" : jour prévu raté, puis repris le lendemain
  L.recoveries = function (d) {
    var n = 0, byId = {};
    d.goals.forEach(function (g) { byId[g.id] = g; });
    Object.keys(d.logs).forEach(function (k) {
      var p = k.split('|'), g = byId[p[0]]; if (!g || g.type !== 'daily') return;
      var y = L.addDays(p[1], -1), z = L.addDays(p[1], -2);
      if (L.isScheduled(g, y) && !L.count(d.logs, g.id, y) && L.count(d.logs, g.id, z) > 0) n++;
    });
    return n;
  };
  L.ACH = [
    ['premier-pas', 'Premier pas', 'Une première action validée.'],
    ['sept-jours', '7 jours', '7 jours d’activité d’affilée.'],
    ['jamais-deux-fois', 'Ne jamais rater deux fois', 'Reprendre le lendemain d’un oubli, 3 fois.'],
    ['forteresse', 'Forteresse de solitude', '10 sessions de focus.'],
    ['daily-planet', 'Daily Planet', '30 jours de journal.'],
    ['cristal-vert', 'Cristal vert', 'Un premier mois avec 10 jours actifs.'],
    ['endurance', 'Endurance', '5 séances de sport enregistrées.'],
    ['esprit-vif', 'Esprit vif', '100 révisions de cartes.'],
    ['bilan', 'Bilan du dimanche', 'Une première revue hebdomadaire.'],
    ['cap-atteint', 'Cap atteint', 'Un objectif long terme terminé.']
  ];
  L.lgProgress = function (g) {
    var m = g.milestones || [];
    if (!m.length) return g.done ? 1 : 0;
    return m.filter(function (x) { return x.done; }).length / m.length;
  };
  L.achievements = function (d, today) {
    var out = [], days = L.activeDays(d);
    if (days.length >= 1) out.push('premier-pas');
    if (L.longestRun(days) >= 7) out.push('sept-jours');
    if (L.recoveries(d) >= 3) out.push('jamais-deux-fois');
    if (d.focus.length >= 10) out.push('forteresse');
    var jn = Object.keys(d.journal).filter(function (k) { var j = d.journal[k]; return j && (j.text || j.mood); }).length;
    if (jn >= 30) out.push('daily-planet');
    if (d.createdAt && L.diffDays(d.createdAt, today) >= 30 && days.length >= 10) out.push('cristal-vert');
    if (d.workouts.length >= 5) out.push('endurance');
    if ((d.counters && d.counters.cards || 0) >= 100) out.push('esprit-vif');
    if (Object.keys(d.reviews).length >= 1) out.push('bilan');
    if (d.lgoals.some(function (g) { return g.milestones && g.milestones.length && L.lgProgress(g) >= 1 || g.done; })) out.push('cap-atteint');
    return out;
  };

  /* ---- calendrier ---- */
  // Grille mensuelle (lundi en premier) pour "YYYY-MM"
  L.monthGrid = function (ym) {
    var first = ym + '-01', start = L.weekStart(first), last = L.addDays(L.addMonths(first, 1), -1), out = [], d = start;
    while (d <= last || L.dow(d) !== 0) { out.push(d); d = L.addDays(d, 1); if (out.length > 42) break; }
    return out;
  };
  L.dayItems = function (d, date) {
    var tasks = d.tasks.filter(function (t) { return !t.parentId && (t.due === date || (t.done && t.doneAt === date && !t.due)); });
    return {
      tasks: tasks,
      exams: d.exams.filter(function (e) { return e.date === date; }),
      projects: d.projects.filter(function (p) { return p.due === date && !p.archived; }),
      milestones: d.lgoals.reduce(function (a, g) { (g.milestones || []).forEach(function (m) { if (m.date === date) a.push({ goal: g, m: m }); }); return a; }, []),
      // pour la saisie après coup, les habitudes sont proposées même avant leur date de création
      habits: d.goals.filter(function (g) { var days = g.days && g.days.length ? g.days : [0, 1, 2, 3, 4, 5, 6]; return !g.archived && (g.type === 'weekly' || days.indexOf(L.dow(date)) !== -1); })
    };
  };

  /* ---- revue hebdo ---- */
  L.weekStats = function (d, ws, today) {
    var we = L.addDays(ws, 6), to = we > today ? today : we;
    var habits = d.goals.filter(function (g) { return !g.archived; });
    var focusMin = 0; d.focus.forEach(function (f) { if (f.date >= ws && f.date <= we) focusMin += f.minutes; });
    return {
      from: ws, to: we,
      habitRate: to >= ws ? L.rate(d.logs, habits, ws, to) : null,
      tasksDone: d.tasks.filter(function (t) { return t.done && t.doneAt >= ws && t.doneAt <= we; }).length,
      focusMin: focusMin,
      workouts: d.workouts.filter(function (w) { return w.date >= ws && w.date <= we; }).length,
      journalDays: Object.keys(d.journal).filter(function (k) { var j = d.journal[k]; return k >= ws && k <= we && j && (j.text || j.mood); }).length
    };
  };

  /* ---- trackers ---- */
  L.trackKey = function (id, date) { return id + '|' + date; };
  L.trackValue = function (d, tr, date) { var v = d.trackLog[L.trackKey(tr.id, date)]; return typeof v === 'number' ? v : null; };
  L.trackSeries = function (d, tr, today, n) {
    var out = []; for (var i = n - 1; i >= 0; i--) { var dt = L.addDays(today, -i); out.push({ date: dt, v: L.trackValue(d, tr, dt) }); } return out;
  };
  L.trackLast = function (d, tr, today) {
    for (var i = 0; i < 400; i++) { var v = L.trackValue(d, tr, L.addDays(today, -i)); if (v !== null) return v; } return null;
  };

  /* ---- sport ---- */
  L.records = function (workouts, exceptId) {
    var rec = {};
    workouts.forEach(function (w) {
      if (w.id === exceptId) return;
      (w.exercises || []).forEach(function (e) {
        var k = L.norm(e.name).trim(); if (!k) return;
        (e.sets || []).forEach(function (s) {
          var wt = +s.w || 0, rp = +s.reps || 0, r = rec[k];
          if (!r || wt > r.w || (wt === r.w && rp > r.reps)) rec[k] = { name: e.name, w: wt, reps: rp, date: w.date };
        });
      });
    });
    return rec;
  };
  // Exercices du séance qui battent le record précédent (hors cette séance)
  L.newRecords = function (workouts, w) {
    var prev = L.records(workouts, w.id), out = [];
    (w.exercises || []).forEach(function (e) {
      var k = L.norm(e.name).trim(), best = null;
      (e.sets || []).forEach(function (s) { var wt = +s.w || 0, rp = +s.reps || 0; if (!best || wt > best.w || (wt === best.w && rp > best.reps)) best = { w: wt, reps: rp }; });
      if (!k || !best || !(best.w > 0 || best.reps > 0)) return;
      var p = prev[k]; if (p && (best.w < p.w || (best.w === p.w && best.reps <= p.reps))) return;
      if (p) out.push(e.name);
    });
    return out;
  };
  L.workoutVolume = function (w) {
    var v = 0; (w.exercises || []).forEach(function (e) { (e.sets || []).forEach(function (s) { v += (+s.reps || 0) * (+s.w || 0); }); }); return v;
  };

  /* ---- recherche globale ---- */
  L.search = function (d, q) {
    q = L.norm(q).trim(); if (q.length < 2) return [];
    var out = [];
    function has() { for (var i = 0; i < arguments.length; i++) if (L.norm(arguments[i]).indexOf(q) >= 0) return true; return false; }
    d.tasks.forEach(function (t) { if (has(t.title, (t.tags || []).join(' '))) out.push({ type: 'task', id: t.id, title: t.title, sub: (t.done ? 'Terminée' : t.due || 'Tâche') }); });
    d.projects.forEach(function (p) { if (has(p.name)) out.push({ type: 'project', id: p.id, title: p.name, sub: 'Projet' }); });
    d.notes.forEach(function (n) { if (has(n.title, n.text)) out.push({ type: 'note', id: n.id, title: n.title || 'Sans titre', sub: (n.text || '').slice(0, 60) }); });
    Object.keys(d.journal).sort().reverse().forEach(function (k) {
      var j = d.journal[k]; if (j && has(j.text, (j.grat || []).join(' '))) out.push({ type: 'journal', id: k, title: k, sub: (j.text || (j.grat || []).join(', ')).slice(0, 60) });
    });
    d.lists.forEach(function (l) { (l.items || []).forEach(function (it) { if (has(it.text)) out.push({ type: 'list', id: l.id, title: it.text, sub: l.name }); }); });
    d.cards.forEach(function (c) { if (has(c.front, c.back)) out.push({ type: 'card', id: c.id, title: c.front, sub: 'Carte' }); });
    d.lgoals.forEach(function (g) { if (has(g.title)) out.push({ type: 'lgoal', id: g.id, title: g.title, sub: 'Objectif long terme' }); });
    return out.slice(0, 60);
  };

  /* ---- exports lisibles ---- */
  L.csv = function (rows) {
    return rows.map(function (r) { return r.map(function (c) { c = c == null ? '' : String(c); return /[;"\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
  };
  L.csvTasks = function (d) {
    var rows = [['Titre', 'Projet', 'Échéance', 'Priorité', 'Terminée', 'Tags', 'Répétition']];
    d.tasks.forEach(function (t) {
      var p = d.projects.filter(function (x) { return x.id === t.projectId; })[0];
      rows.push([t.title, p ? p.name : '', t.due || '', t.prio || 0, t.done ? 'oui' : 'non', (t.tags || []).join(' '), L.recLabel(t.rec)]);
    });
    return L.csv(rows);
  };
  L.csvTrackers = function (d) {
    var rows = [['Date', 'Suivi', 'Valeur', 'Unité']];
    Object.keys(d.trackLog).sort().map(function (k) { var p = k.split('|'); return [p[1], p[0], d.trackLog[k]]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).forEach(function (r) {
      var tr = d.trackers.filter(function (x) { return x.id === r[1]; })[0]; rows.push([r[0], tr ? tr.name : r[1], r[2], tr ? tr.unit : '']);
    });
    return L.csv(rows);
  };
  L.csvWorkouts = function (d) {
    var rows = [['Date', 'Séance', 'Exercice', 'Série', 'Répétitions', 'Poids (kg)']];
    d.workouts.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (w) {
      (w.exercises || []).forEach(function (e) { (e.sets || []).forEach(function (s, i) { rows.push([w.date, w.name, e.name, i + 1, s.reps, s.w]); }); });
    });
    return L.csv(rows);
  };
  L.toMarkdown = function (d, today) {
    var o = ['# Export Kent', '', 'Généré le ' + today, ''];
    var gs = d.goals.filter(function (g) { return !g.archived; });
    o.push('## Habitudes et objectifs', '');
    gs.forEach(function (g) { o.push('- ' + g.title + ' (' + (g.type === 'weekly' ? g.target + ' fois par semaine' : 'quotidien') + ') : série ' + L.streak(d.logs, g, today)); });
    if (!gs.length) o.push('_Aucun._');
    o.push('', '## Tâches ouvertes', '');
    var open = d.tasks.filter(function (t) { return !t.done; });
    open.forEach(function (t) { var p = d.projects.filter(function (x) { return x.id === t.projectId; })[0]; o.push('- [ ] ' + t.title + (p ? ' (' + p.name + ')' : '') + (t.due ? ' - ' + t.due : '') + (t.tags && t.tags.length ? ' ' + t.tags.map(function (x) { return '#' + x; }).join(' ') : '')); });
    if (!open.length) o.push('_Aucune._');
    o.push('', '## Examens et échéances', '');
    d.exams.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (e) { o.push('- ' + e.date + ' : ' + e.title); });
    o.push('', '## Objectifs long terme', '');
    d.lgoals.forEach(function (g) { o.push('### ' + g.title + ' (' + Math.round(L.lgProgress(g) * 100) + ' %)'); (g.milestones || []).forEach(function (m) { o.push('- [' + (m.done ? 'x' : ' ') + '] ' + m.text + (m.date ? ' - ' + m.date : '')); }); o.push(''); });
    o.push('## Journal', '');
    Object.keys(d.journal).sort().reverse().forEach(function (k) {
      var j = d.journal[k]; if (!j || !(j.text || j.mood || (j.grat || []).some(Boolean))) return;
      o.push('### ' + k + (j.mood ? ' - humeur ' + j.mood + '/5' : '') + (j.energy ? ', énergie ' + j.energy + '/5' : ''));
      if (j.text) o.push(j.text);
      (j.grat || []).filter(Boolean).forEach(function (g) { o.push('- Gratitude : ' + g); });
      o.push('');
    });
    o.push('## Revues hebdomadaires', '');
    Object.keys(d.reviews).sort().reverse().forEach(function (k) { var r = d.reviews[k]; o.push('### Semaine du ' + k); (r.answers || []).forEach(function (a, i) { if (a) o.push('- ' + (L.REVIEW_Q[i] || 'Question') + ' ' + a); }); if (r.intention) o.push('- Intention : ' + r.intention); o.push(''); });
    o.push('## Notes', '');
    d.notes.forEach(function (n) { o.push('### ' + (n.title || 'Sans titre'), n.text || '', ''); });
    o.push('## Listes', '');
    d.lists.forEach(function (l) { o.push('### ' + l.name); (l.items || []).forEach(function (it) { o.push('- [' + (it.done ? 'x' : ' ') + '] ' + it.text); }); o.push(''); });
    o.push('## Séances de sport', '');
    d.workouts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (w) {
      o.push('### ' + w.date + ' - ' + w.name);
      (w.exercises || []).forEach(function (e) { o.push('- ' + e.name + ' : ' + (e.sets || []).map(function (s) { return s.reps + 'x' + s.w + ' kg'; }).join(', ')); });
      o.push('');
    });
    return o.join('\n');
  };
  L.REVIEW_Q = ['Ce qui s’est bien passé :', 'Ce qui m’a freiné :', 'Ce que je veux changer :'];

  // Verrou local (confidentialité simple, pas un chiffrement des données)
  L.hashPin = function (pin, salt) {
    var s = String(salt) + ':' + String(pin) + ':kent', h1 = 5381, h2 = 52711, i, r;
    for (r = 0; r < 500; r++) for (i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = ((h1 << 5) + h1 + c + r) | 0; h2 = ((h2 * 33) ^ c ^ h1) | 0; }
    return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.KentLogic = L;
})(typeof self !== 'undefined' ? self : this);
