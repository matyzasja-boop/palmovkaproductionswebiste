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
mountSlingshot();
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

function mountSlingshot() {
  const footer = document.querySelector('.footer');
  if (!footer || !Element.prototype.animate) return;

  const launcher = document.createElement('div');
  launcher.className = 'cat-launcher';
  launcher.dataset.state = 'idle';
  launcher.innerHTML = `
    <div class="cat-launcher-scene" aria-hidden="true">
      <div class="cat-launcher-card"></div>
      <span class="cat-launcher-band"></span>
      <span class="cat-launcher-band"></span>
      <img class="cat-launcher-cat" src="media/cat-cutout.png" width="52" height="62" alt="">
      <span class="cat-launcher-spark"></span>
    </div>
    <button class="cat-launcher-button" type="button" data-en="Launch the cat!" data-cs="Vystřelit kočku!">Launch the cat!</button>
  `;
  footer.append(launcher);

  const cat = launcher.querySelector('.cat-launcher-cat');
  const [leftBand, rightBand] = launcher.querySelectorAll('.cat-launcher-band');
  const maxPull = 70;
  let distance = 0;
  let pull = 0;
  let wheelRelease;
  let touch;
  let flight;

  function atBottom() {
    const page = document.scrollingElement;
    return page.scrollHeight - page.clientHeight - page.scrollTop <= 2;
  }

  function drawPull(value) {
    pull = value;
    const drop = reducedMotion.matches ? 0 : pull;
    launcher.style.setProperty('--cat-pull', drop + 'px');
    launcher.style.setProperty('--cat-tension', pull / maxPull);
    const rise = 7 + drop;
    const angle = Math.atan2(rise, 36) * 180 / Math.PI;
    const length = Math.hypot(36, rise) + 'px';
    leftBand.style.width = rightBand.style.width = length;
    leftBand.style.rotate = angle + 'deg';
    rightBand.style.rotate = (180 - angle) + 'deg';
  }

  function reset() {
    clearTimeout(wheelRelease);
    touch = undefined;
    if (flight) {
      flight.cancel();
      flight = undefined;
    }
    distance = 0;
    launcher.dataset.state = 'idle';
    drawPull(0);
  }

  function tug(dy) {
    distance = Math.min(750, distance + dy);
    launcher.dataset.state = 'pulling';
    // A resistance curve gives the first few ticks more travel than the last ones.
    drawPull(maxPull * (1 - Math.exp(-distance / 200)));
  }

  function release(strength = pull) {
    clearTimeout(wheelRelease);
    if (!atBottom() || strength < 8) {
      reset();
      return;
    }

    launcher.dataset.state = 'flying';
    const power = strength / maxPull;
    const height = Math.min(innerHeight * 0.78, 160 + power * innerHeight * 0.65);
    const drift = Math.min(innerWidth * 0.32, 70 + power * 150);
    const drop = pull;
    const frames = reducedMotion.matches
      ? [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }]
      : [
          { transform: `translate(-50%, ${drop}px) scale(1)`, offset: 0, easing: 'cubic-bezier(.14,.73,.2,1)' },
          { transform: `translate(-50%, -${height * 0.45}px) rotate(7deg) scale(1.14)`, offset: 0.25, easing: 'ease-out' },
          { transform: `translate(calc(-50% + ${drift}px), -${height}px) rotate(${35 + power * 48}deg) scale(.68)`, opacity: 1, offset: 0.75 },
          { transform: `translate(calc(-50% + ${drift * 1.2}px), -${height * 0.85}px) rotate(${76 + power * 62}deg) scale(.46)`, opacity: 0 },
        ];
    drawPull(0);
    const animation = cat.animate(frames, { duration: reducedMotion.matches ? 420 : 630 + power * 300 });
    flight = animation;
    animation.onfinish = () => {
      if (flight === animation) reset();
    };
  }

  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.deltaY < 0 && launcher.dataset.state === 'pulling') reset();
    if (touch || event.deltaY <= 0 || !atBottom()) return;

    if (event.cancelable) event.preventDefault();
    if (flight) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    tug(Math.min(event.deltaY * unit, 110));
    clearTimeout(wheelRelease);
    wheelRelease = setTimeout(release, 170);
  }, { passive: false });

  window.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) {
      if (touch) reset();
      return;
    }
    if (event.target.closest('button, input, select, textarea, .model-surface')) return;
    if (launcher.dataset.state === 'pulling') reset();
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
    if (dy < 0 && touch.pulling) {
      reset();
      return;
    }
    if (dy <= 0 || flight) return;
    if (event.cancelable) event.preventDefault();
    touch.pulling = true;
    tug(dy * 1.8);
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
    if (launcher.dataset.state !== 'idle' && !atBottom()) reset();
  }, { passive: true });
  window.addEventListener('blur', reset);
  reducedMotion.addEventListener('change', reset);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && launcher.dataset.state !== 'idle') reset();
  });
  launcher.querySelector('button').addEventListener('click', () => {
    if (flight) return;
    window.scrollTo({ top: document.scrollingElement.scrollHeight, behavior: 'instant' });
    release(45);
  });

  drawPull(0);
}
