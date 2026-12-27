'use strict';

const screenView = $('#session');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const lengthRequired = 8;
let strokes = 0;
let startupAudio;
let locked = false;

function playBoot() {
  // Mobile browsers may grant audio playback on touch release, not on press.
  const events = ['keydown', 'pointerdown', 'pointerup', 'click'];
  function cleanup() {
    for (const event of events) window.removeEventListener(event, retry, true);
  }
  function retry() {
    if (!screenView.classList.contains('logon')) return cleanup();
    if (startupAudio && !startupAudio.paused) return;
    startupAudio = sound('Startup');
    if (startupAudio) startupAudio.addEventListener('playing', cleanup, {once: true});
    else cleanup();
  }
  for (const event of events) window.addEventListener(event, retry, true);
  retry();
}

function session(type) {
  if (type !== 'lock' && [...windowsList].some(w => w.dirty)) {
    return notify(tr('Save your work or close open documents before shutting down.', 'Před vypnutím uložte rozpracované soubory nebo zavřete jejich okna.'));
  }
  hide();
  $('#mailAlert')?.remove();
  for (const a of players) a.pause();
  desk.inert = $('#bar').inert = true;
  screenView.hidden = false;
  locked = type === 'lock';
  if (locked) {
    sound('Logoff Sound');
    showLogon();
    return;
  }
  sound('Shutdown');
  screenView.className = type;
  if (type === 'restart') {
    screenView.textContent = tr('Restarting…', 'Restartování…');
    setTimeout(() => location.reload(), 1300);
  } else {
    screenView.innerHTML = '<button>' + glyph('Power', 42) + tr('Power on','Zapnout') + '</button>';
    $('button', screenView).onclick = () => location.reload();
  }
}

function showLogon() {
  strokes = 0;
  screenView.className = 'logon';
  const password = tr('Password','Heslo');
  const keyboard = tr('On-Screen Keyboard','Klávesnice na obrazovce');
  document.title = 'Windows 7 | ' + tr('Log On','Přihlášení');
  screenView.innerHTML =
    '<div class="profile">' +
      (desktopSiteMode ? '<div class="portrait hostPortrait" aria-hidden="true">' + profileMark + '</div>' : '<div class="portrait"><img src="mercer.jpg" draggable="false" alt="' + accountName + '"></div>') +
      '<h1>' + accountName + '</h1>' +
      (locked ? '<p>' + tr('Locked','Uzamčeno') + '</p>' : '') +
      '<div class="entry">' +
        '<div role="textbox" aria-label="' + password + '" aria-readonly="true" tabindex="0" id="mask" data-placeholder="' + password + '"></div>' +
        tool('ArrowRight',tr('Log on','Přihlásit se'),'id="submitKey"') +
      '</div>' +
    '</div>' +
    '<div class="welcome" role="status"><i></i>' + tr('Welcome','Vítejte') + '</div>' +
    '<div class="loginTools">' + tool('Keyboard',keyboard,'id="keyboardToggle" aria-expanded="false"') +
      '<button id="language" title="English / Čeština"' + (locked && windowsList.size ? ' hidden' : '') + '>' + tr('EN','CS') + glyph('ChevronUp',12) + '</button>' +
    '</div>' +
    '<div id="languageList" hidden><button lang="en">English</button><button lang="cs">Čeština</button></div>' +
    '<div id="touchKeys" hidden aria-label="' + keyboard + '"></div>' +
    '<div class="wordmark">' + icon('flag',46) + '<span>' + (hostIsMac ? 'macOS' : 'Windows<sup>®</sup> 7') + ' <small>' + (hostIsMac ? 'Desktop' : 'Ultimate') + '</small></span></div>' +
    tool('Power',tr('Shut down','Vypnout'),'id="switchOff"') ;
  const keys = $('#touchKeys'), toggle = $('#keyboardToggle'), mask = $('#mask');
  for (let row of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']) {
    if (language === 'cs') row = row.replace(/[YZ]/g, c => c === 'Y' ? 'Z' : 'Y');
    const line = document.createElement('div');
    for (const letter of row) {
      const button = document.createElement('button');
      button.textContent = letter;
      button.onclick = () => keyStroke(1);
      line.append(button);
    }
    keys.append(line);
  }
  keys.lastChild.insertAdjacentHTML('beforeend', tool('ArrowLeft',tr('Backspace','Smazat znak')));
  keys.lastChild.lastChild.onclick = () => keyStroke(-1);
  function keyboardVisible(show) {
    keys.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
    screenView.classList.toggle('typing',show);
    $('#languageList').hidden = true;
  }
  toggle.onclick = () => keyboardVisible(keys.hidden);
  mask.onclick = () => {if (matchMedia('(pointer:coarse)').matches) keyboardVisible(true)};
  $('#submitKey').onclick = () => {mask.focus();keyStroke(1)};
  $('#switchOff').onclick = () => session('off');
  $('#language').onclick = () => {
    const open = $('#languageList').hidden;
    keyboardVisible(false);
    $('#languageList').hidden = !open;
  };
  for (const button of $$('#languageList button')) {
    button.setAttribute('aria-pressed',String(button.lang === language));
    button.onclick = () => {
      language = button.lang;
      try { localStorage.setItem(languageKey,language); } catch { /* Session only. */ }
      localizeDesktop();
      drawDesk(); drawTasks(); trayInit(); gadgets();
      showLogon();
    };
  }
  mask.focus({preventScroll:true});
}

