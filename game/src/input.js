// Keyboard and mouse input for two players on one keyboard, plus the title-screen
// buttons. Each player gets a held-direction set and pressed-edge actions, rebuilt
// every frame from the key set, so the fight code never touches the DOM.
//
// P1: A/D walk, W jump, S block, F jab, G cross, H kick, J special (R also works).
// P2: arrows walk/jump/block, Comma jab, Period cross, Slash kick, ShiftRight special.
// Enter/Space confirms on menus; Esc or P pauses; M toggles the music.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  cross: ['KeyG'],
  kick: ['KeyH'],
  special: ['KeyJ', 'KeyR'],
};
const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['Comma'],
  cross: ['Period'],
  kick: ['Slash'],
  special: ['ShiftRight', 'Quote'],
};
const GAME_KEYS = new Set([
  ...Object.values(P1_KEYS).flat(),
  ...Object.values(P2_KEYS).flat(),
  'Enter', 'Space', 'Escape', 'KeyP', 'KeyM', 'NumpadEnter',
]);

function blankPlayer() {
  return { left: false, right: false, jump: false, block: false, jab: false, cross: false, kick: false, special: false };
}

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let actions = 0;
  let click = null;

  function onKeyDown(event) {
    if (!GAME_KEYS.has(event.code)) return;
    event.preventDefault();
    if (!down.has(event.code)) pressed.add(event.code);
    down.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space' || event.code === 'NumpadEnter') actions |= ACTION_CONFIRM;
    if (event.code === 'Escape' || event.code === 'KeyP') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
  }
  function onKeyUp(event) {
    down.delete(event.code);
  }
  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function readPlayer(map) {
    const out = blankPlayer();
    for (const [action, codes] of Object.entries(map)) {
      out[action] = codes.some((code) => down.has(code));
    }
    // Edge actions (jump / attacks) fire only on the frame the key went down.
    for (const action of ['jump', 'jab', 'cross', 'kick', 'special']) {
      out[action] = map[action].some((code) => pressed.has(code));
    }
    return out;
  }

  return {
    /** One frame of input for both players; clears the pressed edges it consumed. */
    poll() {
      const frame = { p1: readPlayer(P1_KEYS), p2: readPlayer(P2_KEYS), click };
      click = null;
      pressed.clear();
      return frame;
    },
    takeActions() {
      const value = actions;
      actions = 0;
      return value;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointer);
    },
  };
}
