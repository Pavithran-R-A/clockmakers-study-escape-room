// The Clockmaker's Study — pure puzzle state machine.
// No DOM here: every lock, clue and inventory change is a deterministic
// transition, so the whole escape can be unit-tested in Node and replayed
// in the browser with exactly the same rules.

export const CLOCK_ANSWER = Object.freeze({ hour: 7, minute: 20 });
export const BOOK_ORDER = Object.freeze(['crimson', 'gold', 'teal', 'violet']);
export const KEYPAD_ANSWER = '419';
export const WIRE_PAIRS = Object.freeze([
  ['amber', 'amber'],
  ['teal', 'teal'],
  ['violet', 'violet'],
]);

export const ITEMS = Object.freeze({
  uvTorch: { icon: '🔦', name: 'UV torch', blurb: 'A violet beam that wakes hidden ink.' },
  fuse: { icon: '🧨', name: 'Ceramic fuse', blurb: 'Rated for one very stubborn door.' },
  fragment1: { icon: '🗝️', name: 'Key fragment I', blurb: 'The bow of a brass key.' },
  fragment2: { icon: '⚙️', name: 'Key fragment II', blurb: 'The shaft, cut with three teeth.' },
  fragment3: { icon: '✦', name: 'Key fragment III', blurb: 'The bit that actually turns.' },
  finalKey: { icon: '🔑', name: 'The Clockmaker’s key', blurb: 'Three fragments, one way out.' },
});

export function createState() {
  return {
    stage: 0, // 0 clock, 1 books, 2 painting/keypad, 3 fuse/wires, 4 key, 5 escaped
    clock: { hour: 11, minute: 5 },
    drawerOpen: false,
    bookProgress: [],
    safeOpen: false,
    paintingLit: false,
    keypadEntry: '',
    cabinetOpen: false,
    fuseFitted: false,
    wiresDone: [],
    powerOn: false,
    keyAssembled: false,
    escaped: false,
    inventory: [],
    hintsUsed: 0,
    mistakes: 0,
    message: 'The door clicked shut behind you. Somewhere in this study, a clock is still keeping the wrong time.',
  };
}

function say(state, message) {
  state.message = message;
  return state;
}

function give(state, item) {
  if (!state.inventory.includes(item)) state.inventory.push(item);
}

export function setClock(state, hour, minute) {
  if (state.drawerOpen) return say(state, 'The drawer is already open. The clock ticks, smug and correct.');
  state.clock = { hour: ((hour + 11) % 12) + 1, minute: ((minute % 60) + 60) % 60 };
  if (state.clock.hour === CLOCK_ANSWER.hour && state.clock.minute === CLOCK_ANSWER.minute) {
    state.drawerOpen = true;
    state.stage = Math.max(state.stage, 1);
    give(state, 'uvTorch');
    give(state, 'fragment1');
    return say(state, '7:20. A spring sighs inside the desk — the drawer slides open. Inside: a UV torch and key fragment I.');
  }
  return say(state, `The hands settle on ${state.clock.hour}:${String(state.clock.minute).padStart(2, '0')}. Nothing answers. The note said tea at seven-twenty…`);
}

export function pressBook(state, colour) {
  if (state.safeOpen) return say(state, 'Behind the books, the little safe stands open and empty.');
  if (!state.drawerOpen) return say(state, 'The books are handsome, but something earlier in the room wants attention first.');
  const expected = BOOK_ORDER[state.bookProgress.length];
  if (colour !== expected) {
    state.bookProgress = [];
    state.mistakes += 1;
    return say(state, 'A dull clunk. The spines reset — the order matters, and the rug remembers it: dusk, lamplight, river, shadow.');
  }
  state.bookProgress.push(colour);
  if (state.bookProgress.length === BOOK_ORDER.length) {
    state.safeOpen = true;
    state.stage = Math.max(state.stage, 2);
    give(state, 'fuse');
    give(state, 'fragment2');
    return say(state, 'Crimson, gold, teal, violet. The shelf swings aside: a ceramic fuse and key fragment II.');
  }
  return say(state, `${colour[0].toUpperCase() + colour.slice(1)} sinks in with a soft click. ${state.bookProgress.length} of 4.`);
}

export function shineTorch(state) {
  if (!state.inventory.includes('uvTorch')) return say(state, 'You need a light that shows what daylight hides.');
  state.paintingLit = true;
  return say(state, 'Violet light crawls over the painting. Hidden ink blooms: three digits, 4 · 1 · 9, hidden in plain sight all along.');
}

