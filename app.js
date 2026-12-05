'use strict';
/* ====== Utilitaires ====== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

/* ====== i18n FR / EN ====== */
const I18N = {
  fr: {
    title: 'Compagnon Shuttle', tab_trip: 'Voyage', tab_notes: 'Notes', tab_games: 'Jeux', tab_demo: 'Démo',
    crossing: 'Traversée sous la Manche', start: '▶ Lancer la traversée', stop: '■ Arrêter',
    ticket: 'Mon billet', t_train: 'Train', t_car: 'Voiture', t_depart: 'Départ', t_arrive: 'Arrivée',
    checklist: 'Avant de débarquer', history: 'Journal de bord',
    c1: 'Passeports / cartes d’identité', c2: 'Billet de retour', c3: 'Chargeur du téléphone', c4: 'Goûter des enfants', c5: 'Ceinture bouclée',
    notes_title: 'Mes notes', notes_hint: 'Fonctionne sans réseau : les notes sont gardées sur l’appareil et synchronisées au retour de la connexion.',
    add: 'Ajouter', note_ph: 'Ex. : acheter du thé', pending: 'en attente', synced: 'synchronisé',
    family_break: 'Pause en famille', games_hint: 'Tous les jeux marchent sans connexion.',
    g_quiz: 'Quiz Manche', g_words: 'Défi bilingue', g_hunt: 'Chasse au trésor', best: 'Meilleur score',
    demo_events: 'Déclencher un événement', demo_net: 'Simuler le réseau', demo_speed: 'Vitesse de la traversée',
    ev_waves: 'Remous', ev_tunnel: 'Tunnel', ev_uk: 'Contrôle UK', ev_fr: 'Retour France', ev_family: 'Pause famille',
    net_auto: 'Auto', net_degraded: 'Dégradé', net_offline: 'Coupé',
    net_online: 'En ligne', net_degraded_t: 'Connexion faible : vos données restent disponibles', net_offline_t: 'Hors connexion : tout fonctionne quand même',
    back_online: 'Connexion rétablie, {n} note(s) synchronisée(s)',
    phase_idle: 'Prêt à embarquer', phase_board: 'Embarquement à Folkestone', phase_sea: 'En route vers le tunnel',
    phase_tunnel: 'Dans le tunnel', phase_uk: 'Contrôle britannique', phase_fr: 'Côté français', phase_end: 'Arrivée à Calais ! 🎉',
    remaining: '{m} min restantes',
    m_waves: '🌊 Petits remous, rien de grave !', m_tunnel_in: '🌑 Entrée dans le tunnel : mode nuit activé', m_tunnel_out: '☀️ Sortie du tunnel : mode jour',
    m_uk: '🇬🇧 Contrôle britannique : interface en anglais', m_fr: '🇫🇷 Retour côté français : interface en français',
    m_family: '🎲 Pause en famille : un jeu hors connexion ?', m_start: '🚆 Traversée lancée', m_end: '🏁 Bienvenue en France !',
    modal_title: 'Pause en famille 🎲', modal_text: 'Il reste du temps. On joue ensemble, sans réseau ?', yes: 'Jouons !', no: 'Plus tard',
    q_of: 'Question {a}/{b}', score: 'Score', replay: 'Rejouer', done: 'Terminé !', badge: 'Badge', next: 'Suivant',
    badge1: '🏅 Explorateur du tunnel', badge2: '🥉 Voyageur curieux', badge3: '🌱 Futur explorateur',
    words_q: 'Traduis en anglais :', words_q_en: 'Traduis en français :', check: 'Valider', hunt_title: 'Trouve dans la voiture…', hunt_done: 'Bravo, trésor complet ! 🏴‍☠️',
    h1: 'quelque chose de bleu', h2: 'un objet rond', h3: 'un doudou ou une peluche', h4: 'quelque chose qui se mange', h5: 'une chose qui commence par la lettre M', h6: 'un objet qui fait du bruit', h7: 'quelque chose de rouge', h8: 'un livre ou un jeu'
  },
  en: {
    title: 'Shuttle Companion', tab_trip: 'Trip', tab_notes: 'Notes', tab_games: 'Games', tab_demo: 'Demo',
    crossing: 'Channel Crossing', start: '▶ Start crossing', stop: '■ Stop',
    ticket: 'My ticket', t_train: 'Train', t_car: 'Car', t_depart: 'Departure', t_arrive: 'Arrival',
    checklist: 'Before getting off', history: 'Ship’s log',
    c1: 'Passports / ID cards', c2: 'Return ticket', c3: 'Phone charger', c4: 'Kids’ snack', c5: 'Seatbelt on',
    notes_title: 'My notes', notes_hint: 'Works offline: notes are kept on your device and synced when the connection comes back.',
    add: 'Add', note_ph: 'E.g. buy some tea', pending: 'pending', synced: 'synced',
    family_break: 'Family break', games_hint: 'All games work without a connection.',
    g_quiz: 'Channel Quiz', g_words: 'Bilingual Challenge', g_hunt: 'Treasure Hunt', best: 'Best score',
    demo_events: 'Trigger an event', demo_net: 'Simulate network', demo_speed: 'Crossing speed',
    ev_waves: 'Waves', ev_tunnel: 'Tunnel', ev_uk: 'UK control', ev_fr: 'Back in France', ev_family: 'Family break',
    net_auto: 'Auto', net_degraded: 'Degraded', net_offline: 'Cut',
    net_online: 'Online', net_degraded_t: 'Weak connection: your data is still available', net_offline_t: 'Offline: everything still works',
    back_online: 'Back online, {n} note(s) synced',
    phase_idle: 'Ready to board', phase_board: 'Boarding at Folkestone', phase_sea: 'Heading to the tunnel',
    phase_tunnel: 'In the tunnel', phase_uk: 'British border control', phase_fr: 'French side', phase_end: 'Arrived in Calais! 🎉',
    remaining: '{m} min left',
    m_waves: '🌊 Small waves, nothing to worry about!', m_tunnel_in: '🌑 Entering the tunnel: night mode on', m_tunnel_out: '☀️ Out of the tunnel: day mode',
    m_uk: '🇬🇧 British control: interface in English', m_fr: '🇫🇷 Back on the French side: interface in French',
    m_family: '🎲 Family break: an offline game?', m_start: '🚆 Crossing started', m_end: '🏁 Welcome to France!',
    modal_title: 'Family break 🎲', modal_text: 'There’s time left. Shall we play together, offline?', yes: 'Let’s play!', no: 'Later',
    q_of: 'Question {a}/{b}', score: 'Score', replay: 'Play again', done: 'Finished!', badge: 'Badge', next: 'Next',
    badge1: '🏅 Tunnel Explorer', badge2: '🥉 Curious Traveller', badge3: '🌱 Future Explorer',
    words_q: 'Translate into English:', words_q_en: 'Translate into French:', check: 'Check', hunt_title: 'Find in the car…', hunt_done: 'Well done, treasure complete! 🏴‍☠️',
    h1: 'something blue', h2: 'a round object', h3: 'a cuddly toy', h4: 'something edible', h5: 'something starting with M', h6: 'something that makes noise', h7: 'something red', h8: 'a book or a game'
  }
};
let lang = store.get('lang', 'fr');
const t = (k, v = {}) => (I18N[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n]);

