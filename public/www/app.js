import { Chess } from './lib/chessjs/chess.js';

const $ = (id) => document.getElementById(id);
const HOST = 'com.local.chess_analysis';
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const FR = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' };
const sanFr = (san) => san.replace(/[KQRBN]/g, (c) => FR[c]);

const CLS = {
  brilliant:  { label: 'Brillant',         sym: '!!', color: '#1baca6' },
  great:      { label: 'Excellent',        sym: '!',  color: '#5c8bb0' },
  tricky:     { label: 'Délicat',          sym: '!?', color: '#9b6fd6' },
  book:       { label: 'Théorique',        sym: '📖', color: '#a88865' },
  best:       { label: 'Meilleur',         sym: '★',  color: '#81b64c' },
  excellent:  { label: 'Très bien',        sym: '👍', color: '#96bc4b' },
  good:       { label: 'Bon',              sym: '✓',  color: '#8aa27b' },
  forced:     { label: 'Forcé',            sym: '→',  color: '#97a3ab' },
  inaccuracy: { label: 'Imprécision',      sym: '?!', color: '#f0c15c' },
  mistake:    { label: 'Erreur',           sym: '?',  color: '#e58f2a' },
  miss:       { label: 'Manqué',           short: 'Manqué', sym: '✗', color: '#ff7769' },
  blunder:    { label: 'Gaffe',            sym: '??', color: '#ca3431' },
};
// Pastilles des coups : un rond de couleur avec un symbole blanc, dessinés ici (net à toutes les tailles).
function gradeIcon(cls, color) {
  const W = 'fill="#fff"', S = 'fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
  const txt = (t, size) => `<text x="10" y="${10 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="900" font-family="Nunito, 'Nunito Variable', system-ui, sans-serif" letter-spacing="-0.6" ${W}>${t}</text>`;
  const glyph = {
    book: `<path ${W} d="M4.3 6.4c2-.9 3.9-.7 5.3.5v7.8c-1.5-1.1-3.3-1.3-5.3-.6zM15.7 6.4c-2-.9-3.9-.7-5.3.5v7.8c1.5-1.1 3.3-1.3 5.3-.6z"/>`,
    brilliant: txt('!!', 11.5), great: txt('!', 13.5),
    best: `<path ${W} d="M10 3.4l2 4.3 4.7.5-3.5 3.2 1 4.6L10 13.7 5.8 16l1-4.6-3.5-3.2 4.7-.5z"/>`,
    excellent: `<path ${W} d="M4.6 9.3h2.3v6.2H4.6zM8 15.5V9.3l2.6-4.4c.9-.5 2 .1 1.8 1.2l-.5 2.4h3.1c1 0 1.7.9 1.4 1.8l-1.2 4.2c-.2.6-.8 1-1.4 1z"/>`,
    good: `<path ${S} d="M5.6 10.4l2.9 2.9 5.9-6.4"/>`,
    tricky: txt('!?', 11),
    forced: `<path ${S} d="M5 10h9.4M10.6 6.2l3.8 3.8-3.8 3.8"/>`,
    inaccuracy: txt('?!', 11), mistake: txt('?', 13.5), blunder: txt('??', 11),
    miss: `<path ${S} d="M6.6 6.6l6.8 6.8M13.4 6.6l-6.8 6.8"/>`,
  }[cls] || '';
  return `<svg class="gicon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="${color}"/><circle cx="10" cy="10" r="9.3" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.4"/>${glyph}</svg>`;
}
for (const [c, k] of Object.entries(CLS)) k.svg = gradeIcon(c, k.color);
const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'];
const ARTICLE = {
  book: 'un coup de théorie', brilliant: 'un coup brillant', great: 'un excellent coup', best: 'le meilleur coup',
  excellent: 'un très bon coup', good: 'un bon coup', forced: 'un coup forcé', tricky: 'un coup délicat', inaccuracy: 'une imprécision', mistake: 'une erreur',
  miss: 'une occasion manquée', blunder: 'une gaffe',
};

// ================================================================= connexion au programme natif
const Native = {
  port: null, seq: 0, pending: new Map(),
  connect() {
    this.port = chrome.runtime.connectNative(HOST);
    this.port.onMessage.addListener((m) => {
      const p = this.pending.get(m.rid);
      if (!p) return;
      if (m.progress) { p.onProgress?.(m.progress); return; }
      this.pending.delete(m.rid);
      if (m.error) p.reject(Object.assign(new Error(m.error), { cancelled: m.cancelled }));
      else p.resolve(m.data);
    });
    this.port.onDisconnect.addListener(() => {
      const err = chrome.runtime.lastError?.message || 'Le moteur s’est arrêté.';
      this.port = null;
      for (const p of this.pending.values()) p.reject(new Error(err));
      this.pending.clear();
      onNativeDown(err);
    });
  },
  call(cmd, args = {}, onProgress) {
    if (!this.port) this.connect();
    const rid = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(rid, { resolve, reject, onProgress });
      this.port.postMessage({ ...args, rid, cmd });
    });
  },
};

function onNativeDown(err) {
  if (/not found|introuvable|Specified native messaging host/i.test(err)) {
    setStatus('Moteur : non installé', 'err');
    banner('Le moteur n’est pas encore installé sur cet ordinateur.<br>Ouvre le dossier de l’extension et double-clique une fois sur <b>« Installer (Windows).bat »</b> (ou <b>« Installer (Mac).command »</b>), puis recharge cette page.', true);
  } else if (/forbidden|access/i.test(err)) {
    setStatus('Moteur : refusé', 'err');
    banner('Chrome refuse de lancer le moteur. Relance l’installateur depuis le dossier de l’extension, puis recharge cette page.', true);
  } else {
    setStatus('Moteur : arrêté', 'err');
  }
}

// ================================================================= état
const S = {
  user: '', engine: null,
  games: [], shown: 150,
  key: null, summary: null, token: 0,
  game: null, positions: [], grades: [], result: null, opening: null, analysing: false,
  cur: { line: 'main', i: 0 }, variation: null,
  flipped: false, sel: null,
};

// ================================================================= utilitaires
const wp = (v) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * v)) - 1);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uciMove = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });

