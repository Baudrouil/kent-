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

  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.KentLogic = L;
})(typeof self !== 'undefined' ? self : this);
