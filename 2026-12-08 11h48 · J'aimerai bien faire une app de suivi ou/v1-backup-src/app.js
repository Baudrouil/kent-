/* Kent - application de suivi personnel. Aucune dépendance. */
(function () {
'use strict';
var L = window.KentLogic;
var KEY = 'kent.data', SCHEMA = 1;
var COLORS = ['#35508F', '#C8102E', '#2F6FDB', '#3E8E7E', '#C98B1B', '#7A5CFA', '#8A94A8'];
var ICONS = ['📚', '🏃', '🛠', '🎯', '💼', '🎨', '🧠', '🏠', '💪', '🌱', '🎵', '✈️'];
var MOODS = [['😞', 'Difficile'], ['😕', 'Bof'], ['😐', 'Neutre'], ['🙂', 'Bien'], ['😄', 'Très bien']];
var DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
var DAYS_LONG = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
var PRIO = ['Aucune', 'Basse', 'Moyenne', 'Haute'];
var PHRASES_DONE = ['Bien joué.', 'Un pas de plus.', 'C’est noté.', 'Belle régularité.', 'Continue comme ça.', 'Tranquillement, sûrement.'];
var PHRASES_DAY = ['Un petit pas suffit aujourd’hui.', 'La régularité bat l’intensité.', 'Une chose à la fois.', 'Tu avances, à ton rythme.', 'Commence petit, tu verras.'];

/* ---------- utilitaires ---------- */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function today() { return L.fmt(new Date()); }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function fmtDate(s, opt) { return L.parse(s).toLocaleDateString('fr-FR', opt || { day: 'numeric', month: 'short' }); }
function pick(a, seed) { return a[Math.abs(seed) % a.length]; }
function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

/* ---------- données ---------- */
function defaults() {
  return {
    v: SCHEMA, createdAt: today(),
    settings: { name: '', theme: 'auto', reminder: '', remDismissed: '', lastBackup: '', backupSnooze: '' },
    categories: [
      { id: 'c-etudes', name: 'Études', color: COLORS[2], icon: '📚' },
      { id: 'c-sport', name: 'Sport', color: COLORS[1], icon: '🏃' },
      { id: 'c-projets', name: 'Projets', color: COLORS[3], icon: '🛠' }
    ],
    goals: [], logs: {}, projects: [], tasks: [], exams: [], journal: {}, notes: [], focus: [], timer: null
  };
}
// Migrations successives : ajouter un bloc "if (d.v < n)" à chaque évolution du schéma.
function migrate(d) {
  var base = defaults();
  if (!d || typeof d !== 'object') throw new Error('format invalide');
  if (typeof d.v !== 'number') d.v = 1;
  if (d.v > SCHEMA) throw new Error('données issues d’une version plus récente de Kent');
  Object.keys(base).forEach(function (k) { if (d[k] === undefined || d[k] === null && k !== 'timer') d[k] = base[k]; });
  Object.keys(base.settings).forEach(function (k) { if (d.settings[k] === undefined) d.settings[k] = base.settings[k]; });
  ['categories', 'goals', 'projects', 'tasks', 'exams', 'notes', 'focus'].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
  if (typeof d.logs !== 'object') d.logs = {}; if (typeof d.journal !== 'object') d.journal = {};
  d.v = SCHEMA;
  return d;
}
var D, memoryOnly = false;
function load() {
  var raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { memoryOnly = true; }
  if (!raw) return defaults();
  try { return migrate(JSON.parse(raw)); }
  catch (e) {
    try { localStorage.setItem(KEY + '.corrompu', raw); } catch (_) {}
    setTimeout(function () { toast('Données illisibles : une copie a été gardée, Kent repart à zéro.'); }, 500);
    return defaults();
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(D)); return true; }
  catch (e) { toast('Enregistrement impossible (stockage plein ou bloqué). Fais un export JSON.'); return false; }
}
function persistRequest() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
}

/* ---------- état d'interface ---------- */
var S = { tab: 'today', nav: null, mePage: null, showDone: false };
var el = { app: $('#app'), tabbar: $('#tabbar'), sheet: $('#sheet-root'), toast: $('#toast') };
var justDone = null, toastTimer;

function toast(msg) {
  el.toast.textContent = msg; el.toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, 2200);
}
function effTheme() {
  var t = D.settings.theme;
  if (t === 'auto') return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  return t;
}
function applyTheme() {
  var e = effTheme(); document.documentElement.setAttribute('data-eff', e);
  var m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', e === 'dark' ? '#070F20' : '#F7F8FA');
}

/* ---------- accès ---------- */
function cat(id) { return D.categories.filter(function (c) { return c.id === id; })[0]; }
function proj(id) { return D.projects.filter(function (p) { return p.id === id; })[0]; }
function task(id) { return D.tasks.filter(function (t) { return t.id === id; })[0]; }
function goal(id) { return D.goals.filter(function (g) { return g.id === id; })[0]; }
function activeGoals() { return D.goals.filter(function (g) { return !g.archived; }); }
function projLabel(p) { var c = cat(p.catId); return (c ? c.icon + ' ' : '') + p.name; }

