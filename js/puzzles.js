// Rätseltypen. Jeder Typ bekommt den Container, die Station und ctx = { solved, state, onSolved }.
import { GAME } from './config.js';
import { hiss, owlCalls, ding } from './fx.js';
import { roleOrder, getPlayers, roleLabel } from './players.js';

const TRY_AGAIN = [
  'Hmm, das stimmt noch nicht.',
  'Der SternenClan schweigt … versucht es noch einmal.',
  'Fast! Denkt noch einmal genau nach.',
  'Eine echte Clankatze gibt nicht auf!',
];

const norm = s => String(s).toLowerCase()
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]/g, '');

// Kreuz und quer: Position (links %, oben %), Drehung (Grad), Größe (px) je Zahlenknopf
const SCATTER = [[10, 30, -9, 100], [27, 75, 7, 86], [44, 24, -4, 110], [61, 70, 11, 92], [77, 27, -12, 96], [91, 72, 5, 104]];

const shuffle = arr => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

function fail(el, feedback, text, { silent = false } = {}) {
  if (!silent) {
    hiss();
    navigator.vibrate?.(120);
  }
  feedback.className = 'feedback bad';
  feedback.textContent = text || TRY_AGAIN[Math.floor(Math.random() * TRY_AGAIN.length)];
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function answerForm(el, { question, check, onSolved, numeric }) {
  el.insertAdjacentHTML('beforeend', `
    <form class="stack answer-form" data-answer>
      <label class="story">${question}</label>
      <input ${numeric ? 'inputmode="numeric"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false">
      <button class="btn block">Prüfen</button>
      <p class="feedback"></p>
    </form>`);
  const form = el.querySelector('[data-answer]');
  form.onsubmit = e => {
    e.preventDefault();
    const value = form.querySelector('input').value;
    if (!value.trim()) return;
    if (check(value)) onSolved();
    else fail(form, form.querySelector('.feedback'));
  };
}

// Eingabefelder für einzelne Zeichen (Geheimschrift, Beute, Rollen-Code).
// words: [[{ label, expected }]] – jede innere Liste ist ein Wort.
function slotInput(el, words, { numeric = false, onSolved }) {
  el.insertAdjacentHTML('beforeend', `
    <div class="slots">${words.map(w => `
      <div class="word">${w.map(c => `
        <label class="slot">
          <span class="glyph">${c.label}</span>
          <input maxlength="1" ${numeric ? 'inputmode="numeric"' : 'autocapitalize="characters"'} autocomplete="off" spellcheck="false" aria-label="${c.aria ?? c.label}">
        </label>`).join('')}
      </div>`).join('')}
    </div>
    <p class="feedback center"></p>`);

  const expected = words.flat().map(c => String(c.expected).toUpperCase());
  const inputs = [...el.querySelectorAll('.slot input')];
  const feedback = el.querySelector('.feedback');

  const check = () => {
    if (inputs.some(i => !i.value)) return;
    let ok = true;
    inputs.forEach((input, i) => {
      const right = input.value.toUpperCase() === expected[i];
      input.classList.toggle('right', right);
      input.classList.toggle('wrong', !right);
      ok &&= right;
    });
    if (ok) onSolved();
    else fail(el.querySelector('.slots'), feedback, 'Die roten Zeichen stimmen noch nicht.');
  };

  inputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      input.value = input.value.slice(-1).toUpperCase();
      input.classList.remove('right', 'wrong');
      if (input.value && inputs[i + 1]) inputs[i + 1].focus();
      check();
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !input.value && inputs[i - 1]) inputs[i - 1].focus();
    });
  });
}

