import { GAME, lockCode, roman } from './config.js';
import { renderPuzzle } from './puzzles.js';
import { chime, shimmer, fanfare, startMusic, stopMusic, isMusicPlaying, preloadSounds } from './fx.js';
import { getPlayers, savePlayers, clearPlayers, encodeSetup, decodeSetup, roleOrder, suggestNames, gw, roleTitle, groupWord } from './players.js';
import { mapSvg } from './map.js';
import { hasGeolocation, getGeo, saveGeo, stationGeo, locate, watch, distance, warmth, mapProjector } from './geo.js';

const app = document.getElementById('app');
const HINT_DELAYS = [60, 180, 300]; // Sekunden nach Ankunft, ab denen Tipp 1/2/3 verfügbar ist

// ---------------------------------------------------------------------------
// Spielstand (pro Gerät im Browser gespeichert)
// Im Testmodus nur in der Browser-Sitzung, damit der echte Spielstand unberührt bleibt.
// ---------------------------------------------------------------------------

const PREVIEW_FLAG = 'sternenclan-preview';
const preview = (() => {
  try { return sessionStorage.getItem(PREVIEW_FLAG) === '1'; } catch { return false; }
})();
const store = preview ? sessionStorage : localStorage;
const STATE_KEY = preview ? `${GAME.storageKey}-preview` : GAME.storageKey;

const fresh = () => ({ startedAt: null, solved: {}, hints: {}, arrived: {}, read: {} });

function load() {
  try {
    return { ...fresh(), ...JSON.parse(store.getItem(STATE_KEY)) };
  } catch {
    return fresh();
  }
}

let state = load();

function save() {
  try { store.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* privater Modus */ }
}

function setPreview(on) {
  try {
    if (on) sessionStorage.setItem(PREVIEW_FLAG, '1');
    else sessionStorage.removeItem(PREVIEW_FLAG);
    sessionStorage.removeItem(`${GAME.storageKey}-preview`);
  } catch { /* egal */ }
}

const stations = GAME.stations;
const byToken = token => stations.find(s => s.token === token.toLowerCase());
const currentIndex = () => {
  const i = stations.findIndex(s => !state.solved[s.id]);
  return i === -1 ? stations.length : i;
};

// ---------------------------------------------------------------------------
// Tablet-Modus: Vollbild (ohne Adress- und Systemleisten) und Bildschirm bleibt an.
// Browser erlauben beides nur nach einem Antippen – daher beim Start und beim ersten Tippen nach dem Neuladen.
// ---------------------------------------------------------------------------

let wakeLock = null;
const gameRunning = () => !preview && (state.prepared || state.startedAt);

async function keepAwake() {
  if (!('wakeLock' in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { /* Akku-Sparmodus o. Ä. */ }
}

function immersive() {
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  keepAwake();
}

// Nach dem Neuladen mitten im Spiel: erstes Antippen holt Vollbild zurück (nur einmal, damit man es verlassen kann)
document.addEventListener('pointerdown', () => { if (gameRunning()) immersive(); }, { once: true });
// Wake Lock geht beim Wechsel in eine andere App verloren → beim Zurückkommen neu anfordern
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && gameRunning()) keepAwake();
});

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

let cleanup = [];
const onLeave = fn => cleanup.push(fn);

function route() {
  cleanup.forEach(fn => fn());
  cleanup = [];
  window.scrollTo(0, 0);

  const [, page, arg] = location.hash.split('/');
  render(page, arg);
  if (preview) drawPreviewBar(page, arg);
}

function render(page, arg) {
  if (page === 's' && arg && byToken(arg)) return gameRunning() || preview ? viewStation(byToken(arg)) : viewPasserby();
  if (page === 'intro') return viewIntro(Number(arg) || 0);
  if (page === 'scan') return viewScan();
  if (page === 'gm') return viewGM();
  if (page === 'setup' && arg) return viewSetup(arg);
  if (page === 'zeremonie') return viewCeremony(Number(arg) || 0);
  if (page === 'karte') return viewMap();
  if (page === 'witterung') return viewMap(); // alter Link, Witterung läuft jetzt auf der Karte
  return viewHome();
}

// ---------------------------------------------------------------------------
// Bausteine
// ---------------------------------------------------------------------------

// „IV 🐾 Die Grenze“ – Nummer und Name optisch getrennt (gezeichnete Pfote, damit sie golden sein kann)
const PAW_SEP = `<svg class="sep" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16.5" rx="5.2" ry="4.4"/><ellipse cx="5" cy="10.5" rx="2.2" ry="2.8" transform="rotate(-20 5 10.5)"/><ellipse cx="9.3" cy="6" rx="2.2" ry="2.9" transform="rotate(-8 9.3 6)"/><ellipse cx="14.7" cy="6" rx="2.2" ry="2.9" transform="rotate(8 14.7 6)"/><ellipse cx="19" cy="10.5" rx="2.2" ry="2.8" transform="rotate(20 19 10.5)"/></svg>`;
const stationLabel = (i, title) => `<span class="num">${roman(i + 1)}</span>${PAW_SEP}${title}`;

function trail(activeId) {
  return `<div class="trail" aria-label="Fortschritt">${stations.map(s => {
    const cls = [state.solved[s.id] && 'done', s.id === activeId && 'here'].filter(Boolean).join(' ');
    return `<span class="${cls}">${state.solved[s.id] ? '🐾' : '·'}</span>`;
  }).join('')}</div>`;
}


// ---------------------------------------------------------------------------
// Startseite
// ---------------------------------------------------------------------------

function viewHome() {
  if (!state.startedAt && !state.prepared && !preview) return viewPrepare();
  if (!state.startedAt) {
    app.innerHTML = `
      <div class="center" style="padding-top:12vh">
        <div class="chip">Für die ${groupWord('Schülerinnen', 'Schüler')} des ${GAME.clan}s</div>
        <h1>${GAME.title}</h1>
        <p class="story muted">„${GAME.prophecy}“</p>
        <p style="margin-top:32px"><a class="btn" href="#/intro" id="begin">Die Prüfung beginnen</a></p>
      </div>`;
    app.querySelector('#begin').addEventListener('click', () => { if (!preview) immersive(); });
    return;
  }

  // Während des Spiels ist die Kartenseite der Startpunkt (z. B. nach dem Neuöffnen der App)
  return viewMap();
}