/* ---------- icônes de la barre ---------- */
var TABS = [
  ['today', 'Aujourd’hui', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>'],
  ['goals', 'Objectifs', '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>'],
  ['projects', 'Projets', '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>'],
  ['me', 'Moi', '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>']
];
function renderTabbar() {
  el.tabbar.innerHTML = TABS.map(function (t) {
    return '<button data-a="tab" data-v="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '" aria-label="' + t[1] + '"><svg viewBox="0 0 24 24">' + t[2] + '</svg>' + t[1] + '</button>';
  }).join('');
}

/* ---------- briques ---------- */
function check(on, act, id, extra) {
  return '<button class="check ' + (on ? 'on' : '') + (justDone === id ? ' pop' : '') + '" data-a="' + act + '" data-id="' + id + '"' + (extra || '') + ' aria-label="' + (on ? 'Décocher' : 'Cocher') + '" aria-pressed="' + on + '"><i></i></button>';
}
function gauge(pct, label) {
  var r = 30, c = 2 * Math.PI * r;
  return '<div class="gauge"><svg width="76" height="76" viewBox="0 0 76 76"><circle class="ring-bg" cx="38" cy="38" r="' + r + '" fill="none" stroke-width="7"/><circle class="ring" cx="38" cy="38" r="' + r + '" fill="none" stroke-width="7" stroke-linecap="round" transform="rotate(-90 38 38)" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(1) + '"/></svg><div><b>' + label + '</b></div></div>';
}
function taskRow(t, opts) {
  opts = opts || {};
  var p = t.projectId ? proj(t.projectId) : null, sub = [];
  if (p && !opts.hideProj) sub.push(esc(p.name));
  if (t.due) { var late = !t.done && t.due < today(); sub.push((late ? 'Prévu ' : '') + esc(fmtDate(t.due))); }
  if (t.prio > 1) sub.push(PRIO[t.prio].toLowerCase());
  var kids = D.tasks.filter(function (k) { return k.parentId === t.id; });
  if (kids.length) sub.push(kids.filter(function (k) { return k.done; }).length + '/' + kids.length);
  return '<div class="row ' + (t.done ? 'done' : '') + (opts.sub ? ' sub-task' : '') + '">' + check(t.done, 'tcheck', t.id) +
    '<button class="grow" data-a="tedit" data-id="' + t.id + '"><span class="t">' + esc(t.title) + '</span>' + (sub.length ? '<span class="s">' + sub.join(' · ') + '</span>' : '') + '</button></div>';
}
function goalToday(g, t) {
  if (g.type === 'daily') {
    var on = L.count(D.logs, g.id, t) > 0;
    return '<div class="row ' + (on ? 'done' : '') + '">' + check(on, 'gtoggle', g.id) + '<button class="grow" data-a="gdetail" data-id="' + g.id + '"><span class="t">' + esc(g.title) + '</span>' + streakLine(g, t, true) + '</button></div>';
  }
  var n = L.weekCount(D.logs, g, L.weekStart(t)), on2 = L.count(D.logs, g.id, t) > 0;
  return '<div class="row ' + (on2 ? 'done' : '') + '">' + check(on2, 'gtoggle', g.id) + '<button class="grow" data-a="gdetail" data-id="' + g.id + '"><span class="t">' + esc(g.title) + '</span><span class="s">' + n + ' / ' + g.target + ' cette semaine</span></button></div>';
}
function streakLine(g, t, short) {
  var s = L.streak(D.logs, g, t), msg = '';
  if (s > 0) msg = 'Série : ' + s + (g.type === 'weekly' ? ' sem.' : ' j');
  else msg = 'Prêt à (re)démarrer';
  if (!short && L.missedYesterday(D.logs, g, t)) msg = 'Ne jamais rater deux fois : un petit pas aujourd’hui.';
  else if (short && L.missedYesterday(D.logs, g, t)) msg = 'Ne jamais rater deux fois';
  return '<span class="s">' + msg + '</span>';
}
function backBtn(act, label) { return '<button class="back" data-a="' + act + '">‹ ' + (label || 'Retour') + '</button>'; }
function heat(goals, weeks, onlyCell) {
  var t = today(), start = L.addDays(L.weekStart(t), -7 * (weeks - 1)), out = '';
  for (var i = 0; i < weeks * 7; i++) {
    var d = L.addDays(start, i);
    if (d > t) { out += '<i class="void"></i>'; continue; }
    var v = L.dayIntensity(D.logs, goals, d), cls = v < 0 ? '' : v === 0 ? '' : v < .4 ? 'l1' : v < .7 ? 'l2' : v < 1 ? 'l3' : 'l4';
    out += '<i class="' + cls + (d === t ? ' today' : '') + '" title="' + d + '"></i>';
  }
  return '<div class="grid" style="grid-template-columns:repeat(' + weeks + ',1fr)" role="img" aria-label="Grille de régularité">' + out + '</div>';
}

/* ---------- vue : Aujourd'hui ---------- */
function viewToday() {
  var t = today(), now = new Date(), h = now.getHours();
  var hello = (h < 18 ? 'Bonjour' : 'Bonsoir') + (D.settings.name ? ', ' + esc(D.settings.name) : '');
  var habits = activeGoals().filter(function (g) { return g.type === 'weekly' || L.isScheduled(g, t); });
  var tasks = D.tasks.filter(function (x) { return !x.later && (x.due && x.due <= t && !x.done || x.done && x.doneAt === t && x.due && x.due <= t || x.today && (!x.done || x.doneAt === t)); });
  var rest = D.tasks.filter(function (x) { return x.remember && !x.done && tasks.indexOf(x) < 0; });
  var soon = D.exams.filter(function (e) { var n = L.daysUntil(e.date, t); return n >= 0 && n <= 7; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var dn = 0, tot = 0;
  habits.forEach(function (g) {
    var on = L.count(D.logs, g.id, t) > 0;
    if (g.type === 'daily') { tot++; if (on) dn++; } else if (on) { tot++; dn++; }
  });
  tasks.forEach(function (x) { tot++; if (x.done) dn++; });
  var pct = tot ? dn / tot : 0;
  var label = tot ? (dn === tot ? 'Journée complète' : dn + ' sur ' + tot) : 'Journée libre';
  var phrase = tot && dn === tot ? 'Belle journée. Tu peux souffler.' : pick(PHRASES_DAY, hash(t));
  var banners = '';
  var rem = D.settings.reminder;
  if (rem && D.settings.remDismissed !== t && (('0' + h).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2)) >= rem)
    banners += '<div class="banner"><span>C’est l’heure de ton point du jour.</span><button data-a="remok">OK</button></div>';
  if (h >= 19 && !D.journal[t]) banners += '<div class="banner"><span>Un mot sur ta journée ?</span><button data-a="mepage" data-v="journal">Journal</button></div>';
  if (needBackup()) banners += '<div class="banner"><span>Pense à sauvegarder tes données.</span><button data-a="mepage" data-v="settings">Exporter</button><button data-a="snooze">Plus tard</button></div>';
  var html = '<div class="view"><div class="hello"><h1>' + hello + '</h1><p class="sub">' + cap(now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + '</p></div>' + banners +
    '<div class="card pad">' + gauge(pct, label) + '<p class="quote">' + phrase + '</p></div>';
  html += '<h2>Habitudes</h2>' + (habits.length ? '<div class="card">' + habits.map(function (g) { return goalToday(g, t); }).join('') + '</div>' :
    '<div class="empty">Aucune habitude aujourd’hui.<br><button class="link" data-a="gnew">Créer un objectif</button></div>');
  html += '<h2>Tâches du jour</h2>' + (tasks.length ? '<div class="card">' + tasks.map(function (x) { return taskRow(x); }).join('') + '</div>' :
    '<div class="empty">Rien de prévu. Profite, ou ajoute quelque chose avec le bouton +.</div>');
  if (rest.length || soon.length) {
    html += '<h2>À ne pas oublier</h2><div class="card">' + rest.map(function (x) { return taskRow(x); }).join('') +
      soon.map(function (e) { return '<div class="row"><div class="grow"><span class="t">' + esc(e.title) + '</span><span class="s">' + esc(countdown(e.date, t)) + '</span></div></div>'; }).join('') + '</div>';
  }
  return html + '</div><button class="fab" data-a="quick" aria-label="Ajout rapide">+</button>';
}
function countdown(date, t) {
  var n = L.daysUntil(date, t);
  if (n === 0) return 'Aujourd’hui'; if (n === 1) return 'Demain'; if (n < 0) return 'Passé depuis ' + (-n) + ' j';
  return 'J-' + n + ' · ' + fmtDate(date);
}
function needBackup() {
  var s = D.settings, t = today();
  if (D.goals.length + D.tasks.length + D.notes.length < 3) return false;
  if (s.backupSnooze && L.diffDays(t, s.backupSnooze) > 0) return false;
  var ref = s.lastBackup || D.createdAt;
  return L.diffDays(ref, t) >= (s.lastBackup ? 14 : 7);
}

/* ---------- vue : Objectifs ---------- */
function viewGoals() {
  var t = today(), gs = activeGoals(), ws = L.weekStart(t);
  var daily = gs.filter(function (g) { return g.type === 'daily'; }), weekly = gs.filter(function (g) { return g.type === 'weekly'; });
  var html = '<div class="view"><div class="head"><div><h1>Objectifs</h1><p class="sub">La régularité plutôt que la perfection.</p></div><button class="btn sm" data-a="gnew">Nouveau</button></div>';
  if (!gs.length) return html + '<div class="empty" style="margin-top:40px">Pas encore d’objectif.<br>Commence par un seul, simple.<br><br><button class="btn" data-a="gnew">Créer mon premier objectif</button></div></div>';
  html += '<h2>Régularité · 17 semaines</h2><div class="card pad">' + heat(gs, 17) + '</div>';
  html += '<h2>Cette semaine</h2>';
  if (weekly.length) html += '<div class="card">' + weekly.map(function (g) {
    var n = L.weekCount(D.logs, g, ws), dots = '';
    for (var i = 0; i < Math.max(g.target, n); i++) dots += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<div class="row"><button class="grow" data-a="gdetail" data-id="' + g.id + '"><span class="t">' + esc(g.title) + '</span>' + streakLine(g, t) + '<div class="wdots">' + dots + '</div></button>' +
      '<div class="stepper"><button data-a="gstep" data-id="' + g.id + '" data-d="-1" aria-label="Moins">−</button><span>' + n + '/' + g.target + '</span><button data-a="gstep" data-id="' + g.id + '" data-d="1" aria-label="Plus">+</button></div></div>';
  }).join('') + '</div>'; else html += '<div class="empty">Aucun objectif hebdomadaire.</div>';
  html += '<h2>Quotidiens</h2>';
  if (daily.length) html += '<div class="card">' + daily.map(function (g) {
    var sched = L.isScheduled(g, t), on = L.count(D.logs, g.id, t) > 0;
    var days = (g.days && g.days.length && g.days.length < 7) ? g.days.map(function (d) { return DAYS_LONG[d]; }).join(' ') : 'tous les jours';
    return '<div class="row ' + (on ? 'done' : '') + '">' + (sched ? check(on, 'gtoggle', g.id) : '') + '<button class="grow" data-a="gdetail" data-id="' + g.id + '"><span class="t">' + esc(g.title) + '</span><span class="s">' + days + '</span>' + streakLine(g, t) + '</button><span class="chev">›</span></div>';
  }).join('') + '</div>'; else html += '<div class="empty">Aucun objectif quotidien.</div>';
  var hist = D.goals.filter(function (g) { return g.archived; });
  if (hist.length) html += '<h2>Archivés</h2><div class="card">' + hist.map(function (g) { return '<div class="row"><div class="grow"><span class="t">' + esc(g.title) + '</span></div><button class="link" data-a="gunarch" data-id="' + g.id + '">Restaurer</button></div>'; }).join('') + '</div>';
  return html + '</div>';
}
function goalDetail(id) {
  var g = goal(id); if (!g) return;
  var t = today(), hist = L.weekHistory(D.logs, g, t, 8);
  var h = '<div class="grip"></div><h1>' + esc(g.title) + '</h1><p class="sub">' + (g.type === 'weekly' ? 'Objectif hebdomadaire : ' + g.target + ' fois' : 'Objectif quotidien') + '</p>';
  var s = L.streak(D.logs, g, t);
  h += '<div class="stat" style="margin:14px 0"><div><small>Série en cours</small><b class="big">' + s + '</b></div><div><small>Cette semaine</small><b class="big">' + L.weekCount(D.logs, g, L.weekStart(t)) + '</b></div></div>';
  h += '<p class="quote">Un jour de grâce est offert : une seule absence n’interrompt pas la série. L’important, c’est de ne jamais rater deux fois.</p>';
  h += '<h2>Régularité</h2><div class="card pad">' + heat([g], 17) + '</div>';
  h += '<h2>Historique par semaine</h2><div class="card">' + hist.map(function (w) {
    var p = Math.min(1, w.count / w.target) * 100;
    return '<div class="row"><div class="grow"><span class="t">Semaine du ' + esc(fmtDate(w.week)) + '</span><div class="bar"><i style="width:' + p + '%"></i></div></div><span class="badge">' + w.count + '/' + w.target + '</span></div>';
  }).join('') + '</div>';
  h += '<div class="btns">' + (g.type === 'daily' ? '<button class="btn alt" data-a="logday" data-id="' + g.id + '" data-d="' + L.addDays(t, -1) + '">' + (L.count(D.logs, g.id, L.addDays(t, -1)) ? 'Hier : fait (annuler)' : 'Marquer hier comme fait') + '</button>' : '') +
    '<button class="btn alt" data-a="gedit" data-id="' + g.id + '">Modifier</button><button class="btn ghost" data-a="garch" data-id="' + g.id + '">Archiver</button></div>';
  openSheet(h);
}

/* ---------- vue : Projets ---------- */
function openCount(p) { return D.tasks.filter(function (t) { return t.projectId === p.id && !t.done && !t.parentId; }).length; }
function viewProjects() {
  var N = S.nav, t = today();
  if (N && N.sub === 'proj') return viewProject(N.id);
  if (N && N.sub === 'inbox') return listPage('Boîte de réception', 'Ce qui attend d’être trié.', D.tasks.filter(function (x) { return !x.projectId && !x.later && !x.done && !x.parentId; }), 'Boîte vide : tout est rangé.');
  if (N && N.sub === 'later') return listPage('Plus tard', 'Rien d’urgent, rien d’oublié.', D.tasks.filter(function (x) { return x.later && !x.done && !x.parentId; }), 'Rien ici pour l’instant.');
  if (N && N.sub === 'archive') return viewArchive();
  if (N && N.sub === 'exams') return viewExams();
  var inbox = D.tasks.filter(function (x) { return !x.projectId && !x.later && !x.done && !x.parentId; }).length;
  var later = D.tasks.filter(function (x) { return x.later && !x.done && !x.parentId; }).length;
  var exams = D.exams.filter(function (e) { return e.date >= t; }).length;
  var html = '<div class="view"><div class="head"><div><h1>Projets</h1><p class="sub">Tout ce que tu construis.</p></div><button class="btn sm" data-a="pnew">Nouveau</button></div>';
  html += '<h2>Raccourcis</h2><div class="card">' +
    nav('inbox', '📥', 'Boîte de réception', inbox) + nav('later', '🕓', 'Plus tard', later) + nav('exams', '🎓', 'Examens et échéances', exams) + nav('archive', '🗄', 'Archives', '') + '</div>';
  D.categories.forEach(function (c) {
    var ps = D.projects.filter(function (p) { return p.catId === c.id && !p.archived; });
    html += '<h2 style="display:flex;justify-content:space-between;align-items:center"><span>' + c.icon + ' ' + esc(c.name) + '</span><button class="link" data-a="cedit" data-id="' + c.id + '">Modifier</button></h2>';
    html += '<div class="card">' + (ps.length ? ps.map(function (p) {
      var n = openCount(p);
      return '<button class="row" data-a="popen" data-id="' + p.id + '"><span class="dot" style="background:' + c.color + '"></span><span class="grow"><span class="t">' + esc(p.name) + '</span>' + (p.due ? '<span class="s">' + esc(countdown(p.due, t)) + '</span>' : '') + '</span><span class="badge">' + n + '</span><span class="chev">›</span></button>';
    }).join('') : '<div class="empty">Vide pour l’instant.</div>') +
      '<button class="row link" data-a="pnew" data-c="' + c.id + '">+ ' + (c.name === 'Études' ? 'Ajouter une matière' : 'Ajouter un projet') + '</button></div>';
  });
  html += '<div class="btns"><button class="btn alt" data-a="cnew">+ Nouvelle catégorie</button></div></div>';
  return html;
  function nav(sub, ic, label, n) { return '<button class="row" data-a="pnav" data-v="' + sub + '"><span>' + ic + '</span><span class="grow t">' + label + '</span>' + (n !== '' ? '<span class="badge">' + n + '</span>' : '') + '<span class="chev">›</span></button>'; }
}
function listPage(title, sub, tasks, empty) {
  return '<div class="view">' + backBtn('pback', 'Projets') + '<h1>' + title + '</h1><p class="sub">' + sub + '</p><div style="height:16px"></div>' +
    (tasks.length ? '<div class="card">' + tasks.map(function (x) { return taskRow(x); }).join('') + '</div>' : '<div class="empty">' + empty + '</div>') +
    '</div><button class="fab" data-a="quick" data-later="' + (S.nav.sub === 'later' ? 1 : 0) + '" aria-label="Ajouter">+</button>';
}
function viewProject(id) {
  var p = proj(id); if (!p) { S.nav = null; return viewProjects(); }
  var c = cat(p.catId), t = today();
  var roots = D.tasks.filter(function (x) { return x.projectId === id && !x.parentId; });
  var open = roots.filter(function (x) { return !x.done; }), done = roots.filter(function (x) { return x.done; });
  function withKids(x) { return taskRow(x, { hideProj: true }) + D.tasks.filter(function (k) { return k.parentId === x.id; }).map(function (k) { return taskRow(k, { hideProj: true, sub: true }); }).join(''); }
  var html = '<div class="view">' + backBtn('pback', 'Projets') + '<div class="head"><div><h1>' + esc(p.name) + '</h1><p class="sub">' + (c ? c.icon + ' ' + esc(c.name) : '') + (p.due ? ' · ' + esc(countdown(p.due, t)) : '') + '</p></div><button class="btn sm alt" data-a="pedit" data-id="' + id + '">Modifier</button></div>';
  html += '<h2>À faire</h2>' + (open.length ? '<div class="card">' + open.map(withKids).join('') + '</div>' : '<div class="empty">Aucune tâche en cours.</div>');
  if (done.length) html += '<details><summary>Terminées (' + done.length + ')</summary><div class="card">' + done.map(withKids).join('') + '</div></details>';
  return html + '</div><button class="fab" data-a="quick" data-proj="' + id + '" aria-label="Ajouter une tâche">+</button>';
}
function viewArchive() {
  var ps = D.projects.filter(function (p) { return p.archived; });
  return '<div class="view">' + backBtn('pback', 'Projets') + '<h1>Archives</h1><p class="sub">Rien n’est perdu.</p><div style="height:16px"></div>' +
    (ps.length ? '<div class="card">' + ps.map(function (p) { return '<div class="row"><div class="grow"><span class="t">' + esc(p.name) + '</span></div><button class="link" data-a="punarch" data-id="' + p.id + '">Restaurer</button></div>'; }).join('') + '</div>' : '<div class="empty">Aucun projet archivé.</div>') + '</div>';
}
function viewExams() {
  var t = today(), up = D.exams.filter(function (e) { return e.date >= t; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var past = D.exams.filter(function (e) { return e.date < t; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  function row(e) { var p = e.projectId ? proj(e.projectId) : null; return '<button class="row" data-a="eedit" data-id="' + e.id + '"><span class="grow"><span class="t">' + esc(e.title) + '</span><span class="s">' + (p ? esc(p.name) + ' · ' : '') + esc(fmtDate(e.date, { weekday: 'short', day: 'numeric', month: 'long' })) + '</span></span><span class="badge ' + (L.daysUntil(e.date, t) <= 3 && e.date >= t ? 'red' : '') + '">' + esc(countdown(e.date, t).split(' · ')[0]) + '</span></button>'; }
  return '<div class="view">' + backBtn('pback', 'Projets') + '<div class="head"><div><h1>Examens</h1><p class="sub">Échéances et compte à rebours.</p></div><button class="btn sm" data-a="enew">Ajouter</button></div><div style="height:12px"></div>' +
    (up.length ? '<div class="card">' + up.map(row).join('') + '</div>' : '<div class="empty">Aucune échéance à venir.</div>') +
    (past.length ? '<details><summary>Passés (' + past.length + ')</summary><div class="card">' + past.map(row).join('') + '</div></details>' : '') + '</div>';
}

/* ---------- vue : Moi ---------- */
function viewMe() {
  var P = S.mePage;
  if (P === 'stats') return viewStats();
  if (P === 'journal') return viewJournal();
  if (P === 'timer') return viewTimer();
  if (P === 'notes') return viewNotes();
  if (P === 'settings') return viewSettings();
  function m(page, ic, label, sub) { return '<button class="row" data-a="mepage" data-v="' + page + '"><span style="font-size:22px;width:30px;text-align:center">' + ic + '</span><span class="grow"><span class="t">' + label + '</span><span class="s">' + sub + '</span></span><span class="chev">›</span></button>'; }
  return '<div class="view"><h1>Moi</h1><p class="sub">Ton recul, ton rythme.</p><div style="height:16px"></div><div class="card">' +
    m('stats', '📈', 'Statistiques', 'Tendances 7 et 30 jours') + m('journal', '🌙', 'Journal du soir', 'Humeur et un mot') +
    m('timer', '⏱', 'Minuteur de concentration', 'Lié à une matière ou un projet') + m('notes', '📝', 'Notes', D.notes.length + ' note(s)') +
    m('settings', '⚙️', 'Réglages', 'Prénom, thème, rappel, sauvegarde') + '</div></div>';
}
function meBack(title, sub) { return backBtn('meback', 'Moi') + '<h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : ''); }
function pctTxt(r) { return r === null ? '–' : Math.round(r * 100) + ' %'; }
function viewStats() {
  var t = today(), gs = activeGoals().concat(D.goals.filter(function (g) { return g.archived; }));
  var groups = D.categories.map(function (c) { return { name: c.icon + ' ' + c.name, color: c.color, goals: gs.filter(function (g) { return g.catId === c.id; }) }; });
  var none = gs.filter(function (g) { return !g.catId || !cat(g.catId); }); if (none.length) groups.push({ name: 'Sans catégorie', color: '#8A94A8', goals: none });
  groups = groups.filter(function (g) { return g.goals.length; });
  var html = '<div class="view">' + meBack('Statistiques', 'Des repères simples, sans jugement.');
  if (!gs.length) return html + '<div class="empty" style="margin-top:30px">Les statistiques apparaîtront dès que tu auras un objectif.</div></div>';
  var all = L.rate(D.logs, gs, L.addDays(t, -6), t);
  html += '<div class="card pad" style="margin-top:16px"><div class="stat"><div><small>7 derniers jours</small><b class="big">' + pctTxt(all) + '</b></div><div><small>30 derniers jours</small><b class="big">' + pctTxt(L.rate(D.logs, gs, L.addDays(t, -29), t)) + '</b></div></div></div>';
  // Graphique 14 jours
  var bars = '', W = 300, H = 90, bw = W / 14;
  for (var i = 0; i < 14; i++) {
    var d = L.addDays(t, -13 + i), v = L.dayIntensity(D.logs, gs, d), hh = v < 0 ? 0 : Math.max(v * 70, v > 0 ? 4 : 2);
    bars += '<rect x="' + (i * bw + 4).toFixed(1) + '" y="' + (H - 16 - hh).toFixed(1) + '" width="' + (bw - 8).toFixed(1) + '" height="' + Math.max(hh, 2).toFixed(1) + '" rx="3" fill="' + (v > 0 ? 'var(--ok)' : 'var(--soft)') + '"/><text x="' + (i * bw + bw / 2).toFixed(1) + '" y="' + (H - 3) + '" font-size="9" text-anchor="middle" fill="var(--muted)">' + DAYS[L.dow(d)] + '</text>';
  }
  html += '<h2>14 derniers jours</h2><div class="card pad"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Régularité sur 14 jours">' + bars + '</svg></div>';
  html += '<h2>Par catégorie</h2><div class="card">' + groups.map(function (g) {
    var r7 = L.rate(D.logs, g.goals, L.addDays(t, -6), t), r30 = L.rate(D.logs, g.goals, L.addDays(t, -29), t), tr = L.trend(D.logs, g.goals, t);
    var txt = tr === 'hausse' ? '↗ En progression' : tr === 'baisse' ? '↘ Un peu en retrait, rien de grave' : '→ Stable';
    return '<div class="row" style="display:block;padding:12px 0"><div style="display:flex;justify-content:space-between"><span class="t">' + esc(g.name) + '</span><span class="badge">' + txt + '</span></div>' +
      '<div class="s" style="font-size:13px;color:var(--muted);margin-top:6px">7 j : ' + pctTxt(r7) + '</div><div class="bar"><i style="width:' + Math.round((r7 || 0) * 100) + '%;background:' + g.color + '"></i></div>' +
      '<div class="s" style="font-size:13px;color:var(--muted);margin-top:6px">30 j : ' + pctTxt(r30) + '</div><div class="bar"><i style="width:' + Math.round((r30 || 0) * 100) + '%;background:' + g.color + '"></i></div></div>';
  }).join('') + '</div>';
  // Concentration
  var fm = [], max = 1;
  for (var j = 0; j < 7; j++) { var dd = L.addDays(t, -6 + j), m = D.focus.filter(function (f) { return f.date === dd; }).reduce(function (a, f) { return a + f.minutes; }, 0); fm.push([dd, m]); if (m > max) max = m; }
  var fb = ''; fm.forEach(function (x, k) { var hgt = x[1] / max * 60; fb += '<rect x="' + (k * 43 + 6) + '" y="' + (76 - hgt) + '" width="31" height="' + Math.max(hgt, 2) + '" rx="4" fill="' + (x[1] ? 'var(--ok)' : 'var(--soft)') + '"/><text x="' + (k * 43 + 21.5) + '" y="92" font-size="9" text-anchor="middle" fill="var(--muted)">' + DAYS[L.dow(x[0])] + '</text>'; });
  html += '<h2>Concentration · minutes</h2><div class="card pad"><svg viewBox="0 0 300 98" width="100%" role="img" aria-label="Minutes de concentration">' + fb + '</svg><p class="sub">Total sur 7 jours : ' + fm.reduce(function (a, x) { return a + x[1]; }, 0) + ' min</p></div>';
  return html + '</div>';
}
function viewJournal() {
  var t = today(), e = D.journal[t] || {}, past = Object.keys(D.journal).sort().reverse().filter(function (d) { return d !== t; }).slice(0, 14);
  return '<div class="view">' + meBack('Journal du soir', cap(fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' }))) +
    '<h2>Comment était ta journée ?</h2><div class="mood" id="mood">' + MOODS.map(function (m, i) { return '<button data-a="mood" data-v="' + (i + 1) + '" class="' + (e.mood === i + 1 ? 'on' : '') + '" aria-label="' + m[1] + '">' + m[0] + '</button>'; }).join('') + '</div>' +
    '<label for="jtxt">Une chose qui s’est bien passée, ou un mot pour demain</label><textarea id="jtxt" placeholder="Quelques mots suffisent…">' + esc(e.text || '') + '</textarea>' +
    '<div class="btns"><button class="btn" data-a="jsave">Enregistrer</button></div>' +
    (past.length ? '<h2>Les jours précédents</h2><div class="card">' + past.map(function (d) { var j = D.journal[d]; return '<div class="row"><span style="font-size:24px">' + (j.mood ? MOODS[j.mood - 1][0] : '·') + '</span><div class="grow"><span class="t">' + esc(fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })) + '</span>' + (j.text ? '<span class="s">' + esc(j.text) + '</span>' : '') + '</div></div>'; }).join('') + '</div>' : '') + '</div>';
}
function viewNotes() {
  var ns = D.notes.slice().sort(function (a, b) { return b.updated - a.updated; });
  return '<div class="view">' + meBack('Notes') + '<div class="btns" style="margin-top:6px"><button class="btn" data-a="nnew">Nouvelle note</button></div><div style="height:12px"></div>' +
    (ns.length ? '<div class="card">' + ns.map(function (n) { return '<button class="row" data-a="nedit" data-id="' + n.id + '"><span class="grow"><span class="t">' + esc(n.title || 'Sans titre') + '</span><span class="s">' + esc((n.text || '').slice(0, 70)) + '</span></span><span class="chev">›</span></button>'; }).join('') + '</div>' : '<div class="empty">Aucune note.</div>') + '</div>';
}
/* minuteur */
function timerRemain() { var T = D.timer; if (!T) return 0; return T.state === 'run' ? Math.max(0, T.end - Date.now()) : T.remain; }
function fmtClock(ms) { var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return ('0' + m).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); }
function viewTimer() {
  var T = D.timer, active = T && T.state !== 'idle', opts = '<option value="">Sans lien</option>' + D.projects.filter(function (p) { return !p.archived; }).map(function (p) { return '<option value="' + p.id + '"' + (T && T.projectId === p.id ? ' selected' : '') + '>' + esc(projLabel(p)) + '</option>'; }).join('');
  var html = '<div class="view">' + meBack('Concentration', 'Une session, une seule chose.');
  if (active) {
    var p = T.projectId ? proj(T.projectId) : null;
    html += '<div class="timer" id="tdisp">' + fmtClock(timerRemain()) + '</div><p class="sub" style="text-align:center">' + (p ? esc(p.name) : 'Session libre') + '</p><div class="btns">' +
      (T.state === 'run' ? '<button class="btn alt" data-a="tpause">Pause</button>' : '<button class="btn" data-a="tresume">Reprendre</button>') + '<button class="btn alt" data-a="tstop">Terminer</button><button class="btn ghost" data-a="tcancel">Annuler</button></div>';
  } else {
    html += '<div class="timer" id="tdisp">25:00</div><label for="tproj">Lié à</label><select id="tproj">' + opts + '</select><label>Durée</label><div class="chips" id="tdur">' +
      [15, 25, 45, 60].map(function (m) { return '<button class="chip ' + (m === 25 ? 'on' : '') + '" data-a="tdur" data-v="' + m + '">' + m + ' min</button>'; }).join('') + '</div>' +
      '<div class="btns"><button class="btn" data-a="tstart">Démarrer</button></div>';
  }
  var recent = D.focus.slice(-5).reverse();
  if (recent.length) html += '<h2>Dernières sessions</h2><div class="card">' + recent.map(function (f) { var p = f.projectId ? proj(f.projectId) : null; return '<div class="row"><div class="grow"><span class="t">' + f.minutes + ' min' + (p ? ' · ' + esc(p.name) : '') + '</span><span class="s">' + esc(fmtDate(f.date)) + '</span></div></div>'; }).join('') + '</div>';
  return html + '</div>';
}
function viewSettings() {
  var s = D.settings, th = s.theme;
  return '<div class="view">' + meBack('Réglages') +
    '<label for="sname">Prénom</label><input id="sname" value="' + esc(s.name) + '" autocomplete="given-name" placeholder="Ton prénom">' +
    '<label>Thème</label><div class="seg">' + [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(function (x) { return '<button data-a="theme" data-v="' + x[0] + '" class="' + (th === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<label for="srem">Rappel quotidien (bannière dans l’app)</label><input id="srem" type="time" value="' + esc(s.reminder) + '"><p class="sub" style="margin-top:6px;font-size:13px">Laisse vide pour désactiver. Le rappel s’affiche à l’ouverture de l’app, pas en notification.</p>' +
    '<div class="btns"><button class="btn" data-a="ssave">Enregistrer</button></div>' +
    '<h2>Sauvegarde</h2><div class="card pad"><p class="sub">Tes données restent sur cet iPhone. ' + (s.lastBackup ? 'Dernière sauvegarde : ' + esc(fmtDate(s.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' })) + '.' : 'Aucune sauvegarde pour l’instant.') + '</p>' +
    '<div class="btns"><button class="btn alt" data-a="export">Exporter (JSON)</button><button class="btn alt" data-a="import">Importer</button></div>' +
    '<input type="file" id="ifile" accept="application/json,.json" hidden></div>' +
    '<p class="sub" style="margin-top:10px;font-size:13px" id="pstate"></p>' +
    '<h2>Zone sensible</h2><button class="btn alt block" data-a="reset">Réinitialiser Kent…</button></div>';
}

/* ---------- rendu ---------- */
function render() {
  var y = window.scrollY;
  var html = S.tab === 'today' ? viewToday() : S.tab === 'goals' ? viewGoals() : S.tab === 'projects' ? viewProjects() : viewMe();
  el.app.innerHTML = html; renderTabbar(); justDone = null;
  window.scrollTo(0, y);
  if (S.tab === 'me' && S.mePage === 'settings' && navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(function (p) { var e = $('#pstate'); if (e) e.textContent = p ? 'Stockage protégé par l’iPhone : oui.' : 'Stockage protégé : non confirmé. Exporte régulièrement.'; }).catch(function () {});
}
function go(tab) { S.tab = tab; S.nav = null; S.mePage = null; window.scrollTo(0, 0); render(); }

/* ---------- feuilles ---------- */
function openSheet(html) {
  closeSheet();
  el.sheet.innerHTML = '<div class="scrim" data-a="close"></div><div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
}
function closeSheet() { el.sheet.innerHTML = ''; }
function sheet() { return $('.sheet', el.sheet); }
function gval(g) { var b = $('[data-g="' + g + '"].on', sheet()); return b ? b.getAttribute('data-v') : ''; }
function chips(g, items, sel) { return '<div class="chips">' + items.map(function (i) { return '<button type="button" class="chip ' + (String(i[0]) === String(sel) ? 'on' : '') + '" data-a="pick" data-g="' + g + '" data-v="' + esc(i[0]) + '">' + esc(i[1]) + '</button>'; }).join('') + '</div>'; }
function syncWhen() { var sh = sheet(); if (!sh) return; $$('[data-when]', sh).forEach(function (n) { var p = n.getAttribute('data-when').split('='); n.style.display = gval(p[0]) === p[1] ? '' : 'none'; }); }
function projOptions(sel) { return '<option value="">Boîte de réception</option>' + D.projects.filter(function (p) { return !p.archived; }).map(function (p) { return '<option value="' + p.id + '"' + (sel === p.id ? ' selected' : '') + '>' + esc(projLabel(p)) + '</option>'; }).join(''); }
function catOptions(sel) { return '<option value="">Sans catégorie</option>' + D.categories.map(function (c) { return '<option value="' + c.id + '"' + (sel === c.id ? ' selected' : '') + '>' + esc(c.icon + ' ' + c.name) + '</option>'; }).join(''); }
function needTitle(v) { if (!v.trim()) { toast('Ajoute un titre.'); return false; } return true; }

function quickAdd(opts) {
  opts = opts || {};
  var t = today();
  var due = opts.proj || opts.later ? 'none' : (S.tab === 'today' ? 'today' : 'none');
  openSheet('<div class="grip"></div><div class="seg"><button class="on" data-a="pick" data-g="kind" data-v="task">Tâche</button><button data-a="pick" data-g="kind" data-v="goal">Objectif</button></div>' +
    '<input id="qt" style="margin-top:14px" placeholder="Que veux-tu ajouter ?" autocomplete="off" enterkeyhint="done">' +
    '<div class="btns"><button class="btn" data-a="qsave">Ajouter</button></div>' +
    '<details><summary>Plus d’options</summary>' +
    '<div data-when="kind=task"><label>Échéance</label>' + chips('due', [['today', 'Aujourd’hui'], ['tomorrow', 'Demain'], ['date', 'Date…'], ['none', 'Aucune']], due) +
    '<input type="date" id="qdate" style="margin-top:8px;display:none" value="' + t + '">' +
    '<label>Priorité</label>' + chips('prio', [[0, 'Aucune'], [1, 'Basse'], [2, 'Moyenne'], [3, 'Haute']], 0) +
    '<label for="qproj">Projet</label><select id="qproj">' + projOptions(opts.proj || '') + '</select>' +
    '<label class="chip" style="margin-top:14px;color:var(--text)"><input type="checkbox" id="qrem" style="width:22px;min-height:22px"> À ne pas oublier</label> ' +
    '<label class="chip" style="color:var(--text)"><input type="checkbox" id="qlater" style="width:22px;min-height:22px"' + (opts.later ? ' checked' : '') + '> Plus tard</label></div>' +
    '<div data-when="kind=goal"><label>Fréquence</label>' + chips('gtype', [['daily', 'Tous les jours'], ['weekly', 'X fois par semaine']], 'daily') +
    '<div data-when="gtype=weekly"><label>Cible par semaine</label>' + stepper(3) + '</div>' +
    '<div data-when="gtype=daily"><label>Jours</label>' + dayChips([0, 1, 2, 3, 4, 5, 6]) + '</div>' +
    '<label for="qcat">Catégorie</label><select id="qcat">' + catOptions('') + '</select></div></details>');
  sheet().__opts = opts;
  syncWhen(); var i = $('#qt'); if (i) setTimeout(function () { i.focus(); }, 280);
}
function stepper(n) { return '<div class="stepper"><button type="button" data-a="step" data-d="-1" aria-label="Moins">−</button><span id="tgt" data-v="' + n + '">' + n + '</span><button type="button" data-a="step" data-d="1" aria-label="Plus">+</button></div>'; }
function dayChips(sel) { return '<div class="chips">' + DAYS_LONG.map(function (d, i) { return '<button type="button" class="chip ' + (sel.indexOf(i) >= 0 ? 'on' : '') + '" data-a="tog" data-v="' + i + '" data-g="days">' + d + '</button>'; }).join('') + '</div>'; }
function readDue() {
  var v = gval('due'), t = today();
  if (v === 'today') return t; if (v === 'tomorrow') return L.addDays(t, 1); if (v === 'date') return $('#qdate').value || ''; return '';
}
function saveQuick() {
  var sh = sheet(), title = $('#qt').value.trim(); if (!needTitle(title)) return;
  if (gval('kind') === 'goal') {
    var type = gval('gtype') || 'daily', days = $$('[data-g="days"].on', sh).map(function (b) { return +b.getAttribute('data-v'); });
    D.goals.push({ id: uid(), title: title, type: type, days: type === 'daily' && days.length < 7 ? days : [], target: +$('#tgt').getAttribute('data-v'), catId: $('#qcat').value, createdAt: today() });
    if (type === 'daily' && !days.length) { D.goals[D.goals.length - 1].days = []; }
    if (type === 'daily' && days.length === 0) { toast('Choisis au moins un jour.'); D.goals.pop(); return; }
    save(); closeSheet(); toast('Objectif créé.'); if (S.tab !== 'today') S.tab = 'goals'; render(); return;
  }
  var o = sh.__opts || {}, later = $('#qlater').checked, projectId = $('#qproj').value;
  D.tasks.push({ id: uid(), title: title, projectId: projectId, parentId: o.parent || '', due: readDue(), prio: +(gval('prio') || 0), done: false, doneAt: '', later: later, remember: $('#qrem').checked, createdAt: today() });
  save(); closeSheet(); toast('Ajouté.'); render();
}
function taskSheet(id) {
  var x = task(id); if (!x) return;
  openSheet('<div class="grip"></div><label for="et">Titre</label><input id="et" value="' + esc(x.title) + '">' +
    '<label>Échéance</label><input type="date" id="edue" value="' + esc(x.due) + '">' +
    '<label>Priorité</label>' + chips('prio', [[0, 'Aucune'], [1, 'Basse'], [2, 'Moyenne'], [3, 'Haute']], x.prio || 0) +
    '<label for="eproj">Projet</label><select id="eproj">' + projOptions(x.projectId) + '</select>' +
    '<div style="margin-top:14px"><label class="chip" style="color:var(--text)"><input type="checkbox" id="erem" style="width:22px;min-height:22px"' + (x.remember ? ' checked' : '') + '> À ne pas oublier</label> <label class="chip" style="color:var(--text)"><input type="checkbox" id="elater" style="width:22px;min-height:22px"' + (x.later ? ' checked' : '') + '> Plus tard</label></div>' +
    '<div class="btns"><button class="btn" data-a="tsave" data-id="' + id + '">Enregistrer</button>' + (!x.parentId ? '<button class="btn alt" data-a="subnew" data-id="' + id + '">+ Sous-tâche</button>' : '') + '<button class="btn ghost" data-a="tdel" data-id="' + id + '">Supprimer</button></div>');
}
function goalSheet(id) {
  var g = goal(id); if (!g) return;
  openSheet('<div class="grip"></div><label for="gt">Titre</label><input id="gt" value="' + esc(g.title) + '"><label>Fréquence</label>' + chips('gtype', [['daily', 'Tous les jours'], ['weekly', 'X fois par semaine']], g.type) +
    '<div data-when="gtype=weekly"><label>Cible par semaine</label>' + stepper(g.target || 3) + '</div><div data-when="gtype=daily"><label>Jours</label>' + dayChips(g.days && g.days.length ? g.days : [0, 1, 2, 3, 4, 5, 6]) + '</div>' +
    '<label for="gc">Catégorie</label><select id="gc">' + catOptions(g.catId) + '</select><div class="btns"><button class="btn" data-a="gsave" data-id="' + id + '">Enregistrer</button><button class="btn ghost" data-a="gdel" data-id="' + id + '">Supprimer</button></div>');
  syncWhen();
}
function projSheet(id, catId) {
  var p = id ? proj(id) : { name: '', catId: catId || (D.categories[0] || {}).id || '', due: '' };
  openSheet('<div class="grip"></div><label for="pn">Nom</label><input id="pn" value="' + esc(p.name) + '" placeholder="Nom du projet ou de la matière"><label for="pc">Catégorie</label><select id="pc">' + catOptions(p.catId) + '</select>' +
    '<label for="pd">Échéance (optionnelle)</label><input type="date" id="pd" value="' + esc(p.due || '') + '"><div class="btns"><button class="btn" data-a="psave" data-id="' + (id || '') + '">' + (id ? 'Enregistrer' : 'Créer') + '</button>' +
    (id ? '<button class="btn alt" data-a="parch" data-id="' + id + '">Archiver</button><button class="btn ghost" data-a="pdel" data-id="' + id + '">Supprimer</button>' : '') + '</div>');
  if (!id) setTimeout(function () { var i = $('#pn'); if (i) i.focus(); }, 280);
}
function catSheet(id) {
  var c = id ? cat(id) : { name: '', color: COLORS[2], icon: ICONS[3] };
  openSheet('<div class="grip"></div><label for="cn">Nom</label><input id="cn" value="' + esc(c.name) + '"><label>Couleur</label><div class="chips">' +
    COLORS.map(function (col) { return '<button type="button" class="swatch ' + (col === c.color ? 'on' : '') + '" data-a="pick" data-g="col" data-v="' + col + '" aria-label="Couleur"><i style="background:' + col + '"></i></button>'; }).join('') + '</div><label>Icône</label>' +
    '<div class="chips">' + ICONS.map(function (ic) { return '<button type="button" class="chip ' + (ic === c.icon ? 'on' : '') + '" data-a="pick" data-g="ico" data-v="' + ic + '" style="font-size:20px">' + ic + '</button>'; }).join('') + '</div>' +
    '<div class="btns"><button class="btn" data-a="csave" data-id="' + (id || '') + '">' + (id ? 'Enregistrer' : 'Créer') + '</button>' + (id ? '<button class="btn ghost" data-a="cdel" data-id="' + id + '">Supprimer</button>' : '') + '</div>');
}
function examSheet(id) {
  var e = id ? D.exams.filter(function (x) { return x.id === id; })[0] : { title: '', date: today(), projectId: '' };
  openSheet('<div class="grip"></div><label for="xt">Intitulé</label><input id="xt" value="' + esc(e.title) + '" placeholder="Ex. Examen de maths"><label for="xd">Date</label><input type="date" id="xd" value="' + esc(e.date) + '"><label for="xp">Matière / projet</label><select id="xp">' + projOptions(e.projectId).replace('Boîte de réception', 'Aucun') + '</select>' +
    '<div class="btns"><button class="btn" data-a="xsave" data-id="' + (id || '') + '">' + (id ? 'Enregistrer' : 'Ajouter') + '</button>' + (id ? '<button class="btn ghost" data-a="xdel" data-id="' + id + '">Supprimer</button>' : '') + '</div>');
}
function noteSheet(id) {
  var n = id ? D.notes.filter(function (x) { return x.id === id; })[0] : { title: '', text: '' };
  openSheet('<div class="grip"></div><label for="nt">Titre</label><input id="nt" value="' + esc(n.title) + '"><label for="nx">Note</label><textarea id="nx" style="min-height:180px">' + esc(n.text) + '</textarea><div class="btns"><button class="btn" data-a="nsave" data-id="' + (id || '') + '">Enregistrer</button>' + (id ? '<button class="btn ghost" data-a="ndel" data-id="' + id + '">Supprimer</button>' : '') + '</div>');
}
function confirmSheet(msg, act, id, label) {
  openSheet('<div class="grip"></div><h3>' + esc(msg) + '</h3><div class="btns"><button class="btn red" data-a="' + act + '" data-id="' + (id || '') + '">' + (label || 'Confirmer') + '</button><button class="btn alt" data-a="close">Annuler</button></div>');
}

/* ---------- actions ---------- */
function cheer() { return pick(PHRASES_DONE, Math.floor(Math.random() * 100)); }
var A = {
  tab: function (b) { go(b.dataset.v); },
  close: closeSheet,
  pick: function (b) {
    var g = b.dataset.g; $$('[data-g="' + g + '"]', sheet()).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
    if (g === 'due') { $('#qdate').style.display = b.dataset.v === 'date' ? '' : 'none'; }
    syncWhen();
  },
  tog: function (b) { b.classList.toggle('on'); },
  step: function (b) { var s = $('#tgt'), v = Math.max(1, Math.min(7, +s.dataset.v + +b.dataset.d)); s.dataset.v = v; s.textContent = v; },
  quick: function (b) { quickAdd({ proj: b.dataset.proj || '', later: b.dataset.later === '1' }); },
  qsave: saveQuick,
  remok: function () { D.settings.remDismissed = today(); save(); render(); },
  snooze: function () { D.settings.backupSnooze = L.addDays(today(), 3); save(); render(); },
  /* objectifs */
  gnew: function () { quickAdd(); var k = $('[data-g="kind"][data-v="goal"]'); if (k) A.pick(k); },
  gtoggle: function (b) {
    var g = goal(b.dataset.id), k = L.key(g.id, today());
    if (D.logs[k]) delete D.logs[k]; else { D.logs[k] = 1; justDone = g.id; toast(cheer()); }
    save(); render();
  },
  gstep: function (b) {
    var g = goal(b.dataset.id), k = L.key(g.id, today()), d = +b.dataset.d, n = (D.logs[k] || 0) + d;
    if (n < 0) { var found = false; for (var i = 1; i < 7 && !found; i++) { var kk = L.key(g.id, L.addDays(today(), -i)); if (L.addDays(today(), -i) >= L.weekStart(today()) && D.logs[kk]) { D.logs[kk]--; if (!D.logs[kk]) delete D.logs[kk]; found = true; } } save(); render(); return; }
    if (n === 0) delete D.logs[k]; else D.logs[k] = n;
    if (d > 0) { toast(cheer()); justDone = g.id; }
    save(); render();
  },
  gdetail: function (b) { goalDetail(b.dataset.id); },
  logday: function (b) { var g0 = goal(b.dataset.id); if (g0 && b.dataset.d < g0.createdAt) g0.createdAt = b.dataset.d; var k = L.key(b.dataset.id, b.dataset.d); if (D.logs[k]) delete D.logs[k]; else D.logs[k] = 1; save(); closeSheet(); render(); toast('Mis à jour.'); },
  gedit: function (b) { goalSheet(b.dataset.id); },
  gsave: function (b) {
    var g = goal(b.dataset.id), t = $('#gt').value; if (!needTitle(t)) return;
    var type = gval('gtype'), days = $$('[data-g="days"].on', sheet()).map(function (x) { return +x.dataset.v; });
    if (type === 'daily' && !days.length) { toast('Choisis au moins un jour.'); return; }
    g.title = t.trim(); g.type = type; g.target = +$('#tgt').dataset.v; g.days = days.length === 7 ? [] : days; g.catId = $('#gc').value;
    save(); closeSheet(); render(); toast('Enregistré.');
  },
  garch: function (b) { goal(b.dataset.id).archived = true; save(); closeSheet(); render(); toast('Objectif archivé.'); },
  gunarch: function (b) { goal(b.dataset.id).archived = false; save(); render(); },
  gdel: function (b) { confirmSheet('Supprimer cet objectif et son historique ?', 'gdel2', b.dataset.id, 'Supprimer'); },
  gdel2: function (b) { var id = b.dataset.id; D.goals = D.goals.filter(function (g) { return g.id !== id; }); Object.keys(D.logs).forEach(function (k) { if (k.indexOf(id + '|') === 0) delete D.logs[k]; }); save(); closeSheet(); render(); },
  /* tâches */
  tcheck: function (b) {
    var x = task(b.dataset.id); x.done = !x.done; x.doneAt = x.done ? today() : '';
    if (x.done) { justDone = x.id; toast(cheer()); }
    save(); render();
  },
  tedit: function (b) { taskSheet(b.dataset.id); },
  tsave: function (b) {
    var x = task(b.dataset.id), t = $('#et').value; if (!needTitle(t)) return;
    x.title = t.trim(); x.due = $('#edue').value; x.prio = +(gval('prio') || 0); x.projectId = $('#eproj').value; x.remember = $('#erem').checked; x.later = $('#elater').checked;
    D.tasks.forEach(function (k) { if (k.parentId === x.id) k.projectId = x.projectId; });
    save(); closeSheet(); render(); toast('Enregistré.');
  },
  subnew: function (b) { var x = task(b.dataset.id); quickAdd({ proj: x.projectId, parent: x.id }); var q = $('#qproj'); if (q) q.value = x.projectId; var ex = $('details', sheet()); if (ex) ex.open = true; },
  tdel: function (b) { confirmSheet('Supprimer cette tâche (et ses sous-tâches) ?', 'tdel2', b.dataset.id, 'Supprimer'); },
  tdel2: function (b) { var id = b.dataset.id; D.tasks = D.tasks.filter(function (x) { return x.id !== id && x.parentId !== id; }); save(); closeSheet(); render(); },
  /* projets */
  pnav: function (b) { S.nav = { sub: b.dataset.v }; window.scrollTo(0, 0); render(); },
  popen: function (b) { S.nav = { sub: 'proj', id: b.dataset.id }; window.scrollTo(0, 0); render(); },
  pback: function () { S.nav = null; window.scrollTo(0, 0); render(); },
  pnew: function (b) { projSheet('', b.dataset.c); },
  pedit: function (b) { projSheet(b.dataset.id); },
  psave: function (b) {
    var n = $('#pn').value; if (!needTitle(n)) return;
    if (b.dataset.id) { var p = proj(b.dataset.id); p.name = n.trim(); p.catId = $('#pc').value; p.due = $('#pd').value; }
    else D.projects.push({ id: uid(), name: n.trim(), catId: $('#pc').value, due: $('#pd').value, archived: false });
    save(); closeSheet(); render();
  },
  parch: function (b) { proj(b.dataset.id).archived = true; S.nav = null; save(); closeSheet(); render(); toast('Archivé.'); },
  punarch: function (b) { proj(b.dataset.id).archived = false; save(); render(); },
  pdel: function (b) { confirmSheet('Supprimer ce projet et toutes ses tâches ?', 'pdel2', b.dataset.id, 'Supprimer'); },
  pdel2: function (b) { var id = b.dataset.id; D.projects = D.projects.filter(function (p) { return p.id !== id; }); D.tasks = D.tasks.filter(function (x) { return x.projectId !== id; }); D.exams.forEach(function (e) { if (e.projectId === id) e.projectId = ''; }); S.nav = null; save(); closeSheet(); render(); },
  cnew: function () { catSheet(); },
  cedit: function (b) { catSheet(b.dataset.id); },
  csave: function (b) {
    var n = $('#cn').value; if (!needTitle(n)) return;
    var col = gval('col') || COLORS[0], ico = gval('ico') || ICONS[0];
    if (b.dataset.id) { var c = cat(b.dataset.id); c.name = n.trim(); c.color = col; c.icon = ico; } else D.categories.push({ id: uid(), name: n.trim(), color: col, icon: ico });
    save(); closeSheet(); render();
  },
  cdel: function (b) { confirmSheet('Supprimer cette catégorie ? Ses projets et objectifs sont conservés, sans catégorie.', 'cdel2', b.dataset.id, 'Supprimer'); },
  cdel2: function (b) { var id = b.dataset.id; D.categories = D.categories.filter(function (c) { return c.id !== id; }); D.projects.forEach(function (p) { if (p.catId === id) p.catId = ''; }); D.goals.forEach(function (g) { if (g.catId === id) g.catId = ''; }); save(); closeSheet(); render(); },
  enew: function () { examSheet(); },
  eedit: function (b) { examSheet(b.dataset.id); },
  xsave: function (b) {
    var n = $('#xt').value; if (!needTitle(n)) return; if (!$('#xd').value) { toast('Choisis une date.'); return; }
    if (b.dataset.id) { var e = D.exams.filter(function (x) { return x.id === b.dataset.id; })[0]; e.title = n.trim(); e.date = $('#xd').value; e.projectId = $('#xp').value; }
    else D.exams.push({ id: uid(), title: n.trim(), date: $('#xd').value, projectId: $('#xp').value });
    save(); closeSheet(); render();
  },
  xdel: function (b) { D.exams = D.exams.filter(function (x) { return x.id !== b.dataset.id; }); save(); closeSheet(); render(); },
  /* moi */
  mepage: function (b) { S.tab = 'me'; S.mePage = b.dataset.v; window.scrollTo(0, 0); render(); },
  meback: function () { S.mePage = null; window.scrollTo(0, 0); render(); },
  mood: function (b) { var e = D.journal[today()] || (D.journal[today()] = {}); e.mood = +b.dataset.v; save(); $$('#mood button').forEach(function (x) { x.classList.toggle('on', x === b); }); },
  jsave: function () { var e = D.journal[today()] || (D.journal[today()] = {}); e.text = $('#jtxt').value.trim(); save(); toast('Bonne nuit, à demain.'); render(); },
  nnew: function () { noteSheet(); },
  nedit: function (b) { noteSheet(b.dataset.id); },
  nsave: function (b) {
    var t = $('#nt').value.trim(), x = $('#nx').value; if (!t && !x.trim()) { toast('La note est vide.'); return; }
    if (b.dataset.id) { var n = D.notes.filter(function (z) { return z.id === b.dataset.id; })[0]; n.title = t; n.text = x; n.updated = Date.now(); }
    else D.notes.push({ id: uid(), title: t, text: x, updated: Date.now() });
    save(); closeSheet(); render();
  },
  ndel: function (b) { D.notes = D.notes.filter(function (n) { return n.id !== b.dataset.id; }); save(); closeSheet(); render(); },
  /* minuteur */
  tdur: function (b) { $$('#tdur .chip').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); $('#tdisp').textContent = ('0' + b.dataset.v).slice(-2) + ':00'; },
  tstart: function () {
    var m = +($('#tdur .on') || { dataset: { v: 25 } }).dataset.v, ms = m * 60000;
    D.timer = { state: 'run', end: Date.now() + ms, remain: ms, dur: ms, projectId: $('#tproj').value }; save(); render();
  },
  tpause: function () { D.timer.remain = timerRemain(); D.timer.state = 'pause'; save(); render(); },
  tresume: function () { D.timer.end = Date.now() + D.timer.remain; D.timer.state = 'run'; save(); render(); },
  tcancel: function () { D.timer = null; save(); render(); },
  tstop: function () { finishTimer(true); },
  /* réglages */
  theme: function (b) { D.settings.theme = b.dataset.v; save(); applyTheme(); render(); },
  ssave: function () { D.settings.name = $('#sname').value.trim(); D.settings.reminder = $('#srem').value; D.settings.remDismissed = ''; save(); toast('Réglages enregistrés.'); },
  export: function () {
    var json = JSON.stringify(D, null, 2), name = 'kent-sauvegarde-' + today() + '.json';
    try {
      var blob = new Blob([json], { type: 'application/json' }), file = null;
      try { file = new File([blob], name, { type: 'application/json' }); } catch (_) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Sauvegarde Kent' }).then(markBackup).catch(function () {});
        return;
      }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); markBackup();
    } catch (e) { toast('Export impossible : ' + e.message); }
  },
  import: function () { $('#ifile').click(); },
  reset: function () { confirmSheet('Tout effacer ? Habitudes, projets, notes et journal seront supprimés de cet appareil. Pense à exporter avant.', 'reset2', '', 'Tout effacer'); },
  reset2: function () { D = defaults(); save(); closeSheet(); applyTheme(); S = { tab: 'today', nav: null, mePage: null }; render(); toast('Kent est remis à zéro.'); },
  import2: function () {
    try { D = migrate(pendingImport); save(); pendingImport = null; closeSheet(); applyTheme(); render(); toast('Données importées.'); } catch (e) { toast('Import impossible : ' + e.message); }
  }
};
var pendingImport = null;
function markBackup() { D.settings.lastBackup = today(); save(); toast('Sauvegarde prête.'); render(); }
function finishTimer(manual) {
  var T = D.timer; if (!T) return;
  var elapsed = T.dur - (T.state === 'run' ? Math.max(0, T.end - Date.now()) : T.remain), min = manual ? Math.round(elapsed / 60000) : Math.round(T.dur / 60000);
  if (min >= 1) { D.focus.push({ id: uid(), date: today(), minutes: min, projectId: T.projectId || '' }); toast('Session terminée : ' + min + ' min. Bien joué.'); }
  else toast('Session trop courte pour être comptée.');
  D.timer = null; save(); render();
}
setInterval(function () {
  if (D.timer && D.timer.state === 'run') {
    if (Date.now() >= D.timer.end) { finishTimer(false); return; }
    var d = $('#tdisp'); if (d && S.mePage === 'timer') d.textContent = fmtClock(timerRemain());
  }
}, 500);
setInterval(function () { if (S.tab === 'today' && !$('.sheet') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render(); }, 60000);

document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-a]'); if (!b) return;
  var f = A[b.dataset.a]; if (!f) return;
  try { f(b, e); } catch (err) { toast('Oups : ' + err.message); if (window.console) console.error(err); }
});
document.addEventListener('change', function (e) {
  if (e.target.id !== 'ifile') return;
  var f = e.target.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    try { var d = JSON.parse(r.result); if (!d || !Array.isArray(d.categories)) throw new Error('ce fichier n’est pas une sauvegarde Kent'); pendingImport = d; confirmSheet('Remplacer toutes tes données actuelles par cette sauvegarde ?', 'import2', '', 'Importer'); }
    catch (err) { toast('Import impossible : ' + err.message); }
  };
  r.onerror = function () { toast('Lecture du fichier impossible.'); };
  r.readAsText(f); e.target.value = '';
});
document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'qt') { e.preventDefault(); saveQuick(); } if (e.key === 'Escape') closeSheet(); });
document.addEventListener('visibilitychange', function () { if (!document.hidden && !$('.sheet')) render(); });
if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {} }

/* ---------- démarrage ---------- */
D = load(); applyTheme(); persistRequest(); render();
if (memoryOnly) toast('Stockage bloqué : les données ne seront pas conservées.');
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
window.__kent = { A: A, get D() { return D; } };
})();