function applyI18n() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  $('#noteInput').placeholder = t('note_ph');
  renderChecklist(); renderNotes(); renderTimeline(); renderNet(); updatePhase(); updateRemaining();
  $('#bestScore').textContent = store.get('best', 0);
  if (currentGame) currentGame();
}
function setLang(l) { lang = l; store.set('lang', l); applyI18n(); }
$('#langBtn').onclick = () => setLang(lang === 'fr' ? 'en' : 'fr');

/* ====== Onglets ====== */
function showTab(id) {
  $$('.tab').forEach(s => s.classList.toggle('active', s.id === id));
  $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
}
$$('#tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));

/* ====== Toasts ====== */
function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

/* ====== Réseau : online / dégradé / coupé ====== */
let netForce = 'auto';        // auto | degraded | offline (démo)
let netState = 'online';
async function probe() {
  if (netForce !== 'auto') return netForce;
  if (!navigator.onLine) return 'offline';
  const t0 = performance.now();
  try {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch('ping.txt?_=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
    clearTimeout(to);
    if (!r.ok) return 'offline';
    return performance.now() - t0 > 1200 ? 'degraded' : 'online';
  } catch { return 'offline'; }
}
function renderNet() {
  const el = $('#net');
  el.className = 'net ' + netState;
  $('#netIcon').textContent = { online: '🟢', degraded: '🟠', offline: '🔴' }[netState];
  $('#netText').textContent = netState === 'online' ? t('net_online') : t(netState === 'degraded' ? 'net_degraded_t' : 'net_offline_t');
}
async function refreshNet() {
  const prev = netState;
  netState = await probe();
  renderNet();
  if (prev !== 'online' && netState === 'online') {
    const n = flushNotes();
    toast('🟢 ' + t('back_online', { n }));
  }
}
addEventListener('online', refreshNet);
addEventListener('offline', refreshNet);
setInterval(refreshNet, 5000);
$$('[data-net]').forEach(b => b.onclick = () => { netForce = b.dataset.net; refreshNet(); });

/* ====== Checklist ====== */
function renderChecklist() {
  const done = store.get('checks', {});
  $('#checklist').innerHTML = '';
  ['c1', 'c2', 'c3', 'c4', 'c5'].forEach(k => {
    const li = document.createElement('li');
    const id = 'ck_' + k;
    li.innerHTML = `<input type="checkbox" id="${id}" ${done[k] ? 'checked' : ''}><label for="${id}">${t(k)}</label>`;
    li.querySelector('input').onchange = e => { const d = store.get('checks', {}); d[k] = e.target.checked; store.set('checks', d); };
    $('#checklist').appendChild(li);
  });
}

/* ====== Notes (file d'attente hors ligne) ====== */
function renderNotes() {
  const notes = store.get('notes', []);
  $('#noteList').innerHTML = '';
  notes.slice().reverse().forEach(n => {
    const li = document.createElement('li');
    const span = document.createElement('span'); span.textContent = n.text;
    const b = document.createElement('span');
    b.className = 'badge' + (n.synced ? ' ok' : ''); b.textContent = n.synced ? '✓ ' + t('synced') : '⏳ ' + t('pending');
    li.append(span, b); $('#noteList').appendChild(li);
  });
}
function flushNotes() {   // Ici la "synchro" est simulée : brancher l'API réelle du projet principal.
  const notes = store.get('notes', []);
  let n = 0;
  notes.forEach(x => { if (!x.synced) { x.synced = true; n++; } });
  store.set('notes', notes); renderNotes();
  return n;
}
$('#noteForm').onsubmit = e => {
  e.preventDefault();
  const text = $('#noteInput').value.trim();
  if (!text) return;
  const notes = store.get('notes', []);
  notes.push({ text, synced: netState === 'online' });
  store.set('notes', notes);
  $('#noteInput').value = ''; renderNotes();
};

/* ====== Moteur de traversée ====== */
const DURATION = 35 * 60 * 1000;
let speed = 1, running = false, elapsed = 0, lastTick = 0, timer = null, fired = new Set();
let log = store.get('log', []);
const SCRIPT = [   // [progression 0..1, événement]
  [0.00, 'start'], [0.12, 'waves'], [0.22, 'tunnel'], [0.38, 'family'],
  [0.52, 'uk'], [0.62, 'waves'], [0.72, 'fr'], [0.90, 'tunnelOut'], [1.00, 'end']
];
function addLog(key) {
  log.push({ key, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) });
  log = log.slice(-30); store.set('log', log); renderTimeline();
}
function renderTimeline() {
  $('#timeline').innerHTML = '';
  log.slice().reverse().forEach(l => {
    const li = document.createElement('li'); li.textContent = `${l.at} — ${t(l.key)}`; $('#timeline').appendChild(li);
  });
}
let phaseKey = 'phase_idle';
function setPhase(k) { phaseKey = k; updatePhase(); }
function updatePhase() { $('#phaseLabel').textContent = t(phaseKey); }
function updateRemaining() {
  const m = Math.max(0, Math.ceil((DURATION - elapsed) / 60000));
  $('#remaining').textContent = running || elapsed ? t('remaining', { m }) : '';
}
function setTheme(dark) { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }

const EVENTS = {
  start() { setPhase('phase_board'); return 'm_start'; },
  waves() {
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 2000);
    if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
    return 'm_waves';
  },
  tunnel() { setTheme(true); setPhase('phase_tunnel'); return 'm_tunnel_in'; },
  tunnelOut() { setTheme(false); setPhase('phase_fr'); return 'm_tunnel_out'; },
  uk() { setLang('en'); setPhase('phase_uk'); return 'm_uk'; },
  fr() { setLang('fr'); setPhase('phase_fr'); return 'm_fr'; },
  family() { openFamilyModal(); return 'm_family'; },
  end() { setPhase('phase_end'); stopCrossing(false); return 'm_end'; }
};
function fire(name) {
  const key = EVENTS[name]();
  toast(t(key)); addLog(key);
}
$$('[data-ev]').forEach(b => b.onclick = () => fire(b.dataset.ev));

