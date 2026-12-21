// The Clockmaker's Study — browser wiring.
// All puzzle rules live in state.js; this file only renders state, routes
// clicks/keys into transitions, and plays the synthesized sounds.

import {
  ITEMS,
  assembleKey,
  connectWire,
  createState,
  fitFuse,
  objectiveFor,
  pressBook,
  pressKeypad,
  scoreFor,
  setClock,
  shineTorch,
  unlockDoor,
  useHint,
} from './state.js';
import { isMuted, playBuzz, playChime, playClick, playEscape, playPower, playThunk, setMuted } from './audio.js';

const $ = (selector) => document.querySelector(selector);
const stage = $('.stage');
let state = createState();
let startedAt = Date.now();
let frozenElapsed = null;
let selectedWire = null;

function elapsedSeconds() {
  return frozenElapsed ?? Math.floor((Date.now() - startedAt) / 1000);
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function clockText() {
  return `${state.clock.hour}:${String(state.clock.minute).padStart(2, '0')}`;
}

function render() {
  $('#message').textContent = state.message;
  $('#objective').textContent = objectiveFor(state);
  $('#timer').textContent = formatTime(elapsedSeconds());
  $('#clockFace').textContent = clockText();

  const hourAngle = (state.clock.hour % 12) * 30 + state.clock.minute * 0.5;
  const minuteAngle = state.clock.minute * 6;
  $('#hourHand').setAttribute('transform', `rotate(${hourAngle} 448 138)`);
  $('#minuteHand').setAttribute('transform', `rotate(${minuteAngle} 448 138)`);

  stage.classList.toggle('painting-lit', state.paintingLit);
  stage.classList.toggle('fuse-fitted', state.fuseFitted);
  stage.classList.toggle('power-on', state.powerOn);
  stage.classList.toggle('escaped', state.escaped);
  $('#paintingClose').classList.toggle('lit', state.paintingLit);

  const keypadText = state.cabinetOpen ? '419✓' : state.keypadEntry.padEnd(3, '·');
  $('#keypadDisplay').textContent = keypadText;
  $('#keypadPanelDisplay').textContent = keypadText;

  $('#bookProgress').textContent = state.safeOpen
    ? 'Safe dial: open ✓ — fuse and fragment II taken'
    : `Safe dial: ${'● '.repeat(state.bookProgress.length)}${'○ '.repeat(4 - state.bookProgress.length)}`.trim();
  document.querySelectorAll('[data-book]').forEach((button) => {
    button.classList.toggle('pressed', state.bookProgress.includes(button.dataset.book) || state.safeOpen);
  });

  $('#wireProgress').textContent = state.powerOn
    ? 'Power: ON — the door lock glows gold ✓'
    : state.fuseFitted
      ? `Power: fuse fitted, ${state.wiresDone.length}/3 wires joined`
      : 'Power: off — no fuse fitted';
  document.querySelectorAll('[data-wire-left], [data-wire-right]').forEach((button) => {
    const colour = button.dataset.wireLeft || button.dataset.wireRight;
    button.classList.toggle('done', state.wiresDone.includes(colour));
    button.classList.toggle('selected', selectedWire === colour && Boolean(button.dataset.wireLeft));
  });
  $('#wireLinks').textContent = state.wiresDone.length
    ? state.wiresDone.map(() => '━━━').join(' ')
    : '— — —';

  $('#drawerNote').textContent = state.drawerOpen
    ? 'Open. The UV torch and key fragment I were inside — both are in your inventory now.'
    : 'Locked, with a clockwork catch. It is listening for the right time.';
  $('#drawerVisual').textContent = state.drawerOpen ? '🔓 🔦 🗝️' : '🔒';
  $('#drawerLabel').textContent = state.drawerOpen ? 'OPEN DRAWER ✓' : 'LOCKED DRAWER';

  const locks = {
    drawer: state.drawerOpen,
    safe: state.safeOpen,
    cabinet: state.cabinetOpen,
    power: state.powerOn,
    door: state.escaped,
  };
  document.querySelectorAll('#lockList li').forEach((item, index) => {
    item.classList.toggle('done', locks[item.dataset.lock]);
    item.classList.toggle('current', index === Math.min(state.stage, 4) && !state.escaped);
  });

  const inventory = $('#inventory');
  inventory.innerHTML = '';
  if (state.inventory.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Empty pockets. The room is hiding things.';
    inventory.append(empty);
  }
  for (const itemId of state.inventory) {
    const item = ITEMS[itemId];
    const row = document.createElement('li');
    const icon = document.createElement('span');
    icon.className = 'item-icon';
    icon.textContent = item.icon;
    const text = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = item.name;
    const blurb = document.createElement('small');
    blurb.textContent = item.blurb;
    text.append(name, blurb);
    row.append(icon, text);
    inventory.append(row);
  }

  const fragmentsHeld = ['fragment1', 'fragment2', 'fragment3']
    .filter((fragment) => state.inventory.includes(fragment)).length;
  const assemble = $('#assembleButton');
  assemble.disabled = state.keyAssembled || fragmentsHeld < 3;
  assemble.textContent = state.keyAssembled
    ? '🔑 Key assembled — unlock the door!'
    : `🗝 Assemble the key (${fragmentsHeld}/3 fragments)`;

  if (state.escaped) {
    $('#winStats').textContent =
      `Time ${formatTime(elapsedSeconds())} · Hints ${state.hintsUsed} · Mistakes ${state.mistakes} · Score ${scoreFor(state, elapsedSeconds())}`;
    $('#winOverlay').hidden = false;
  }
}

function act(transition, sound = playClick) {
  const before = JSON.stringify(state);
  transition(state);
  const changed = JSON.stringify(state) !== before;
  if (state.escaped && frozenElapsed === null) {
    frozenElapsed = Math.floor((Date.now() - startedAt) / 1000);
    playEscape();
  } else if (changed) {
    sound();
  }
  render();
}

function openPanel(panelId) {
  $('#panelBackdrop').hidden = false;
  document.querySelectorAll('.panel').forEach((panel) => { panel.hidden = panel.id !== panelId; });
  const first = document.querySelector(`#${panelId} button`);
  if (first) first.focus();
  playClick();
}

function closePanels() {
  $('#panelBackdrop').hidden = true;
  document.querySelectorAll('.panel').forEach((panel) => { panel.hidden = true; });
}

document.querySelectorAll('[data-open]').forEach((button) => {
  button.addEventListener('click', () => openPanel(button.dataset.open));
});
document.querySelectorAll('.close-panel').forEach((button) => {
  button.addEventListener('click', () => { closePanels(); playClick(); });
});
$('#panelBackdrop').addEventListener('click', (event) => {
  if (event.target.id === 'panelBackdrop') closePanels();
});

document.querySelectorAll('[data-clock]').forEach((button) => {
  button.addEventListener('click', () => {
    const [field, deltaText] = button.dataset.clock.split(',');
    const delta = Number(deltaText);
    act((s) => setClock(
      s,
      s.clock.hour + (field === 'hour' ? delta : 0),
      s.clock.minute + (field === 'minute' ? delta : 0),
    ), () => (state.drawerOpen ? playChime() : playClick()));
  });
});

document.querySelectorAll('[data-book]').forEach((button) => {
  button.addEventListener('click', () => {
    const mistakesBefore = state.mistakes;
    act((s) => pressBook(s, button.dataset.book),
      () => (state.safeOpen ? playChime() : state.mistakes > mistakesBefore ? playBuzz() : playThunk()));
  });
});

$('#torchButton').addEventListener('click', () => act((s) => shineTorch(s), playChime));

document.querySelectorAll('[data-digit]').forEach((button) => {
  button.addEventListener('click', () => {
    const mistakesBefore = state.mistakes;
    act((s) => pressKeypad(s, button.dataset.digit),
      () => (state.cabinetOpen ? playChime() : state.mistakes > mistakesBefore ? playBuzz() : playClick()));
  });
});

$('#fitFuseButton').addEventListener('click', () => act((s) => fitFuse(s), playThunk));

document.querySelectorAll('[data-wire-left]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedWire = button.dataset.wireLeft;
    playClick();
    render();
  });
});
document.querySelectorAll('[data-wire-right]').forEach((button) => {
  button.addEventListener('click', () => {
    if (!selectedWire) {
      state.message = 'Pick a loose wire on the left first, then its matching terminal.';
      render();
      return;
    }
    const left = selectedWire;
    selectedWire = null;
    const mistakesBefore = state.mistakes;
    act((s) => connectWire(s, left, button.dataset.wireRight),
      () => (state.powerOn ? playPower() : state.mistakes > mistakesBefore ? playBuzz() : playClick()));
  });
});

