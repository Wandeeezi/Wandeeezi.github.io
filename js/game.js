import { locations } from './data.js';
import { Player } from './player.js';
import { createWorld, renderMinimap, renderWorld } from './world.js';
import { createDialogue } from './ui.js';

const keys = new Map([
  ['w', 'up'], ['arrowup', 'up'], ['a', 'left'], ['arrowleft', 'left'],
  ['s', 'down'], ['arrowdown', 'down'], ['d', 'right'], ['arrowright', 'right'],
]);

export function createGame() {
  const frame = document.querySelector('#game-frame');
  const viewport = document.querySelector('#viewport');
  const world = createWorld();
  const player = new Player();
  const ctx = document.querySelector('#world').getContext('2d');
  const map = document.querySelector('#minimap');
  const mapContext = map.getContext('2d');
  const start = document.querySelector('#start');
  const intro = document.querySelector('#intro');
  const pause = document.querySelector('#pause');
  const fullscreen = document.querySelector('#fullscreen');
  const prompt = document.querySelector('#interact-prompt');
  const landmarkStatus = document.querySelector('#landmark-status');
  const touch = document.querySelector('#touch-controls');
  const touchInteract = document.querySelector('#touch-interact');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pressed = new Set();
  const pointers = new Map();
  let started = false;
  let lastTime = 0;
  let elapsed = 0;
  let lastPaint = -Infinity;
  let near;
  let audio;
  let sound = false;

  function clearInput() {
    pressed.clear();
    pointers.clear();
  }

  const dialogue = createDialogue(() => {
    clearInput();
    lastTime = 0;
    if (frame.querySelector('#dialogue').returnValue !== 'navigate') viewport.focus({ preventScroll: true });
  });

  function tone() {
    if (!sound) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      audio ??= new Context();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(440, audio.currentTime);
      oscillator.frequency.setValueAtTime(588, audio.currentTime + .05);
      volume.gain.setValueAtTime(.055, audio.currentTime);
      volume.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .16);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + .16);
    } catch {
      sound = false;
    }
  }

  function nearby() {
    let closest;
    let best = 17;
    for (const location of locations) {
      const distance = Math.hypot(location.x - player.x, location.y - player.y);
      if (distance < best) {
        best = distance;
        closest = location;
      }
    }
    return closest;
  }

  function updatePrompt() {
    const location = started ? nearby() : undefined;
    if (location === near) return;
    near = location;
    prompt.hidden = !near;
    touchInteract.disabled = !near;
    landmarkStatus.textContent = near ? near.name + ' nearby. Press E to interact.' : '';
    if (near) prompt.textContent = 'E · ' + near.name;
  }

  function interact() {
    if (!started || !near || dialogue.open) return;
    clearInput();
    tone();
    dialogue.location(near);
  }

  function pauseGame() {
    if (!started || dialogue.open) return;
    clearInput();
    dialogue.pause({
      sound,
      reset() {
        player.reset();
        updatePrompt();
      },
      toggleSound() {
        sound = !sound;
        tone();
        return sound;
      },
    });
  }

  function paint() {
    renderWorld(ctx, world, player, near, motion.matches ? 0 : elapsed);
    if (started) renderMinimap(mapContext, player);
  }

  function tick(now) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .035) : 0;
    lastTime = now;
    if (!dialogue.open) {
      if (!motion.matches) elapsed += dt;
      if (started) {
        const active = new Set([...pressed].map(key => keys.get(key)).concat([...pointers.values()]));
        const dx = Number(active.has('right')) - Number(active.has('left'));
        const dy = Number(active.has('down')) - Number(active.has('up'));
        player.move(world, dx, dy, dt);
        if (motion.matches) player.moving = false;
        updatePrompt();
      }
      if (now - lastPaint >= 31) {
        paint();
        lastPaint = now;
      }
    }
    requestAnimationFrame(tick);
  }

  start.addEventListener('click', () => {
    started = true;
    intro.hidden = true;
    map.hidden = false;
    touch.hidden = false;
    pause.disabled = false;
    updatePrompt();
    viewport.focus({ preventScroll: true });
  });
  pause.addEventListener('click', pauseGame);
  prompt.addEventListener('click', interact);
  touchInteract.addEventListener('click', interact);

  frame.addEventListener('keydown', event => {
    if (!started || dialogue.open || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 'escape') {
      event.preventDefault();
      pauseGame();
    } else if (keys.has(key) && (viewport.contains(event.target) || touch.contains(event.target))) {
      event.preventDefault();
      pressed.add(key);
    } else if (key === 'e' && !event.repeat) {
      event.preventDefault();
      interact();
    }
  });
  addEventListener('keyup', event => pressed.delete(event.key.toLowerCase()));
  addEventListener('blur', clearInput);
  frame.addEventListener('focusout', event => {
    if (!frame.contains(event.relatedTarget)) clearInput();
  });
  document.addEventListener('visibilitychange', () => {
    clearInput();
    lastTime = 0;
  });

  for (const control of touch.querySelectorAll('[data-direction]')) {
    control.addEventListener('pointerdown', event => {
      event.preventDefault();
      control.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, control.dataset.direction);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      control.addEventListener(end, event => pointers.delete(event.pointerId));
    }
    control.addEventListener('click', event => {
      if (event.detail !== 0) return;
      const direction = control.dataset.direction;
      player.move(world, Number(direction === 'right') - Number(direction === 'left'),
        Number(direction === 'down') - Number(direction === 'up'), .11);
      updatePrompt();
    });
  }

  if (document.fullscreenEnabled && frame.requestFullscreen) {
    fullscreen.hidden = false;
    fullscreen.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await frame.requestFullscreen();
        fullscreen.setAttribute('title', fullscreen.textContent);
      } catch {
        fullscreen.setAttribute('title', 'Fullscreen is unavailable');
      }
    });
    document.addEventListener('fullscreenchange', () => {
      fullscreen.textContent = document.fullscreenElement === frame ? 'Exit Fullscreen' : 'Fullscreen';
    });
  }

  paint();
  requestAnimationFrame(tick);
}