// Eine Frage nach der anderen (Clan-Wissen, Kräuterkunde): richtige Antwort → kurz grün + Ton,
// dann die nächste Frage; falsche → rot, nochmal. steps: [{ q, options, answer }]
function stepByStep(el, { label, steps, onSolved, okText = 'Richtig!' }) {
  el.insertAdjacentHTML('beforeend', `<div class="quiz-step"></div><p class="feedback"></p>`);
  const step = el.querySelector('.quiz-step');
  const feedback = el.querySelector('.feedback');
  let qi = 0;

  const draw = () => {
    const q = steps[qi];
    step.classList.toggle('many', q.options.length > 3);
    step.innerHTML = `
      <p class="muted quiz-count">${label} ${qi + 1} von ${steps.length}</p>
      <p class="story quiz-q">${q.q}</p>
      <div class="options">${q.options.map((o, oi) => `<button class="btn ghost option" data-o="${oi}">${o}</button>`).join('')}</div>`;
    step.classList.remove('quiz-in');
    void step.offsetWidth;
    step.classList.add('quiz-in');
    step.querySelectorAll('[data-o]').forEach(btn => {
      btn.onclick = () => {
        if (Number(btn.dataset.o) !== q.answer) {
          btn.classList.add('wrong');
          return fail(btn, feedback);
        }
        btn.classList.add('right');
        ding();
        navigator.vibrate?.(40);
        step.querySelectorAll('[data-o]').forEach(b => { b.disabled = true; });
        feedback.className = 'feedback ok';
        feedback.textContent = okText;
        setTimeout(() => {
          feedback.textContent = '';
          qi += 1;
          if (qi < steps.length) draw();
          else onSolved();
        }, 900);
      };
    });
  };
  draw();
}

// Zahlen zum Antippen, kreuz und quer verstreut (Laternen, Eulenrufe)
function numberChoices(el, { question, choices, check, onSolved }) {
  el.insertAdjacentHTML('beforeend', `
    <p class="story" style="margin-top:16px">${question}</p>
    <div class="number-choices">${choices.map((n, i) => {
      const [x, y, r, size] = SCATTER[i % SCATTER.length];
      return `<button class="btn ghost option" data-n="${n}" style="--x:${x}%;--y:${y}%;--r:${r}deg;--s:${size}px">${n}</button>`;
    }).join('')}</div>
    <p class="feedback"></p>`);
  const buttons = [...el.querySelectorAll('[data-n]')];
  const feedback = el.querySelector('.feedback');
  buttons.forEach(btn => {
    btn.onclick = () => {
      if (!check(btn.dataset.n)) {
        btn.classList.add('wrong');
        return fail(btn, feedback);
      }
      btn.classList.add('right');
      buttons.forEach(b => { b.disabled = true; });
      feedback.className = 'feedback ok';
      feedback.textContent = 'Richtig!';
      setTimeout(onSolved, 700);
    };
  });
}

// Info liegt ausgedruckt bei der Station – in der App nur als zugeklappte Notlösung ganz unten auf der Seite
function paperFallback(ctx, html) {
  ctx.footer.innerHTML = `
    <details class="paper-fallback">
      <summary class="muted">Pergament verloren? Hier anzeigen</summary>
      ${html}
    </details>`;
  return '';
}

export const herbList = info => `
  <div class="parchment" style="cursor:default">
    <b>Vorrat der Heilerin</b>
    <ul class="herbs">${info.map(([name, use]) => `<li><b>${name}</b> – ${use}</li>`).join('')}</ul>
  </div>`;

// ---------------------------------------------------------------------------

export const PAW_SCRIPT = {
  A: '🌙', B: '⭐', C: '🍃', D: '🔥', E: '🐾', F: '💧', G: '🌲', H: '🐭', I: '🪶',
  J: '🦉', K: '🐟', L: '🌸', M: '❄️', N: '☀️', O: '🍂', P: '🐦', Q: '🌿', R: '🪨',
  S: '🦊', T: '🐇', U: '🌰', V: '🍄', W: '⚡', X: '🌊', Y: '🐿️', Z: '🦔',
};

// Das Pfoten-Emoji ist auf dem dunklen Hintergrund kaum zu sehen → gleiches Emoji wie auf der
// gedruckten Tafel, nur per Farbfilter aufgehellt (siehe .paw-emoji in style.css)
const glyph = g => (g === '🐾' ? '<span class="paw-emoji">🐾</span>' : g);