function fmt(e) {
  if (!e) return '…';
  if (e.mate != null) return e.mate === 0 ? (e.v > 0 ? '1-0' : '0-1') : (e.mate > 0 ? '+' : '-') + 'M' + Math.abs(e.mate);
  const x = e.v / 100;
  return (x > 0 ? '+' : '') + x.toFixed(1);
}

function pvLine(fen, pv, max = 10, french = true) {
  const g = new Chess(fen);
  let num = +fen.split(' ')[5];
  let white = fen.split(' ')[1] === 'w';
  const out = [];
  for (let k = 0; k < Math.min(pv.length, max); k++) {
    let m;
    try { m = g.move(uciMove(pv[k])); } catch { break; }
    out.push((white ? `${num}. ` : k === 0 ? `${num}... ` : '') + (french ? sanFr(m.san) : m.san));
    if (!white) num++;
    white = !white;
  }
  return out.join(' ');
}

function moveSan(fen, uci, french = true) {
  try { const m = new Chess(fen).move(uciMove(uci)); return french ? sanFr(m.san) : m.san; } catch { return uci; }
}

function banner(msg, html = false) {
  const b = $('banner');
  if (!msg) { b.classList.add('hidden'); return; }
  if (html) $('bannerText').innerHTML = msg; else $('bannerText').textContent = msg;
  b.classList.remove('hidden');
}

let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3500);
}

function setStatus(text, cls) {
  const el = $('engineStatus');
  el.textContent = text;
  el.className = 'status ' + (cls || '');
}

const options = () => ({ depth: +$('depth').value, cloud: $('useCloud').checked, tb: $('useTb').checked });

function showTab(name) {
  document.body.dataset.tab = name;
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  for (const id of ['analysis', 'training', 'games', 'settings']) $('tab-' + id).classList.toggle('hidden', id !== name);
  if (name === 'analysis') { drawGraph(); renderMoves(); }
}

// ================================================================= parties
async function loadGames(refresh = false) {
  const user = $('username').value.trim();
  if (!user) return;
  S.user = user;
  chrome.storage.local.set({ username: user });
  $('gamesStatus').textContent = 'Connexion à chess.com…';
  $('gameList').innerHTML = '<div class="empty">Récupération de tes parties…</div>';
  const list = [];
  try {
    const r = await Native.call('games', { user, refresh }, (p) => {
      if (p.phase === 'fetch') $('gamesStatus').textContent = `Archives mensuelles : ${p.done} / ${p.total}`;
      if (p.phase === 'chunk') list.push(...p.chunk);
    });
    S.games = list;
    S.shown = 150;
    $('gamesStatus').textContent = `${r.count} parties terminées depuis la création du compte · ${list.filter((g) => g.analysed).length} déjà analysées`;
    renderGames();
    globalThis.__mark?.('parties affichées');
  } catch (e) {
    $('gamesStatus').textContent = '';
    $('gameList').innerHTML = `<div class="empty">${esc(e.message)}</div>`;
  }
}

function filteredGames() {
  const t = $('fText').value.trim().toLowerCase();
  const tc = $('fTc').value, res = $('fRes').value;
  return S.games.filter((g) => (!t || g.opp.name.toLowerCase().includes(t)) && (!tc || g.tc === tc) && (!res || g.res === res));
}

const TC = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapide', daily: 'Daily', classical: 'Classique' };

function renderGames() {
  const el = $('gameList');
  const all = filteredGames();
  el.innerHTML = '';
  if (!all.length) { el.innerHTML = '<div class="empty">Aucune partie.</div>'; return; }
  for (const g of all.slice(0, S.shown)) {
    const row = document.createElement('div');
    row.className = 'game';
    const d = new Date(g.end * 1000);
    row.innerHTML = `<div class="res ${g.res}">${g.res === 'win' ? 'G' : g.res === 'loss' ? 'P' : '='}</div>
      <div class="who">${g.color === 'w' ? '⚪' : '⚫'} vs <b>${esc(g.opp.name)}</b> <span class="muted">(${g.opp.rating})</span>${g.analysed ? '<span class="ok" title="Analyse enregistrée">✓</span>' : ''}</div>
      <div class="meta">${TC[g.tc] || g.tc} · ${d.toLocaleDateString('fr-FR')}</div>`;
    row.title = g.eco || '';
    row.addEventListener('click', () => openGame(g));
    el.appendChild(row);
  }
  if (all.length > S.shown) {
    const more = document.createElement('div');
    more.className = 'more';
    more.innerHTML = `<button>Afficher plus (${all.length - S.shown} restantes)</button>`;
    more.querySelector('button').onclick = () => { S.shown += 300; renderGames(); };
    el.appendChild(more);
  }
}

async function openLink(url) {
  try {
    $('progressText').textContent = 'Recherche de la partie…';
    const r = await Native.call('find', { url, user: S.user || $('username').value.trim() });
    if (!S.user) { S.user = r.user; $('username').value = r.user; chrome.storage.local.set({ username: r.user }); }
    await openGame(r.s, { user: r.user });
  } catch (e) {
    banner(e.message);
  }
}

// ================================================================= analyse d'une partie
/** Le joueur analysé (ton pseudo) est toujours en bas de l'échiquier. */
function orientForUser(headers) {
  const me = (S.gameUser || S.user || '').toLowerCase();
  if (!me || !headers) return;
  if ((headers.Black || '').toLowerCase() === me) S.flipped = true;
  else if ((headers.White || '').toLowerCase() === me) S.flipped = false;
}