// Fremdes Handy scannt eine QR-Karte (neugierige Spaziergänger): kein Spielstand → nur ein Hinweis,
// die Station wird nicht geöffnet und nichts gespeichert.
function viewPasserby() {
  app.innerHTML = `
    <div class="card center" style="margin-top:12vh">
      <div class="chip">🐾 Schnitzeljagd</div>
      <h2>Hier läuft gerade eine Schnitzeljagd!</h2>
      <p class="story">Diese Karte gehört zu einem Kindergeburtstag. Die Kinder sind heute unterwegs und suchen genau diese Karte.</p>
      <p class="story"><b>Bitte hängen lassen und nicht verraten. Danke!</b></p>
    </div>`;
}

// ---------------------------------------------------------------------------
// Einleitung
// ---------------------------------------------------------------------------

function viewIntro(step) {
  const slides = [...GAME.intro];
  const last = step >= slides.length;

  if (!last) {
    app.innerHTML = `
      <div class="card" style="margin-top:10vh">
        <div class="chip">Ein Traum von ${GAME.leader.name}</div>
        <p class="story">${slides[step]}</p>
        <div class="row" style="justify-content:flex-end;margin-top:20px">
          <a class="btn" href="#/intro/${step + 1}">Weiter</a>
        </div>
      </div>`;
    return;
  }

  app.innerHTML = `<div class="intro-view">
    <h2 class="center">Die ${groupWord('Schülerinnen', 'Schüler')} des ${GAME.clan}s</h2>
    <div class="card intro-players">
      <ul class="path">${getPlayers().map(p => {
        const r = GAME.roles[p.role];
        return `<li><span class="dot">✦</span><span><b>${p.apprentice}</b> <span class="muted">(${p.name})</span><br><small class="muted">${roleTitle(p)} – ${r.text}</small></span></li>`;
      }).join('')}</ul>
    </div>
    <div class="intro-go">
      <div class="card"><p class="story">„${GAME.prophecy}“</p></div>
      <button class="btn block" id="go">Wir sind bereit!</button>
    </div>
  </div>`;
  app.querySelector('#go').onclick = () => {
    state.startedAt = Date.now();
    save();
    location.hash = `#/s/${stations[0].token}`;
  };
}

// ---------------------------------------------------------------------------
// Station
// ---------------------------------------------------------------------------

// Jede Station in zwei Schritten, jeweils groß in der Mitte: erst die Geschichte, nach „Weiter“ die Aufgabe.
// Nach dem Lösen nur noch der Glückwunsch. Ob die Geschichte schon gelesen wurde, merkt sich der Spielstand
// (nach dem Neuladen geht es also direkt mit der Aufgabe weiter).
function viewStation(station) {
  const idx = stations.indexOf(station);
  if (!state.startedAt) state.startedAt = Date.now();
  if (!state.arrived[station.id]) state.arrived[station.id] = Date.now();
  state.read ||= {};
  save();

  const prev = stations[idx - 1];
  const skipped = !preview && prev && !state.solved[prev.id];

  app.innerHTML = `<div class="station-view">${trail(station.id)}<div class="st-stage"></div></div>`;
  const view = app.querySelector('.station-view');
  const stage = app.querySelector('.st-stage');

  const show = html => {
    view.querySelector('.trail').outerHTML = trail(station.id); // Pfote für die gerade bestandene Prüfung
    stage.innerHTML = html;
    stage.classList.remove('quiz-in');
    void stage.offsetWidth;
    stage.classList.add('quiz-in');
    window.scrollTo(0, 0);
  };

  const showStory = () => {
    show(`
      ${skipped ? `<div class="card"><p class="muted" style="margin:0">Moment! Die Prüfung „${prev.title}“ habt ihr noch nicht bestanden. Ihr könnt trotzdem weitermachen – <a href="#/s/${prev.token}" style="color:var(--gold)">oder zurückgehen</a>.</p></div>` : ''}
      <div class="card st-story">
        <div class="chip">📍 ${station.place}</div>
        <h2>${stationLabel(idx, station.title)}</h2>
        <p class="story">${station.story}</p>
        <div class="st-go"><button class="btn" id="to-task">Weiter zur Prüfung</button></div>
      </div>`);
    stage.querySelector('#to-task').onclick = () => {
      state.read[station.id] = Date.now();
      save();
      showTask();
    };
  };

  const showTask = () => {
    show(`
      <div class="card" id="puzzle"></div>
      <div id="hints"></div>
      <div class="st-links"><button class="link-btn" id="to-story">📜 Geschichte noch einmal lesen</button><div id="footer"></div></div>`);
    stage.querySelector('#to-story').onclick = showStory;
    renderHints(stage.querySelector('#hints'), station);
    renderPuzzle(stage.querySelector('#puzzle'), station, {
      footer: stage.querySelector('#footer'),
      solved: false,
      state,
      onSolved() {
        if (state.solved[station.id]) return;
        state.solved[station.id] = Date.now();
        save();
        chime();
        navigator.vibrate?.([80, 40, 160]);
        show(successBlock(station));
      },
    });
  };

  if (state.solved[station.id]) show(successBlock(station));
  else if (state.read[station.id]) showTask();
  else showStory();
}

// Erst nur Glückwunsch, Krallenzeichen und Hinweis – die Karte (mit Witterung) kommt auf der Kartenseite
function successBlock(station) {
  const next = stations[stations.indexOf(station) + 1];
  return `
    <div class="card success">
      <h2>Prüfung bestanden!</h2>
      ${station.puzzle.reason ? `<p class="success-reason">${station.puzzle.reason}</p>` : ''}
      ${station.digit != null ? `<p class="muted">Ihr habt ein Krallenzeichen erhalten:</p><div class="claw">${station.digit}</div><p class="muted">Merkt es euch gut – der SternenClan verrät es kein zweites Mal!</p>` : ''}
      ${station.next ? `<p class="story" style="margin-top:12px">${station.next}</p>` : ''}
      ${next ? '' : `<p class="story" style="margin-top:12px">Die Truhe ist offen und der Schatz des Mondsteins leuchtet! ${GAME.leader.name} ruft den ganzen Clan zusammen – es ist Zeit für eure Kriegerzeremonie.</p>`}
      <div class="stack" style="margin-top:20px">
        ${next ? scentButton(next, true) : `<a class="btn block" href="#/zeremonie">⭐ Zur Kriegerzeremonie</a>`}
      </div>
    </div>`;
}