export function pressKeypad(state, digit) {
  if (state.cabinetOpen) return say(state, 'The keypad glows green. The cabinet is open.');
  if (!state.paintingLit) {
    state.mistakes += 1;
    return say(state, 'The keypad blinks, unimpressed. Guessing is not a clue. Something in the room knows these digits.');
  }
  if (digit === 'clear') {
    state.keypadEntry = '';
    return say(state, 'Keypad cleared.');
  }
  state.keypadEntry = (state.keypadEntry + digit).slice(0, 3);
  if (state.keypadEntry.length < 3) return say(state, `Keypad: ${state.keypadEntry}${'·'.repeat(3 - state.keypadEntry.length)}`);
  if (state.keypadEntry === KEYPAD_ANSWER) {
    state.cabinetOpen = true;
    state.stage = Math.max(state.stage, 3);
    give(state, 'fragment3');
    return say(state, '4-1-9. The wall cabinet pops open — key fragment III, and a fuse box with its fuse missing.');
  }
  state.keypadEntry = '';
  state.mistakes += 1;
  return say(state, 'A flat buzz. The painting’s digits were 4, 1, 9 — in that order.');
}

export function fitFuse(state) {
  if (state.fuseFitted) return say(state, 'The fuse sits snug. Now the wires want their colours matched.');
  if (!state.cabinetOpen) return say(state, 'The fuse box is behind the keypad cabinet.');
  if (!state.inventory.includes('fuse')) return say(state, 'An empty fuse holder. The bookshelf safe kept a fuse, if you can open it.');
  state.fuseFitted = true;
  state.inventory = state.inventory.filter((item) => item !== 'fuse');
  return say(state, 'The ceramic fuse clicks home. Three loose wires hum, waiting for their twins.');
}

export function connectWire(state, left, right) {
  if (!state.fuseFitted) return say(state, 'No fuse, no current. Fit the fuse first.');
  if (state.powerOn) return say(state, 'Power hums through the door lock already.');
  if (left !== right) {
    state.mistakes += 1;
    return say(state, `Sparks! ${left} does not belong with ${right}. Match each wire to its own colour.`);
  }
  if (!state.wiresDone.includes(left)) state.wiresDone.push(left);
  if (state.wiresDone.length === WIRE_PAIRS.length) {
    state.powerOn = true;
    state.stage = Math.max(state.stage, 4);
    return say(state, 'Amber, teal, violet — the room exhales. Power reaches the door lock, and its keyhole ring lights gold.');
  }
  return say(state, `${left[0].toUpperCase() + left.slice(1)} joined. ${state.wiresDone.length} of 3 wires humming.`);
}

export function assembleKey(state) {
  if (state.keyAssembled) return say(state, 'The assembled key is warm in your hand.');
  const fragments = ['fragment1', 'fragment2', 'fragment3'];
  const missing = fragments.filter((fragment) => !state.inventory.includes(fragment));
  if (missing.length > 0) {
    return say(state, `The fragments you hold do not yet make a key — ${missing.length} piece${missing.length === 1 ? '' : 's'} still hidden in the room.`);
  }
  if (!state.powerOn) return say(state, 'The fragments fit, but the lock is dead. It needs power before it will turn.');
  state.keyAssembled = true;
  state.inventory = state.inventory.filter((item) => !fragments.includes(item));
  give(state, 'finalKey');
  return say(state, 'Bow, shaft and bit click into one brass key. The lit keyhole is waiting.');
}

export function unlockDoor(state) {
  if (state.escaped) return say(state, 'You are already out. The study keeps its secrets.');
  if (!state.keyAssembled) {
    state.mistakes += 1;
    return say(state, 'The door lock is lit but empty. It wants the Clockmaker’s assembled key — three fragments, powered lock.');
  }
  state.escaped = true;
  state.stage = 5;
  return say(state, 'The key turns like it was always meant to. Dawn, rain-washed stone, and freedom.');
}

export const HINTS = Object.freeze([
  'Read the desk note, then set the wall clock to the time it names: 7:20.',
  'The rug’s border is the order: crimson (dusk), gold (lamplight), teal (river), violet (shadow). Press those book spines.',
  'Use the UV torch on the painting. The digits it reveals — 4, 1, 9 — open the keypad cabinet.',
  'Fit the ceramic fuse in the fuse box, then join each wire to its matching colour: amber, teal, violet.',
  'With power on, assemble the three key fragments from your inventory, then unlock the door.',
  'You are out. Restart to chase a faster, hint-free escape.',
]);

export function useHint(state) {
  state.hintsUsed += 1;
  return say(state, `Hint: ${HINTS[Math.min(state.stage, HINTS.length - 1)]}`);
}

export function scoreFor(state, elapsedSeconds) {
  if (!state.escaped) return 0;
  return Math.max(100, 1000 - elapsedSeconds - state.hintsUsed * 75 - state.mistakes * 15);
}

export function objectiveFor(state) {
  return [
    'Objective: find what the clock is hiding.',
    'Objective: the books remember an order.',
    'Objective: light the painting, then feed the keypad.',
    'Objective: give the door lock its power back.',
    'Objective: assemble the key and leave.',
    'Escaped.',
  ][Math.min(state.stage, 5)];
}
