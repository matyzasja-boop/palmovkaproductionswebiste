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

  const logo = document.createElement('img');
  logo.className = 'discord-launch-logo';
  logo.src = 'media/discord-symbol.svg';
  logo.alt = '';
  logo.width = 65;
  logo.height = 48;

  const openInvite = document.createElement('a');
  openInvite.className = 'discord-launch-invite';
  openInvite.href = invite.href;
  openInvite.target = '_blank';
  openInvite.rel = 'noopener';
  openInvite.textContent = 'Open Discord invite ↗';
  openInvite.dataset.en = openInvite.textContent;
  openInvite.dataset.cs = 'Otevřít pozvánku na Discord ↗';
  openInvite.hidden = true;
  openInvite.addEventListener('click', () => { openInvite.hidden = true; });

  effect.append(logo, openInvite);
  document.body.append(effect);

  const maximumStretch = 108;
  const launchDistance = 305;
  const animations = [];
  let distance = 0;
  let stretch = 0;
  let hasPulled = false;
  let wheelRelease;
  let touch;

  function atBottom() {
    const page = document.scrollingElement;
    return page.scrollHeight - page.clientHeight - page.scrollTop <= 2;
  }

  function restorePage() {
    document.body.classList.remove('discord-stretching');
    document.body.style.removeProperty('--discord-stretch');
  }

  function reset() {
    clearTimeout(wheelRelease);
    touch = undefined;
    distance = 0;
    stretch = 0;
    hasPulled = false;
    restorePage();
    for (const animation of animations.splice(0)) animation.cancel();
    effect.replaceChildren(logo, openInvite);
    effect.dataset.state = 'idle';
    effect.style.removeProperty('--discord-peek');
    openInvite.hidden = true;
  }

  function pullBy(delta) {
    distance = Math.max(0, Math.min(650, distance + delta));
    // Each additional wheel tick or finger movement stretches the page a little less.
    stretch = maximumStretch * distance / (distance + 135);
    const progress = stretch / maximumStretch;
    const peek = (1 - Math.exp(-distance / 5)) * (0.94 - 0.83 * progress);
    hasPulled = true;
    openInvite.hidden = true;
    effect.dataset.state = 'pulling';
    document.body.classList.add('discord-stretching');
    document.body.style.setProperty('--discord-stretch', stretch + 'px');
    effect.style.setProperty('--discord-peek', peek * 100 + '%');
  }

  function openInNewTab() {
    // Wheel events do not grant popup permission. Offer a real link if the browser blocks it.
    const tab = window.open('about:blank', '_blank');
    if (tab) {
      tab.opener = null;
      tab.location.replace(invite.href);
    } else {
      openInvite.hidden = false;
    }
  }

  async function release() {
    clearTimeout(wheelRelease);
    if (distance < launchDistance || !atBottom() || !logo.naturalWidth) {
      reset();
      return;
    }

    const current = getComputedStyle(logo).transform;
    const strength = stretch / maximumStretch;
    const height = logo.offsetTop + 1;
    const speed = 1.1 + 4.8 * strength;
    const duration = Math.round(Math.max(145, Math.min(720, height / speed)));
    restorePage();
    effect.dataset.state = 'flying';
    const flight = logo.animate([
      { transform: current },
      { transform: `translate(-50%, -${height}px)` },
    ], { duration, easing: 'cubic-bezier(.29,.68,.55,1)', fill: 'forwards' });
    animations.push(flight);

    try {
      await flight.finished;
      effect.dataset.state = 'bursting';
      const spread = Math.min(effect.clientWidth * 0.36, 76 + strength * 110);
      const debris = document.createDocumentFragment();
      const particles = Array.from({ length: 24 }, (_, index) => {
        const particle = document.createElement('span');
        particle.className = 'discord-launch-particle';
        particle.setAttribute('aria-hidden', 'true');
        particle.style.color = ['#5865f2', '#8c79f7', '#fff36c', '#ffb7d7'][index % 4];
        debris.append(particle);
        return particle;
      });
      effect.append(debris);
      for (const [index, particle] of particles.entries()) {
        const angle = Math.PI * (index + 0.5) / particles.length;
        const radius = spread * (0.35 + (index % 7) / 9);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const spin = index % 2 ? -165 : 165;
        animations.push(particle.animate([
          { transform: 'translate(-50%, 0) scale(.7)', opacity: 1 },
          { transform: `translate(${x * 0.75}px, ${y * 0.68}px) rotate(${spin * 0.65}deg)`, opacity: 1, offset: 0.54 },
          { transform: `translate(${x}px, ${y + 23}px) rotate(${spin}deg) scale(.25)`, opacity: 0 },
        ], { duration: 385 + (index % 4) * 30, easing: 'ease-out', fill: 'forwards' }));
      }
      await Promise.all(animations.slice(1).map(animation => animation.finished));
      reset();
      openInNewTab();
    } catch {
      // Scrolling away, Escape, or leaving the page can cancel the running animations.
    }
  }

  window.addEventListener('wheel', (event) => {
    if (reducedMotion.matches || event.ctrlKey || event.defaultPrevented) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.deltaY < 0) {
      if (hasPulled || !openInvite.hidden) reset();
      return;
    }
    if (!event.deltaY || touch || !atBottom()) return;

    if (event.cancelable) event.preventDefault();
    if (animations.length) return;
    pullBy(Math.min(event.deltaY * unit, 112));
    clearTimeout(wheelRelease);
    wheelRelease = setTimeout(release, 155);
  }, { passive: false });

  window.addEventListener('touchstart', (event) => {
    if (reducedMotion.matches || event.touches.length !== 1) {
      if (touch?.pulling) reset();
      touch = undefined;
      return;
    }
    if (event.target.closest('button, input, select, textarea, .model-surface, .discord-launch-invite')) return;
    if (hasPulled && !animations.length) reset();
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
    if (!atBottom() || !dy || dx > Math.abs(dy)) return;
    if (dy < 0 && (!touch.pulling || animations.length)) return;

    if (event.cancelable) event.preventDefault();
    if (animations.length) return;
    touch.pulling = true;
    pullBy(dy * 1.55);
  }, { passive: false });

  window.addEventListener('touchend', () => {
    if (touch?.pulling) release();
    touch = undefined;
  });
  window.addEventListener('touchcancel', () => {
    if (touch?.pulling) reset();
    touch = undefined;
  });
  function syncScrollBoundary() {
    const atEnd = atBottom();
    root.classList.toggle('discord-at-end', atEnd && !reducedMotion.matches);
    if (!atEnd && (hasPulled || !openInvite.hidden)) reset();
  }

  window.addEventListener('scroll', syncScrollBoundary, { passive: true });
  window.addEventListener('resize', syncScrollBoundary);
  window.addEventListener('pageshow', syncScrollBoundary);
  window.addEventListener('pagehide', reset);
  reducedMotion.addEventListener('change', () => {
    reset();
    syncScrollBoundary();
  });
  syncScrollBoundary();
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (hasPulled || !openInvite.hidden)) reset();
  });
}