// Führt zur Karte, auf der die Witterung gleich mitläuft
const scentButton = (target, primary = false) => (target
  ? `<a class="btn block ${primary ? '' : 'ghost'}" href="#/karte">🐾 Der Fährte folgen</a>`
  : '');

// ---------------------------------------------------------------------------
// Karte mit Witterung: heiß/kalt per GPS (ohne Kompass), dazu optional „ihr seid ungefähr hier“
// ---------------------------------------------------------------------------

function viewMap() {
  const ci = currentIndex();
  const current = stations[ci];
  const reachable = current && (ci === 0 || state.arrived[current.id]);
  const goal = current && !reachable && hasGeolocation ? stationGeo(current) : null;
  const project = hasGeolocation && GAME.showPosition && current ? mapProjector(stations) : null;

  // Hochformat: alles untereinander. Querformat (Tablet): links Karte, rechts Witterung + Knöpfe (siehe CSS)
  app.innerHTML = `<div class="map-view">
    <h2 class="center map-title">Territorium des ${GAME.clan}s</h2>
    ${goal ? `
      <div class="card scent-bar" aria-live="polite">
        <div class="scent-emoji" id="emoji">👃</div>
        <div>
          <h3 id="label">Schnuppert …</h3>
          <p class="muted" id="detail">Die Spur wird gesucht. Bleibt kurz stehen, das kann draußen einen Moment dauern.</p>
        </div>
      </div>` : ''}
    <div class="map-main">
    <div class="card map-card">${mapSvg({ stations, solved: state.solved, targetId: current?.id, compact: !!current, me: !!project })}</div>
    <p class="center muted map-legend">🐾 bestandene Prüfung · <b style="color:#c4472c">?</b> nächstes Ziel${project ? ' · <b style="color:#2b5d8a">●</b> ihr seid ungefähr hier' : ''}</p>
    </div>
    ${current && !reachable && ci > 0 ? `<div class="card map-hint"><p class="muted">Letzter Hinweis:</p><p class="story">${stations[ci - 1].next}</p></div>` : ''}
    <div class="stack">
      ${reachable ? `<a class="btn block" href="#/s/${current.token}">Weiter: ${stationLabel(ci, current.title)}</a>` : ''}
      ${current ? `<a class="btn block ${reachable ? 'ghost' : ''}" href="#/scan">📷 ${goal ? 'Spur gefunden – scannen' : 'Spur scannen'}</a>` : ''}
      ${current ? '<button class="btn ghost block" id="zoom">🗺️ Ganzes Territorium</button>' : ''}
      ${!current ? `<a class="btn block" href="#/zeremonie">⭐ Zur Kriegerzeremonie</a>` : ''}
    </div>
  </div>`;

  const svg = app.querySelector('.territory');
  app.querySelector('#zoom')?.addEventListener('click', e => {
    const whole = svg.getAttribute('viewBox') !== svg.dataset.full;
    svg.setAttribute('viewBox', whole ? svg.dataset.full : svg.dataset.focus);
    e.currentTarget.textContent = whole ? '🔍 Näher heran' : '🗺️ Ganzes Territorium';
  });

  if (!goal && !project) return;
  const me = app.querySelector('#me');
  const $ = id => app.querySelector(`#${id}`);
  let lastLevel = null;
  const stop = watch(pos => {
    if (project && pos.acc <= 60) {
      const p = project(pos);
      me.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      me.style.display = '';
    }
    if (!goal) return;
    const meters = distance(pos, goal);
    const w = warmth(meters);
    $('emoji').textContent = w.emoji;
    $('emoji').style.transform = `scale(${0.8 + w.level * 0.12})`;
    $('label').textContent = w.label;
    $('detail').textContent = pos.acc > 30
      ? `Die Witterung ist schwach (GPS ±${pos.acc} m) – kurz stehen bleiben.`
      : `noch ca. ${Math.round(meters)} m`;
    if (lastLevel != null && w.level > lastLevel) shimmer();
    if (w.level === 5 && lastLevel !== 5) navigator.vibrate?.([100, 60, 100]);
    lastLevel = w.level;
  }, () => {
    if (!goal) return;
    $('label').textContent = 'Keine Witterung';
    $('detail').textContent = 'Standort nicht verfügbar. Ist „Standort“ am Tablet eingeschaltet und für Chrome erlaubt?';
  });
  onLeave(stop);
}

function renderHints(root, station) {
  const hints = station.hints || [];
  if (!hints.length) return;

  const box = document.createElement('div');
  box.className = 'card hint-card';
  root.append(box);

  const draw = () => {
    const shown = state.hints[station.id] || 0;
    const wait = shown < hints.length
      ? preview ? 0 : Math.max(0, Math.ceil(HINT_DELAYS[Math.min(shown, HINT_DELAYS.length - 1)] - (Date.now() - state.arrived[station.id]) / 1000))
      : 0;
    box.innerHTML = `
      <h3>🌟 Rat des SternenClans</h3>
      ${hints.slice(0, shown).map(h => `<p class="hint">${h}</p>`).join('')}
      ${shown < hints.length
        ? `<button class="btn ghost block" ${wait ? 'disabled' : ''}>${wait ? `Der SternenClan antwortet in ${wait} s …` : `Um Rat bitten (${shown + 1}/${hints.length})`}</button>`
        : ''}`;
    const btn = box.querySelector('button');
    if (btn) btn.onclick = () => {
      state.hints[station.id] = shown + 1;
      save();
      shimmer();
      draw();
    };
  };

  draw();
  const timer = setInterval(() => {
    if (state.solved[station.id] || !box.isConnected) return clearInterval(timer);
    if (box.querySelector('button[disabled]')) draw();
  }, 1000);
  onLeave(() => clearInterval(timer));
}

// ---------------------------------------------------------------------------
// QR-Scanner (läuft komplett offline über jsQR)
// ---------------------------------------------------------------------------