const types = {
  cipher(el, p, ctx) {
    el.innerHTML = `<h3>Pfotenschrift</h3><p>${p.question}</p>`;
    const words = p.message.toUpperCase().split(/\s+/).map(w => [...w].map(ch => ({ label: glyph(PAW_SCRIPT[ch] || ch), aria: PAW_SCRIPT[ch] || ch, expected: ch })));
    slotInput(el, words, { onSolved: ctx.onSolved });
    const table = `<div class="keytable">${Object.entries(PAW_SCRIPT).map(([l, g]) => `<div>${glyph(g)}<b>${l}</b></div>`).join('')}</div>`;
    el.insertAdjacentHTML('beforeend', p.printed
      ? `<p class="paper-note">📜 Schaut auf eure Pfotenschrift-Tafel!</p>${paperFallback(ctx, table)}`
      : `<details style="margin-top:12px" open><summary class="muted">Pfotenschrift-Tafel</summary>${table}</details>`);
  },

  quiz(el, p, ctx) {
    el.innerHTML = `<h3>Clan-Wissen</h3>`;
    stepByStep(el, { label: 'Frage', steps: p.questions, onSolved: ctx.onSolved });
  },

  number(el, p, ctx) {
    const ok = v => p.answer == null || Math.abs(Number(v) - p.answer) <= (p.tolerance || 0);
    el.innerHTML = `<h3>Kriegerblick</h3>`;
    if (p.choices) numberChoices(el, { question: p.question, choices: p.choices, check: ok, onSolved: ctx.onSolved });
    else answerForm(el, { question: p.question, numeric: true, onSolved: ctx.onSolved, check: ok });
  },

  // Erst nur die Eule und „Lauschen“; Frage und Antworten erscheinen nach dem ersten Lauschen
  owl(el, p, ctx) {
    el.innerHTML = `
      <h3>Ruf der Eule</h3>
      <div class="owl-stage">
        <div class="owl-pic" aria-hidden="true">🦉</div>
        <button class="btn" id="listen">👂 Lauschen</button>
      </div>
      <div class="owl-answer"></div>`;
    const listen = el.querySelector('#listen');
    const pic = el.querySelector('.owl-pic');
    const answer = el.querySelector('.owl-answer');
    const check = v => Number(v) === p.calls;
    listen.onclick = () => {
      const ms = owlCalls(p.calls);
      listen.disabled = true;
      listen.textContent = '🦉 Psst … zählt mit!';
      pic.classList.add('calling');
      setTimeout(() => {
        listen.disabled = false;
        listen.textContent = '👂 Noch einmal lauschen';
        pic.classList.remove('calling');
      }, ms);
      if (answer.childElementCount) return;
      el.classList.add('owl-asked');
      answer.classList.add('quiz-in');
      if (p.choices) numberChoices(answer, { question: p.question, choices: p.choices, check, onSolved: ctx.onSolved });
      else answerForm(answer, { question: p.question, numeric: true, onSolved: ctx.onSolved, check });
    };
  },

  prey(el, p, ctx) {
    el.innerHTML = `<h3>Jagdtraining</h3><p>${p.question}</p>`;
    slotInput(el, [p.prey.map(x => ({ label: `<img class="prey-photo" src="${x.photo}" alt="${x.name}">`, aria: x.name, expected: x.letter }))], { onSolved: ctx.onSolved });
  },

  roles(el, p, ctx) {
    el.innerHTML = `
      <h3>Der Krallen-Code</h3>
      <p>${p.question}</p>`;
    slotInput(el, [roleOrder(p.order).map(r => ({ label: `<span class="role-label">${roleLabel(r)}</span>`, aria: roleLabel(r), expected: GAME.roles[r].digit }))], { numeric: true, onSolved: ctx.onSolved });
  },

  // Eine kranke Katze nach der anderen, die Kräuter als Knöpfe (Reihenfolge einmal gemischt, dann fest)
  match(el, p, ctx) {
    const herbs = shuffle(p.info.map(([name]) => name));
    el.innerHTML = `
      <h3>Kräuterkunde</h3>
      ${p.printed
        ? `<p class="paper-note">📜 Lest im Vorrat der Heilerin nach!</p>${paperFallback(ctx, herbList(p.info))}`
        : herbList(p.info)}`;
    stepByStep(el, {
      label: 'Katze',
      okText: 'Der Katze geht es schon besser!',
      steps: p.pairs.map(([patient, herb]) => ({ q: patient, options: herbs, answer: herbs.indexOf(herb) })),
      onSolved: ctx.onSolved,
    });
  },

  traitor(el, p, ctx) {
    el.innerHTML = `
      <h3>Wer lügt?</h3>
      <p>Tippt auf die Botschaft, die vom SchattenClan stammt.</p>
      ${p.messages.map((m, i) => `<button class="parchment" data-i="${i}">„${m}“<small>– SternenClan?</small></button>`).join('')}
      <p class="feedback"></p>`;
    const feedback = el.querySelector('.feedback');
    el.querySelectorAll('[data-i]').forEach(card => {
      card.onclick = () => {
        if (Number(card.dataset.i) !== p.fake) {
          card.classList.add('wrong');
          return fail(card, feedback, 'Nein – diese Botschaft klingt wirklich nach dem SternenClan.');
        }
        card.classList.add('right');
        feedback.className = 'feedback ok';
        feedback.textContent = p.reason;
        setTimeout(ctx.onSolved, 1200);
      };
    });
  },

  // Alle legen gleichzeitig einen Finger auf das Tablet (Multitouch)
  touch(el, p, ctx) {
    const need = Math.min(Math.max(getPlayers().length, 1), 10);
    el.innerHTML = `
      <h3>Das Mondsiegel</h3>
      <p>${p.question}</p>
      <div class="touchstone" id="stone"><span id="count">0 / ${need}</span></div>
      <p class="feedback center"></p>
      <p class="center"><button class="btn ghost small" id="fallback" hidden>Klappt nicht? Gemeinsam „Hauruck!“ rufen und hier tippen</button></p>`;
    const stone = el.querySelector('#stone');
    const count = el.querySelector('#count');
    const feedback = el.querySelector('.feedback');
    const fingers = new Set();
    // Viele Tablets melden höchstens 5 Touchpunkte gleichzeitig. Ab 5 Fingern
    // zählt die App nach kurzer Pause selbst bis zur vollen Zahl hoch.
    const real = Math.min(need, 5);
    let shown = 0, holdTimer, fakeTimer, started = false;

    const render = () => {
      count.textContent = `${shown} / ${need}`;
      stone.style.setProperty('--glow', shown / need);
    };
    const hold = () => {
      feedback.className = 'feedback center ok';
      feedback.textContent = 'Haltet fest …';
      holdTimer = setTimeout(() => {
        stone.classList.add('lifted');
        ctx.onSolved();
      }, 1500);
    };
    const fakeStep = () => {
      shown++;
      render();
      if (shown >= need) hold();
      else fakeTimer = setTimeout(fakeStep, 400);
    };

    const update = () => {
      // Manche Tablets brechen ab dem 6. Finger Berührungen ab und melden sie als
      // losgelassen. Daher: Sind einmal 5 Finger erkannt, läuft der Bann bis zum Ende durch.
      if (started) return;
      clearTimeout(holdTimer);
      clearTimeout(fakeTimer);
      if (fingers.size < real) {
        shown = Math.min(fingers.size, need);
        render();
        feedback.textContent = fingers.size ? `Noch ${need - fingers.size} Pfote${need - fingers.size > 1 ? 'n' : ''}!` : '';
        feedback.className = 'feedback center';
        return;
      }
      shown = Math.min(Math.max(shown, fingers.size), need);
      render();
      if (shown >= need) { hold(); return; }
      started = true;
      feedback.className = 'feedback center';
      feedback.textContent = 'Der Bann spürt eure Pfoten …';
      fakeTimer = setTimeout(fakeStep, 900);
    };
    stone.addEventListener('pointerdown', e => {
      e.preventDefault();
      fingers.add(e.pointerId);
      stone.setPointerCapture?.(e.pointerId);
      update();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => stone.addEventListener(type, e => {
      if (fingers.delete(e.pointerId)) update();
    }));
    stone.addEventListener('contextmenu', e => e.preventDefault());

    setTimeout(() => { el.querySelector('#fallback').hidden = false; }, 30000);
    el.querySelector('#fallback').onclick = ctx.onSolved;
  },

  lock(el, p, ctx) {
    // Code nicht anzeigen – die Kinder sollen sich die Krallenzeichen gemerkt haben (Tipps helfen notfalls)
    const digits = GAME.stations.filter(s => s.digit != null);
    el.innerHTML = `
      <h3>Eure Krallenzeichen</h3>
      <div class="bigsymbols">${digits.map(() => '<span>?</span>').join('')}</div>
      <p class="center">Stellt das Zahlenschloss auf eure ${digits.length} Krallenzeichen – in der Reihenfolge, in der ihr sie bekommen habt – und öffnet die Truhe.</p>
      ${ctx.solved ? '' : '<button class="btn block" id="open">Die Truhe ist offen!</button>'}`;
    el.querySelector('#open')?.addEventListener('click', ctx.onSolved);
  },
};

export function renderPuzzle(el, station, ctx) {
  const p = station.puzzle;
  if (ctx.solved && p.type !== 'lock') {
    el.innerHTML = '<p class="center" style="margin:0">🐾 Diese Prüfung habt ihr bestanden.</p>';
    return;
  }
  types[p.type](el, p, ctx);
}