function tick() {
  const now = Date.now();
  elapsed += (now - lastTick) * speed; lastTick = now;
  const p = Math.min(1, elapsed / DURATION);
  $('#bar').style.width = p * 100 + '%';
  $('#train').style.left = p * 100 + '%';
  updateRemaining();
  SCRIPT.forEach(([at, ev], i) => { if (p >= at && !fired.has(i)) { fired.add(i); fire(ev); } });
}
function startCrossing() {
  elapsed = 0; fired = new Set(); running = true; lastTick = Date.now();
  $('#startBtn').hidden = true; $('#stopBtn').hidden = false;
  clearInterval(timer); timer = setInterval(tick, 500); tick();
}
function stopCrossing(reset = true) {
  running = false; clearInterval(timer);
  $('#startBtn').hidden = false; $('#stopBtn').hidden = true;
  if (reset) { setTheme(false); setPhase('phase_idle'); $('#bar').style.width = '0'; $('#train').style.left = '0'; elapsed = 0; updateRemaining(); }
}
$('#startBtn').onclick = startCrossing;
$('#stopBtn').onclick = () => stopCrossing(true);
$$('[data-speed]').forEach(b => b.onclick = () => { speed = +b.dataset.speed; toast('⏱ x' + speed); });

/* ====== Modale pause famille ====== */
function openFamilyModal() {
  $('#modalTitle').textContent = t('modal_title'); $('#modalText').textContent = t('modal_text');
  $('#modalYes').textContent = t('yes'); $('#modalNo').textContent = t('no');
  $('#modal').hidden = false;
}
$('#modalNo').onclick = () => $('#modal').hidden = true;
$('#modalYes').onclick = () => { $('#modal').hidden = true; showTab('games'); startQuiz(); };

