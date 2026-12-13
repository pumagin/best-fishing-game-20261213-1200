// input.js — keyboard, mouse and touch folded into one small event stream:
// press / release for the cast-and-reel button, plus named keys.

export function makeInput(canvas, handlers) {
  const state = { held: false };

  function press(source) {
    if (state.held) return;
    state.held = true;
    handlers.press(source);
  }
  function release(source) {
    if (!state.held) return;
    state.held = false;
    handlers.release(source);
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') {
      e.preventDefault();
      press('key');
    } else {
      handlers.key(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') release('key');
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    press('pointer');
  });
  window.addEventListener('pointerup', () => release('pointer'));
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  return state;
}
