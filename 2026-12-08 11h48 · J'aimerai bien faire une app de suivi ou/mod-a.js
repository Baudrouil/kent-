/* Kent v2 - modules A : Focus du jour, Calendrier, Routines, Trackers, Sport. Dépend de app.js (window.Kent). */
(function () {
'use strict';
var K = window.Kent, L = K.L, C = K.C, A = K.A, S = K.S, esc = K.esc, $ = K.$, $$ = K.$$;
function db() { return K.D; }
function today() { return K.today(); }
function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
function fmtNum(v) { return (Math.round(v * 100) / 100).toLocaleString('fr-FR'); }
function ph(t) { return '<div class="grip"></div>' + t; }
function find(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }

/* ================= FOCUS DU JOUR ================= */
function fItems() { var d = db(); return d.focusDay[today()] || (d.focusDay[today()] = []); }
function fDone(it) { if (it.taskId) { var t = K.task(it.taskId); return t ? t.done : true; } return !!it.done; }
function focusCard() {
  if (!K.modOn('focus')) return '';
  var d = db(), t = today(), items = d.focusDay[t] || [], intent = '';
  if (K.modOn('review')) { var r = d.reviews[L.addDays(L.weekStart(t), -7)]; if (r && r.intention) intent = '<p class="sub" style="margin:8px 0 0;font-size:13px">Intention de la semaine : ' + esc(r.intention) + '</p>'; }
  var body = items.length ? items.map(function (it, i) {
    var on = fDone(it);
    return '<div class="row ' + (on ? 'done' : '') + '">' + K.check(on, 'fdone', it.id) + '<button class="grow" data-a="fedit"><span class="t">' + esc(it.text) + '</span></button></div>';
  }).join('') : '<button class="focus-empty" data-a="fedit">Choisis jusqu’à 3 priorités pour aujourd’hui</button>';
  return '<div class="card focus"><div class="fhead"><span class="ft">' + C.svg.crystal(18) + ' Focus du jour</span>' + (items.length ? '<button class="link" data-a="fedit">Modifier</button>' : '') + '</div>' + body + intent + '</div>';
}
function focusSheetHtml() {
  var d = db(), t = today(), items = fItems(), used = {};
  items.forEach(function (it) { if (it.taskId) used[it.taskId] = 1; });
  var cand = d.tasks.filter(function (x) { return !x.done && !x.later && !x.parentId && !used[x.id]; }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1; }).slice(0, 12);
  return ph('<h3>Focus du jour</h3><p class="sub">Jusqu’à 3 priorités. Le reste peut attendre.</p>' +
    (items.length ? '<div class="card" style="margin-top:12px">' + items.map(function (it) { return '<div class="row"><div class="grow"><span class="t">' + esc(it.text) + '</span></div><button class="link" data-a="frem" data-id="' + it.id + '">Retirer</button></div>'; }).join('') + '</div>' : '') +
    (items.length < 3 ? '<label for="ftxt">Écrire une priorité</label><div class="inline"><input id="ftxt" placeholder="Ex. Finir le chapitre 3" maxlength="90"><button class="btn sm" data-a="fadd">Ajouter</button></div>' +
      (cand.length ? '<label>Ou choisir parmi mes tâches</label><div class="card">' + cand.map(function (x) { return '<button class="row" data-a="fpick" data-id="' + x.id + '"><span class="grow"><span class="t">' + esc(x.title) + '</span>' + (x.due ? '<span class="s">' + esc(K.fmtDate(x.due)) + '</span>' : '') + '</span><span class="chev">+</span></button>'; }).join('') + '</div>' : '') : '<p class="sub" style="margin-top:12px">3 priorités choisies : c’est complet.</p>') +
    '<div class="btns"><button class="btn alt" data-a="close">Fermer</button></div>');
}
function fadd(it) {
  var items = fItems(); if (items.length >= 3) { K.toast('3 priorités maximum.'); return false; }
  items.push(it); K.save(); return true;
}
Object.assign(A, {
  fedit: function () { K.openSheet(focusSheetHtml()); K.liveSheet = function () { K.setSheet(focusSheetHtml()); }; },
  fadd: function () { var v = $('#ftxt').value.trim(); if (!v) { K.toast('Écris une priorité.'); return; } if (fadd({ id: K.uid(), text: v, taskId: '', done: false })) K.render(); },
  fpick: function (b) { var x = K.task(b.dataset.id); if (x && fadd({ id: K.uid(), text: x.title, taskId: x.id, done: false })) K.render(); },
  focustask: function (b) { var x = K.task(b.dataset.id); if (!x) return; var items = fItems(); if (items.some(function (i) { return i.taskId === x.id; })) { K.toast('Déjà dans ton focus.'); return; } if (fadd({ id: K.uid(), text: x.title, taskId: x.id, done: false })) { K.closeSheet(); K.render(); K.toast('Ajouté au focus du jour.'); } },
  frem: function (b) { var d = db(); d.focusDay[today()] = fItems().filter(function (i) { return i.id !== b.dataset.id; }); K.save(); K.render(); },
  fdone: function (b) {
    var it = find(fItems(), b.dataset.id); if (!it) return;
    if (it.taskId && K.task(it.taskId)) { A.tcheck({ dataset: { id: it.taskId } }); return; }
    it.done = !it.done; if (it.done) { K.toast('Priorité accomplie.'); K.gainXP('fd|' + it.id, L.XP.task); } K.save(); K.render();
  }
});
K.hooks.todayTop.push(focusCard);

/* ================= CALENDRIER ================= */
S.cal = { mode: 'month', ref: today(), day: '' };
function monthName(ym) { return K.cap(L.parse(ym + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })); }
function calView() {
  var d = db(), c = S.cal, t = today(), out = K.backBtn('pback', 'Projets') + '<div class="head"><div><h1>Calendrier</h1><p class="sub">Tâches, examens et échéances.</p></div></div>' +
    '<div class="seg" style="margin:14px 0 8px"><button class="' + (c.mode === 'month' ? 'on' : '') + '" data-a="calmode" data-v="month">Mois</button><button class="' + (c.mode === 'week' ? 'on' : '') + '" data-a="calmode" data-v="week">Semaine</button></div>';
  var title, i;
  if (c.mode === 'month') title = monthName(c.ref.slice(0, 7));
  else { var ws = L.weekStart(c.ref); title = 'Semaine du ' + K.fmtDate(ws) + ' au ' + K.fmtDate(L.addDays(ws, 6)); }
  out += '<div class="calnav"><button data-a="calnav" data-d="-1" aria-label="Précédent">‹</button><button class="ct" data-a="caltoday">' + esc(title) + '</button><button data-a="calnav" data-d="1" aria-label="Suivant">›</button></div>';
  if (c.mode === 'month') {
    var days = L.monthGrid(c.ref.slice(0, 7)), cur = c.ref.slice(0, 7);
    out += '<div class="cal"><div class="cw">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</div><div class="cg">';
    days.forEach(function (dt) {
      var it = L.dayItems(d, dt), dots = '';
      if (it.tasks.length) dots += '<b class="cdot t"></b>'; if (it.exams.length) dots += '<b class="cdot e"></b>'; if (it.projects.length || it.milestones.length) dots += '<b class="cdot m"></b>';
      out += '<button class="cd' + (dt.slice(0, 7) !== cur ? ' off' : '') + (dt === t ? ' today' : '') + '" data-a="calday" data-d="' + dt + '" aria-label="' + dt + '"><span>' + (+dt.slice(8)) + '</span><span class="cds">' + dots + '</span></button>';
    });
    out += '</div></div><p class="sub" style="margin-top:8px;font-size:13px"><b class="cdot t"></b> tâche &nbsp; <b class="cdot e"></b> examen &nbsp; <b class="cdot m"></b> échéance ou jalon</p>';
  } else {
    var w0 = L.weekStart(c.ref);
    out += '<div class="card">';
    for (i = 0; i < 7; i++) {
      var dt2 = L.addDays(w0, i), it2 = L.dayItems(d, dt2), lines = [];
      it2.exams.forEach(function (e) { lines.push('<span class="wl e">' + esc(e.title) + '</span>'); });
      it2.tasks.forEach(function (x) { lines.push('<span class="wl' + (x.done ? ' dn' : '') + '">' + esc(x.title) + '</span>'); });
      it2.projects.forEach(function (p) { lines.push('<span class="wl m">Échéance : ' + esc(p.name) + '</span>'); });
      it2.milestones.forEach(function (m) { lines.push('<span class="wl m">' + esc(m.m.text) + '</span>'); });
      out += '<button class="row wk' + (dt2 === t ? ' today' : '') + '" data-a="calday" data-d="' + dt2 + '"><span class="wd">' + K.DAYS_LONG[i] + '<b>' + (+dt2.slice(8)) + '</b></span><span class="grow">' + (lines.length ? lines.slice(0, 4).join('') + (lines.length > 4 ? '<span class="wl">+ ' + (lines.length - 4) + '</span>' : '') : '<span class="wl dn">Rien de prévu</span>') + '</span><span class="chev">›</span></button>';
    }
    out += '</div>';
  }
  return '<div class="view">' + out + '</div>';
}
K.navViews.cal = calView;
function dayHtml(date) {
  var d = db(), t = today(), it = L.dayItems(d, date), h = ph('<h3>' + esc(K.cap(K.fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' }))) + '</h3>');
  if (it.habits.length) {
    h += '<h2>Habitudes</h2><div class="card">' + it.habits.map(function (g) {
      var on = L.count(d.logs, g.id, date) > 0, can = date <= t;
      return '<div class="row ' + (on ? 'done' : '') + '">' + (can ? K.check(on, 'caltog', g.id, ' data-d="' + date + '"') : '<span style="width:28px"></span>') + '<div class="grow"><span class="t">' + esc(g.title) + '</span>' + (date < t && !on ? '<span class="s">Tu peux le saisir après coup</span>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  h += '<h2>Tâches</h2>' + (it.tasks.length ? '<div class="card">' + it.tasks.map(function (x) { return K.taskRow(x); }).join('') + '</div>' : '<div class="empty">Aucune tâche ce jour.</div>');
  if (it.exams.length) h += '<h2>Examens</h2><div class="card">' + it.exams.map(function (e) { return '<div class="row"><div class="grow"><span class="t">' + esc(e.title) + '</span></div></div>'; }).join('') + '</div>';
  if (it.projects.length || it.milestones.length) h += '<h2>Échéances et jalons</h2><div class="card">' + it.projects.map(function (p) { return '<div class="row"><div class="grow"><span class="t">' + esc(p.name) + '</span><span class="s">Échéance du projet</span></div></div>'; }).join('') + it.milestones.map(function (m) { return '<div class="row ' + (m.m.done ? 'done' : '') + '"><div class="grow"><span class="t">' + esc(m.m.text) + '</span><span class="s">' + esc(m.goal.title) + '</span></div></div>'; }).join('') + '</div>';
  var j = d.journal[date];
  if (j && (j.text || j.mood)) h += '<h2>Journal</h2><div class="card pad"><p class="sub">' + (j.mood ? K.MOODS[j.mood - 1][0] + ' ' : '') + esc(j.text || '') + '</p></div>';
  return h + '<div class="btns"><button class="btn" data-a="caladd" data-d="' + date + '">Ajouter une tâche ce jour</button><button class="btn alt" data-a="close">Fermer</button></div>';
}
Object.assign(A, {
  calmode: function (b) { S.cal.mode = b.dataset.v; K.render(); },
  calnav: function (b) { var c = S.cal, n = +b.dataset.d; c.ref = c.mode === 'month' ? L.addMonths(c.ref.slice(0, 7) + '-01', n) : L.addDays(c.ref, 7 * n); K.render(); },
  caltoday: function () { S.cal.ref = today(); K.render(); },
  calday: function (b) { S.cal.day = b.dataset.d; K.openSheet(dayHtml(S.cal.day)); K.liveSheet = function () { K.setSheet(dayHtml(S.cal.day)); }; },
  caltog: function (b) {
    var g = K.goal(b.dataset.id), dt = b.dataset.d, k = L.key(g.id, dt); if (!g || dt > today()) return;
    if (g.createdAt && dt < g.createdAt) g.createdAt = dt;
    if (db().logs[k]) delete db().logs[k]; else { db().logs[k] = 1; if (dt >= L.addDays(today(), -7)) K.gainXP('g|' + g.id + '|' + dt, L.XP.habit); K.toast('Noté pour ce jour.'); }
    K.save(); K.render();
  },
  caladd: function (b) {
    A.quick({ dataset: {} }); var chip = $('[data-g="due"][data-v="date"]'); if (chip) A.pick(chip);
    var q = $('#qdate'); if (q) q.value = b.dataset.d; var ex = $('details', K.sheet()); if (ex) ex.open = true;
  }
});

/* ================= ROUTINES ================= */
var RT = [
  ['Routine du matin', '🌅', ['Un grand verre d’eau', 'Étirements 5 minutes', 'Petit-déjeuner', 'Relire mon focus du jour']],
  ['Routine du soir', '🌙', ['Préparer les affaires de demain', 'Ranger le bureau', 'Écrire 3 lignes de journal', 'Écrans éteints', 'Lecture 10 minutes']],
  ['Avant de réviser', '📚', ['Bureau dégagé', 'Téléphone en mode avion', 'Choisir une seule matière', 'Lancer un focus de 25 minutes']]
];
function rDone(r, date) { return (db().routineLog[r.id + '|' + date] || []).filter(function (id) { return r.steps.some(function (s) { return s.id === id; }); }); }
function routineSheet(id) {
  var r = find(db().routines, id); if (!r) return '';
  var done = rDone(r, today()), pct = r.steps.length ? done.length / r.steps.length : 0;
  return ph('<h3>' + esc(r.icon + ' ' + r.name) + '</h3><p class="sub">' + done.length + ' / ' + r.steps.length + ' aujourd’hui</p><div class="bar" style="margin:10px 0"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' +
    '<div class="card">' + r.steps.map(function (s) { var on = done.indexOf(s.id) >= 0; return '<div class="row ' + (on ? 'done' : '') + '">' + K.check(on, 'rtstep', s.id, ' data-r="' + r.id + '"') + '<div class="grow"><span class="t">' + esc(s.text) + '</span></div></div>'; }).join('') + '</div>' +
    '<div class="btns"><button class="btn alt" data-a="rtedit" data-id="' + r.id + '">Modifier</button><button class="btn" data-a="close">Fermer</button></div>');
}
function routinesFold() {
  var d = db(); if (!K.modOn('routines') || !d.routines.length) return '';
  var t = today(), tot = 0, dn = 0;
  d.routines.forEach(function (r) { tot += r.steps.length; dn += rDone(r, t).length; });
  return K.fold('f-routines', 'Routines · ' + dn + '/' + tot + ' étapes', d.routines.map(function (r) {
    var n = rDone(r, t).length;
    return '<button class="row" data-a="rtopen" data-id="' + r.id + '"><span style="font-size:20px">' + esc(r.icon) + '</span><span class="grow"><span class="t">' + esc(r.name) + '</span><span class="s">' + n + ' / ' + r.steps.length + '</span></span><span class="chev">›</span></button>';
  }).join(''), false);
}
K.hooks.todayFolds.push(routinesFold);
K.pages.routines = function () {
  var d = db();
  return '<div class="view">' + K.meBack('Routines', 'Des étapes simples, cochées chaque jour.') +
    '<div class="btns" style="margin-top:6px"><button class="btn" data-a="rtnew">Nouvelle routine</button></div><div style="height:10px"></div>' +
    (d.routines.length ? '<div class="card">' + d.routines.map(function (r) { return '<button class="row" data-a="rtopen" data-id="' + r.id + '"><span style="font-size:20px">' + esc(r.icon) + '</span><span class="grow"><span class="t">' + esc(r.name) + '</span><span class="s">' + r.steps.length + ' étapes · ' + rDone(r, today()).length + ' faites aujourd’hui</span></span><span class="chev">›</span></button>'; }).join('') + '</div>' : '<div class="empty">Aucune routine. Pars d’un modèle ci-dessous.</div>') +
    '<h2>Modèles prêts à l’emploi</h2><div class="card">' + RT.map(function (m, i) { return '<div class="row"><span style="font-size:20px">' + m[1] + '</span><div class="grow"><span class="t">' + esc(m[0]) + '</span><span class="s">' + m[2].length + ' étapes, modifiables</span></div><button class="link" data-a="rttpl" data-i="' + i + '">Ajouter</button></div>'; }).join('') + '</div></div>';
};
function routineForm(r) {
  K.openSheet(ph('<label for="rn">Nom</label><input id="rn" value="' + esc(r.name) + '" placeholder="Ex. Routine du matin"><label for="rs">Étapes (une par ligne)</label><textarea id="rs" style="min-height:160px">' + esc(r.steps.map(function (s) { return s.text; }).join('\n')) + '</textarea>' +
    '<div class="btns"><button class="btn" data-a="rtsave" data-id="' + (r.id || '') + '">Enregistrer</button>' + (r.id ? '<button class="btn ghost" data-a="rtdel" data-id="' + r.id + '">Supprimer</button>' : '') + '</div>'));
}
Object.assign(A, {
  rtopen: function (b) { K.openSheet(routineSheet(b.dataset.id)); var id = b.dataset.id; K.liveSheet = function () { K.setSheet(routineSheet(id)); }; },
  rtnew: function () { routineForm({ id: '', name: '', steps: [] }); },
  rtedit: function (b) { routineForm(find(db().routines, b.dataset.id)); },
  rttpl: function (b) {
    var m = RT[+b.dataset.i]; db().routines.push({ id: K.uid(), name: m[0], icon: m[1], steps: m[2].map(function (x) { return { id: K.uid(), text: x }; }) });
    K.save(); K.render(); K.toast('Routine ajoutée. Tu peux la modifier.');
  },
  rtsave: function (b) {
    var name = $('#rn').value.trim(), lines = $('#rs').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!name) { K.toast('Ajoute un nom.'); return; } if (!lines.length) { K.toast('Ajoute au moins une étape.'); return; }
    var r = b.dataset.id ? find(db().routines, b.dataset.id) : null, old = r ? r.steps : [];
    var steps = lines.map(function (x) { var o = old.filter(function (s) { return s.text === x; })[0]; return o || { id: K.uid(), text: x }; });
    if (r) { r.name = name; r.steps = steps; } else db().routines.push({ id: K.uid(), name: name, icon: '✨', steps: steps });
    K.save(); K.closeSheet(); K.render();
  },
  rtdel: function (b) { K.confirmSheet('Supprimer cette routine ?', 'rtdel2', b.dataset.id, 'Supprimer'); },
  rtdel2: function (b) { var d = db(); d.routines = d.routines.filter(function (r) { return r.id !== b.dataset.id; }); K.save(); K.closeSheet(); K.render(); },
  rtstep: function (b) {
    var d = db(), r = find(d.routines, b.dataset.r), k = r.id + '|' + today(), arr = d.routineLog[k] || (d.routineLog[k] = []), i = arr.indexOf(b.dataset.id);
    if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.id);
    if (rDone(r, today()).length === r.steps.length) { K.toast('Routine terminée. Belle régularité.'); K.gainXP('r|' + r.id + '|' + today(), L.XP.routine); }
    K.save(); K.render();
  }
});

/* ================= TRACKERS ================= */
var TK = [
  ['Eau', 'L', 2, .25, 'sum'], ['Sommeil', 'h', 8, .5, 'last'], ['Poids', 'kg', '', .1, 'last'],
  ['Pas', 'pas', 8000, 1000, 'sum'], ['Dépenses', '€', '', 5, 'sum'], ['Lecture', 'min', 20, 10, 'sum']
];
function tkToday(tr) { var v = L.trackValue(db(), tr, today()); return v === null ? (tr.mode === 'sum' ? 0 : null) : v; }
function tkSet(tr, v, date) {
  var d = db(), k = L.trackKey(tr.id, date || today());
  v = Math.max(0, Math.round(v * 1000) / 1000); d.trackLog[k] = v; K.gainXP('k|' + tr.id + '|' + (date || today()), L.XP.tracker);
}
function tkChart(tr) {
  var ser = L.trackSeries(db(), tr, today(), 14), W = 300, H = 56, mx = 0, i;
  ser.forEach(function (p) { if (p.v !== null && p.v > mx) mx = p.v; }); if (tr.goal > mx) mx = tr.goal; if (!mx) mx = 1;
  var bw = W / 14, s = '';
  if (tr.mode === 'sum') {
    ser.forEach(function (p, i) { var h = p.v ? Math.max(2, p.v / mx * (H - 6)) : 2; s += '<rect x="' + (i * bw + 3) + '" y="' + (H - h) + '" width="' + (bw - 6) + '" height="' + h + '" rx="3" fill="' + (p.v ? 'var(--ok)' : 'var(--soft)') + '"/>'; });
  } else {
    var pts = [], vals = ser.filter(function (p) { return p.v !== null; }).map(function (p) { return p.v; }), lo = Math.min.apply(null, vals.concat(tr.goal ? [tr.goal] : [])), hi = Math.max.apply(null, vals.concat(tr.goal ? [tr.goal] : [])); if (hi === lo) { hi += 1; lo -= 1; }
    ser.forEach(function (p, i) { if (p.v !== null) pts.push([i * bw + bw / 2, H - 6 - (p.v - lo) / (hi - lo) * (H - 14)]); });
    if (pts.length > 1) s += '<polyline points="' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="var(--ok)" stroke-width="2" stroke-linejoin="round"/>';
    pts.forEach(function (q) { s += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3" fill="var(--ok)"/>'; });
  }
  if (tr.goal && tr.mode === 'sum') { var gy = H - tr.goal / mx * (H - 6); s += '<line x1="0" x2="' + W + '" y1="' + gy + '" y2="' + gy + '" stroke="var(--muted)" stroke-dasharray="3 4" stroke-width="1"/>'; }
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="56" role="img" aria-label="Évolution sur 14 jours">' + s + '</svg>';
}
function tkRow(tr, compact) {
  var v = tkToday(tr), last = v === null ? L.trackLast(db(), tr, today()) : v;
  var txt = v === null ? (last === null ? 'Pas encore de valeur' : 'Dernière : ' + fmtNum(last) + ' ' + esc(tr.unit)) : fmtNum(v) + ' ' + esc(tr.unit) + (tr.goal ? ' / ' + fmtNum(tr.goal) : '');
  return '<div class="row tkr"><button class="grow" data-a="tkval" data-id="' + tr.id + '"><span class="t">' + esc(tr.name) + '</span><span class="s">' + txt + '</span></button><div class="stepper"><button data-a="tkstep" data-id="' + tr.id + '" data-d="-1" aria-label="Moins">−</button><button data-a="tkstep" data-id="' + tr.id + '" data-d="1" aria-label="Plus">+</button></div></div>';
}
K.hooks.todayFolds.push(function () {
  var d = db(); if (!K.modOn('trackers') || !d.trackers.length) return '';
  return K.fold('f-trackers', 'Suivis du jour · ' + d.trackers.length, d.trackers.map(function (t) { return tkRow(t, true); }).join(''), false);
});
K.pages.trackers = function () {
  var d = db(), t = today();
  return '<div class="view">' + K.meBack('Suivis', 'Eau, sommeil, poids, pas, dépenses… à ta façon.') +
    '<div class="btns" style="margin-top:6px"><button class="btn" data-a="tknew">Nouveau suivi</button></div><div style="height:10px"></div>' +
    (d.trackers.length ? d.trackers.map(function (tr) {
      var v = tkToday(tr), p = tr.goal && v ? Math.min(1, v / tr.goal) : 0;
      return '<div class="card pad" style="margin-bottom:12px"><div class="tkh"><b>' + esc(tr.name) + '</b><button class="link" data-a="tkedit" data-id="' + tr.id + '">Modifier</button></div>' + tkChart(tr) + (tr.goal ? '<div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div>' : '') + tkRow(tr) + '</div>';
    }).join('') : '<div class="empty">Aucun suivi. Crée-en un à partir d’un modèle : eau, sommeil, poids…</div>') + '</div>';
};
function tkForm(tr) {
  var tp = !tr.id ? '<label>Modèles</label><div class="chips">' + TK.map(function (m, i) { return '<button type="button" class="chip" data-a="tktpl" data-i="' + i + '">' + esc(m[0]) + '</button>'; }).join('') + '</div>' : '';
  K.openSheet(ph(tp + '<label for="kn">Nom</label><input id="kn" value="' + esc(tr.name || '') + '" placeholder="Ex. Eau"><label for="ku">Unité</label><input id="ku" value="' + esc(tr.unit || '') + '" placeholder="Ex. L, kg, h, €">' +
    '<label for="kg">Objectif (optionnel)</label><input id="kg" type="text" inputmode="decimal" value="' + (tr.goal || '') + '"><label for="ks">Pas des boutons + et −</label><input id="ks" type="text" inputmode="decimal" value="' + (tr.step || 1) + '">' +
    '<label>Type de valeur</label>' + K.chips('tmode', [['sum', 'Cumul de la journée'], ['last', 'Valeur relevée']], tr.mode || 'sum') +
    '<div class="btns"><button class="btn" data-a="tksave" data-id="' + (tr.id || '') + '">Enregistrer</button>' + (tr.id ? '<button class="btn ghost" data-a="tkdel" data-id="' + tr.id + '">Supprimer</button>' : '') + '</div>'));
}
function tkValSheet(id, date) {
  var tr = find(db().trackers, id), v = L.trackValue(db(), tr, date);
  K.openSheet(ph('<h3>' + esc(tr.name) + '</h3><label for="kv">Valeur (' + esc(tr.unit) + ')</label><input id="kv" type="text" inputmode="decimal" value="' + (v === null ? '' : v) + '"><label for="kd">Jour</label><input id="kd" type="date" value="' + date + '" max="' + today() + '">' +
    '<div class="btns"><button class="btn" data-a="tkvalsave" data-id="' + id + '">Enregistrer</button><button class="btn alt" data-a="close">Annuler</button></div>'));
  setTimeout(function () { var i = $('#kv'); if (i) i.focus(); }, 280);
}
Object.assign(A, {
  tknew: function () { tkForm({ id: '', name: '', unit: '', goal: '', step: 1, mode: 'sum' }); },
  tkedit: function (b) { tkForm(find(db().trackers, b.dataset.id)); },
  tktpl: function (b) { var m = TK[+b.dataset.i]; $('#kn').value = m[0]; $('#ku').value = m[1]; $('#kg').value = m[2]; $('#ks').value = m[3]; var c = $('[data-g="tmode"][data-v="' + m[4] + '"]'); if (c) A.pick(c); },
  tksave: function (b) {
    var n = $('#kn').value.trim(); if (!n) { K.toast('Ajoute un nom.'); return; }
    var o = { name: n, unit: $('#ku').value.trim(), goal: num($('#kg').value) || '', step: num($('#ks').value) || 1, mode: K.gval('tmode') || 'sum' };
    if (b.dataset.id) { var tr = find(db().trackers, b.dataset.id); Object.keys(o).forEach(function (k) { tr[k] = o[k]; }); } else { o.id = K.uid(); db().trackers.push(o); }
    K.save(); K.closeSheet(); K.render();
  },
  tkdel: function (b) { K.confirmSheet('Supprimer ce suivi et son historique ?', 'tkdel2', b.dataset.id, 'Supprimer'); },
  tkdel2: function (b) { var d = db(), id = b.dataset.id; d.trackers = d.trackers.filter(function (t) { return t.id !== id; }); Object.keys(d.trackLog).forEach(function (k) { if (k.indexOf(id + '|') === 0) delete d.trackLog[k]; }); K.save(); K.closeSheet(); K.render(); },
  tkstep: function (b) {
    var tr = find(db().trackers, b.dataset.id), d = +b.dataset.d, cur = tkToday(tr);
    if (cur === null) cur = L.trackLast(db(), tr, today()) || 0;
    tkSet(tr, cur + d * (tr.step || 1)); K.save(); K.render();
  },
  tkval: function (b) { tkValSheet(b.dataset.id, today()); },
  tkvalsave: function (b) {
    var tr = find(db().trackers, b.dataset.id), v = $('#kv').value; if (v === '') { K.toast('Entre une valeur.'); return; }
    tkSet(tr, num(v), $('#kd').value || today()); K.save(); K.closeSheet(); K.render(); K.toast('Enregistré.');
  }
});

/* ================= SPORT ================= */
S.rest = null; S.restDur = 90; S.wk = null;
function restBar() {
  var r = S.rest, left = r ? Math.max(0, r.end - Date.now()) : 0;
  return '<div class="card pad rest"><div class="rtop"><b>Minuteur de repos</b><span class="timer-s" id="restdisp">' + (r ? K.fmtClock(left) : K.fmtClock(S.restDur * 1000)) + '</span></div>' +
    '<div class="chips">' + [30, 60, 90, 120, 180].map(function (s) { return '<button class="chip ' + (s === S.restDur ? 'on' : '') + '" data-a="restdur" data-v="' + s + '">' + (s >= 60 ? s / 60 + ' min' : s + ' s') + '</button>'; }).join('') + '</div>' +
    '<div class="btns" style="margin-top:12px">' + (r ? '<button class="btn alt" data-a="reststop">Arrêter</button>' : '<button class="btn" data-a="reststart">Démarrer le repos</button>') + '</div></div>';
}
function wSummary(w) { return (w.exercises || []).map(function (e) { return e.name; }).filter(Boolean).slice(0, 3).join(', ') || 'Séance libre'; }
K.pages.sport = function () {
  var d = db(), t = today(), ws = L.weekStart(t), n = d.workouts.filter(function (w) { return w.date >= ws; }).length;
  var hist = d.workouts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 15), rec = L.records(d.workouts), keys = Object.keys(rec).sort();
  return '<div class="view">' + K.meBack('Sport', n + ' séance(s) cette semaine') + '<div class="btns" style="margin-top:6px"><button class="btn" data-a="wknew">Nouvelle séance</button></div><div style="height:12px"></div>' + restBar() +
    '<h2>Historique</h2>' + (hist.length ? '<div class="card">' + hist.map(function (w) { return '<button class="row" data-a="wkview" data-id="' + w.id + '"><span class="grow"><span class="t">' + esc(w.name || 'Séance') + '</span><span class="s">' + esc(K.fmtDate(w.date, { weekday: 'short', day: 'numeric', month: 'short' })) + ' · ' + esc(wSummary(w)) + '</span></span><span class="chev">›</span></button>'; }).join('') + '</div>' : '<div class="empty">Aucune séance enregistrée.</div>') +
    (keys.length ? K.fold('sport-rec', 'Records personnels · ' + keys.length, keys.map(function (k) { var r = rec[k]; return '<div class="row"><div class="grow"><span class="t">' + esc(r.name) + '</span><span class="s">' + esc(K.fmtDate(r.date)) + '</span></div><span class="badge">' + (r.w ? fmtNum(r.w) + ' kg × ' + r.reps : r.reps + ' reps') + '</span></div>'; }).join(''), false) : '') + '</div>';
};
function wkCollect() {
  var w = S.wk; if (!w || !$('#wkn')) return;
  w.name = $('#wkn').value; w.date = $('#wkd').value || w.date;
  $$('.exn').forEach(function (i) { w.exercises[+i.dataset.e].name = i.value; });
  $$('.sr').forEach(function (i) { w.exercises[+i.dataset.e].sets[+i.dataset.s].reps = i.value; });
  $$('.sw').forEach(function (i) { w.exercises[+i.dataset.e].sets[+i.dataset.s].w = i.value; });
}
K.beforeRender = function () { if (S.tab === 'me' && S.mePage === 'workout') wkCollect(); };
K.pages.workout = function () {
  var w = S.wk, d = db(); if (!w) return K.pages.sport();
  var rec = L.records(d.workouts, w.id), names = Object.keys(rec).map(function (k) { return rec[k].name; });
  return '<div class="view">' + K.meBack(w.id && find(d.workouts, w.id) ? 'Modifier la séance' : 'Nouvelle séance') +
    '<label for="wkn">Nom de la séance</label><input id="wkn" value="' + esc(w.name) + '" placeholder="Ex. Haut du corps"><label for="wkd">Date</label><input type="date" id="wkd" value="' + esc(w.date) + '" max="' + today() + '">' +
    '<datalist id="exlist">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
    w.exercises.map(function (e, ei) {
      var r = rec[L.norm(e.name).trim()];
      return '<div class="card pad" style="margin-top:14px"><div class="inline"><input class="exn" data-e="' + ei + '" list="exlist" value="' + esc(e.name) + '" placeholder="Exercice (ex. Squat)"><button class="btn sm ghost" data-a="wkexdel" data-e="' + ei + '" aria-label="Retirer l’exercice">✕</button></div>' +
        (r ? '<p class="sub" style="font-size:13px;margin-top:6px">Record : ' + (r.w ? fmtNum(r.w) + ' kg × ' + r.reps : r.reps + ' reps') + '</p>' : '') +
        e.sets.map(function (s, si) {
          return '<div class="setrow"><span class="sn">' + (si + 1) + '</span><input class="sr" data-e="' + ei + '" data-s="' + si + '" type="number" inputmode="numeric" min="0" placeholder="Rép." value="' + esc(s.reps) + '" aria-label="Répétitions"><span>×</span><input class="sw" data-e="' + ei + '" data-s="' + si + '" type="text" inputmode="decimal" placeholder="kg" value="' + esc(s.w) + '" aria-label="Poids en kg"><button class="btn sm ghost" data-a="wksetdel" data-e="' + ei + '" data-s="' + si + '" aria-label="Retirer la série">−</button></div>';
        }).join('') + '<button class="link" data-a="wksetadd" data-e="' + ei + '">+ Série</button></div>';
    }).join('') +
    '<div class="btns"><button class="btn alt" data-a="wkexadd">+ Exercice</button></div>' + '<div style="height:14px"></div>' + restBar() +
    '<div class="btns"><button class="btn" data-a="wksave">Enregistrer la séance</button></div></div>';
};
function draftFrom(w, copy) {
  return { id: copy ? K.uid() : w.id, date: copy ? today() : w.date, name: w.name, exercises: (w.exercises || []).map(function (e) { return { name: e.name, sets: (e.sets || []).map(function (s) { return { reps: s.reps, w: s.w }; }) }; }) };
}
function openWk(w) { S.wk = w; S.stack = S.stack.concat(['sport']); S.mePage = 'workout'; K.closeSheet(); window.scrollTo(0, 0); K.render(); }
Object.assign(A, {
  restdur: function (b) { S.restDur = +b.dataset.v; K.render(); },
  reststart: function () { S.rest = { end: Date.now() + S.restDur * 1000 }; K.render(); },
  reststop: function () { S.rest = null; K.render(); },
  wknew: function () { openWk({ id: K.uid(), date: today(), name: '', exercises: [{ name: '', sets: [{ reps: '', w: '' }] }] }); },
  wkview: function (b) {
    var w = find(db().workouts, b.dataset.id);
    K.openSheet(ph('<h3>' + esc(w.name || 'Séance') + '</h3><p class="sub">' + esc(K.fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' })) + ' · volume ' + fmtNum(L.workoutVolume(w)) + ' kg</p><div class="card" style="margin-top:12px">' +
      (w.exercises || []).map(function (e) { return '<div class="row"><div class="grow"><span class="t">' + esc(e.name) + '</span><span class="s">' + e.sets.map(function (s) { return esc(s.reps) + '×' + esc(s.w || 0) + ' kg'; }).join(' · ') + '</span></div></div>'; }).join('') + '</div>' +
      '<div class="btns"><button class="btn" data-a="wkedit" data-id="' + w.id + '">Modifier</button><button class="btn alt" data-a="wkagain" data-id="' + w.id + '">Refaire cette séance</button><button class="btn ghost" data-a="wkdel" data-id="' + w.id + '">Supprimer</button></div>'));
  },
  wkedit: function (b) { openWk(draftFrom(find(db().workouts, b.dataset.id), false)); },
  wkagain: function (b) { openWk(draftFrom(find(db().workouts, b.dataset.id), true)); },
  wkdel: function (b) { K.confirmSheet('Supprimer cette séance ?', 'wkdel2', b.dataset.id, 'Supprimer'); },
  wkdel2: function (b) { var d = db(); d.workouts = d.workouts.filter(function (w) { return w.id !== b.dataset.id; }); K.save(); K.closeSheet(); K.render(); },
  wkexadd: function () { wkCollect(); S.wk.exercises.push({ name: '', sets: [{ reps: '', w: '' }] }); K.render(); },
  wkexdel: function (b) { wkCollect(); S.wk.exercises.splice(+b.dataset.e, 1); K.render(); },
  wksetadd: function (b) { wkCollect(); var e = S.wk.exercises[+b.dataset.e], l = e.sets[e.sets.length - 1] || { reps: '', w: '' }; e.sets.push({ reps: l.reps, w: l.w }); K.render(); },
  wksetdel: function (b) { wkCollect(); S.wk.exercises[+b.dataset.e].sets.splice(+b.dataset.s, 1); K.render(); },
  wksave: function () {
    wkCollect(); var w = S.wk, d = db();
    var clean = { id: w.id, date: w.date, name: w.name.trim(), exercises: w.exercises.map(function (e) {
      return { name: e.name.trim(), sets: e.sets.map(function (s) { return { reps: num(s.reps), w: num(s.w) }; }).filter(function (s) { return s.reps > 0 || s.w > 0; }) };
    }).filter(function (e) { return e.name && e.sets.length; }) };
    if (!clean.exercises.length) { K.toast('Ajoute au moins un exercice avec une série.'); return; }
    if (!clean.name) clean.name = 'Séance du ' + K.fmtDate(clean.date);
    var recs = L.newRecords(d.workouts, clean), i = d.workouts.map(function (x) { return x.id; }).indexOf(clean.id);
    if (i >= 0) d.workouts[i] = clean; else d.workouts.push(clean);
    K.gainXP('w|' + clean.id, L.XP.workout);
    S.wk = null; K.save(); A.meback();
    K.toast(recs.length ? 'Nouveau record : ' + recs[0] + (recs.length > 1 ? ' (+' + (recs.length - 1) + ')' : '') : 'Séance enregistrée.');
  }
});
setInterval(function () {
  if (!S.rest) return;
  var left = S.rest.end - Date.now();
  if (left <= 0) { S.rest = null; K.toast('Repos terminé. C’est reparti.'); K.render(); return; }
  var e = $('#restdisp'); if (e) e.textContent = K.fmtClock(left);
}, 500);
})();