/* ====== Jeux hors connexion ====== */
let currentGame = null;
const area = $('#gameArea');
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
function saveBest(s) { if (s > store.get('best', 0)) { store.set('best', s); $('#bestScore').textContent = s; } }
$$('[data-game]').forEach(b => b.onclick = () => ({ quiz: startQuiz, words: startWords, hunt: startHunt })[b.dataset.game]());

// --- Quiz ---
const QUIZ = [
  { q: ['Quelle est la longueur du tunnel sous la Manche ?', 'How long is the Channel Tunnel?'], o: [['50 km', '50 km'], ['12 km', '12 km'], ['120 km', '120 km']], a: 0 },
  { q: ['En quelle année le tunnel a-t-il ouvert ?', 'In which year did the tunnel open?'], o: [['1994', '1994'], ['1974', '1974'], ['2004', '2004']], a: 0 },
  { q: ['Quelle ville française est à la sortie ?', 'Which French town is at the exit?'], o: [['Calais', 'Calais'], ['Lyon', 'Lyon'], ['Nice', 'Nice']], a: 0 },
  { q: ['Quelle est la capitale du Royaume-Uni ?', 'What is the capital of the UK?'], o: [['Londres', 'London'], ['Paris', 'Paris'], ['Dublin', 'Dublin']], a: 0 },
  { q: ['Quelle couleur a un bus londonien ?', 'What colour is a London bus?'], o: [['Vert', 'Green'], ['Rouge', 'Red'], ['Bleu', 'Blue']], a: 1 },
  { q: ['De quel côté roule-t-on au Royaume-Uni ?', 'Which side do cars drive on in the UK?'], o: [['À droite', 'Right'], ['À gauche', 'Left'], ['Au milieu', 'Middle']], a: 1 },
  { q: ['Quel animal vit dans la mer ?', 'Which animal lives in the sea?'], o: [['Dauphin', 'Dolphin'], ['Lion', 'Lion'], ['Cheval', 'Horse']], a: 0 },
  { q: ['Quelle monnaie utilise-t-on au Royaume-Uni ?', 'Which currency does the UK use?'], o: [['Euro', 'Euro'], ['Livre sterling', 'Pound sterling'], ['Dollar', 'Dollar']], a: 1 }
];
function startQuiz() {
  const qs = shuffle(QUIZ).slice(0, 6); let i = 0, score = 0;
  currentGame = () => render();
  function render() {
    area.hidden = false;
    if (i >= qs.length) return end();
    const q = qs[i], L = lang === 'fr' ? 0 : 1;
    area.innerHTML = `<h2>${t('q_of', { a: i + 1, b: qs.length })}</h2><p class="big"></p><div id="opts"></div>`;
    $('.big', area).textContent = q.q[L];
    q.o.forEach((o, idx) => {
      const b = document.createElement('button'); b.className = 'opt'; b.textContent = o[L];
      b.onclick = () => {
        $$('.opt', area).forEach(x => x.disabled = true);
        b.classList.add(idx === q.a ? 'right' : 'wrong');
        if (idx === q.a) score++; else $$('.opt', area)[q.a].classList.add('right');
        setTimeout(() => { i++; render(); }, 900);
      };
      $('#opts', area).appendChild(b);
    });
  }
  function end() {
    saveBest(score * 10);
    currentGame = null;
    const badge = score >= 5 ? 'badge1' : score >= 3 ? 'badge2' : 'badge3';
    area.innerHTML = `<h2>${t('done')}</h2><p class="big">${t('score')} : ${score}/${qs.length}</p><p class="big">${t(badge)}</p><button class="primary" id="again">${t('replay')}</button>`;
    $('#again', area).onclick = startQuiz;
  }
  render();
}

