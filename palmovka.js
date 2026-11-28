'use strict';

const root = document.documentElement;
const languageToggle = document.getElementById('langToggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let language = 'en';

try {
  if (localStorage.getItem('palmovka-language') === 'cs') language = 'cs';
} catch {
  // English remains available if storage is disabled.
}

const viewerMessages = {
  loading: { en: 'Loading model views…', cs: 'Načítám pohledy na model…' },
  error: { en: 'The model views could not load. Reload the page to try again.', cs: 'Pohledy na model se nepodařilo načíst. Zkuste obnovit stránku.' },
};

function setViewerStatus(status, key) {
  status.textContent = key ? viewerMessages[key][language] : '';
  status.dataset.state = key;
}

function renderLanguage() {
  const czech = language === 'cs';
  root.lang = language;
  document.title = czech ? root.dataset.titleCs : root.dataset.titleEn;
  document.querySelector('nav').setAttribute('aria-label', czech ? 'Hlavní navigace' : 'Main navigation');
  for (const node of document.querySelectorAll('[data-en][data-cs]')) {
    node.textContent = node.dataset[language];
  }
  for (const image of document.querySelectorAll('[data-alt-en]')) {
    image.alt = czech ? image.dataset.altCs : image.dataset.altEn;
  }
  languageToggle.textContent = czech ? 'EN' : 'CZ';
  languageToggle.lang = czech ? 'en' : 'cs';
  languageToggle.setAttribute('aria-label', czech ? 'Switch to English' : 'Přepnout na češtinu');
  for (const status of document.querySelectorAll('.viewer-status[data-state]')) {
    setViewerStatus(status, status.dataset.state);
  }
}

languageToggle.addEventListener('click', () => {
  language = language === 'en' ? 'cs' : 'en';
  try {
    localStorage.setItem('palmovka-language', language);
  } catch {
    // The preference still applies to the current page.
  }
  renderLanguage();
});
mountDiscordLaunch();
languageToggle.hidden = false;
renderLanguage();

if (!reducedMotion.matches && typeof IntersectionObserver === 'function') {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arrived');
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px 12% 0px', threshold: 0.10 });
  for (const project of document.querySelectorAll('.game-card, .asset-card, .home-path')) {
    reveal.observe(project);
  }
}

const orbitFrames = new Map();
const orbitSteps = 48;
const orbitRows = 8;

function loadOrbitSheet(subject, row) {
  const source = 'orbit/' + subject + '/' + row + '.webp';
  let sheet = orbitFrames.get(source);
  orbitFrames.delete(source);
  if (!sheet) {
    const image = new Image();
    image.src = source;
    sheet = image.decode().then(() => image).catch(error => {
      if (orbitFrames.get(source) === sheet) orbitFrames.delete(source);
      throw error;
    });
  }
  orbitFrames.set(source, sheet);
  if (orbitFrames.size > 9) orbitFrames.delete(orbitFrames.keys().next().value);
  return sheet;
}

function mountOrbit(frame) {
  const canvas = frame.querySelector('canvas');
  const context = canvas.getContext('2d');
  const status = frame.querySelector('.viewer-status');
  const controls = frame.querySelector('.viewer-controls');
  if (!context) {
    setViewerStatus(status, 'error');
    return;
  }
  const initialAngle = Number(frame.dataset.angle);
  const defaultRow = 4;
  const side = canvas.width;
  const pointers = new Map();
  const spin = controls?.querySelector('[data-spin]');
  let azimuth = initialAngle;
  let tilt = defaultRow;
  let scale = 1;
  let currentRow = -1;
  let requestedRow = -1;
  let sheet;
  let queued = false;
  let rotationTimer;

  function draw() {
    const row = Math.round(tilt);
    if (row !== currentRow && row !== requestedRow) {
      requestedRow = row;
      loadOrbitSheet(frame.dataset.model, row).then(image => {
        if (Math.round(tilt) !== row) return;
        currentRow = row;
        sheet = image;
        setViewerStatus(status, '');
        if (controls) controls.hidden = false;
        scheduleDraw();
      }).catch(() => {
        if (Math.round(tilt) === row) setViewerStatus(status, 'error');
      });
    } else if (row === currentRow) {
      requestedRow = row;
      if (status.dataset.state) setViewerStatus(status, '');
    }
    if (!sheet) return;
    const step = (Math.round(azimuth) % orbitSteps + orbitSteps) % orbitSteps;
    const size = side * scale;
    const offset = (side - size) / 2;
    context.clearRect(0, 0, side, side);
    context.drawImage(sheet, step % 8 * side, Math.floor(step / 8) * side, side, side, offset, offset, size, size);
  }

  function scheduleDraw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      draw();
    });
  }

  function stopRotation() {
    clearInterval(rotationTimer);
    rotationTimer = undefined;
    spin?.setAttribute('aria-pressed', 'false');
  }

  function rotate(horizontal, vertical) {
    azimuth = (azimuth + horizontal) % orbitSteps;
    tilt = Math.min(orbitRows - 1, Math.max(0, tilt + vertical));
    scheduleDraw();
  }

  function zoom(factor) {
    scale = Math.min(1.85, Math.max(0.72, scale * factor));
    scheduleDraw();
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    stopRotation();
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
    if (pointers.size === 1) {
      const row = Math.round(tilt);
      for (const neighbor of [row - 1, row + 1]) {
        if (neighbor >= 0 && neighbor < orbitRows) loadOrbitSheet(frame.dataset.model, neighbor).catch(() => {});
      }
    }
  });
  canvas.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    pointers.set(event.pointerId, event);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(pointer => pointer.pointerId !== event.pointerId);
      const before = Math.hypot(previous.clientX - other.clientX, previous.clientY - other.clientY);
      const after = Math.hypot(event.clientX - other.clientX, event.clientY - other.clientY);
      if (before > 0 && after > 0) zoom(after / before);
      return;
    }
    rotate((previous.clientX - event.clientX) / 7, (event.clientY - previous.clientY) / 36);
  });
  canvas.addEventListener('lostpointercapture', event => pointers.delete(event.pointerId));
  canvas.addEventListener('wheel', event => {
    if (document.activeElement !== canvas) return;
    event.preventDefault();
    zoom(Math.exp(-Math.sign(event.deltaY) * 0.12));
  }, { passive: false });

  const keys = {
    ArrowLeft: () => rotate(-1, 0), ArrowRight: () => rotate(1, 0),
    ArrowUp: () => rotate(0, -1), ArrowDown: () => rotate(0, 1),
    '+': () => zoom(1.12), '=': () => zoom(1.12), '-': () => zoom(1 / 1.12),
  };
  canvas.addEventListener('keydown', event => {
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    stopRotation();
    keys[event.key]();
  });

  if (controls) {
    spin.addEventListener('click', () => {
      if (rotationTimer) {
        stopRotation();
        return;
      }
      spin.setAttribute('aria-pressed', 'true');
      rotationTimer = setInterval(() => {
        if (!document.hidden) rotate(1, 0);
      }, 90);
    });
    controls.querySelector('[data-reset]').addEventListener('click', () => {
      stopRotation();
      azimuth = initialAngle;
      tilt = defaultRow;
      scale = 1;
      scheduleDraw();
    });
  }

  setViewerStatus(status, 'loading');
  scheduleDraw();
}