async function openGame(s, { force = false, user } = {}) {
  const token = ++S.token;
  Object.assign(S, { key: s.id, summary: s, game: null, positions: [], grades: [], result: null, opening: null, variation: null, cur: { line: 'main', i: 0 }, sel: null, analysing: true });
  S.flipped = s.color === 'b';
  S.gameUser = user || S.user;
  showTab('analysis');
  banner(null);
  $('progressBar').style.width = '0%';
  $('progressText').textContent = 'Préparation…';
  renderAll();
  try {
    const res = await Native.call('analyse', { user: S.gameUser, id: s.id, options: options(), force }, (p) => {
      if (token !== S.token) return;
      if (p.phase === 'start') {
        S.game = p.game;
        orientForUser(p.game.headers);
        S.opening = p.opening;
        S.total = p.total;
        renderAll();
        playSound('game-start');
      } else if (p.phase === 'step') {
        S.positions[p.i] = p.pos;
        if (p.grade) S.grades[p.i] = p.grade;
        $('progressBar').style.width = ((p.i + 1) / S.total) * 100 + '%';
        $('progressText').textContent = `Analyse… ${p.i + 1} / ${S.total} positions`;
        const near = S.cur.line === 'main' && (S.cur.i === p.i || S.cur.i === p.i + 1);
        renderAll({ board: near });
      }
    });
    if (token !== S.token) return;
    const fresh = !S.game;
    Object.assign(S, { game: res.game, positions: res.positions, grades: res.grades, result: res, opening: res.opening, analysing: false });
    if (fresh) orientForUser(res.game.headers); // (si l'utilisateur a déjà retourné l'échiquier pendant l'analyse, on garde son choix)
    $('progressBar').style.width = '100%';
    $('progressText').textContent = res.cached
      ? `Analyse enregistrée · ${res.engine}`
      : `Analyse terminée en ${res.seconds} s · ${res.engine}`;
    const g = S.games.find((x) => x.id === s.id);
    if (g && !g.analysed) { g.analysed = true; renderGames(); }
    if (res.cached) playSound('game-start');
    renderAll();
  } catch (e) {
    if (token !== S.token || e.cancelled) return;
    S.analysing = false;
    $('progressText').textContent = '';
    banner(e.message);
  }
}

// ================================================================= nœuds et navigation
function mainNode(p) {
  if (!S.game) return null;
  return {
    line: 'main', i: p, fen: S.game.fens[p], move: S.game.moves[p - 1] || null,
    pos: S.positions[p] || null, grade: S.grades[p - 1] || null,
    parentFen: p > 0 ? S.game.fens[p - 1] : null, parentPos: p > 0 ? S.positions[p - 1] || null : null,
  };
}

function nodeAt(cur) {
  if (cur.line === 'main' || !S.variation) return mainNode(cur.i);
  const v = S.variation;
  const n = v.nodes[cur.i - 1];
  const parent = cur.i === 1 ? mainNode(v.from) : v.nodes[cur.i - 2];
  return { line: 'var', i: cur.i, ...n, parentFen: parent.fen, parentPos: parent.pos };
}
const curNode = () => nodeAt(S.cur);
const lastPly = () => (S.game ? S.game.fens.length - 1 : 0);

function setCursor(cur, { anim = true, sound = true } = {}) {
  if (!S.game) return;
  const old = curNode();
  S.cur = cur;
  S.sel = null;
  const nw = curNode();
  renderAll();
  if (!old || !nw || old.fen === nw.fen) return;
  if (nw.move && nw.parentFen === old.fen) {
    if (anim) animateMove(nw.move, false);
    if (sound) playMoveSound(nw.move);
    if (sound && nw.line === 'main' && nw.i === lastPly() && /^(1-0|0-1|1\/2-1\/2)$/.test(S.game.headers.Result || '')) setTimeout(() => playSound('game-end'), 250);
  } else if (old.move && old.parentFen === nw.fen) {
    if (anim) animateMove(old.move, true);
    if (sound) playSound('move-self');
  } else if (sound && nw.move) {
    playMoveSound(nw.move);
  }
}

function goMain(p) { if (S.game) setCursor({ line: 'main', i: Math.max(0, Math.min(lastPly(), p)) }); }

function next() {
  if (!S.game) return;
  if (S.cur.line === 'var') { if (S.cur.i < S.variation.nodes.length) setCursor({ line: 'var', i: S.cur.i + 1 }); }
  else goMain(S.cur.i + 1);
}

function prev() {
  if (!S.game) return;
  if (S.cur.line === 'var') setCursor(S.cur.i > 1 ? { line: 'var', i: S.cur.i - 1 } : { line: 'main', i: S.variation.from });
  else goMain(S.cur.i - 1);
}

// ================================================================= coups joués sur l'échiquier
function userMove(uci, { anim = true } = {}) {
  const node = curNode();
  if (!node) return;
  const g = new Chess(node.fen);
  let mv;
  try { mv = g.move(uciMove(uci)); } catch { return; }
  const move = { san: mv.san, fr: sanFr(mv.san), uci: mv.from + mv.to + (mv.promotion || ''), from: mv.from, to: mv.to, color: mv.color, piece: mv.piece, captured: mv.captured || null, num: +node.fen.split(' ')[5] };

  // Coup identique à la partie / à la variante : on avance simplement.
  if (S.cur.line === 'main' && S.game.moves[S.cur.i]?.uci === move.uci) return setCursor({ line: 'main', i: S.cur.i + 1 }, { anim });
  if (S.cur.line === 'var' && S.variation.nodes[S.cur.i]?.move.uci === move.uci) return setCursor({ line: 'var', i: S.cur.i + 1 }, { anim });

  const n = { fen: g.fen(), move, pos: null, grade: null, pending: true };
  if (S.cur.line === 'main') {
    S.variation = { from: S.cur.i, nodes: [n] };
  } else {
    S.variation.nodes.splice(S.cur.i);
    S.variation.nodes.push(n);
  }
  setCursor({ line: 'var', i: S.variation.nodes.indexOf(n) + 1 }, { anim });
  const elo = +(move.color === 'w' ? S.game.headers.WhiteElo : S.game.headers.BlackElo) || null;
  Native.call('grade', { fen: node.fen, uci: move.uci, elo, prevMove: node.move, options: options() })
    .then((r) => {
      n.grade = r.grade; n.pos = r.after; n.pending = false;
      if (node.line === 'var' && !node.pos) { const p = S.variation.nodes[node.i - 1]; if (p) p.pos = r.before; }
      renderAll({ board: curNode()?.fen === n.fen });
    })
    .catch((e) => { n.pending = false; n.error = e.message; renderAll(); });
}

function exitVariation() {
  if (!S.variation) return;
  const from = S.variation.from;
  S.variation = null;
  setCursor({ line: 'main', i: from }, { sound: false });
}

// ================================================================= rendu
function renderAll(o = {}) {
  if (o.board !== false) renderBoard();
  renderHeader();
  renderEvalBar();
  renderPlayers();
  renderComment();
  renderLines();
  renderSummary();
  renderVariation();
  renderMoves();
  drawGraph();
  globalThis.dispatchEvent(new Event('app-render'));
}