// --- Défi bilingue ---
const WORDS = [['pomme', 'apple'], ['maison', 'house'], ['chat', 'cat'], ['chien', 'dog'], ['bateau', 'boat'], ['tunnel', 'tunnel'], ['merci', 'thank you'], ['bonjour', 'hello'], ['voiture', 'car'], ['eau', 'water']];
function startWords() {
  const ws = shuffle(WORDS).slice(0, 6); let i = 0, score = 0;
  currentGame = () => render();
  function render() {
    area.hidden = false;
    if (i >= ws.length) {
      saveBest(score * 10); currentGame = null;
      area.innerHTML = `<h2>${t('done')}</h2><p class="big">${t('score')} : ${score}/${ws.length}</p><button class="primary" id="again">${t('replay')}</button>`;
      $('#again', area).onclick = startWords; return;
    }
    const [fr, en] = ws[i], toEn = lang === 'fr';
    area.innerHTML = `<h2>${toEn ? t('words_q') : t('words_q_en')}</h2><p class="big">${toEn ? fr : en}</p>
      <form class="row"><input id="ans" autocomplete="off" required><button class="primary">${t('check')}</button></form><p id="fb" class="big"></p>`;
    $('#ans', area).focus();
    $('form', area).onsubmit = e => {
      e.preventDefault();
      const norm = s => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const ok = norm($('#ans', area).value) === norm(toEn ? en : fr);
      if (ok) score++;
      $('#fb', area).textContent = ok ? '✅' : `❌ ${toEn ? en : fr}`;
      $('form button', area).disabled = true;
      setTimeout(() => { i++; render(); }, 1100);
    };
  }
  render();
}

// --- Chasse au trésor ---
function startHunt() {
  currentGame = startHunt; area.hidden = false;
  const done = store.get('hunt', {});
  area.innerHTML = `<h2>${t('hunt_title')}</h2><ul class="checks" id="hl"></ul><p class="big" id="hmsg"></p>`;
  const keys = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8'];
  const upd = () => { $('#hmsg', area).textContent = keys.every(k => store.get('hunt', {})[k]) ? t('hunt_done') : ''; };
  keys.forEach(k => {
    const li = document.createElement('li');
    li.innerHTML = `<input type="checkbox" id="hh_${k}" ${done[k] ? 'checked' : ''}><label for="hh_${k}">${t(k)}</label>`;
    li.querySelector('input').onchange = e => { const d = store.get('hunt', {}); d[k] = e.target.checked; store.set('hunt', d); upd(); };
    $('#hl', area).appendChild(li);
  });
  upd();
}

/* ====== Démarrage ====== */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
applyI18n();
refreshNet();