$('#assembleButton').addEventListener('click', () => act((s) => assembleKey(s), playChime));
$('#doorButton').addEventListener('click', () => {
  const mistakesBefore = state.mistakes;
  act((s) => unlockDoor(s), () => (state.mistakes > mistakesBefore ? playBuzz() : playClick()));
});
$('#hintButton').addEventListener('click', () => act((s) => useHint(s), playClick));

function restart() {
  state = createState();
  startedAt = Date.now();
  frozenElapsed = null;
  selectedWire = null;
  $('#winOverlay').hidden = true;
  closePanels();
  playClick();
  render();
}
$('#restartButton').addEventListener('click', restart);
$('#playAgainButton').addEventListener('click', restart);

$('#soundButton').addEventListener('click', (event) => {
  setMuted(!isMuted());
  event.currentTarget.textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
  event.currentTarget.setAttribute('aria-pressed', String(isMuted()));
  if (!isMuted()) playClick();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closePanels();
  if (event.key.toLowerCase() === 'h' && !event.metaKey && !event.ctrlKey) {
    act((s) => useHint(s), playClick);
  }
  const keypadOpen = !$('#keypadPanel').hidden && !$('#panelBackdrop').hidden;
  if (keypadOpen && /^[0-9]$/.test(event.key)) {
    act((s) => pressKeypad(s, event.key), playClick);
  }
});