function renderHeader() {
  const h = S.game?.headers;
  if (!h) { $('gameInfo').textContent = S.summary ? `${S.summary.me.name} – ${S.summary.opp.name}` : ''; $('opening').textContent = ''; return; }
  const date = h.Date && !h.Date.includes('?') ? h.Date.split('.').reverse().join('/') : '';
  $('gameInfo').textContent = [`${h.White} – ${h.Black}`, h.Result, date, h.Termination].filter((x) => x && x !== '*').join('  ·  ');
  $('opening').textContent = S.opening ? `📖 ${S.opening.eco} · ${S.opening.name}` : '';
}

function squareXY(sq) {
  const file = sq.charCodeAt(0) - 97, rank = +sq[1];
  return [(S.flipped ? 7 - file : file) + 0.5, (S.flipped ? rank - 1 : 8 - rank) + 0.5];
}

function pieceEl(ch) {
  const color = ch === ch.toUpperCase() ? 'w' : 'b';
  const type = ch.toLowerCase();
  const set = $('pieceSet').value;
  const glyph = () => { const p = document.createElement('span'); p.className = 'pc ' + color; p.textContent = GLYPH[type]; return p; };
  if (set === 'unicode') return glyph();
  const img = document.createElement('img');
  img.className = 'pimg';
  img.alt = color + type;
  img.draggable = false;
  img.src = `https://images.chesscomfiles.com/chess-themes/pieces/${set}/150/${color}${type}.png`;
  img.onerror = () => img.replaceWith(glyph());
  return img;
}

function renderBoard() {
  const node = curNode();
  const fen = node ? node.fen : new Chess().fen();
  const rows = fen.split(' ')[0].split('/').map((r) => r.replace(/\d/g, (d) => '.'.repeat(+d)));
  const last = node?.move;
  const grade = node?.grade;
  let dests = new Map();
  if (S.sel) {
    for (const m of new Chess(fen).moves({ square: S.sel, verbose: true })) dests.set(m.to, !!m.captured);
  }
  if (ANN.fen !== fen) { ANN.fen = fen; ANN.marks.clear(); ANN.arrows.clear(); }
  const board = $('board');
  board.innerHTML = '';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const fr = S.flipped ? 7 - r : r, fc = S.flipped ? 7 - c : c;
      const name = 'abcdefgh'[fc] + (8 - fr);
      const sq = document.createElement('div');
      sq.className = 'sq ' + ((fr + fc) % 2 === 0 ? 'l' : 'd');
      sq.dataset.sq = name;
      if (last && (name === last.from || name === last.to)) sq.classList.add('hl');
      if (S.sel === name) sq.classList.add('sel');
      if (ANN.marks.has(name)) { const c = ANN_COLORS[ANN.marks.get(name)].sq; sq.style.backgroundImage = `linear-gradient(${c},${c})`; }
      const ch = rows[fr][fc];
      if (ch !== '.') sq.appendChild(pieceEl(ch));
      if (dests.has(name)) sq.insertAdjacentHTML('beforeend', dests.get(name) ? '<span class="ring-move"></span>' : '<span class="dot-move"></span>');
      if (c === 0) sq.insertAdjacentHTML('beforeend', `<span class="coord rank">${8 - fr}</span>`);
      if (r === 7) sq.insertAdjacentHTML('beforeend', `<span class="coord file">${'abcdefgh'[fc]}</span>`);
      if (last && grade && name === last.to) {
        const k = CLS[grade.cls];
        sq.insertAdjacentHTML('beforeend', `<span class="badge gi" title="${k.label}">${k.svg}</span>`);
      }
      board.appendChild(sq);
    }
  }
  const svg = $('arrows');
  svg.querySelectorAll('line, .ann').forEach((l) => l.remove());
  const best = node?.pos?.lines?.[0]?.uci;
  if ($('showArrow').checked && best && !S.sel) {
    const [x1, y1] = squareXY(best.slice(0, 2));
    const [x2, y2] = squareXY(best.slice(2, 4));
    const len = Math.hypot(x2 - x1, y2 - y1), k = (len - 0.35) / len;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1); line.setAttribute('y1', y1);
    line.setAttribute('x2', x1 + (x2 - x1) * k); line.setAttribute('y2', y1 + (y2 - y1) * k);
    line.setAttribute('stroke', 'rgba(80,190,90,0.85)');
    line.setAttribute('stroke-width', '0.18');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('marker-end', 'url(#headBest)');
    svg.appendChild(line);
  }
  drawAnnArrows();
}

// ================================================================= annotations (clic droit, comme sur chess.com)
// Clic droit sur une case : la colorer. Clic droit maintenu en glissant : une flèche.
// Maj = vert, Ctrl = bleu, Alt = jaune. Clic gauche sur l'échiquier ou changement de position : tout s'efface.
const ANN_COLORS = {
  r: { sq: 'rgba(235,97,80,0.8)', ar: 'rgba(255,170,0,0.8)' },
  g: { sq: 'rgba(172,206,89,0.8)', ar: 'rgba(159,207,63,0.8)' },
  b: { sq: 'rgba(82,176,220,0.8)', ar: 'rgba(72,193,249,0.8)' },
  y: { sq: 'rgba(246,246,105,0.8)', ar: 'rgba(240,210,60,0.85)' },
};
const ANN = { fen: null, marks: new Map(), arrows: new Map() };
let annDrag = null;
const annColor = (e) => (e.shiftKey ? 'g' : e.ctrlKey ? 'b' : e.altKey ? 'y' : 'r');

