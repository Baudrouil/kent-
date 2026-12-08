/* Kent v2 - modules B : menu Moi/Plus, succès, Études, objectifs long terme, revue hebdo, journal, Le Talon (notes+listes),
   recherche, réglages, exports lisibles, verrouillage, écran de démarrage. Dépend de app.js (window.Kent). */
(function () {
'use strict';
var K = window.Kent, L = K.L, C = K.C, A = K.A, S = K.S, esc = K.esc, $ = K.$, $$ = K.$$;
function db() { return K.D; }
function today() { return K.today(); }
function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
function fmtNum(v) { return (Math.round(v * 10) / 10).toLocaleString('fr-FR'); }
function ph(t) { return '<div class="grip"></div>' + t; }
function find(arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; }
function menuRow(page, ic, label, sub, extra) {
  return '<button class="row" data-a="' + (extra || 'mepage') + '" data-v="' + page + '"><span class="mic">' + ic + '</span><span class="grow"><span class="t">' + label + '</span><span class="s">' + sub + '</span></span><span class="chev">›</span></button>';
}
function sw(on, act, key, label, sub) {
  return '<div class="row"><div class="grow"><span class="t">' + label + '</span>' + (sub ? '<span class="s">' + sub + '</span>' : '') + '</div><button class="switch ' + (on ? 'on' : '') + '" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" data-a="' + act + '" data-k="' + key + '"><i></i></button></div>';
}

/* ================= MOI : accueil + Plus ================= */
K.pages.home = function () {
  var d = db(), lv = L.level(d.xp);
  return '<div class="view"><div class="mehead"><span class="emb">' + C.svg.emblem(30) + '</span><div><h1>Moi</h1><p class="sub">Ton recul, ton rythme.</p></div></div>' +
    (K.modOn('level') ? '<button class="lvl big" data-a="mepage" data-v="achievements"><span class="lt">Niveau ' + lv.n + ' · ' + esc(lv.title) + '</span><span class="bar thin"><i style="width:' + Math.round(lv.pct * 100) + '%"></i></span><span class="lx">' + lv.xp + ' XP' + (lv.next ? ' · prochain palier à ' + lv.next : '') + '</span></button>' : '') +
    '<div class="card" style="margin-top:16px">' +
    menuRow('stats', '📈', 'Statistiques', 'Tendances 7 et 30 jours') +
    menuRow('journal', '🌙', 'Journal du soir', 'Daily Planet · humeur, énergie, gratitude') +
    menuRow('timer', '⏱', 'Minuteur de concentration', 'Mode Forteresse · pomodoro') +
    (K.modOn('lists') ? menuRow('talon', '📝', 'Notes et listes', 'Le Talon · notes, idées, lectures…') : menuRow('talon', '📝', 'Notes', d.notes.length + ' note(s)')) +
    menuRow('plus', '✨', 'Plus', 'Calendrier, routines, sport, études…') +
    menuRow('settings', '⚙️', 'Réglages', 'Modules, thème, sécurité, sauvegarde') + '</div></div>';
};
K.pages.plus = function () {
  var d = db(), m = K.modOn, rows = '';
  if (m('calendar')) rows += menuRow('cal', '🗓', 'Calendrier', 'Vue mois et semaine', 'opencal');
  if (m('routines')) rows += menuRow('routines', '🌅', 'Routines', d.routines.length + ' routine(s)');
  if (m('trackers')) rows += menuRow('trackers', '💧', 'Suivis', 'Eau, sommeil, poids, pas…');
  if (m('sport')) rows += menuRow('sport', '🏋️', 'Sport', d.workouts.length + ' séance(s)');
  if (m('study')) rows += menuRow('study', '🎓', 'Études', 'Cartes, révisions, notes');
  if (m('lgoals')) rows += menuRow('lgoals', '🏔', 'Objectifs long terme', 'Jalons et avancement');
  if (m('review')) rows += menuRow('review', '📰', 'Revue de la semaine', 'Daily Planet · bilan du dimanche');
  rows += menuRow('search', '🔍', 'Recherche', 'Tâches, notes, projets, journal');
  if (m('level')) rows += menuRow('achievements', '🛡', 'Niveau et succès', L.level(d.xp).title);
  rows += menuRow('exports', '📤', 'Exports lisibles', 'Markdown et CSV');
  return '<div class="view">' + K.meBack('Plus', 'Tout ce qui vit derrière l’écran d’accueil.') + '<div class="card" style="margin-top:14px">' + rows + '</div><p class="sub" style="margin-top:12px;font-size:13px">Tu peux masquer chaque module dans Réglages.</p></div>';
};
Object.assign(A, { opencal: function () { K.toTab('projects', { sub: 'cal' }); } });

/* ================= NIVEAU ET SUCCÈS ================= */
K.pages.achievements = function () {
  var d = db(), lv = L.level(d.xp), got = d.ach;
  return '<div class="view">' + K.meBack('Niveau et succès', 'Ta progression ne redescend jamais.') +
    '<div class="card pad shieldcard"><div class="bigshield">' + C.svg.emblem(64) + '</div><h3>Niveau ' + lv.n + '</h3><p class="sub">' + esc(lv.title) + '</p><div class="bar" style="margin:12px 0 6px"><i style="width:' + Math.round(lv.pct * 100) + '%"></i></div>' +
    '<p class="sub" style="font-size:13px">' + lv.xp + ' XP' + (lv.next ? ' · encore ' + (lv.next - lv.xp) + ' XP avant « ' + esc(lv.nextTitle) + ' »' : ' · niveau maximal atteint') + '</p></div>' +
    '<h2>Succès · ' + Object.keys(got).length + ' / ' + L.ACH.length + '</h2><div class="achgrid">' +
    L.ACH.map(function (a) { var on = !!got[a[0]]; return '<div class="ach ' + (on ? 'on' : '') + '"><span class="ai">' + C.svg.emblem(26) + '</span><b>' + esc(a[1]) + '</b><small>' + (on ? 'Débloqué le ' + esc(K.fmtDate(got[a[0]])) : esc(a[2])) + '</small></div>'; }).join('') + '</div>' +
    K.fold('lv-all', 'Tous les niveaux', L.LEVELS.map(function (l, i) { return '<div class="row ' + (lv.n === i + 1 ? '' : (lv.n > i + 1 ? 'done' : '')) + '"><div class="grow"><span class="t">' + (i + 1) + '. ' + esc(l[1]) + '</span></div><span class="badge">' + l[0] + ' XP</span></div>'; }).join(''), false) +
    '<p class="sub" style="margin-top:14px;font-size:13px">XP : habitude +' + L.XP.habit + ', tâche +' + L.XP.task + ', focus +' + L.XP.focus + ', routine +' + L.XP.routine + ', séance +' + L.XP.workout + ', revue +' + L.XP.review + '. Chaque action ne rapporte qu’une fois.</p></div>';
};

/* ================= ÉTUDES ================= */
S.study = { sub: null, pid: '' }; S.rev = null;
function subjects() {
  var ps = db().projects.filter(function (p) { return !p.archived; });
  return ps.filter(function (p) { return p.catId === 'c-etudes'; }).concat(ps.filter(function (p) { return p.catId !== 'c-etudes'; }));
}
function subjOpts(sel) { return subjects().map(function (p) { return '<option value="' + p.id + '"' + (sel === p.id ? ' selected' : '') + '>' + esc(K.projLabel(p)) + '</option>'; }).join(''); }
function studyBack() { return '<button class="back" data-a="studyback">‹ Études</button>'; }
function focusMin(pid, from) { var n = 0; db().focus.forEach(function (f) { if (f.projectId === pid && (!from || f.date >= from)) n += f.minutes; }); return n; }
K.pages.study = function () {
  var d = db(), t = today(), st = S.study;
  if (st.sub === 'cards') return cardsPage();
  if (st.sub === 'review') return reviewPage();
  var due = L.dueCards(d.cards, t), sj = subjects();
  var up = d.exams.filter(function (e) { return e.date >= t && L.daysUntil(e.date, t) <= 90; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var h = '<div class="view">' + K.meBack('Études', 'Révisions espacées, charge avant examen, notes.');
  h += '<div class="card pad" style="margin-top:14px"><div class="tkh"><b>Révision du jour</b><span class="badge">' + due.length + ' carte(s)</span></div><p class="sub" style="margin:6px 0 0">' + (due.length ? 'Cartes à revoir selon la méthode des 5 boîtes.' : d.cards.length ? 'Rien à revoir aujourd’hui. Bien joué.' : 'Crée tes premières cartes recto/verso.') + '</p>' +
    '<div class="btns">' + (due.length ? '<button class="btn" data-a="revstart" data-pid="">Démarrer la révision</button>' : '') + '<button class="btn alt" data-a="cardnew" data-pid="">+ Carte</button></div></div>';
  h += '<h2>Matières</h2>' + (sj.length ? '<div class="card">' + sj.map(function (p) {
    var n = d.cards.filter(function (c) { return c.projectId === p.id; }).length, dc = L.dueCards(d.cards, t, p.id).length, avg = L.average(d.grades.filter(function (g) { return g.projectId === p.id; }));
    return '<button class="row" data-a="cardlist" data-pid="' + p.id + '"><span class="grow"><span class="t">' + esc(K.projLabel(p)) + '</span><span class="s">' + n + ' carte(s)' + (dc ? ' · ' + dc + ' à revoir' : '') + (avg !== null ? ' · moyenne ' + fmtNum(avg) + '/20' : '') + '</span></span><span class="chev">›</span></button>';
  }).join('') + '</div>' : '<div class="empty">Crée d’abord une matière : Projets > Études > Ajouter une matière.</div>');
  // charge avant examen
  var load = up.length ? up.map(function (e) {
    if (!e.projectId) return '<div class="row"><div class="grow"><span class="t">' + esc(e.title) + '</span><span class="s">Associe cet examen à une matière pour estimer la charge.</span></div></div>';
    var cs = d.cards.filter(function (c) { return c.projectId === e.projectId; }), ot = d.tasks.filter(function (x) { return x.projectId === e.projectId && !x.done && !x.parentId; }).length, n = L.daysUntil(e.date, t), r = L.revisionLoad(cs, ot, n);
    return '<div class="row" style="display:block;padding:12px 0"><div class="tkh"><span class="t">' + esc(e.title) + '</span><span class="badge ' + (n <= 3 ? 'red' : '') + '">' + K.countdown(e.date, t).split(' · ')[0] + '</span></div><p class="sub" style="margin:4px 0 0">≈ ' + K.fmtMin(r.perDay) + ' par jour · ' + cs.length + ' carte(s), ' + ot + ' tâche(s) ouverte(s)</p></div>';
  }).join('') + '<p class="sub" style="font-size:12px;margin:6px 0 10px">Estimation : 0,75 min par révision de carte, 20 min par tâche ouverte, répartis jusqu’à l’examen.</p>' : '<div class="empty">Aucun examen à venir (ajoute-en dans Projets > Examens).</div>';
  h += K.fold('st-load', 'Charge de révision avant examen' + (up.length ? ' · ' + up.length : ''), load, false);
  // temps par matière
  var from7 = L.addDays(t, -6), trows = sj.map(function (p) { return [p, focusMin(p.id), focusMin(p.id, from7)]; }).filter(function (x) { return x[1] > 0; });
  h += K.fold('st-time', 'Temps par matière', (trows.length ? trows.map(function (x) { return '<div class="row"><div class="grow"><span class="t">' + esc(K.projLabel(x[0])) + '</span><span class="s">7 jours : ' + K.fmtMin(x[2]) + '</span></div><span class="badge">' + K.fmtMin(x[1]) + '</span></div>'; }).join('') : '<div class="empty">Aucun temps enregistré. Lance une session de focus liée à une matière.</div>') +
    '<div class="btns"><button class="btn alt" data-a="timeadd">+ Ajouter du temps</button><button class="btn alt" data-a="mepage" data-v="timer">Lancer un focus</button></div>', false);
  // notes
  var gr = d.grades.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }), gavg = L.average(d.grades);
  h += K.fold('st-grades', 'Notes et moyenne' + (gavg !== null ? ' · ' + fmtNum(gavg) + '/20' : ''), (gr.length ? gr.map(function (g) { var p = K.proj(g.projectId); return '<button class="row" data-a="gradeedit" data-id="' + g.id + '"><span class="grow"><span class="t">' + esc(g.name || 'Note') + '</span><span class="s">' + (p ? esc(p.name) + ' · ' : '') + 'coef ' + g.coef + '</span></span><span class="badge">' + fmtNum(g.value) + '/' + g.max + '</span></button>'; }).join('') : '<div class="empty">Optionnel : ajoute tes notes pour voir ta moyenne.</div>') +
    '<div class="btns"><button class="btn alt" data-a="gradenew">+ Note</button></div>', false);
  return h + '</div>';
};
function cardsPage() {
  var d = db(), pid = S.study.pid, p = K.proj(pid), cs = d.cards.filter(function (c) { return c.projectId === pid; }), t = today();
  return '<div class="view">' + studyBack() + '<h1>' + esc(p ? p.name : 'Cartes') + '</h1><p class="sub">' + cs.length + ' carte(s) · boîtes 1 à 5</p><div class="btns" style="margin-top:12px"><button class="btn" data-a="cardnew" data-pid="' + pid + '">+ Carte</button>' + (L.dueCards(d.cards, t, pid).length ? '<button class="btn alt" data-a="revstart" data-pid="' + pid + '">Réviser (' + L.dueCards(d.cards, t, pid).length + ')</button>' : '') + '</div><div style="height:12px"></div>' +
    (cs.length ? '<div class="card">' + cs.map(function (c) { return '<button class="row" data-a="cardedit" data-id="' + c.id + '"><span class="grow"><span class="t">' + esc(c.front) + '</span><span class="s">' + esc(c.back) + '</span></span><span class="badge">Boîte ' + (c.box || 1) + '</span></button>'; }).join('') + '</div>' : '<div class="empty">Aucune carte pour cette matière.</div>') + '</div>';
}
function reviewPage() {
  var R = S.rev, d = db();
  if (!R) { S.study.sub = null; return K.pages.study(); }
  if (R.i >= R.queue.length) {
    return '<div class="view">' + studyBack() + '<h1>Séance terminée</h1><div class="card pad" style="margin-top:16px;text-align:center"><div class="crystal-hero">' + C.svg.crystal(40) + '</div><p class="big">' + R.ok + ' / ' + (R.ok + R.ko) + '</p><p class="sub">cartes sues du premier coup</p>' + (R.ko ? '<p class="sub">Les autres reviennent demain : c’est le principe.</p>' : '<p class="sub">Parfait.</p>') + '<div class="btns"><button class="btn" data-a="studyback">Terminer</button></div></div></div>';
  }
  var c = find(d.cards, R.queue[R.i]); if (!c) { R.i++; return reviewPage(); }
  var p = K.proj(c.projectId);
  return '<div class="view">' + studyBack() + '<div class="tkh"><span class="sub">' + (R.i + 1) + ' / ' + R.queue.length + '</span><span class="badge">Boîte ' + (c.box || 1) + '</span></div><div class="bar"><i style="width:' + Math.round(R.i / R.queue.length * 100) + '%"></i></div>' +
    '<div class="flash"><small>' + (p ? esc(p.name) : '') + '</small><p class="ff">' + esc(c.front) + '</p>' + (R.shown ? '<hr><p class="fb">' + esc(c.back) + '</p>' : '') + '</div>' +
    (R.shown ? '<div class="btns"><button class="btn alt" data-a="revans" data-v="0">À revoir</button><button class="btn" data-a="revans" data-v="1">Je savais</button></div>' : '<div class="btns"><button class="btn" data-a="revshow">Voir la réponse</button></div>') + '</div>';
}
function cardForm(c, pid) {
  K.openSheet(ph('<label for="cp">Matière</label><select id="cp">' + subjOpts(c.projectId || pid) + '</select><label for="cf">Recto (question)</label><textarea id="cf" style="min-height:70px">' + esc(c.front || '') + '</textarea><label for="cb">Verso (réponse)</label><textarea id="cb" style="min-height:90px">' + esc(c.back || '') + '</textarea>' +
    '<div class="btns"><button class="btn" data-a="cardsave" data-id="' + (c.id || '') + '" data-more="0">Enregistrer</button>' + (c.id ? '<button class="btn ghost" data-a="carddel" data-id="' + c.id + '">Supprimer</button>' : '<button class="btn alt" data-a="cardsave" data-id="" data-more="1">Enregistrer et suivante</button>') + '</div>'));
}
function gradeForm(g) {
  K.openSheet(ph('<label for="gp">Matière</label><select id="gp">' + subjOpts(g.projectId) + '</select><label for="gn">Intitulé</label><input id="gn" value="' + esc(g.name || '') + '" placeholder="Ex. Partiel de maths"><label for="gv">Note</label><input id="gv" type="text" inputmode="decimal" value="' + (g.value === undefined ? '' : g.value) + '"><label for="gm">Sur</label><input id="gm" type="text" inputmode="decimal" value="' + (g.max || 20) + '"><label for="gc2">Coefficient</label><input id="gc2" type="text" inputmode="decimal" value="' + (g.coef || 1) + '">' +
    '<div class="btns"><button class="btn" data-a="gradesave" data-id="' + (g.id || '') + '">Enregistrer</button>' + (g.id ? '<button class="btn ghost" data-a="gradedel" data-id="' + g.id + '">Supprimer</button>' : '') + '</div>'));
}
Object.assign(A, {
  studyback: function () { if (S.study.sub === 'review') S.rev = null; S.study.sub = null; K.render(); },
  cardlist: function (b) { S.study = { sub: 'cards', pid: b.dataset.pid }; window.scrollTo(0, 0); K.render(); },
  cardnew: function (b) { if (!subjects().length) { K.toast('Crée d’abord une matière dans Projets.'); return; } cardForm({}, b.dataset.pid || S.study.pid); },
  cardedit: function (b) { cardForm(find(db().cards, b.dataset.id)); },
  cardsave: function (b) {
    var f = $('#cf').value.trim(), v = $('#cb').value.trim(), pid = $('#cp').value; if (!f || !v) { K.toast('Recto et verso sont nécessaires.'); return; }
    if (b.dataset.id) { var c = find(db().cards, b.dataset.id); c.front = f; c.back = v; c.projectId = pid; }
    else db().cards.push({ id: K.uid(), projectId: pid, front: f, back: v, box: 1, due: today(), created: today(), reps: 0 });
    K.save();
    if (b.dataset.more === '1') { $('#cf').value = ''; $('#cb').value = ''; $('#cf').focus(); K.toast('Carte ajoutée.'); K.render(); } else { K.closeSheet(); K.render(); }
  },
  carddel: function (b) { var d = db(); d.cards = d.cards.filter(function (c) { return c.id !== b.dataset.id; }); K.save(); K.closeSheet(); K.render(); },
  revstart: function (b) {
    var q = L.dueCards(db().cards, today(), b.dataset.pid).map(function (c) { return c.id; });
    if (!q.length) { K.toast('Rien à revoir.'); return; }
    S.rev = { queue: q, i: 0, shown: false, ok: 0, ko: 0, retry: {} }; S.study.sub = 'review'; window.scrollTo(0, 0); K.render();
  },
  revshow: function () { S.rev.shown = true; K.render(); },
  revans: function (b) {
    var R = S.rev, d = db(), id = R.queue[R.i], ok = b.dataset.v === '1', c = find(d.cards, id);
    if (c && !R.retry[id]) {
      var n = L.leitner(c, ok, today()); Object.keys(n).forEach(function (k) { c[k] = n[k]; }); d.counters.cards = (d.counters.cards || 0) + 1;
      if (ok) R.ok++; else { R.ko++; R.queue.push(id); R.retry[id] = true; }
    }
    R.i++; R.shown = false;
    if (R.i >= R.queue.length) { K.gainXP('cs|' + K.uid(), L.XP.cards); K.toast('Révision terminée. Bien joué.'); }
    K.save(); K.render();
  },
  timeadd: function () {
    K.openSheet(ph('<label for="tp">Matière</label><select id="tp">' + subjOpts('') + '</select><label for="tm">Minutes</label><input id="tm" type="number" inputmode="numeric" min="1" max="600" placeholder="45"><label for="td">Jour</label><input id="td" type="date" value="' + today() + '" max="' + today() + '"><div class="btns"><button class="btn" data-a="timesave">Enregistrer</button></div>'));
  },
  timesave: function () { var m = Math.round(num($('#tm').value)); if (m < 1 || !$('#tp').value) { K.toast('Choisis une matière et une durée.'); return; } db().focus.push({ id: K.uid(), date: $('#td').value || today(), minutes: m, projectId: $('#tp').value, manual: true }); K.save(); K.closeSheet(); K.render(); K.toast('Temps ajouté.'); },
  gradenew: function () { if (!subjects().length) { K.toast('Crée d’abord une matière dans Projets.'); return; } gradeForm({}); },
  gradeedit: function (b) { gradeForm(find(db().grades, b.dataset.id)); },
  gradesave: function (b) {
    var v = $('#gv').value; if (v === '') { K.toast('Entre la note.'); return; }
    var o = { projectId: $('#gp').value, name: $('#gn').value.trim(), value: num(v), max: num($('#gm').value) || 20, coef: num($('#gc2').value) || 1 };
    if (b.dataset.id) { var g = find(db().grades, b.dataset.id); Object.keys(o).forEach(function (k) { g[k] = o[k]; }); } else { o.id = K.uid(); o.date = today(); db().grades.push(o); }
    K.save(); K.closeSheet(); K.render();
  },
  gradedel: function (b) { var d = db(); d.grades = d.grades.filter(function (g) { return g.id !== b.dataset.id; }); K.save(); K.closeSheet(); K.render(); }
});

/* ================= OBJECTIFS LONG TERME ================= */
S.lgid = '';
K.hooks.goalsExtra.push(function () {
  if (!K.modOn('lgoals')) return '';
  var d = db(), n = d.lgoals.filter(function (g) { return L.lgProgress(g) < 1 && !g.done; }).length;
  return '<h2>Long terme</h2><div class="card"><button class="row" data-a="mepage" data-v="lgoals"><span class="mic">🏔</span><span class="grow"><span class="t">Objectifs long terme</span><span class="s">' + n + ' en cours · jalons datés</span></span><span class="chev">›</span></button></div>';
});
K.pages.lgoals = function () {
  var d = db(), t = today();
  return '<div class="view">' + K.meBack('Objectifs long terme', 'Un grand cap, des jalons.') + '<div class="btns" style="margin-top:6px"><button class="btn" data-a="lgnew">Nouvel objectif</button></div><div style="height:10px"></div>' +
    (d.lgoals.length ? d.lgoals.map(function (g) {
      var p = L.lgProgress(g), c = K.cat(g.catId), next = (g.milestones || []).filter(function (m) { return !m.done; }).sort(function (a, b) { return (a.date || '9') < (b.date || '9') ? -1 : 1; })[0];
      return '<button class="card pad lgc" data-a="lgopen" data-id="' + g.id + '"><div class="tkh"><b>' + esc(g.title) + '</b><span class="badge">' + Math.round(p * 100) + ' %</span></div><div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div><p class="sub" style="margin:8px 0 0;font-size:13px">' + (c ? c.icon + ' ' + esc(c.name) + ' · ' : '') + (g.due ? 'cap : ' + esc(K.fmtDate(g.due, { day: 'numeric', month: 'short', year: 'numeric' })) : 'sans date') + (next ? ' · prochain jalon : ' + esc(next.text) : '') + '</p></button>';
    }).join('') : '<div class="empty">Ex. « Courir un semi-marathon » : ajoute des jalons datés, Kent calcule l’avancement.</div>') + '</div>';
};
K.pages.lgdetail = function () {
  var g = find(db().lgoals, S.lgid); if (!g) { S.mePage = 'lgoals'; return K.pages.lgoals(); }
  var p = L.lgProgress(g), c = K.cat(g.catId), ms = (g.milestones || []).slice().sort(function (a, b) { return (a.date || '9') < (b.date || '9') ? -1 : 1; });
  return '<div class="view">' + K.meBack(esc(g.title), (c ? c.icon + ' ' + esc(c.name) + ' · ' : '') + (g.due ? 'cap : ' + esc(K.fmtDate(g.due, { day: 'numeric', month: 'long', year: 'numeric' })) + ' (' + esc(K.countdown(g.due, today()).split(' · ')[0]) + ')' : 'sans date')) +
    '<div class="card pad" style="margin-top:14px"><div class="tkh"><b class="big">' + Math.round(p * 100) + ' %</b><span class="badge">' + ms.filter(function (m) { return m.done; }).length + ' / ' + ms.length + ' jalons</span></div><div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div></div>' +
    '<h2>Jalons</h2>' + (ms.length ? '<div class="card">' + ms.map(function (m) { return '<div class="row ' + (m.done ? 'done' : '') + '">' + K.check(m.done, 'lgm', m.id, ' data-g="' + g.id + '"') + '<button class="grow" data-a="lgmedit" data-id="' + m.id + '"><span class="t">' + esc(m.text) + '</span>' + (m.date ? '<span class="s">' + (!m.done && m.date < today() ? 'Prévu ' : '') + esc(K.fmtDate(m.date, { day: 'numeric', month: 'long' })) + '</span>' : '') + '</button></div>'; }).join('') + '</div>' : '<div class="empty">Aucun jalon. Ajoute-en pour mesurer l’avancement.</div>') +
    '<div class="btns"><button class="btn" data-a="lgmnew">+ Jalon</button><button class="btn alt" data-a="lgedit">Modifier</button></div></div>';
};
function lgForm(g) {
  K.openSheet(ph('<label for="lt">Objectif</label><input id="lt" value="' + esc(g.title || '') + '" placeholder="Ex. Courir un semi-marathon"><label for="lc">Catégorie</label><select id="lc">' + K.catOptions(g.catId) + '</select><label for="ld">Date cible (optionnelle)</label><input id="ld" type="date" value="' + esc(g.due || '') + '">' +
    '<div class="btns"><button class="btn" data-a="lgsave" data-id="' + (g.id || '') + '">Enregistrer</button>' + (g.id ? '<button class="btn ghost" data-a="lgdel" data-id="' + g.id + '">Supprimer</button>' : '') + '</div>'));
}
function msForm(m) {
  K.openSheet(ph('<label for="mt">Jalon</label><input id="mt" value="' + esc(m.text || '') + '" placeholder="Ex. Courir 10 km sans s’arrêter"><label for="md">Date (optionnelle)</label><input id="md" type="date" value="' + esc(m.date || '') + '"><div class="btns"><button class="btn" data-a="lgmsave" data-id="' + (m.id || '') + '">Enregistrer</button>' + (m.id ? '<button class="btn ghost" data-a="lgmdel" data-id="' + m.id + '">Supprimer</button>' : '') + '</div>'));
  setTimeout(function () { var i = $('#mt'); if (i && !m.id) i.focus(); }, 280);
}
Object.assign(A, {
  lgnew: function () { lgForm({}); },
  lgopen: function (b) { S.lgid = b.dataset.id; S.stack = S.stack.concat([S.mePage]); S.mePage = 'lgdetail'; window.scrollTo(0, 0); K.render(); },
  lgedit: function () { lgForm(find(db().lgoals, S.lgid)); },
  lgsave: function (b) {
    var t = $('#lt').value.trim(); if (!t) { K.toast('Ajoute un titre.'); return; }
    if (b.dataset.id) { var g = find(db().lgoals, b.dataset.id); g.title = t; g.catId = $('#lc').value; g.due = $('#ld').value; } else { var n = { id: K.uid(), title: t, catId: $('#lc').value, due: $('#ld').value, milestones: [], createdAt: today() }; db().lgoals.push(n); S.lgid = n.id; S.stack = S.stack.concat([S.mePage]); S.mePage = 'lgdetail'; }
    K.save(); K.closeSheet(); K.render();
  },
  lgdel: function (b) { K.confirmSheet('Supprimer cet objectif et ses jalons ?', 'lgdel2', b.dataset.id, 'Supprimer'); },
  lgdel2: function (b) { var d = db(); d.lgoals = d.lgoals.filter(function (g) { return g.id !== b.dataset.id; }); K.save(); K.closeSheet(); S.mePage = 'lgoals'; S.stack = []; K.render(); },
  lgmnew: function () { msForm({}); },
  lgmedit: function (b) { var g = find(db().lgoals, S.lgid); msForm(find(g.milestones, b.dataset.id)); },
  lgmsave: function (b) {
    var t = $('#mt').value.trim(); if (!t) { K.toast('Ajoute un intitulé.'); return; } var g = find(db().lgoals, S.lgid);
    if (b.dataset.id) { var m = find(g.milestones, b.dataset.id); m.text = t; m.date = $('#md').value; } else g.milestones.push({ id: K.uid(), text: t, date: $('#md').value, done: false });
    K.save(); K.closeSheet(); K.render();
  },
  lgmdel: function (b) { var g = find(db().lgoals, S.lgid); g.milestones = g.milestones.filter(function (m) { return m.id !== b.dataset.id; }); K.save(); K.closeSheet(); K.render(); },
  lgm: function (b) {
    var g = find(db().lgoals, b.dataset.g), m = find(g.milestones, b.dataset.id); m.done = !m.done;
    if (m.done) { K.gainXP('lm|' + m.id, L.XP.milestone); K.toast(L.lgProgress(g) >= 1 ? 'Objectif atteint. Bravo.' : 'Jalon franchi.'); }
    K.save(); K.render();
  }
});

/* ================= REVUE HEBDOMADAIRE (Daily Planet) ================= */
S.rvWeek = '';
K.hooks.banners.push(function () {
  var t = today();
  if (!K.modOn('review') || L.dow(t) !== 6 || db().reviews[L.weekStart(t)]) return '';
  return '<div class="banner">' + C.svg.star(18, 'crow') + '<span>C’est dimanche : ta revue de la semaine t’attend.</span><button data-a="mepage" data-v="review">Ouvrir</button></div>';
});
K.pages.review = function () {
  var d = db(), t = today(), ws = S.rvWeek || L.weekStart(t), r = d.reviews[ws] || {}, st = L.weekStats(d, ws, t), ans = r.answers || [];
  var hist = Object.keys(d.reviews).sort().reverse().filter(function (k) { return k !== ws; }).slice(0, 12);
  return '<div class="view">' + K.meBack('Revue de la semaine', 'Daily Planet · bilan du ' + esc(K.fmtDate(L.addDays(ws, 6), { day: 'numeric', month: 'long' }))) +
    (ws !== L.weekStart(t) ? '<button class="link" data-a="rvcur">Revenir à cette semaine</button>' : '') +
    '<h2>Bilan automatique</h2><div class="card pad"><div class="stat"><div><small>Habitudes</small><b class="big">' + K.pctTxt(st.habitRate) + '</b></div><div><small>Tâches faites</small><b class="big">' + st.tasksDone + '</b></div></div><div class="stat" style="margin-top:10px"><div><small>Focus</small><b class="big">' + K.fmtMin(st.focusMin) + '</b></div><div><small>Séances · journal</small><b class="big">' + st.workouts + ' · ' + st.journalDays + '</b></div></div></div>' +
    '<h2>Trois questions</h2>' + L.REVIEW_Q.map(function (q, i) { return '<label for="rq' + i + '">' + esc(q.replace(/ :$/, '')) + '</label><textarea id="rq' + i + '" style="min-height:70px" placeholder="Quelques mots…">' + esc(ans[i] || '') + '</textarea>'; }).join('') +
    '<label for="rin">Mon intention pour la semaine suivante</label><input id="rin" value="' + esc(r.intention || '') + '" placeholder="Ex. Dormir avant minuit" maxlength="120">' +
    '<div class="btns"><button class="btn" data-a="rvsave" data-w="' + ws + '">Enregistrer la revue</button></div>' +
    (hist.length ? '<h2>Revues précédentes</h2><div class="card">' + hist.map(function (k) { var x = d.reviews[k]; return '<button class="row" data-a="rvopen" data-w="' + k + '"><span class="grow"><span class="t">Semaine du ' + esc(K.fmtDate(k)) + '</span>' + (x.intention ? '<span class="s">Intention : ' + esc(x.intention) + '</span>' : '') + '</span><span class="chev">›</span></button>'; }).join('') + '</div>' : '') + '</div>';
};
Object.assign(A, {
  rvsave: function (b) {
    var ws = b.dataset.w, answers = [0, 1, 2].map(function (i) { return $('#rq' + i).value.trim(); }), intention = $('#rin').value.trim();
    db().reviews[ws] = { answers: answers, intention: intention, saved: today() };
    K.gainXP('rv|' + ws, L.XP.review); K.save(); K.toast('Revue enregistrée. Bonne semaine.'); K.render();
  },
  rvopen: function (b) { S.rvWeek = b.dataset.w; window.scrollTo(0, 0); K.render(); },
  rvcur: function () { S.rvWeek = ''; K.render(); }
});

/* ================= JOURNAL ENRICHI ================= */
S.jdate = ''; S.jmore = false;
var ENERGY = ['Épuisé', 'Bas', 'Moyen', 'Bon', 'Plein d’énergie'];
function jEntry(date) { return db().journal[date] || (db().journal[date] = {}); }
function jHas(j) { return j && (j.text || j.mood || j.energy || (j.grat || []).some(Boolean)); }
function jRow(date) {
  var j = db().journal[date]; return '<button class="row" data-a="jopen" data-d="' + date + '"><span style="font-size:24px">' + (j.mood ? K.MOODS[j.mood - 1][0] : '·') + '</span><span class="grow"><span class="t">' + esc(K.fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })) + '</span>' + (j.text || (j.grat || []).filter(Boolean).length ? '<span class="s">' + esc(j.text || (j.grat || []).filter(Boolean).join(', ')) + '</span>' : '') + '</span></button>';
}
K.pages.journal = function () {
  var d = db(), t = today(), date = S.jdate || t, e = d.journal[date] || {}, g = e.grat || [];
  var past = Object.keys(d.journal).sort().reverse().filter(function (k) { return k !== date && jHas(d.journal[k]); });
  var flash = [[L.addMonths(date, -1), 'Il y a un mois'], [L.addMonths(date, -12), 'Il y a un an']].filter(function (x) { return jHas(d.journal[x[0]]); });
  var h = '<div class="view">' + K.meBack('Journal du soir', 'Daily Planet · ' + esc(K.cap(K.fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' }))));
  if (date !== t) h += '<button class="link" data-a="jopen" data-d="' + t + '">Revenir à aujourd’hui</button>';
  h += '<h2>Humeur</h2><div class="mood" id="mood">' + K.MOODS.map(function (m, i) { return '<button data-a="mood" data-v="' + (i + 1) + '" class="' + (e.mood === i + 1 ? 'on' : '') + '" aria-label="' + m[1] + '">' + m[0] + '</button>'; }).join('') + '</div>' +
    '<h2>Énergie</h2><div class="mood en" id="energy">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-a="energy" data-v="' + n + '" class="' + (e.energy === n ? 'on' : '') + '" aria-label="' + ENERGY[n - 1] + '">' + C.svg.bolt(14) + '<small>' + n + '</small></button>'; }).join('') + '</div>' +
    '<label for="jtxt">Une chose qui s’est bien passée, ou un mot pour demain</label><textarea id="jtxt" placeholder="Quelques mots suffisent…">' + esc(e.text || '') + '</textarea>' +
    '<label>Gratitude · 3 lignes</label>' + [0, 1, 2].map(function (i) { return '<input class="gr" style="margin-bottom:8px" value="' + esc(g[i] || '') + '" placeholder="' + (i + 1) + '. Merci pour…" maxlength="100" aria-label="Gratitude ' + (i + 1) + '">'; }).join('') +
    '<div class="btns"><button class="btn" data-a="jsave">Enregistrer</button></div>';
  if (flash.length) h += '<h2>Souvenirs</h2><div class="card">' + flash.map(function (x) { var j = d.journal[x[0]]; return '<button class="row" data-a="jopen" data-d="' + x[0] + '"><span style="font-size:22px">' + (j.mood ? K.MOODS[j.mood - 1][0] : '·') + '</span><span class="grow"><span class="t">' + x[1] + '</span><span class="s">' + esc((j.text || (j.grat || []).filter(Boolean).join(', ')).slice(0, 90)) + '</span></span></button>'; }).join('') + '</div>';
  h += '<h2>Rechercher dans le journal</h2><input id="jsq" type="search" placeholder="Un mot, une idée…" autocomplete="off"><div id="jres"></div>';
  if (past.length) h += '<h2>Les jours précédents</h2><div class="card">' + past.slice(0, S.jmore ? 120 : 10).map(jRow).join('') + '</div>' + (past.length > 10 && !S.jmore ? '<button class="link" data-a="jmore">Voir plus</button>' : '');
  return h + '</div>';
};
Object.assign(A, {
  jopen: function (b) { S.jdate = b.dataset.d === today() ? '' : b.dataset.d; window.scrollTo(0, 0); K.render(); },
  jmore: function () { S.jmore = true; K.render(); },
  mood: function (b) { jEntry(S.jdate || today()).mood = +b.dataset.v; K.save(); $$('#mood button').forEach(function (x) { x.classList.toggle('on', x === b); }); },
  energy: function (b) { jEntry(S.jdate || today()).energy = +b.dataset.v; K.save(); $$('#energy button').forEach(function (x) { x.classList.toggle('on', x === b); }); },
  jsave: function () {
    var date = S.jdate || today(), e = jEntry(date); e.text = $('#jtxt').value.trim(); e.grat = $$('.gr').map(function (i) { return i.value.trim(); });
    if (jHas(e)) K.gainXP('j|' + date, L.XP.journal);
    K.save(); K.toast('Bonne nuit, à demain.'); K.render();
  }
});

/* ================= LE TALON : notes + listes ================= */
S.talon = 'notes'; S.listId = '';
var LTPL = [['Lectures', '📖'], ['Films et séries', '🎬'], ['Idées de projet', '💡'], ['Cadeaux', '🎁'], ['Courses', '🛒']];
K.pages.talon = function () {
  var d = db(), listsOn = K.modOn('lists'), tab = listsOn ? S.talon : 'notes';
  var h = '<div class="view">' + K.meBack('Le Talon', 'Notes et idées') + (listsOn ? '<div class="seg" style="margin:12px 0"><button class="' + (tab === 'notes' ? 'on' : '') + '" data-a="talontab" data-v="notes">Notes</button><button class="' + (tab === 'lists' ? 'on' : '') + '" data-a="talontab" data-v="lists">Listes</button></div>' : '');
  if (tab === 'notes') {
    var ns = d.notes.slice().sort(function (a, b) { return b.updated - a.updated; });
    h += '<div class="btns" style="margin-top:6px"><button class="btn" data-a="nnew">Nouvelle note</button></div><div style="height:12px"></div>' +
      (ns.length ? '<div class="card">' + ns.map(function (n) { return '<button class="row" data-a="nedit" data-id="' + n.id + '"><span class="grow"><span class="t">' + esc(n.title || 'Sans titre') + '</span><span class="s">' + esc((n.text || '').slice(0, 70)) + '</span></span><span class="chev">›</span></button>'; }).join('') + '</div>' : '<div class="empty">' + C.wheat() + 'Aucune note.</div>');
  } else {
    h += '<div class="btns" style="margin-top:6px"><button class="btn" data-a="listnew">Nouvelle liste</button></div><div style="height:12px"></div>' +
      (d.lists.length ? '<div class="card">' + d.lists.map(function (l) { var n = l.items.filter(function (i) { return !i.done; }).length; return '<button class="row" data-a="listopen" data-id="' + l.id + '"><span style="font-size:20px">' + esc(l.icon || '📋') + '</span><span class="grow"><span class="t">' + esc(l.name) + '</span><span class="s">' + n + ' à faire · ' + l.items.length + ' au total</span></span><span class="chev">›</span></button>'; }).join('') + '</div>' : '<div class="empty">Aucune liste. Lectures, films, idées de projet, cadeaux : crée la tienne.</div>');
  }
  return h + '</div>';
};
K.pages.notes = K.pages.talon;
K.pages.list = function () {
  var l = find(db().lists, S.listId); if (!l) { S.mePage = 'talon'; return K.pages.talon(); }
  var open = l.items.filter(function (i) { return !i.done; }), done = l.items.filter(function (i) { return i.done; });
  function row(i) { return '<div class="row ' + (i.done ? 'done' : '') + '">' + K.check(i.done, 'litog', i.id) + '<span class="grow t">' + esc(i.text) + '</span><button class="link" data-a="lidel" data-id="' + i.id + '" aria-label="Retirer">✕</button></div>'; }
  return '<div class="view">' + K.meBack(esc((l.icon || '') + ' ' + l.name), open.length + ' à faire') +
    '<div class="inline" style="margin:14px 0"><input id="litem" placeholder="Ajouter un élément" enterkeyhint="done" autocomplete="off"><button class="btn sm" data-a="liadd">Ajouter</button></div>' +
    (open.length ? '<div class="card">' + open.map(row).join('') + '</div>' : '<div class="empty">Liste vide.</div>') +
    (done.length ? K.fold('list-done', 'Terminés · ' + done.length, done.map(row).join('') + '<div class="btns"><button class="btn alt" data-a="liclear">Vider les terminés</button></div>', false) : '') +
    '<div class="btns"><button class="btn ghost" data-a="listedit">Renommer / supprimer la liste</button></div></div>';
};
Object.assign(A, {
  talontab: function (b) { S.talon = b.dataset.v; K.render(); },
  listnew: function () {
    K.openSheet(ph('<label>Modèles</label><div class="chips">' + LTPL.map(function (x, i) { return '<button type="button" class="chip" data-a="listtpl" data-i="' + i + '">' + x[1] + ' ' + esc(x[0]) + '</button>'; }).join('') + '</div><label for="ln">Ou un nom personnalisé</label><input id="ln" placeholder="Ex. Restos à tester"><div class="btns"><button class="btn" data-a="listsave" data-id="">Créer</button></div>'));
  },
  listtpl: function (b) { var x = LTPL[+b.dataset.i]; $('#ln').value = x[0]; $('#ln').dataset.icon = x[1]; },
  listsave: function (b) {
    var n = $('#ln').value.trim(); if (!n) { K.toast('Donne un nom à ta liste.'); return; }
    if (b.dataset.id) { find(db().lists, b.dataset.id).name = n; } else { var nl = { id: K.uid(), name: n, icon: $('#ln').dataset.icon || '📋', items: [] }; db().lists.push(nl); S.listId = nl.id; S.stack = S.stack.concat([S.mePage]); S.mePage = 'list'; }
    K.save(); K.closeSheet(); K.render();
  },
  listopen: function (b) { S.listId = b.dataset.id; S.stack = S.stack.concat([S.mePage]); S.mePage = 'list'; window.scrollTo(0, 0); K.render(); },
  listedit: function () { var l = find(db().lists, S.listId); K.openSheet(ph('<label for="ln">Nom</label><input id="ln" value="' + esc(l.name) + '"><div class="btns"><button class="btn" data-a="listsave" data-id="' + l.id + '">Enregistrer</button><button class="btn ghost" data-a="listdel" data-id="' + l.id + '">Supprimer la liste</button></div>')); },
  listdel: function (b) { K.confirmSheet('Supprimer cette liste et ses éléments ?', 'listdel2', b.dataset.id, 'Supprimer'); },
  listdel2: function (b) { var d = db(); d.lists = d.lists.filter(function (l) { return l.id !== b.dataset.id; }); K.save(); K.closeSheet(); S.mePage = 'talon'; S.stack = []; S.talon = 'lists'; K.render(); },
  liadd: function () { var i = $('#litem'), v = i.value.trim(); if (!v) return; find(db().lists, S.listId).items.push({ id: K.uid(), text: v, done: false }); K.save(); K.render(); var n = $('#litem'); if (n) n.focus(); },
  litog: function (b) { var it = find(find(db().lists, S.listId).items, b.dataset.id); it.done = !it.done; K.save(); K.render(); },
  lidel: function (b) { var l = find(db().lists, S.listId); l.items = l.items.filter(function (i) { return i.id !== b.dataset.id; }); K.save(); K.render(); },
  liclear: function () { var l = find(db().lists, S.listId); l.items = l.items.filter(function (i) { return !i.done; }); K.save(); K.render(); }
});

/* ================= RECHERCHE GLOBALE ================= */
var TYPES = { task: 'Tâche', project: 'Projet', note: 'Note', journal: 'Journal', list: 'Liste', card: 'Carte', lgoal: 'Long terme' };
function searchRows(res) {
  if (!res.length) return '<div class="empty">Aucun résultat.</div>';
  return '<div class="card">' + res.map(function (r) { return '<button class="row" data-a="sgo" data-t="' + r.type + '" data-id="' + esc(r.id) + '"><span class="grow"><span class="t">' + esc(r.type === 'journal' ? K.fmtDate(r.id, { day: 'numeric', month: 'long', year: 'numeric' }) : r.title) + '</span><span class="s">' + TYPES[r.type] + (r.sub ? ' · ' + esc(r.sub) : '') + '</span></span><span class="chev">›</span></button>'; }).join('') + '</div>';
}
K.pages.search = function () {
  return '<div class="view">' + K.meBack('Recherche', 'Tâches, notes, projets, journal, listes.') + '<input id="sq" type="search" style="margin-top:14px" placeholder="Que cherches-tu ?" autocomplete="off" enterkeyhint="search"><div id="sres" style="margin-top:14px"><div class="empty">Tape au moins 2 lettres.</div></div></div>';
};
Object.assign(A, {
  sgo: function (b) {
    var t = b.dataset.t, id = b.dataset.id, d = db();
    if (t === 'task') K.taskSheet(id);
    else if (t === 'note') K.noteSheet(id);
    else if (t === 'project') K.toTab('projects', { sub: 'proj', id: id });
    else if (t === 'journal') { S.jdate = id === today() ? '' : id; K.toMe('journal'); }
    else if (t === 'list') { S.listId = id; S.stack = ['talon']; S.tab = 'me'; S.mePage = 'list'; K.render(); }
    else if (t === 'card') { var c = find(d.cards, id); S.study = { sub: 'cards', pid: c ? c.projectId : '' }; K.toMe('study'); }
    else if (t === 'lgoal') { S.lgid = id; S.stack = ['lgoals']; S.tab = 'me'; S.mePage = 'lgdetail'; K.render(); }
  }
});
document.addEventListener('input', function (e) {
  var id = e.target.id;
  if (id === 'sq') { var r = $('#sres'); if (r) r.innerHTML = e.target.value.trim().length < 2 ? '<div class="empty">Tape au moins 2 lettres.</div>' : searchRows(L.search(db(), e.target.value)); }
  if (id === 'jsq') {
    var q = L.norm(e.target.value).trim(), out = $('#jres'); if (!out) return;
    if (q.length < 2) { out.innerHTML = ''; return; }
    var ks = Object.keys(db().journal).sort().reverse().filter(function (k) { var j = db().journal[k]; return L.norm((j.text || '') + ' ' + (j.grat || []).join(' ')).indexOf(q) >= 0; });
    out.innerHTML = ks.length ? '<div class="card" style="margin-top:10px">' + ks.slice(0, 30).map(jRow).join('') + '</div>' : '<div class="empty">Aucune entrée trouvée.</div>';
  }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'litem') { e.preventDefault(); A.liadd(); } });

