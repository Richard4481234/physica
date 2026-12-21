// Schedule only experiment updates. Browser and UI animation frames stay native.
window.PhysicaMotion = (() => {
  'use strict';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const pending = new Map();
  let serial = 0, frameId = null, last = null, elapsed = 0;
  let hold = preference.matches, refresh = true, resumeButton, replaced;
  function request() {
    if (!pending.size || document.hidden || (hold && !refresh) || frameId !== null) return;
    frameId = requestAnimationFrame(tick);
  }
  function tick(now) {
    frameId = null;
    if (document.hidden || (hold && !refresh)) return;
    if (!hold && last !== null) elapsed += now-last;
    last = hold ? null : now;
    refresh = false;
    // A callback may enqueue its successor or cancel another callback in this batch.
    const batch = [...pending.keys()];
    for (const key of batch) {
      const callback = pending.get(key);
      if (!callback) continue;
      pending.delete(key);
      callback(elapsed + 1);
    }
    if (hold && pending.size) offerPlay();
    request();
  }
  function frame(callback) {
    const key = ++serial;
    pending.set(key, callback);
    request();
    return key;
  }
  function cancel(key) {
    pending.delete(key);
    if (!pending.size && frameId !== null) { cancelAnimationFrame(frameId); frameId = null; }
  }
  function redraw() {
    if (!hold) return;
    refresh = true;
    request();
  }
  function resume() {
    hold = false;
    if (replaced) replaced.hidden = false;
    if (resumeButton) {
      const focused = document.activeElement === resumeButton;
      resumeButton.remove();
      if (focused && replaced) replaced.focus({preventScroll:true});
    }
    resumeButton = replaced = null;
    request();
  }
  function offerPlay() {
    if (resumeButton || !document.body) return;
    const play = document.querySelector('#play, #pause, #toggle');
    // Launch and release experiments already have an explicit start action.
    if (play && !/pause/i.test(play.textContent)) return;
    resumeButton = document.createElement('button');
    resumeButton.type = 'button';
    resumeButton.className = 'experiment-resume';
    resumeButton.textContent = 'Play animation';
    resumeButton.title = 'Motion is paused by your device preference';
    resumeButton.addEventListener('click',resume);
    if (play) {
      replaced = play;
      play.hidden = true;
      play.before(resumeButton);
    } else {
      const tools = document.querySelector('.experiment-tools');
      const heading = document.querySelector('h1');
      if (tools) tools.prepend(resumeButton);
      else if (heading) heading.after(resumeButton);
      else document.body.prepend(resumeButton);
    }
  }
  document.addEventListener('visibilitychange', () => {
    last = null;
    if (document.hidden && frameId !== null) { cancelAnimationFrame(frameId); frameId=null; }
    else request();
  });
  preference.addEventListener('change', e => {
    last = null;
    if (e.matches) { hold = true; redraw(); }
    else resume();
  });
  document.addEventListener('click',e => {
    const button = e.target.closest('button');
    if (hold && button && /^(play|launch|push|rerun|drop|restart|uniform)$/.test(button.id) &&
        !/pause/i.test(button.textContent)) resume();
    else redraw();
  },true);
  for (const type of ['change','input','pointerup','resize']) window.addEventListener(type,redraw,true);
  document.addEventListener('pointermove', e => { if (e.buttons && e.target.closest('canvas')) redraw(); },true);
  return {frame,cancel};
})();