for (const orbit of document.querySelectorAll('[data-model]')) {
  if (!orbit.hasAttribute('data-lazy') || typeof IntersectionObserver !== 'function') {
    mountOrbit(orbit);
    continue;
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    mountOrbit(orbit);
  }, { rootMargin: '200px 0px' });
  observer.observe(orbit);
}

function mountDiscordLaunch() {
  const invite = document.querySelector('.footer a[href^="https://discord.gg/"]');
  if (!invite || !Element.prototype.animate) return;

  const effect = document.createElement('div');
  effect.className = 'discord-launch';
  effect.dataset.state = 'idle';
  effect.setAttribute('aria-hidden', 'true');

  const logo = document.createElement('img');
  logo.className = 'discord-launch-logo';
  logo.src = 'media/discord-symbol.svg';
  logo.alt = '';
  logo.width = 65;
  logo.height = 48;
  effect.append(logo);
  document.body.append(effect);

  const releasePoint = 175;
  const animations = [];
  let distance = 0;
  let wheelRelease;
  let touch;

  function atBottom() {
    const page = document.scrollingElement;
    return page.scrollHeight - page.clientHeight - page.scrollTop <= 2;
  }

  function reset() {
    clearTimeout(wheelRelease);
    touch = undefined;
    distance = 0;
    for (const animation of animations.splice(0)) animation.cancel();
    effect.replaceChildren(logo);
    effect.dataset.state = 'idle';
    effect.style.removeProperty('--discord-lift');
  }

  function liftBy(delta) {
    distance = Math.min(390, distance + delta);
    const lift = 87 * (1 - Math.exp(-distance / 105));
    effect.dataset.state = 'peeking';
    effect.style.setProperty('--discord-lift', lift + 'px');
  }

  async function release() {
    clearTimeout(wheelRelease);
    if (distance < releasePoint || !atBottom() || !logo.naturalWidth) {
      reset();
      return;
    }

    effect.dataset.state = 'flying';
    const current = getComputedStyle(logo).transform;
    const peak = Math.round(effect.clientHeight * 0.35);
    const rise = effect.clientHeight - peak + 62 - logo.offsetHeight / 2;
    const flight = logo.animate([
      { transform: current },
      { transform: `translate(-50%, -${rise}px)` },
    ], { duration: 410, easing: 'cubic-bezier(.18,.71,.23,1)', fill: 'forwards' });
    animations.push(flight);

    try {
      await flight.finished;
      effect.dataset.state = 'bursting';
      const spread = Math.min(145, effect.clientWidth * 0.34);
      const debris = document.createDocumentFragment();
      const particles = Array.from({ length: 24 }, (_, index) => {
        const particle = document.createElement('span');
        particle.className = 'discord-launch-particle';
        particle.style.top = peak + 'px';
        particle.style.color = ['#5865f2', '#8c79f7', '#fff36c', '#ffb7d7'][index % 4];
        debris.append(particle);
        return particle;
      });
      effect.append(debris);
      for (const [index, particle] of particles.entries()) {
        const angle = index * Math.PI * (3 - Math.sqrt(5));
        const radius = spread * (0.45 + (index % 7) / 11);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const spin = index % 2 ? -165 : 165;
        animations.push(particle.animate([
          { transform: 'translate(-50%, -50%) scale(.7)', opacity: 1 },
          { transform: `translate(${x * 0.75}px, ${y * 0.85}px) rotate(${spin * 0.65}deg)`, opacity: 1, offset: 0.56 },
          { transform: `translate(${x}px, ${y + 20}px) rotate(${spin}deg) scale(.25)`, opacity: 0 },
        ], { duration: 410 + (index % 4) * 30, easing: 'ease-out', fill: 'forwards' }));
      }
      await Promise.all(animations.slice(1).map(animation => animation.finished));
      reset();
      // Same-tab navigation works after wheel gestures and lets the visitor return with Back.
      window.location.assign(invite.href);
    } catch {
      // Scrolling away, Escape, or leaving the page cancels the running animation.
    }
  }

  function isPlaying() {
    return animations.length > 0;
  }

  window.addEventListener('wheel', (event) => {
    if (reducedMotion.matches || event.ctrlKey || event.defaultPrevented) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.deltaY < 0) {
      if (distance) reset();
      return;
    }
    if (!event.deltaY || touch || !atBottom()) return;

    if (event.cancelable) event.preventDefault();
    if (isPlaying()) return;
    liftBy(Math.min(event.deltaY * unit, 92));
    clearTimeout(wheelRelease);
    wheelRelease = setTimeout(release, 175);
  }, { passive: false });

  window.addEventListener('touchstart', (event) => {
    if (reducedMotion.matches || event.touches.length !== 1) {
      if (touch?.pulling) reset();
      touch = undefined;
      return;
    }
    if (event.target.closest('button, input, select, textarea, .model-surface')) return;
    if (distance && !isPlaying()) reset();
    const { clientX, clientY } = event.touches[0];
    touch = { x: clientX, y: clientY, pulling: false };
  }, { passive: true });

  window.addEventListener('touchmove', (event) => {
    if (!touch || event.touches.length !== 1 || event.defaultPrevented) return;
    const { clientX, clientY } = event.touches[0];
    const dy = touch.y - clientY;
    const dx = Math.abs(touch.x - clientX);
    touch.x = clientX;
    touch.y = clientY;
    if (!atBottom() || dx > Math.abs(dy)) return;
    if (dy < 0) {
      if (touch.pulling || isPlaying()) reset();
      return;
    }
    if (!dy) return;
    if (event.cancelable) event.preventDefault();
    if (isPlaying()) return;
    touch.pulling = true;
    liftBy(dy * 1.35);
  }, { passive: false });

  window.addEventListener('touchend', () => {
    if (touch?.pulling) release();
    touch = undefined;
  });
  window.addEventListener('touchcancel', () => {
    if (touch?.pulling) reset();
    touch = undefined;
  });
  window.addEventListener('scroll', () => {
    if (distance && !atBottom()) reset();
  }, { passive: true });
  window.addEventListener('pagehide', reset);
  reducedMotion.addEventListener('change', reset);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && distance) reset();
  });
}