function annArrowEl(from, to, color, preview) {
  const NS = 'http://www.w3.org/2000/svg';
  const [x1, y1] = squareXY(from), [x2, y2] = squareXY(to);
  const dx = x2 - x1, dy = y2 - y1;
  const knight = (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
  // Cavalier : flèche en L (d'abord le grand côté), sinon flèche droite.
  const pts = knight ? (Math.abs(dy) === 2 ? [[x1, y1], [x1, y2], [x2, y2]] : [[x1, y1], [x2, y1], [x2, y2]]) : [[x1, y1], [x2, y2]];
  const W = 0.2, HEAD = 0.42, HW = 0.27;
  const [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1];
  const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux;
  const tip = [bx - ux * 0.08, by - uy * 0.08], base = [tip[0] - ux * HEAD, tip[1] - uy * HEAD];
  const body = pts.slice(0, -1).map(([x, y], i) => (i === 0 ? [x + (pts[1][0] - x) / Math.hypot(pts[1][0] - x, pts[1][1] - y) * 0.15, y + (pts[1][1] - y) / Math.hypot(pts[1][0] - x, pts[1][1] - y) * 0.15] : [x, y]));
  body.push(base);
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'ann');
  if (preview) g.setAttribute('opacity', '0.75');
  const pl = document.createElementNS(NS, 'polyline');
  pl.setAttribute('points', body.map((p) => p.join(',')).join(' '));
  pl.setAttribute('fill', 'none');
  pl.setAttribute('stroke', ANN_COLORS[color].ar);
  pl.setAttribute('stroke-width', W);
  pl.setAttribute('stroke-linejoin', 'miter');
  const head = document.createElementNS(NS, 'polygon');
  head.setAttribute('points', [tip, [base[0] + nx * HW, base[1] + ny * HW], [base[0] - nx * HW, base[1] - ny * HW]].map((p) => p.join(',')).join(' '));
  head.setAttribute('fill', ANN_COLORS[color].ar);
  g.append(pl, head);
  return g;
}

function drawAnnArrows() {
  const svg = $('arrows');
  svg.querySelectorAll('.ann').forEach((l) => l.remove());
  for (const [k, color] of ANN.arrows) svg.appendChild(annArrowEl(k.slice(0, 2), k.slice(2, 4), color));
  if (annDrag && annDrag.to && annDrag.to !== annDrag.from) svg.appendChild(annArrowEl(annDrag.from, annDrag.to, annDrag.color, true));
}

function annClear() {
  if (!ANN.marks.size && !ANN.arrows.size) return false;
  ANN.marks.clear(); ANN.arrows.clear();
  return true;
}

function renderEvalBar() {
  const e = curNode()?.pos?.eval;
  $('evalbar').classList.toggle('flipped', S.flipped);
  $('evalfill').style.height = (e ? wp(e.v) : 50) + '%';
  const t = $('evaltext');
  t.textContent = e ? fmt(e).replace('+', '') : '';
  t.classList.toggle('white-adv', !!e && e.v >= 0);
}

function renderPlayers() {
  const h = S.game?.headers;
  const sum = S.result?.summary;
  const make = (c) => {
    if (!h) return '';
    const el = document.createElement('span');
    el.textContent = (c === 'w' ? '⚪ ' : '⚫ ') + (c === 'w' ? h.White : h.Black);
    const elo = c === 'w' ? h.WhiteElo : h.BlackElo;
    if (elo) el.insertAdjacentHTML('beforeend', ` <span class="elo">(${esc(elo)})</span>`);
    if (sum?.accuracy[c] != null) el.insertAdjacentHTML('beforeend', `<span class="acc">Précision ${sum.accuracy[c]} %</span>`);
    if (sum?.elo[c]) el.insertAdjacentHTML('beforeend', `<span class="acc" title="Elo estimé sur cette partie">≈ ${sum.elo[c]} Elo</span>`);
    return el;
  };
  $('playerTop').replaceChildren(make(S.flipped ? 'w' : 'b'));
  $('playerBottom').replaceChildren(make(S.flipped ? 'b' : 'w'));
}

function renderComment() {
  const el = $('comment');
  const node = curNode();
  $('askClaude').disabled = !node?.move || !node.parentPos;
  $('playBest').disabled = !node?.pos?.lines?.length && !node?.parentPos?.lines?.length;
  if (!node) {
    el.innerHTML = '<div class="head"><b>Choisis une partie</b></div><div class="sub">Onglet « Parties », ou le bouton vert sur une partie terminée de chess.com.</div>';
    return;
  }
  const mv = node.move;
  if (!mv) {
    el.innerHTML = `<div class="head"><b>Position de départ</b></div>${S.opening ? `<div class="sub">Ouverture : ${esc(S.opening.name)}</div>` : ''}`;
    return;
  }
  const label = `<b>${mv.num}${mv.color === 'w' ? '.' : '...'} ${esc(mv.fr || sanFr(mv.san))}</b>`;
  const g = node.grade;
  if (!g) {
    el.innerHTML = `<div class="head">${label}${node.line === 'var' ? ' <span class="muted">(ton coup)</span>' : ''}</div><div class="sub muted">${node.error ? esc(node.error) : 'Analyse en cours…'}</div>`;
    return;
  }
  const k = CLS[g.cls];
  let html = `<div class="head">${label} <span class="gi-i">${k.svg}</span><b style="color:${k.color}">${k.label}</b><span class="muted">· ${fmt(node.pos?.eval)}${node.line === 'var' ? ' · ton coup' : ''}</span></div>`;
  html += `<div class="sub">${esc(g.comment.title)}</div>`;
  for (const l of g.comment.lines) html += `<div class="sub">${esc(l)}</div>`;
  el.innerHTML = html;
}

function renderLines() {
  const el = $('lines');
  const node = curNode();
  const pos = node?.pos;
  if (!pos) { el.innerHTML = ''; return; }
  if (pos.terminal) { el.innerHTML = `<div class="ln"><span class="pv">${pos.terminal === 'mate' ? 'Échec et mat.' : 'Partie nulle.'}</span></div>`; return; }
  const src = pos.source === 'cloud' ? `☁ Analyse cloud Lichess · prof. ${pos.depth}`
    : pos.source === 'tablebase' ? '📚 Tables de finales Lichess (résultat exact)'
    : `💻 ${S.engine || 'Stockfish'} · prof. ${pos.depth}`;
  el.innerHTML = pos.lines.map((l) => `<div class="ln"><span class="sc ${l.v >= 0 ? 'w' : ''}">${fmt(l)}</span><span class="pv" title="${esc(pvLine(pos.fen, l.pv, 20))}">${esc(pvLine(pos.fen, l.pv, 10))}</span></div>`).join('')
    + `<div class="src">${src}</div>`;
}