function tokenFrom(text) {
  const m = String(text).match(/#\/s\/([a-z0-9]+)/i);
  return (m ? m[1] : String(text).trim()).toLowerCase();
}

function goToToken(text) {
  const setup = String(text).match(/#\/setup\/([\w\-~!*%.]+)/);
  if (setup) {
    location.hash = `#/setup/${setup[1]}`;
    return true;
  }
  const station = byToken(tokenFrom(text));
  if (station) location.hash = `#/s/${station.token}`;
  return !!station;
}

function viewScan() {
  app.innerHTML = `<div class="scan-view">
    <h2 class="center">Spur aufnehmen</h2>
    <div class="scanner"><video playsinline muted></video></div>
    <div class="scan-side">
    <p class="center muted" id="scanmsg">Haltet den QR-Code in den Rahmen.</p>
    <div class="card">
      <form id="manual" class="row">
        <label for="code" class="muted" style="width:100%">Kamera geht nicht? Gebt den Spurcode von der Karte ein:</label>
        <input id="code" autocomplete="off" autocapitalize="off" style="flex:1" placeholder="z. B. ab12">
        <button class="btn">Los</button>
      </form>
      <p class="feedback bad" id="manualmsg"></p>
    </div>
    <a class="btn ghost block" href="#/karte">Zurück zur Karte</a>
    </div>
  </div>`;

  app.querySelector('#manual').onsubmit = e => {
    e.preventDefault();
    if (!goToToken(app.querySelector('#code').value)) {
      app.querySelector('#manualmsg').textContent = 'Diese Spur kennt der SternenClan nicht.';
    }
  };

  const msg = app.querySelector('#scanmsg');
  startCamera(app.querySelector('video'), {
    onCode: text => {
      if (goToToken(text)) return true;
      msg.textContent = 'Das ist keine Spur des SternenClans …';
      return false;
    },
    onError: text => { msg.textContent = `${text} – nutzt den Spurcode unten.`; },
  });
}

// Kamera starten und QR-Codes lesen, bis onCode(text) true zurückgibt. Stoppt beim Verlassen der Seite.
function startCamera(video, { onCode, onError }) {
  if (!navigator.mediaDevices?.getUserMedia || !window.jsQR) {
    onError('Kamera nicht verfügbar');
    return () => {};
  }

  let stream, raf, stopped = false;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const stop = () => {
    stopped = true;
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach(t => t.stop());
  };

  const tick = () => {
    if (stopped) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      // Nicht zu stark verkleinern – sonst verschwimmen die feinen Punkte dichter QR-Codes
      const scale = Math.min(1, 1280 / video.videoWidth);
      canvas.width = video.videoWidth * scale;
      canvas.height = video.videoHeight * scale;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
      if (code?.data && onCode(code.data)) return stop();
    }
    raf = requestAnimationFrame(tick);
  };

  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
    .then(s => {
      if (stopped) return s.getTracks().forEach(t => t.stop());
      stream = s;
      video.srcObject = s;
      video.play();
      tick();
    })
    .catch(() => onError('Kein Kamerazugriff'));

  onLeave(stop);
  return stop;
}

// ---------------------------------------------------------------------------
// Vorbereitung vor dem Spiel: GPS-Punkte und Kinder per QR einlesen, dann starten
// ---------------------------------------------------------------------------

let prepFlash = '';

function applySetup(setup) {
  if (setup.players.length) savePlayers(setup.players);
  if (Object.keys(setup.geo).length) saveGeo({ ...getGeo(), ...setup.geo });
}

function viewPrepare() {
  const gpsCount = Object.keys(getGeo()).length;
  const gpsNeeded = stations.length - 1; // Station 1 ist zu Hause
  const players = getPlayers();
  const custom = players.length > 0;
  const ok = (good, text) => `<span class="${good ? 'ok' : 'warn'}">${good ? '✓' : '!'} ${text}</span>`;

  app.innerHTML = `
    <h2 class="center" style="margin-top:4vh">Vorbereitung</h2>
    <p class="center muted">Nur für die Spielleitung. Danach „Spiel starten“ und das Tablet den Kindern geben.</p>
    <div class="card prep">
      <h3>1. 📍 GPS-Punkte</h3>
      <p>${ok(gpsCount >= gpsNeeded, gpsCount ? `${gpsCount} von ${gpsNeeded} Verstecken gespeichert` : 'noch keine GPS-Punkte')}</p>
      <button class="btn ghost small" data-scan="gps">📷 GPS-QR scannen</button>
    </div>
    <div class="card prep">
      <h3>2. 🐾 Kinder</h3>
      <p>${ok(custom, custom ? `${players.length} ${players.length === 1 ? 'Kind' : 'Kinder'}` : 'noch keine Kinder')}</p>
      ${custom ? `<ul class="prep-list">${players.map(p => `<li>${esc(p.name) || '–'} · ${esc(p.apprentice)} → ${esc(p.warrior)} · ${roleTitle(p)}</li>`).join('')}</ul>` : ''}
      <button class="btn ghost small" data-scan="players">📷 Kinder-QR scannen</button>
    </div>
    <div id="prep-scan"></div>
    <p class="feedback ok center" id="prep-msg">${prepFlash}</p>
    <button class="btn block" id="start">Spiel starten</button>
    <p class="center" style="margin-top:16px"><a class="muted" href="#/gm">Spielleitung</a></p>`;
  prepFlash = '';

  const msg = app.querySelector('#prep-msg');
  let stopScan = null;
  app.querySelectorAll('[data-scan]').forEach(b => {
    b.onclick = () => {
      stopScan?.();
      const box = app.querySelector('#prep-scan');
      box.innerHTML = `
        <div class="card">
          <p class="center muted">${b.dataset.scan === 'gps' ? 'GPS-QR' : 'Kinder-QR'} in den Rahmen halten.</p>
          <div class="scanner"><video playsinline muted></video></div>
          <button class="btn ghost small" id="scan-cancel" style="margin-top:8px">Abbrechen</button>
        </div>`;
      box.scrollIntoView({ behavior: 'smooth' });
      box.querySelector('#scan-cancel').onclick = () => { stopScan?.(); box.innerHTML = ''; };
      msg.className = 'feedback center';
      msg.textContent = '';
      stopScan = startCamera(box.querySelector('video'), {
        onCode: text => {
          const m = String(text).match(/#\/setup\/([\w\-~!*%.]+)/);
          const setup = m && decodeSetup(m[1]);
          if (!setup) {
            msg.className = 'feedback bad center';
            msg.textContent = 'Das ist kein Einrichtungs-QR aus der Spielleitung.';
            return false;
          }
          applySetup(setup);
          const parts = [];
          if (setup.players.length) parts.push(`${setup.players.length} Kinder`);
          if (Object.keys(setup.geo).length) parts.push(`${Object.keys(setup.geo).length} GPS-Punkte`);
          prepFlash = `Eingelesen: ${parts.join(' und ')} ✓`;
          chime();
          setTimeout(route, 0); // nach dem Stoppen der Kamera neu zeichnen
          return true;
        },
        onError: text => {
          msg.className = 'feedback bad center';
          msg.textContent = `${text}. Alternativ den QR mit der Kamera-App scannen.`;
        },
      });
    };
  });

  app.querySelector('#start').onclick = () => {
    const missing = [];
    if (gpsCount < gpsNeeded) missing.push(gpsCount ? `nur ${gpsCount} von ${gpsNeeded} GPS-Punkten` : 'keine GPS-Punkte');
    if (!custom) missing.push('keine Kinder eingelesen');
    if (missing.length && !confirm(`Trotzdem starten? Es fehlen: ${missing.join(', ')}.`)) return;
    state.prepared = Date.now();
    save();
    immersive();
    route();
  };
}

// ---------------------------------------------------------------------------
// Kriegerzeremonie
// ---------------------------------------------------------------------------

function viewCeremony(step) {
  const order = getPlayers();
  const { name: leader, title } = GAME.leader;

  if (step >= order.length) {
    const text = `Der ${GAME.clan} ehrt seine neuen ${groupWord('Kriegerinnen', 'Krieger')}! ${order.map(p => p.warrior).join('! ')}!`;
    app.innerHTML = `
      <div class="card ceremony center reveal" style="margin-top:8vh">
        <h1>⭐ ${GAME.clan} ⭐</h1>
        <p class="story">${text}</p>
      </div>`;
    fanfare();
    return;
  }

  const p = order[step];
  const vow = `Ich, ${leader}, ${title} des ${GAME.clan}s, bitte den SternenClan, auf ${gw(p, 'diese Schülerin', 'diesen Schüler')} herabzublicken. ${gw(p, 'Sie', 'Er')} hat heute Mut, Klugheit und Treue bewiesen. ${p.apprentice}, versprichst du, das Gesetz der Krieger zu achten und deinen Clan mit deinem Leben zu beschützen?`;
  const naming = `Dann gebe ich dir mit der Kraft des SternenClans deinen Kriegernamen. ${p.apprentice}, von diesem Augenblick an wirst du ${p.warrior} heißen.`;

  app.innerHTML = `
    <div class="card ceremony" style="margin-top:6vh">
      <div class="chip">Kriegerzeremonie ${step + 1}/${order.length} · ${leader} spricht</div>
      <p class="story">${vow}</p>
      <button class="btn" id="promise">„Ich verspreche es!“</button>
      <div id="named"></div>
    </div>`;

  app.querySelector('#promise').onclick = e => {
    e.target.remove();
    fanfare();
    const named = app.querySelector('#named');
    named.innerHTML = `
      <p class="story" style="margin-top:16px">${naming}</p>
      <div class="center reveal">
        <div class="old">${p.apprentice}</div>
        <div class="name">${p.warrior}</div>
      </div>
      <a class="btn block" href="#/zeremonie/${step + 1}">${step + 1 < order.length ? gw(order[step + 1], 'Nächste Schülerin', 'Nächster Schüler') : 'Abschluss'}</a>`;
  };
}

// ---------------------------------------------------------------------------
// Spielleitung (#/gm)
// ---------------------------------------------------------------------------

function answerOf(s) {
  const p = s.puzzle;
  switch (p.type) {
    case 'cipher': return p.message;
    case 'quiz': return p.questions.map(q => q.options[q.answer]).join(' · ');
    case 'number': return p.answer == null ? '<span class="warn">fehlt! (bis dahin zählt jede Zahl)</span>' : `${p.answer}${p.tolerance ? ` (±${p.tolerance})` : ""}`;
    case 'owl': return `${p.calls} Rufe`;
    case 'touch': return 'alle Finger gleichzeitig auf das Siegel';
    case 'prey': return p.prey.map(x => x.letter).join('');
    case 'roles': return roleOrder(p.order).map(r => GAME.roles[r].digit).join('');
    case 'match': return p.pairs.map(x => x[1]).join(', ');
    case 'traitor': return `Botschaft ${p.fake + 1} ist falsch`;
    case 'lock': return lockCode();
    default: return '';
  }
}

function viewGM() {
  if (sessionStorage.getItem('gm') !== '1') {
    app.innerHTML = `
      <div class="card" style="margin-top:10vh">
        <h2>Spielleitung</h2>
        <form id="pin" class="row"><input type="password" inputmode="numeric" placeholder="PIN" style="flex:1"><button class="btn">Öffnen</button></form>
      </div>`;
    app.querySelector('#pin').onsubmit = e => {
      e.preventDefault();
      if (e.target.querySelector('input').value === GAME.gmPin) {
        sessionStorage.setItem('gm', '1');
        route();
      }
    };
    return;
  }

  const mins = state.startedAt ? Math.round((Date.now() - state.startedAt) / 60000) : null;
  const geo = getGeo();
  app.innerHTML = `
    <h2>Spielleitung</h2>
    <div class="card">
      <p>Zahlenschloss-Code: <b style="font-size:1.4rem;color:var(--gold)">${lockCode()}</b></p>
      <p>${mins == null ? 'Noch nicht gestartet.' : `Läuft seit ${mins} Minuten.`}</p>
      <div class="row">
        <a class="btn small" href="print.html" target="_blank">🖨️ Druckvorlagen</a>
        ${preview ? '' : '<button class="btn ghost small" id="preview">🧪 Testmodus</button>'}
        <button class="btn ghost small" id="reset" title="Löscht nur den Fortschritt – Namen und GPS-Punkte bleiben">Spielstand zurücksetzen</button>
      </div>
    </div>
    <div class="card" id="clan"></div>
    <div class="card" style="overflow-x:auto">
      <table class="gm-table">
        <tr><th>#</th><th>Station</th><th>Lösung</th><th>${hasGeolocation ? '📍 = beim Ablaufen am Versteck antippen' : ''}</th></tr>
        ${stations.map((s, i) => `
          <tr>
            <td><b>${roman(i + 1)}</b></td>
            <td><b>${s.title}</b> <span class="muted">(${s.place}, Code <code>${s.token}</code>)</span><br>
              <small>${s.gm.hide}</small>${s.gm.prep ? `<br><small>${s.gm.prep}</small>` : ''}</td>
            <td>${answerOf(s)}</td>
            <td>
              ${hasGeolocation && i > 0 ? `<button class="btn ghost small" data-geo="${s.id}">${geo[s.id] ? `📍 ±${geo[s.id].acc} m` : '📍 Position'}</button>` : ''}
              <a class="btn ghost small" href="#/s/${s.token}">Öffnen</a>
              ${state.solved[s.id] ? '🐾' : `<button class="btn ghost small" data-solve="${s.id}">Lösen</button>`}
            </td>
          </tr>`).join('')}
      </table>
    </div>
    <a class="btn ghost block" href="#/">Zum Spiel</a>
    <p class="muted center" style="font-size:0.8rem;margin-top:24px">Klänge: Waldkauz – W.carter (CC BY 4.0), Wind – Gravity Sound (CC BY 4.0), Fauchen – Zabuhailo (CC0), via Wikimedia Commons. Details: sounds/LIZENZEN.md</p>`;

  app.querySelectorAll('[data-solve]').forEach(b => {
    b.onclick = () => {
      state.solved[b.dataset.solve] = Date.now();
      state.startedAt ||= Date.now();
      save();
      route();
    };
  });
  app.querySelectorAll('[data-geo]').forEach(b => {
    b.onclick = async () => {
      b.disabled = true;
      b.textContent = '📍 suche …';
      try {
        const pos = await locate();
        saveGeo({ ...getGeo(), [b.dataset.geo]: pos });
        route();
      } catch {
        b.disabled = false;
        b.textContent = '📍 kein GPS';
      }
    };
  });
  renderClanEditor(app.querySelector('#clan'));
  app.querySelector('#preview')?.addEventListener('click', () => {
    setPreview(true);
    location.hash = '#/intro';
    location.reload();
  });
  app.querySelector('#reset').onclick = () => {
    if (!confirm('Spielstand (Fortschritt) auf diesem Gerät löschen? Namen und GPS-Punkte bleiben erhalten.')) return;
    state = fresh();
    save();
    route();
  };
}

// ---------------------------------------------------------------------------
// Clan einrichten (Teil der Spielleitung) + Übertragung per Link/QR
// ---------------------------------------------------------------------------

let clanFlash = ''; // Meldung, die nach dem Neuaufbau der Spielleitung angezeigt wird

const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function renderClanEditor(box) {
  const emptyPlayer = role => ({ name: '', apprentice: '', warrior: '', role, gender: 'w' });
  const unusedRole = list => Object.keys(GAME.roles).find(r => !list.some(p => p.role === r)) || Object.keys(GAME.roles)[0];
  let players = getPlayers().map(p => ({ ...p }));
  // Noch niemand eingetragen: 4 leere Zeilen mit verschiedenen Rollen
  if (!players.length) for (let n = 0; n < 4; n++) players.push(emptyPlayer(unusedRole(players)));
  const roleOptions = p => Object.entries(GAME.roles)
    .map(([key, r]) => `<option value="${key}" ${key === p.role ? 'selected' : ''}>${p.gender === 'm' ? r.m : r.title}</option>`).join('');

  const draw = (msg = '', bad = false) => {
    box.innerHTML = `
      <h3>Clan einrichten</h3>
      <p class="muted">Wer ist dabei? Gespeichert wird auf diesem Gerät. Danach „QR für die Kinder“ und am Spiel-Tablet scannen.</p>
      ${players.map((p, i) => `
        <div class="player-row" data-i="${i}">
          <input data-f="name" value="${esc(p.name)}" placeholder="Vorname" aria-label="Vorname">
          <span class="gender" role="radiogroup" aria-label="Mädchen oder Junge">
            <label title="Mädchen"><input type="radio" name="g${i}" data-f="gender" value="w" ${p.gender !== 'm' ? 'checked' : ''}> w</label>
            <label title="Junge"><input type="radio" name="g${i}" data-f="gender" value="m" ${p.gender === 'm' ? 'checked' : ''}> m</label>
          </span>
          <input data-f="apprentice" value="${esc(p.apprentice)}" placeholder="Schulname (…pfote)" aria-label="Name in der Ausbildung">
          <input data-f="warrior" value="${esc(p.warrior)}" placeholder="Kriegername" aria-label="Kriegername">
          <select data-f="role" aria-label="Rolle">${roleOptions(p)}</select>
          <button class="btn ghost small" data-act="dice" title="Namen vorschlagen">🎲</button>
          <button class="btn ghost small" data-act="del" title="Entfernen">✕</button>
        </div>`).join('')}
      <div class="row" style="margin-top:12px">
        <button class="btn ghost small" data-act="add">+ Kind</button>
        <button class="btn ghost small" data-act="clear">🗑 Alle Namen löschen</button>
        <button class="btn small" data-act="save">Speichern</button>
      </div>
      <p class="feedback ${bad ? 'bad' : 'ok'}">${msg}</p>
      <div id="transfer"></div>`;
    drawTransfer(box.querySelector('#transfer'));
  };

  box.addEventListener('input', e => {
    const row = e.target.closest('[data-i]');
    if (!row || !e.target.dataset.f) return;
    const p = players[row.dataset.i];
    p[e.target.dataset.f] = e.target.value.trim();
    if (e.target.dataset.f === 'gender') draw('Noch nicht gespeichert.'); // Rollentitel umschalten
  });

  box.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    const i = Number(e.target.closest('[data-i]')?.dataset.i);
    if (act === 'dice') {
      Object.assign(players[i], suggestNames(undefined, players[i].gender));
      draw();
    } else if (act === 'clear') {
      if (!confirm('Alle Kinder auf diesem Gerät löschen?')) return;
      clearPlayers();
      clanFlash = 'Alle Namen gelöscht.';
      route();
    } else if (act === 'del') {
      players.splice(i, 1);
      draw('Noch nicht gespeichert.');
    } else if (act === 'add') {
      players.push(emptyPlayer(unusedRole(players)));
      draw('Noch nicht gespeichert.');
    } else if (act === 'save') {
      // Komplett leere Zeilen einfach weglassen
      const filled = players.filter(p => p.name || p.apprentice || p.warrior);
      if (!filled.length) return draw('Mindestens ein Kind eintragen.', true);
      if (filled.some(p => !p.apprentice || !p.warrior)) return draw('Alle brauchen einen Schulnamen (…pfote) und einen Kriegernamen (🎲 schlägt welche vor).', true);
      players = filled;
      savePlayers(players);
      const dupes = [...new Set(players.map(p => p.role).filter((r, n, all) => all.indexOf(r) !== n))];
      clanFlash = `Gespeichert: ${players.length} ${players.length === 1 ? 'Kind' : 'Kinder'}.`
        + (dupes.length ? ` ⚠️ Doppelte Rolle: ${dupes.map(r => GAME.roles[r].title).join(', ')} – dann fehlt an der Wächter-Eiche eine Zahl.` : '');
      route(); // Lösungstabelle (Rollen-Code) neu berechnen
    }
  });

  draw(clanFlash);
  clanFlash = '';
}

