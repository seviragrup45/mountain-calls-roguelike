// Keyboard input. Held movement keys are read each turn; one-shot presses (start,
// restart, encounter choices, rest) are queued as actions and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], KeyK: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1], KeyJ: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], KeyH: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0], KeyL: [1, 0],
};
const WAIT = new Set(['Period', 'KeyX']);
const REST = new Set(['KeyR']);
// N starts a fresh run from the title or the run-over screen.
const NEW_RUN = new Set(['KeyN']);
const CONFIRM = new Set(['Space', 'Enter']);
const CHOICES = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4']);

export function createInput() {
  let queuedMove = null;
  let queuedChoice = 0;
  let queuedWait = false;
  let queuedRest = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const move = MOVES[event.code];
    if (move) { queuedMove = move; event.preventDefault(); return; }
    if (WAIT.has(event.code)) { queuedWait = true; event.preventDefault(); return; }
    if (REST.has(event.code)) { queuedRest = true; event.preventDefault(); return; }
    if (CHOICES.has(event.code)) {
      queuedChoice = Number(event.code.replace('Digit', '').replace('Numpad', ''));
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) { actions |= ACTION_CONFIRM; event.preventDefault(); }
  });
  window.addEventListener('blur', () => {
    queuedMove = null; queuedChoice = 0; queuedWait = false; queuedRest = false;
  });

  return {
    /** The next queued move, or null. */
    takeMove() { const m = queuedMove; queuedMove = null; return m; },
    /** The next queued encounter choice (1-4), or 0. */
    takeChoice() { const c = queuedChoice; queuedChoice = 0; return c; },
    takeWait() { const w = queuedWait; queuedWait = false; return w; },
    takeRest() { const r = queuedRest; queuedRest = false; return r; },
    takeActions() { const taken = actions; actions = 0; return taken; },
  };
}