function renderSummary() {
  const el = $('summary');
  const sum = S.result?.summary;
  if (!S.game || !S.grades.some(Boolean)) { el.innerHTML = ''; return; }
  // pendant l'analyse : on compte ce qui est déjà classé
  const counts = { w: {}, b: {} };
  S.grades.forEach((gr, i) => { if (gr) { const c = S.game.moves[i].color; counts[c][gr.cls] = (counts[c][gr.cls] || 0) + 1; } });
  const h = S.game.headers;
  const box = (c) => `<div class="acc-box"><div class="name">${c === 'w' ? '⚪' : '⚫'} ${esc(c === 'w' ? h.White : h.Black)}</div>
    <div class="val">${sum?.accuracy[c] != null ? sum.accuracy[c] : '…'}</div><div class="elo">${sum?.elo[c] ? '≈ ' + sum.elo[c] + ' Elo estimé' : '&nbsp;'}</div></div>`;
  let html = `<div class="acc-row">${box('w')}${box('b')}</div><div class="counts">`;
  for (const key of Object.keys(CLS)) {
    if (key === 'forced') continue; // comme chess.com : pas de ligne « Forcé » dans le résumé
    const k = CLS[key];
    const n = (c) => counts[c][key] || 0;
    const cell = (c) => `<span class="n${n(c) ? ' click' : ' zero'}" data-c="${c}" data-k="${key}" title="${n(c) ? 'Aller au coup' : ''}">${n(c)}</span>`;
    html += `<div class="count"><span class="gi-i">${k.svg}</span><span class="lbl">${k.short || k.label}</span>${cell('w')}${cell('b')}</div>`;
  }
  el.innerHTML = html + '</div>';
  el.querySelectorAll('.n.click').forEach((x) => x.addEventListener('click', () => jumpTo(x.dataset.c, x.dataset.k)));
}