/* ================= EXPORTS LISIBLES ================= */
K.pages.exports = function () {
  return '<div class="view">' + K.meBack('Exports lisibles', 'Pour lire, imprimer ou ouvrir dans un tableur.') +
    '<div class="card pad" style="margin-top:14px"><p class="sub">Le fichier Markdown regroupe habitudes, tâches, journal, revues, notes, listes et séances. Les CSV s’ouvrent dans Numbers ou Excel (séparateur point-virgule).</p><div class="btns"><button class="btn" data-a="exmd">Tout exporter (Markdown)</button></div><div class="btns"><button class="btn alt" data-a="excsv" data-v="tasks">CSV tâches</button><button class="btn alt" data-a="excsv" data-v="track">CSV suivis</button><button class="btn alt" data-a="excsv" data-v="work">CSV séances</button></div>' +
    '<p class="sub" style="margin-top:12px;font-size:13px">Pour une vraie sauvegarde restaurable, utilise l’export JSON dans Réglages.</p></div></div>';
};
Object.assign(A, {
  exmd: function () { K.download('kent-export-' + today() + '.md', L.toMarkdown(db(), today()), 'text/markdown', function () { K.toast('Export Markdown prêt.'); }); },
  excsv: function (b) {
    var v = b.dataset.v, txt = v === 'tasks' ? L.csvTasks(db()) : v === 'track' ? L.csvTrackers(db()) : L.csvWorkouts(db());
    K.download('kent-' + v + '-' + today() + '.csv', '﻿' + txt, 'text/csv', function () { K.toast('Export CSV prêt.'); });
  }
});