setInterval(() => { $('#timer').textContent = formatTime(elapsedSeconds()); }, 500);

// Deterministic screenshot states (?shot=cover|keypad|wires|win): each one
// replays real transitions through the state machine, so a screenshot is a
// genuine render of a reachable moment in the game, never a mock-up.
function applyShotState(shot) {
  if (!shot) return;
  setClock(state, 7, 20);
  for (const colour of ['crimson', 'gold', 'teal', 'violet']) pressBook(state, colour);
  shineTorch(state);
  if (shot === 'cover') {
    startedAt = Date.now() - 184000;
    state.message = 'Drawer open, safe open, painting lit: 4 · 1 · 9. The keypad cabinet is next — and the door is watching.';
    return;
  }
  for (const digit of '419') pressKeypad(state, digit);
  if (shot === 'keypad') {
    startedAt = Date.now() - 246000;
    openPanel('keypadPanel');
    return;
  }
  fitFuse(state);
  connectWire(state, 'amber', 'amber');
  if (shot === 'wires') {
    startedAt = Date.now() - 318000;
    openPanel('fusePanel');
    return;
  }
  if (shot === 'win') {
    connectWire(state, 'teal', 'teal');
    connectWire(state, 'violet', 'violet');
    assembleKey(state);
    startedAt = Date.now() - 402000;
    unlockDoor(state);
    frozenElapsed = 402;
  }
}

applyShotState(new URLSearchParams(location.search).get('shot'));
render();
