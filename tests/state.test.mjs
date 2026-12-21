// Deterministic playthrough tests for The Clockmaker's Study.
// Run: node --test tests/
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assembleKey,
  connectWire,
  createState,
  fitFuse,
  pressBook,
  pressKeypad,
  scoreFor,
  setClock,
  shineTorch,
  unlockDoor,
  useHint,
} from '../game/src/state.js';

function solveClock(state) { setClock(state, 7, 20); }
function solveBooks(state) { for (const c of ['crimson', 'gold', 'teal', 'violet']) pressBook(state, c); }
function solveKeypad(state) { shineTorch(state); for (const d of '419') pressKeypad(state, d); }
function solvePower(state) {
  fitFuse(state);
  for (const c of ['amber', 'teal', 'violet']) connectWire(state, c, c);
}

test('full playthrough reaches the win state', () => {
  const state = createState();
  solveClock(state);
  assert.equal(state.drawerOpen, true);
  assert.ok(state.inventory.includes('uvTorch'));
  assert.ok(state.inventory.includes('fragment1'));
  solveBooks(state);
  assert.equal(state.safeOpen, true);
  assert.ok(state.inventory.includes('fuse'));
  assert.ok(state.inventory.includes('fragment2'));
  solveKeypad(state);
  assert.equal(state.cabinetOpen, true);
  assert.ok(state.inventory.includes('fragment3'));
  solvePower(state);
  assert.equal(state.powerOn, true);
  assembleKey(state);
  assert.equal(state.keyAssembled, true);
  assert.ok(state.inventory.includes('finalKey'));
  unlockDoor(state);
  assert.equal(state.escaped, true);
  assert.equal(state.stage, 5);
  assert.ok(scoreFor(state, 300) > 0);
});

test('locks refuse out-of-order shortcuts', () => {
  const state = createState();
  pressBook(state, 'crimson');
  assert.equal(state.safeOpen, false);
  pressKeypad(state, '4');
  assert.equal(state.cabinetOpen, false);
  fitFuse(state);
  assert.equal(state.fuseFitted, false);
  assembleKey(state);
  assert.equal(state.keyAssembled, false);
  unlockDoor(state);
  assert.equal(state.escaped, false);
});

test('wrong clock time does not open the drawer', () => {
  const state = createState();
  setClock(state, 7, 25);
  assert.equal(state.drawerOpen, false);
  setClock(state, 12, 20);
  assert.equal(state.drawerOpen, false);
  setClock(state, 7, 20);
  assert.equal(state.drawerOpen, true);
});

test('wrong book order resets the safe dial and counts a mistake', () => {
  const state = createState();
  solveClock(state);
  pressBook(state, 'crimson');
  pressBook(state, 'teal');
  assert.deepEqual(state.bookProgress, []);
  assert.equal(state.mistakes, 1);
  solveBooks(state);
  assert.equal(state.safeOpen, true);
});

test('keypad needs the painting lit, then the exact digits', () => {
  const state = createState();
  solveClock(state);
  solveBooks(state);
  for (const d of '419') pressKeypad(state, d);
  assert.equal(state.cabinetOpen, false, 'unlit painting: guessing must not work');
  shineTorch(state);
  for (const d of '914') pressKeypad(state, d);
  assert.equal(state.cabinetOpen, false);
  assert.equal(state.keypadEntry, '');
  for (const d of '419') pressKeypad(state, d);
  assert.equal(state.cabinetOpen, true);
});

test('wires must match colours and need the fuse first', () => {
  const state = createState();
  solveClock(state);
  solveBooks(state);
  solveKeypad(state);
  connectWire(state, 'amber', 'amber');
  assert.equal(state.wiresDone.length, 0, 'no fuse, no connection');
  fitFuse(state);
  connectWire(state, 'amber', 'teal');
  assert.equal(state.wiresDone.length, 0);
  assert.equal(state.mistakes, 1);
  connectWire(state, 'amber', 'amber');
  connectWire(state, 'amber', 'amber');
  assert.equal(state.wiresDone.length, 1, 'duplicate joins do not double-count');
  connectWire(state, 'teal', 'teal');
  connectWire(state, 'violet', 'violet');
  assert.equal(state.powerOn, true);
});

test('key assembly needs all fragments and power', () => {
  const state = createState();
  solveClock(state);
  solveBooks(state);
  solveKeypad(state);
  assembleKey(state);
  assert.equal(state.keyAssembled, false, 'no power yet');
  solvePower(state);
  assembleKey(state);
  assert.equal(state.keyAssembled, true);
  assert.ok(!state.inventory.includes('fragment1'));
});

test('hints name the current stage and cost score', () => {
  const state = createState();
  useHint(state);
  assert.match(state.message, /7:20/);
  assert.equal(state.hintsUsed, 1);
  solveClock(state);
  useHint(state);
  assert.match(state.message, /crimson/i);
});

test('score rewards speed and punishes hints and mistakes', () => {
  const clean = createState();
  solveClock(clean); solveBooks(clean); solveKeypad(clean); solvePower(clean);
  assembleKey(clean); unlockDoor(clean);
  const messy = createState();
  useHint(messy); useHint(messy);
  solveClock(messy); pressBook(messy, 'teal'); solveBooks(messy);
  solveKeypad(messy); solvePower(messy); assembleKey(messy); unlockDoor(messy);
  assert.ok(scoreFor(clean, 240) > scoreFor(messy, 240));
  assert.ok(scoreFor(clean, 240) > scoreFor(clean, 600));
  assert.equal(scoreFor(createState(), 10), 0, 'no escape, no score');
});