/** « Gaffe : 2 » → va au prochain coup de ce type pour ce joueur (en boucle). */
function jumpTo(color, cls) {
  const idx = S.grades.map((g, i) => (g && g.cls === cls && S.game.moves[i].color === color ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return;
  const curMove = S.cur.line === 'main' ? S.cur.i - 1 : -1;
  const nxt = idx.find((i) => i > curMove) ?? idx[0];
  S.variation = null;
  setCursor({ line: 'main', i: nxt + 1 }, { anim: false });
}

function renderVariation() {
  const el = $('variation');
  const v = S.variation;
  if (!v) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const parts = v.nodes.map((n, k) => {
    const m = n.move;
    const pre = m.color === 'w' ? `${m.num}. ` : k === 0 ? `${m.num}... ` : '';
    const sym = n.grade ? `<span class="gi-s" title="${CLS[n.grade.cls].label}">${CLS[n.grade.cls].svg}</span>` : n.pending ? '<span class="muted">…</span>' : '';
    return `<span class="vm${S.cur.line === 'var' && S.cur.i === k + 1 ? ' cur' : ''}" data-k="${k + 1}">${pre}${esc(m.fr)}${sym}</span>`;
  });
  const m0 = v.nodes[0].move;
  el.innerHTML = `<div class="vh"><span>Ta variante (à partir de ${m0.num}${m0.color === 'w' ? '.' : '...'})</span><button id="exitVar">↩ Revenir à la partie</button></div>${parts.join(' ')}`;
  el.querySelectorAll('.vm').forEach((x) => x.addEventListener('click', () => setCursor({ line: 'var', i: +x.dataset.k })));
  $('exitVar').onclick = exitVariation;
}

function renderMoves() {
  const el = $('moves');
  el.innerHTML = '';
  if (!S.game) { el.innerHTML = '<div class="empty" style="grid-column:1/-1">Aucun coup.</div>'; return; }
  let cur = null;
  S.game.moves.forEach((m, i) => {
    if (m.color === 'w' || i === 0) {
      el.insertAdjacentHTML('beforeend', `<div class="num">${m.num}.</div>`);
      if (m.color === 'b') el.insertAdjacentHTML('beforeend', '<div></div>');
    }
    const cell = document.createElement('div');
    const isCur = S.cur.line === 'main' && S.cur.i === i + 1;
    cell.className = 'mv' + (isCur ? ' cur' : '');
    const san = document.createElement('span');
    san.textContent = m.fr || sanFr(m.san);
    cell.appendChild(san);
    const g = S.grades[i];
    if (g && g.cls !== 'good') {
      const k = CLS[g.cls];
      cell.insertAdjacentHTML('beforeend', `<span class="sym gi-s" title="${k.label}">${k.svg}</span>`);
    }
    cell.addEventListener('click', () => { S.variation = null; setCursor({ line: 'main', i: i + 1 }); });
    el.appendChild(cell);
    if (isCur) cur = cell;
  });
  if (cur) {
    const top = cur.offsetTop;
    if (top < el.scrollTop) el.scrollTop = top - 4;
    else if (top + cur.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = top + cur.offsetHeight - el.clientHeight + 4;
  }
}

function drawGraph() {
  const c = $('graph');
  if (!c.clientWidth) return;
  const dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth, h = c.clientHeight || 64;
  c.width = w * dpr; c.height = h * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#403d39';
  ctx.fillRect(0, 0, w, h);
  const n = S.game ? S.game.fens.length : 0;
  if (n < 2) return;
  const x = (i) => (i / (n - 1)) * w;
  const y = (i) => h - (wp(Math.max(-1500, Math.min(1500, S.positions[i].eval.v))) / 100) * h;
  let k = 0;
  while (k < n && S.positions[k]) k++;
  if (k >= 1) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < k; i++) ctx.lineTo(x(i), y(i));
    ctx.lineTo(x(k - 1), h);
    ctx.closePath();
    ctx.fillStyle = '#f0f0f0';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(128,128,128,.6)';
  ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
  S.grades.forEach((g, i) => {
    if (!g || !(BAD.includes(g.cls) || g.cls === 'brilliant' || g.cls === 'great') || !S.positions[i + 1]) return;
    ctx.fillStyle = CLS[g.cls].color;
    ctx.beginPath(); ctx.arc(x(i + 1), y(i + 1), 3.5, 0, Math.PI * 2); ctx.fill();
  });
  const p = S.cur.line === 'main' ? S.cur.i : S.variation.from;
  ctx.strokeStyle = '#5fa8e8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x(p), 0); ctx.lineTo(x(p), h); ctx.stroke();
}

// ================================================================= souris : cliquer ou glisser une pièce
function squareAt(clientX, clientY) {
  const r = $('board').getBoundingClientRect();
  const c = Math.floor(((clientX - r.left) / r.width) * 8), row = Math.floor(((clientY - r.top) / r.height) * 8);
  if (c < 0 || c > 7 || row < 0 || row > 7) return null;
  const file = S.flipped ? 7 - c : c, rank = S.flipped ? row + 1 : 8 - row;
  return 'abcdefgh'[file] + rank;
}

function tryMove(from, to) {
  const node = curNode();
  if (!node) return false;
  const g = new Chess(node.fen);
  const m = g.moves({ square: from, verbose: true }).find((x) => x.to === to);
  if (!m) return false;
  userMove(from + to + (m.promotion ? 'q' : ''), { anim: false });
  return true;
}

let drag = null;
$('board').addEventListener('contextmenu', (e) => e.preventDefault());
$('board').addEventListener('pointerdown', (e) => {
  if (e.button === 2 && e.pointerType === 'mouse') {
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    e.preventDefault();
    if (drag) { drag.ghost.remove(); drag.sqEl.classList.remove('dragging-from'); drag = null; }
    annDrag = { from: sq, to: sq, color: annColor(e) };
    return;
  }
  if (e.button === 0 && annClear()) renderBoard();
  const node = curNode();
  if (!node || e.button !== 0) return;
  const sq = squareAt(e.clientX, e.clientY);
  if (!sq) return;
  const g = new Chess(node.fen);
  if (S.sel && S.sel !== sq && tryMove(S.sel, sq)) return;
  const p = g.get(sq);
  if (p && p.color === g.turn()) {
    S.sel = sq;
    renderBoard();
    const sqEl = document.querySelector(`#board [data-sq="${sq}"]`);
    const pieceNode = sqEl?.querySelector('.pimg, .pc');
    if (pieceNode) {
      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.appendChild(pieceNode.cloneNode(true));
      ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
      ghost.style.display = 'none';
      document.body.appendChild(ghost);
      drag = { from: sq, ghost, sqEl, x: e.clientX, y: e.clientY, moved: false };
    }
  } else if (S.sel) {
    S.sel = null;
    renderBoard();
  }
});
window.addEventListener('pointermove', (e) => {
  if (annDrag) {
    const to = squareAt(e.clientX, e.clientY) || annDrag.to;
    if (to !== annDrag.to) { annDrag.to = to; drawAnnArrows(); }
    return;
  }
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) {
    drag.moved = true;
    drag.ghost.style.display = '';
    drag.sqEl.classList.add('dragging-from');
  }
  drag.ghost.style.left = e.clientX + 'px';
  drag.ghost.style.top = e.clientY + 'px';
});
window.addEventListener('pointerup', (e) => {
  if (annDrag && e.button === 2) {
    const { from, color } = annDrag;
    const to = squareAt(e.clientX, e.clientY);
    annDrag = null;
    if (to === from) {
      if (ANN.marks.get(from) === color) ANN.marks.delete(from); else ANN.marks.set(from, color);
    } else if (to) {
      const k = from + to;
      if (ANN.arrows.get(k) === color) ANN.arrows.delete(k); else ANN.arrows.set(k, color);
    }
    renderBoard();
    return;
  }
  if (!drag) return;
  const d = drag;
  drag = null;
  d.ghost.remove();
  d.sqEl.classList.remove('dragging-from');
  if (!d.moved) return; // simple clic : la pièce reste sélectionnée
  const to = squareAt(e.clientX, e.clientY);
  if (!to || to === d.from || !tryMove(d.from, to)) renderBoard();
});

// ================================================================= animations
const ANIM_MS = 150;
function rookCastle(mv) {
  if (!mv.san.startsWith('O-O')) return null;
  const r = mv.color === 'w' ? '1' : '8';
  return mv.san.startsWith('O-O-O') ? ['a' + r, 'd' + r] : ['h' + r, 'f' + r];
}
function slide(from, to) {
  const sqEl = document.querySelector(`#board [data-sq="${to}"]`);
  const piece = sqEl && sqEl.querySelector('.pimg, .pc');
  if (!piece || !piece.animate) return;
  const size = $('board').clientWidth / 8;
  const [x1, y1] = squareXY(from), [x2, y2] = squareXY(to);
  sqEl.style.zIndex = 5;
  const a = piece.animate([{ transform: `translate(${(x1 - x2) * size}px, ${(y1 - y2) * size}px)` }, { transform: 'translate(0,0)' }],
    { duration: ANIM_MS, easing: 'cubic-bezier(.2,.8,.4,1)' });
  a.onfinish = a.oncancel = () => { sqEl.style.zIndex = ''; };
}
function animateMove(mv, backward) {
  if (!mv || !$('animate').checked) return;
  const rook = rookCastle(mv);
  if (backward) { slide(mv.to, mv.from); if (rook) slide(rook[1], rook[0]); }
  else { slide(mv.from, mv.to); if (rook) slide(rook[0], rook[1]); }
}

// ================================================================= sons (sons par défaut de chess.com)
const SOUND_URL = 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/';
const soundCache = {};
function playSound(name) {
  if (!$('sound').checked) return;
  globalThis.__sons?.playFile(name);
}
function playMoveSound(mv) {
  const mine = (mv.color === 'w') !== S.flipped;
  if (/[+#]$/.test(mv.san)) playSound(mine ? 'move-self-check' : 'move-opponent-check');
  else if (mv.san.includes('=')) playSound('promote');
  else if (mv.san.startsWith('O-O')) playSound('castle');
  else if (mv.captured) playSound('capture');
  else playSound(mine ? 'move-self' : 'move-opponent');
}

// ================================================================= « Demander à Claude »
async function askClaude() {
  const node = curNode();
  if (!node?.move || !node.parentPos) return;
  const h = S.game.headers;
  const mv = node.move;
  const before = node.parentPos;
  const g = node.grade;
  const camp = mv.color === 'w' ? 'Blancs' : 'Noirs';
  const lineTxt = (l, fen) => `${fmt(l)} : ${pvLine(fen, l.pv, 12, false)}`;
  const parts = [
    `Je joue aux échecs et j'analyse une de mes parties (${h.White} ${h.WhiteElo ? '(' + h.WhiteElo + ')' : ''} contre ${h.Black} ${h.BlackElo ? '(' + h.BlackElo + ')' : ''}, ${h.TimeControl ? 'cadence ' + h.TimeControl : ''}).`,
    `Explique-moi simplement, comme à un joueur de club, ce qui se passe dans cette position : pourquoi le coup joué est ${g ? ARTICLE[g.cls] : 'discutable'}, quelle est l'idée du meilleur coup, et quel plan suivre ensuite.`,
    '',
    `Position avant le coup (FEN) : ${before.fen}`,
    `Trait : ${camp}`,
    S.opening ? `Ouverture : ${S.opening.eco} ${S.opening.name}` : null,
    `Coup joué : ${mv.num}${mv.color === 'w' ? '.' : '...'} ${mv.san} (notation française ${mv.fr}, UCI ${mv.uci})${g ? ` — classé « ${CLS[g.cls].label} », perte de ${g.loss} % de chances de gain` : ''}`,
    '',
    `Lignes de Stockfish avant le coup (${before.source === 'cloud' ? 'analyse cloud Lichess, profondeur ' + before.depth : before.source === 'tablebase' ? 'tables de finales' : 'profondeur ' + before.depth}, scores du point de vue des Blancs) :`,
    ...before.lines.map((l, k) => `${k + 1}) ${lineTxt(l, before.fen)}`),
    before.played && before.lines[0]?.uci !== mv.uci ? `Coup joué) ${lineTxt(before.played, before.fen)}` : null,
    node.pos?.eval ? `Évaluation après le coup : ${fmt(node.pos.eval)}` : null,
    g?.comment ? `Commentaire automatique : ${g.comment.title} ${g.comment.lines.join(' ')}` : null,
  ].filter((x) => x !== null);
  const text = parts.join('\n');
  try {
    await navigator.clipboard.writeText(text);
    toast('Question copiée ! Colle-la (Ctrl+V / ⌘V) dans claude.ai, qui vient de s’ouvrir.');
    window.open('https://claude.ai/new', '_blank');
  } catch {
    banner('Impossible de copier automatiquement. Voici la question :\n\n' + text);
  }
}

function playBest() {
  const node = curNode();
  if (!node) return;
  // Après un coup raté : on revient avant ce coup et on joue le meilleur. Sinon : meilleur coup de la position.
  if (node.grade && !['best', 'book', 'brilliant', 'great'].includes(node.grade.cls) && node.parentPos?.lines?.[0]) {
    prev();
    setTimeout(() => userMove(node.parentPos.lines[0].uci), 200);
  } else if (node.pos?.lines?.[0]) {
    userMove(node.pos.lines[0].uci);
  }
}

// ================================================================= événements
$('first').onclick = () => { S.variation = S.variation; goMain(0); };
$('prev').onclick = prev;
$('next').onclick = next;
$('last').onclick = () => goMain(lastPly());
$('flip').onclick = () => { S.flipped = !S.flipped; renderAll(); };
$('askClaude').onclick = askClaude;
$('playBest').onclick = playBest;
$('loadGames').onclick = () => loadGames();
$('username').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadGames(); });
$('loadLink').onclick = () => { const u = $('linkInput').value.trim(); if (u) openLink(u); };
for (const id of ['fText', 'fTc', 'fRes']) $(id).addEventListener('input', () => { S.shown = 150; renderGames(); });
$('reanalyse').onclick = () => { if (S.summary) openGame(S.summary, { force: true, user: S.gameUser }); };
$('bannerClose').onclick = () => banner(null);
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));
$('graph').addEventListener('click', (e) => {
  const n = S.game ? S.game.fens.length : 0;
  if (n > 1) { S.variation = null; setCursor({ line: 'main', i: Math.round((e.offsetX / e.currentTarget.clientWidth) * (n - 1)) }, { anim: false }); }
});
let wheelAcc = 0;
$('boardBox').addEventListener('wheel', (e) => {
  e.preventDefault();
  wheelAcc += e.deltaY;
  if (Math.abs(wheelAcc) >= 60) { (wheelAcc > 0 ? next : prev)(); wheelAcc = 0; }
}, { passive: false });
document.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  if (e.key === 'ArrowLeft') { prev(); e.preventDefault(); }
  else if (e.key === 'ArrowRight') { next(); e.preventDefault(); }
  else if (e.key === 'Home') goMain(0);
  else if (e.key === 'End') goMain(lastPly());
  else if (e.key === 'f') { S.flipped = !S.flipped; renderAll(); }
  else if (e.key === 'Escape') { S.sel = null; renderBoard(); }
});
window.addEventListener('resize', drawGraph);