function setupLink(setup) {
  return `${location.origin}${location.pathname}#/setup/${encodeSetup(setup)}`;
}

function qrSvg(text) {
  if (!window.qrcode) return '';
  const q = qrcode(0, 'L');
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
}

function drawTransfer(el) {
  const players = getPlayers();
  const geo = getGeo();
  const gpsCount = Object.keys(geo).length;
  const fullLink = setupLink({ players, geo });
  el.innerHTML = `
    <div class="row" style="margin-top:12px">
      <button class="btn small" data-qr="players">🐾 QR für die Kinder</button>
      ${gpsCount ? `<button class="btn ghost small" data-qr="gps">📍 QR für die GPS-Punkte (${gpsCount})</button>` : ''}
      <button class="btn ghost small" id="backup">💾 Sicherung herunterladen</button>
    </div>
    <div id="qr-out"></div>`;

  el.querySelectorAll('[data-qr]').forEach(b => {
    b.onclick = () => {
      const isGps = b.dataset.qr === 'gps';
      const link = setupLink(isGps ? { geo } : { players });
      el.querySelector('#qr-out').innerHTML = `
        <p><b>${isGps ? `${gpsCount} GPS-Punkte` : `${players.length} Kinder`}</b> – auf dem Spiel-Tablet im Startbildschirm „Vorbereitung“ scannen
          (oder mit der Kamera-App).${isGps ? '' : ' Vorher „Speichern“ nicht vergessen.'}</p>
        <div class="setup-qr big">${qrSvg(link)}</div>
        <div class="row">
          <button class="btn small" id="print-qr">🖨️ PDF anzeigen / drucken</button>
          ${navigator.share ? '<button class="btn ghost small" id="share">📤 Link senden</button>' : ''}
          <button class="btn ghost small" id="copy">Link kopieren</button>
        </div>
        <p class="muted"><small>Scannen klappt nicht? „Link senden“ (z. B. per WhatsApp/Mail an sich selbst) und den Link auf dem Tablet in Chrome öffnen → „Übernehmen“.</small></p>`;
      el.querySelector('#print-qr').onclick = () => printQrSheet(isGps ? 'gps' : 'players', link, { players, geo });
      const share = el.querySelector('#share');
      if (share) share.onclick = () => navigator.share({ title: `${GAME.title} – ${isGps ? 'GPS-Punkte' : 'Clan'}`, url: link }).catch(() => {});
      el.querySelector('#copy').onclick = e => {
        navigator.clipboard?.writeText(link).then(() => { e.target.textContent = 'Kopiert ✓'; });
      };
    };
  });

  el.querySelector('#backup').onclick = () => {
    const date = new Date().toISOString().slice(0, 10);
    const text = [
      `Sicherung ${GAME.title} – ${date}`,
      `Clan: ${players.length} Kinder · GPS-Punkte: ${gpsCount}`,
      '',
      'Wiederherstellen: diesen Link auf dem Spiel-Tablet öffnen und „Übernehmen“ tippen.',
      '',
      fullLink,
      '',
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = `SternenClan-Sicherung-${date}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
}

// Druckseite mit großem QR (Papier lässt sich besser scannen als ein Bildschirm).
// Öffnet sich in einem neuen Fenster mit Druckdialog – dort „Als PDF speichern“ oder direkt drucken.
function printQrSheet(kind, link, { players, geo }) {
  const isGps = kind === 'gps';
  const date = new Date().toLocaleDateString('de-DE');
  const rows = isGps
    ? stations.filter(s => geo[s.id]).map(s => {
        const g = geo[s.id];
        return `<tr><td class="n">${roman(stations.indexOf(s) + 1)}</td><td>${s.title}</td><td class="c">${g.lat}, ${g.lon}</td><td class="c">${g.acc != null ? `±${g.acc} m` : ''}</td></tr>`;
      }).join('')
    : players.map(p => `<tr><td>${esc(p.name) || '–'}</td><td>${esc(p.apprentice)}</td><td>${esc(p.warrior)}</td><td>${roleTitle(p)}</td></tr>`).join('');
  const head = isGps
    ? '<tr><th>#</th><th>Station</th><th>Koordinaten</th><th>Genauigkeit</th></tr>'
    : '<tr><th>Vorname</th><th>Schulname</th><th>Kriegername</th><th>Rolle</th></tr>';
  const title = isGps ? 'GPS-Punkte fürs Spiel-Tablet' : 'Clan fürs Spiel-Tablet';
  const sub = isGps
    ? `${Object.keys(geo).length} Verstecke · Stand ${date} · Die Kinder auf dem Tablet bleiben dabei unverändert.`
    : `${players.length} ${players.length === 1 ? 'Kind' : 'Kinder'} · Stand ${date} · Ersetzt den Clan auf dem Tablet, GPS-Punkte und Spielstand bleiben.`;
  const check = isGps
    ? `In der Vorbereitung steht „✓ ${Object.keys(geo).length} von ${stations.length - 1} Verstecken gespeichert“.`
    : `In der Vorbereitung steht „✓ ${players.length} Kinder“ mit den Namen darunter.`;

  const w = window.open('', '_blank');
  if (!w) return alert('Das Druckfenster wurde blockiert. Bitte Pop-ups für diese Seite erlauben.');
  w.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${title}</title>
    <style>
      @page { size: A4; margin: 16mm; }
      body { font-family: system-ui, -apple-system, sans-serif; color: #111; margin: 24px auto; max-width: 720px; padding: 0 16px; }
      h1 { font-size: 24px; margin: 0 0 4px; } .sub { color: #555; margin: 0 0 14px; }
      .qr { display: flex; justify-content: center; margin: 6px 0 12px; } .qr svg { width: 110mm; height: 110mm; }
      ol { font-size: 14px; padding-left: 20px; margin: 0 0 14px; } li { margin: 3px 0; }
      table { border-collapse: collapse; width: 100%; font-size: 13px; }
      td, th { padding: 4px 8px; border-bottom: 1px solid #ddd; text-align: left; } th { font-size: 11px; color: #666; }
      .n { font-family: Georgia, serif; font-weight: bold; } .c { white-space: nowrap; font-variant-numeric: tabular-nums; }
      .print { margin: 18px 0 0; padding: 10px 18px; font-size: 15px; }
      @media print { .print { display: none; } body { margin: 0; } }
    </style></head><body>
    <h1>${title}</h1>
    <p class="sub">${sub}</p>
    <div class="qr">${qrSvg(link)}</div>
    <ol>
      <li>Tablet: In der App bei der Vorbereitung „📷 ${isGps ? 'GPS-QR' : 'Kinder-QR'} scannen“ – oder mit der Kamera-App / Google Lens scannen.</li>
      <li>„${isGps ? 'GPS-Punkte übernehmen?' : 'Clan übernehmen?'}“ → <b>Übernehmen</b> tippen.</li>
      <li>Kontrolle: ${check}</li>
    </ol>
    <table>${head}${rows}</table>
    <button class="print" onclick="print()">🖨️ Drucken / Als PDF speichern</button>
  </body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 400);
}

function viewSetup(data) {
  const setup = decodeSetup(data);
  if (!setup) {
    app.innerHTML = `<div class="card" style="margin-top:10vh"><h2>Einrichtung</h2><p class="warn">Dieser Einrichtungs-Link ist ungültig.</p><a class="btn ghost" href="#/">Zum Spiel</a></div>`;
    return;
  }
  const gpsCount = Object.keys(setup.geo).length;
  const withClan = setup.players.length > 0;
  app.innerHTML = `
    <div class="card" style="margin-top:10vh">
      <h2>${withClan ? 'Clan übernehmen?' : 'GPS-Punkte übernehmen?'}</h2>
      ${withClan ? `<p>${setup.players.length} Kinder: ${setup.players.map(p => esc(p.apprentice)).join(', ')}</p>` : ''}
      ${gpsCount ? `<p>GPS-Positionen für ${gpsCount} Stationen.</p>` : ''}
      <p class="muted">${withClan ? 'Der bisherige Clan auf diesem Gerät wird ersetzt.' : 'Der Clan auf diesem Gerät bleibt, wie er ist.'} Der Spielstand bleibt erhalten.</p>
      <button class="btn block" id="take">Übernehmen</button>
    </div>`;
  app.querySelector('#take').onclick = () => {
    applySetup(setup);
    location.hash = state.prepared || state.startedAt ? '#/gm' : '#/';
  };
}

// ---------------------------------------------------------------------------
// Testmodus: alle Stationen durchblättern, Lösungen sehen, nichts wird gespeichert
// ---------------------------------------------------------------------------

const previewSteps = [
  { hash: '#/intro', label: 'Einleitung' },
  ...stations.map((s, i) => ({ hash: `#/s/${s.token}`, label: `${roman(i + 1)} ${s.title}`, station: s })),
  { hash: '#/zeremonie', label: 'Kriegerzeremonie' },
];

function drawPreviewBar(page, arg) {
  let bar = document.getElementById('preview-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'preview-bar';
    bar.className = 'preview-bar';
    document.body.append(bar);
  }
  const pos = page === 'intro' ? 0
    : page === 's' && byToken(arg ?? '') ? stations.indexOf(byToken(arg)) + 1
    : page === 'zeremonie' ? previewSteps.length - 1
    : -1;
  const step = previewSteps[pos];
  const prev = previewSteps[pos - 1];
  const next = previewSteps[pos + 1] || (pos === -1 ? previewSteps[0] : null);

  bar.innerHTML = `
    ${prev ? `<a class="btn ghost small" href="${prev.hash}" aria-label="Zurück">◀</a>` : '<span></span>'}
    <div class="preview-info">
      <b>🧪 Testmodus</b> · ${step ? step.label : 'außerhalb der Stationen'}
      ${step?.station ? `<div>Lösung: <b>${answerOf(step.station)}</b></div>` : ''}
      <button class="preview-end" type="button">Testmodus beenden</button>
    </div>
    ${next ? `<a class="btn small" href="${next.hash}" aria-label="Weiter">▶</a>` : '<span></span>'}`;
  bar.querySelector('.preview-end').onclick = () => {
    setPreview(false);
    location.hash = '#/gm';
    location.reload();
  };
}

// ---------------------------------------------------------------------------
// Musik-Schalter (Browser erlauben Ton erst nach dem ersten Antippen)
// ---------------------------------------------------------------------------

const MUSIC_KEY = `${GAME.storageKey}-music`;
const musicWanted = () => {
  try { return localStorage.getItem(MUSIC_KEY) !== 'off'; } catch { return true; }
};
const musicButton = document.getElementById('music');

function updateMusicButton() {
  musicButton.textContent = isMusicPlaying() ? '🎵' : '🔇';
  musicButton.setAttribute('aria-label', isMusicPlaying() ? 'Musik aus' : 'Musik an');
}

musicButton.onclick = e => {
  e.stopPropagation();
  const on = !isMusicPlaying();
  on ? startMusic() : stopMusic();
  try { localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off'); } catch { /* egal */ }
  updateMusicButton();
};

document.addEventListener('pointerdown', function firstTap() {
  document.removeEventListener('pointerdown', firstTap);
  preloadSounds();
  if (musicWanted()) startMusic();
  updateMusicButton();
});
updateMusicButton();

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Neue Version installiert → einmal neu laden, damit sie sofort zu sehen ist
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
}

// Browser bitten, Clan, GPS-Punkte und Spielstand nicht automatisch aufzuräumen
navigator.storage?.persist?.();