// The story prompt accepts actions, not credentials. Only the count exists.
function keyStroke(delta) {
  if (!screenView.classList.contains('logon') || strokes >= lengthRequired) return;
  const field = $('#mask');
  if (delta < 0) {
    if (strokes) {
      field.lastChild.remove();
      strokes--;
      field.setAttribute('aria-valuetext', strokes + ' / ' + lengthRequired);
    }
    return;
  }
  strokes++;
  field.append(document.createElement('i'));
  field.setAttribute('aria-valuetext',strokes + ' / ' + lengthRequired);
  if (strokes !== lengthRequired) return;
  screenView.className = 'entering';
  screenView.inert = true;
  const reduced = motion.matches || state.noMotion;
  setTimeout(() => {
    if (startupAudio && !startupAudio.paused) startupAudio.pause();
    sound('Logon Sound');
    screenView.classList.add('greeting');
  }, reduced ? 0 : 220);
  setTimeout(() => screenView.classList.add('leaving'), reduced ? 110 : 1070);
  setTimeout(() => {
    screenView.hidden = true;
    screenView.replaceChildren();
    screenView.inert = desk.inert = $('#bar').inert = false;
    screenView.className = '';
    document.title = 'Windows 7 | ' + tr('Desktop','Plocha');
    if (!reduced) $('#bar').animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}],{duration:250,easing:'ease-out'});
    if (!locked && desktopSiteMode) launch('browser');
    if (!locked && !desktopSiteMode) storyArrival();
    if (locked && active) $('textarea, input:not([hidden])', active.el)?.focus();
  }, reduced ? 120 : 1450);
}

document.addEventListener('keydown', event => {
  if (screenView.hidden || dialog.open) return;
  event.stopImmediatePropagation();
  if (!screenView.classList.contains('logon') || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.key === 'Escape') {
    $('#languageList').hidden = true;
    if (!$('#touchKeys').hidden) $('#keyboardToggle').click();
    $('#mask').focus();
    return;
  }
  const erase = event.key === 'Backspace';
  if (!erase && !/^[\p{L}\p{N}]$/u.test(event.key) && !(event.key === 'Enter' && event.target === $('#mask'))) return;
  event.preventDefault();
  if (!event.repeat && !event.isComposing) keyStroke(erase ? -1 : 1);
},true);

localizeDesktop();
init();
showLogon();
playBoot();