const SETTINGS = ['depth', 'pieceSet', 'useCloud', 'useTb', 'showArrow', 'sound', 'animate'];
for (const id of SETTINGS) {
  $(id).addEventListener('change', () => {
    const el = $(id);
    chrome.storage.local.set({ ['set_' + id]: el.type === 'checkbox' ? el.checked : el.value });
    if (['pieceSet', 'showArrow'].includes(id)) renderBoard();
  });
}

// ================================================================= démarrage
async function main() {
  const saved = await chrome.storage.local.get(null);
  for (const id of SETTINGS) {
    const v = saved['set_' + id];
    if (v === undefined) continue;
    if ($(id).type === 'checkbox') $(id).checked = v; else $(id).value = v;
  }
  if (saved.username) { $('username').value = saved.username; S.user = saved.username; }
  renderAll();

  try {
    const hello = await Native.call('hello');
    globalThis.__mark?.('moteur connecté');
    S.engine = hello.engine;
    setStatus(`${hello.engine} · ${hello.threads} cœurs`, 'ok');
    $('engineInfo').textContent = `Moteur : ${hello.engine}, ${hello.threads} cœurs sur ${hello.cores}, 3 variantes, 5 s maximum par position (comme chess.com).`;
  } catch (e) {
    onNativeDown(e.message);
    showTab('games');
    return;
  }

  const params = new URLSearchParams(location.search);
  if (params.get('user')) { $('username').value = params.get('user'); }
  if (params.get('src')) {
    showTab('analysis');
    await openLink(params.get('src'));
    if ($('username').value.trim()) loadGames();
  } else {
    showTab('games');
    if ($('username').value.trim()) loadGames(); else $('username').focus();
  }
}

main();

globalThis.__app = { S, CLS, ARTICLE, setCursor, goMain, lastPly, curNode, fmt, esc, sanFr, wp, renderAll, playBest, askClaude };