/* ================= RÉGLAGES ================= */
var MODS = [['focus', 'Focus du jour', 'Jusqu’à 3 priorités en haut d’Aujourd’hui, mode Forteresse (zen)'], ['calendar', 'Calendrier', 'Vues mois et semaine'], ['routines', 'Routines', 'Matin, soir, personnalisées'], ['trackers', 'Suivis', 'Eau, sommeil, poids, pas…'],
  ['sport', 'Sport', 'Séances, records, repos'], ['study', 'Études', 'Cartes, charge avant examen, notes'], ['lgoals', 'Objectifs long terme', 'Jalons datés'], ['review', 'Revue hebdomadaire', 'Daily Planet, bilan du dimanche'],
  ['lists', 'Listes (Le Talon)', 'Lectures, films, idées…'], ['level', 'Niveau et succès', 'XP, titres, badges'], ['quotes', 'Phrases du jour', 'Messages d’encouragement']];
K.pages.settings = function () {
  var d = db(), s = d.settings, th = s.theme, po = s.pomo, hasV1 = false;
  try { hasV1 = !!localStorage.getItem('kent.data.sauvegarde-v1'); } catch (e) {}
  function nin(id, label, v, mn, mx) { return '<label for="' + id + '">' + label + '</label><input id="' + id + '" type="number" inputmode="numeric" min="' + mn + '" max="' + mx + '" value="' + v + '">'; }
  return '<div class="view">' + K.meBack('Réglages') +
    '<label for="sname">Prénom</label><input id="sname" value="' + esc(s.name) + '" autocomplete="given-name" placeholder="Ton prénom">' +
    '<label>Thème</label><div class="seg">' + [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(function (x) { return '<button data-a="theme" data-v="' + x[0] + '" class="' + (th === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<label for="srem">Rappel quotidien (bannière dans l’app)</label><input id="srem" type="time" value="' + esc(s.reminder) + '"><p class="sub" style="margin-top:6px;font-size:13px">Laisse vide pour désactiver. Le rappel s’affiche à l’ouverture de l’app, pas en notification.</p>' +
    K.fold('set-mod', 'Modules · activer ou masquer', '<div>' + MODS.map(function (m) { return sw(s.modules[m[0]] !== false, 'modtoggle', m[0], m[1], m[2]); }).join('') + '</div>', false) +
    K.fold('set-pomo', 'Pomodoro', '<div>' + nin('pw', 'Session de focus (minutes)', po.work, 1, 120) + nin('ps', 'Pause courte (minutes)', po.short, 1, 60) + nin('pl', 'Pause longue (minutes)', po.long, 1, 90) + nin('pe', 'Pause longue toutes les … sessions', po.every, 2, 10) + '</div><div>' + sw(po.auto, 'settog', 'pomoauto', 'Enchaîner une pause automatiquement', '') + '</div>', false) +
    K.fold('set-sec', 'Écran et sécurité', '<div>' + sw(s.splash !== false, 'settog', 'splash', 'Écran de démarrage', 'Emblème et une phrase, 1 seconde') + sw(!!s.zen, 'settog', 'zen', 'Mode Forteresse (zen)', 'Aujourd’hui n’affiche que le focus du jour') +
      '<div class="row"><div class="grow"><span class="t">Code à 4 chiffres</span><span class="s">' + (s.pin ? 'Activé. Verrouille l’app au démarrage et après une absence.' : 'Désactivé. Protection locale simple, pas un chiffrement.') + '</span></div></div>' +
      '<div class="btns" style="margin-top:4px">' + (s.pin ? '<button class="btn alt" data-a="pinchange">Changer</button><button class="btn alt" data-a="pinoff">Retirer</button>' : '<button class="btn alt" data-a="pinset">Définir un code</button>') + '</div></div>', false) +
    '<div class="btns"><button class="btn" data-a="ssave">Enregistrer</button></div>' +
    '<h2>Sauvegarde</h2><div class="card pad"><p class="sub">Tes données restent sur cet iPhone. ' + (s.lastBackup ? 'Dernière sauvegarde : ' + esc(K.fmtDate(s.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' })) + '.' : 'Aucune sauvegarde pour l’instant.') + '</p>' +
    '<div class="btns"><button class="btn alt" data-a="export">Exporter (JSON)</button><button class="btn alt" data-a="import">Importer</button></div>' +
    '<div class="btns"><button class="btn alt" data-a="mepage" data-v="exports">Exports lisibles (Markdown, CSV)</button></div>' +
    '<input type="file" id="ifile" accept="application/json,.json" hidden>' + sw(s.weeklyBackup !== false, 'settog', 'weeklyBackup', 'Rappel de sauvegarde chaque semaine', '') +
    (hasV1 ? '<p class="sub" style="font-size:13px;margin-top:8px">Une copie de sécurité de tes données de la version 1 est conservée sur cet appareil.</p>' : '') + '</div>' +
    '<p class="sub" style="margin-top:10px;font-size:13px" id="pstate"></p>' +
    '<h2>Zone sensible</h2><button class="btn alt block" data-a="reset">Réinitialiser Kent…</button></div>';
};
K.afterRender = function () {
  if (S.tab === 'me' && S.mePage === 'settings' && navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(function (p) { var e = $('#pstate'); if (e) e.textContent = p ? 'Stockage protégé par l’iPhone : oui.' : 'Stockage protégé : non confirmé. Exporte régulièrement.'; }).catch(function () {});
  if (S.tab === 'me' && S.mePage === 'search') { var q = $('#sq'); if (q && !q.value) setTimeout(function () { q.focus(); }, 60); }
};
Object.assign(A, {
  ssave: function () {
    var d = db(), s = d.settings; s.name = $('#sname').value.trim(); s.reminder = $('#srem').value; s.remDismissed = '';
    function iv(id, def, mn, mx) { var v = Math.round(num($('#' + id).value)); return v >= mn && v <= mx ? v : def; }
    var po = s.pomo; po.work = iv('pw', po.work, 1, 120); po.short = iv('ps', po.short, 1, 60); po.long = iv('pl', po.long, 1, 90); po.every = iv('pe', po.every, 2, 10);
    K.save(); K.toast('Réglages enregistrés.'); K.render();
  },
  modtoggle: function (b) { var m = db().settings.modules; m[b.dataset.k] = m[b.dataset.k] === false; if (b.dataset.k === 'focus' && m.focus === false) db().settings.zen = false; K.save(); K.render(); },
  settog: function (b) {
    var s = db().settings, k = b.dataset.k;
    if (k === 'pomoauto') s.pomo.auto = !s.pomo.auto; else if (k === 'zen') s.zen = !s.zen && K.modOn('focus'); else s[k] = s[k] === false ? true : !s[k];
    K.save(); K.render();
  },
  pinset: function () { pinForm('Définir un code', false); },
  pinchange: function () { pinForm('Changer le code', true); },
  pinoff: function () { pinForm('Retirer le code', true, true); },
  pinsave: function (b) {
    var s = db().settings, off = b.dataset.off === '1';
    if (s.pin) { if (L.hashPin($('#pcur').value, s.pinSalt) !== s.pin) { K.toast('Code actuel incorrect.'); return; } }
    if (off) { s.pin = ''; s.pinSalt = ''; K.save(); K.closeSheet(); K.render(); K.toast('Code retiré.'); return; }
    var a = $('#pn1').value, c = $('#pn2').value;
    if (!/^\d{4}$/.test(a)) { K.toast('Le code doit faire 4 chiffres.'); return; } if (a !== c) { K.toast('Les deux codes sont différents.'); return; }
    s.pinSalt = K.uid(); s.pin = L.hashPin(a, s.pinSalt); K.save(); K.closeSheet(); K.render(); K.toast('Code enregistré.');
  }
});
function pinForm(title, needCur, off) {
  var inp = function (id, label) { return '<label for="' + id + '">' + label + '</label><input id="' + id + '" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off">'; };
  K.openSheet(ph('<h3>' + title + '</h3>' + (needCur ? inp('pcur', 'Code actuel') : '') + (off ? '' : inp('pn1', 'Nouveau code (4 chiffres)') + inp('pn2', 'Confirmer le code')) + '<p class="sub" style="margin-top:10px;font-size:13px">Si tu oublies ce code, il faudra réinitialiser Kent puis importer ta sauvegarde JSON.</p><div class="btns"><button class="btn" data-a="pinsave" data-off="' + (off ? 1 : 0) + '">Valider</button></div>'));
}

/* ================= VERROUILLAGE + DÉMARRAGE ================= */
var lockEl = null, entry = '', hiddenAt = 0;
function lockHtml(msg) {
  var dots = ''; for (var i = 0; i < 4; i++) dots += '<i class="' + (i < entry.length ? 'on' : '') + '"></i>';
  var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  return '<div class="lockbox"><div class="lockemb">' + C.svg.emblem(52) + '</div><p class="sub" style="text-align:center">' + esc(msg || 'Entre ton code') + '</p><div class="pdots" aria-label="' + entry.length + ' chiffres saisis">' + dots + '</div><div class="keypad">' +
    keys.map(function (k) { return k === '' ? '<span></span>' : '<button data-a="lockkey" data-v="' + k + '" aria-label="' + (k === '⌫' ? 'Effacer' : k) + '">' + k + '</button>'; }).join('') + '</div><button class="link" data-a="lockforgot" style="margin:14px auto 0;display:flex">Code oublié ?</button></div>';
}
function showLock(msg) {
  if (!lockEl) { lockEl = document.createElement('div'); lockEl.id = 'lock'; document.body.appendChild(lockEl); }
  lockEl.innerHTML = lockHtml(msg); lockEl.style.display = '';
}
K.lockStart = function () { if (db().settings.pin) { K.locked = true; entry = ''; showLock(); } };
Object.assign(A, {
  lockkey: function (b) {
    var v = b.dataset.v; if (v === '⌫') entry = entry.slice(0, -1); else if (entry.length < 4) entry += v;
    if (entry.length === 4) {
      var s = db().settings;
      if (L.hashPin(entry, s.pinSalt) === s.pin) { K.locked = false; entry = ''; lockEl.style.display = 'none'; lockEl.innerHTML = ''; K.render(); return; }
      entry = ''; showLock('Code incorrect, réessaie.'); return;
    }
    showLock();
  },
  lockforgot: function () {
    lockEl.innerHTML = '<div class="lockbox"><p class="sub" style="text-align:center">Pour retrouver l’accès, Kent doit être réinitialisé. Tes données actuelles seront effacées de l’appareil ; tu pourras réimporter ta sauvegarde JSON.</p><div class="btns"><button class="btn red" data-a="lockreset">Réinitialiser Kent</button><button class="btn alt" data-a="lockback">Retour</button></div></div>';
  },
  lockback: function () { showLock(); },
  lockreset: function () { A.reset2(); K.locked = false; entry = ''; lockEl.style.display = 'none'; lockEl.innerHTML = ''; K.render(); }
});
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (db().settings.pin && !K.locked && hiddenAt && Date.now() - hiddenAt > 60000) { K.locked = true; entry = ''; K.closeSheet(); showLock(); K.render(); }
});
K.splash = function () {
  if (db().settings.splash === false) return;
  var el = document.createElement('div'); el.id = 'splash';
  el.innerHTML = '<div class="sp"><span class="spemb">' + C.svg.emblem(72) + '</span><p>' + esc(C.SPLASH) + '</p></div>';
  document.body.appendChild(el);
  setTimeout(function () { el.classList.add('out'); }, 900); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1400);
};
})();
