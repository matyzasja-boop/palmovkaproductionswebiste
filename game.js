'use strict';

const desk = $('#desktop'),
  shortcuts = $('#shortcuts'),
  menu = $('#menu'),
  popup = $('#popup'),
  dialog = $('#dialog'),
  tasks = $('#tasks'),
  tray = $('#tray');
const desktopSiteMode = matchMedia('(min-width: 801px)').matches;
const hostPlatform = navigator.userAgentData?.platform || navigator.platform || '';
const hostIsMac = /mac/i.test(hostPlatform);
const accountName = desktopSiteMode ? (hostIsMac ? 'Mac User' : 'Windows User') : 'Daniel Mercer';
const profileMark = hostIsMac ? 'M' : 'W';
const storyAppIds = ['mail', 'casebook', 'radio', 'wallet'];
const languageKey = 'win7.language';
let language = 'en';
try {
  if (localStorage.getItem(languageKey) === 'cs') language = 'cs';
} catch {/* Use English when browser storage is unavailable. */}
const tr = (english, czech) => language === 'cs' ? czech : english;
const appLabels = () => ({
  mail: [tr('Windows Mail', 'Pošta Windows'), 'mail'],
  casebook: [tr('Investigation', 'Vyšetřování'), 'casebook'],
  radio: [tr('Evidence Viewer', 'Prohlížeč důkazů'), 'docs'],
  wallet: [tr('Wallet', 'Peněženka'), 'wallet'],
  explorer: [tr("Windows Explorer", "Průzkumník Windows"), 'explorer'],
  browser: ['Internet Explorer', 'browser'],
  player: ['Windows Media Player', 'player'],
  pad: [tr("Notepad", "Poznámkový blok"), 'pad'],
  paint: [tr("Paint", "Malování"), 'paint'],
  calc: [tr("Calculator", "Kalkulačka"), 'calc'],
  sticky: [tr("Sticky Notes", "Rychlé poznámky"), 'sticky'],
  cmd: [tr("Command Prompt", "Příkazový řádek"), 'cmd'],
  settings: [tr("Control Panel", "Ovládací panely"), 'settings'],
  run: [tr("Run…", "Spustit…"), 'run'],
  info: [tr("System", "Systém"), 'pc']
});
const apps = appLabels();
const desktopApps = Object.keys(apps).filter(id => !storyAppIds.includes(id));
const store = 'win7.desktop.v1';
const defaultWall = wallpapers.find(f => f.endsWith('/Windows/img0.jpg'));
function fresh() {
  const nodes = {};
  function put(id, parent, name, ico, kind = 'dir', data = '') {
    nodes[id] = {
      id,
      parent,
      name,
      ico,
      kind,
      data,
      fixed: true
    };
  }
  put('pc', null, tr("Computer", "Počítač"), 'pc');
  put('c', 'pc', 'C:', 'drive');
  put('users', 'c', 'Users', 'dir');
  put('user', 'users', accountName, 'user');
  put('desktop', 'user', tr("Desktop", "Plocha"), 'pc');
  put('docs', 'user', tr("Documents", "Dokumenty"), 'docs');
  put('pics', 'user', tr("Pictures", "Obrázky"), 'pics');
  put('music', 'user', tr("Music", "Hudba"), 'music');
  put('downloads', 'user', tr("Downloads", "Stažené soubory"), 'dir');
  put('bin', null, tr("Recycle Bin", "Koš"), 'bin');
  put('network', null, tr("Network", "Síť"), 'network');
  put('programs', 'c', 'Program Files', 'dir');
  put('system', 'c', 'Windows', 'dir');
  put('sounds', 'system', 'Media', 'audio');
  const defaultShortcuts = desktopSiteMode ? ['pc', 'user', 'network', 'bin', 'browser', 'pad', 'paint', 'calc', 'settings'] : ['pc', 'user', 'network', 'bin', 'browser', 'pad', 'paint', 'mail', 'casebook', 'radio'];
  for (const id of defaultShortcuts) {
    put('s-' + id, 'desktop', nodes[id]?.name || apps[id][0], nodes[id]?.ico || apps[id][1], 'link', id);
    nodes['s-' + id].fixed = false;
  }
  for (const [id, [name, ico]] of Object.entries(apps)) put('p-' + id, 'programs', name, ico, 'link', id);
  wallpapers.forEach((f, i) => put('pic' + i, 'pics', f.split('/').pop(), 'image', 'image', media(f)));
  recordings.forEach((f, i) => put('wav' + i, 'sounds', f.split('/').pop(), 'audio', 'audio', media(f)));
  put('welcome', 'docs', tr("Notes.txt", "Poznámky.txt"), 'text', 'text', tr("Shopping list\n\nMilk\nBread\nApples\n", "Nákupní seznam\n\nMléko\nPečivo\nJablka\n"));
  nodes.welcome.fixed = false;
  return {
    nodes,
    wall: media(defaultWall),
    hue: '#68b9ec',
    volume: 45,
    scheme: '7',
    clock: true,
    slides: true,
    size: 48,
    show: true,
    notes: '',
    pins: ['browser', 'explorer', 'player'],
    positions: {}
  };
}
function load() {
  try {
    return JSON.parse(localStorage.getItem(store)) || fresh();
  } catch {
    return fresh();
  }
}
let state = load(),
  nodes = state.nodes,
  saved = JSON.stringify(state),
  clipboard = null,
  z = 0,
  active = null,
  uid = 0;
const windowsList = new Set(),
  players = new Set();
const children = id => Object.values(nodes).filter(n => n.parent === id && !(desktopSiteMode && (n.evidence || n.kind === 'link' && storyAppIds.includes(n.data))));
const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const byName = (parent, name) => children(parent).find(n => n.name.toLowerCase() === name.toLowerCase());
function ancestors(id) {
  const a = [];
  while (nodes[id]) {
    a.unshift(id);
    id = nodes[id].parent;
  }
  return a;
}
const pathOf = id => ancestors(id).filter(k => k !== 'pc' || k === id).map(k => nodes[k].name).join('\\') + (id === 'c' ? '\\' : '');
function resolvePath(input, start = 'user') {
  let parts = input.trim().replaceAll('/', '\\').split('\\').filter(Boolean),
    id = start;
  if (/^c:$/i.test(parts[0])) {
    id = 'c';
    parts.shift();
  } else if (/^[/\\]/.test(input)) id = 'c';else if (parts.length && ['pc', 'bin', 'network', 'desktop'].some(k => {
    if (fold(nodes[k].name) === fold(parts[0])) {
      id = k;
      return true;
    }
  })) parts.shift();
  for (const name of parts) {
    if (name === '..') id = nodes[id]?.parent || id;else if (name !== '.') id = byName(id, name)?.id;
  }
  return nodes[id];
}
function commit(refresh = true) {
  try {
    const next = JSON.stringify(state);
    localStorage.setItem(store, next);
    saved = next;
  } catch {
    state = JSON.parse(saved);
    nodes = state.nodes;
    redraw();
    notify(tr("Browser storage is full or disabled. Changes were not saved.", "Úložiště prohlížeče je plné nebo zakázané. Změny se neuložily."));
    return false;
  }
  if (refresh) redraw();
  return true;
}
function redraw() {
  drawDesk();
  for (const w of windowsList) w.refresh?.();
}
function sound(event) {
  const test = event === 'left' || event === 'right';
  if (!state.volume || (!test && state.scheme === 'off')) return;
  const xp = state.scheme === 'XP';
  const cues = {
    'Mail Received': xp ? 'Windows XP Notify' : 'Windows Feed Discovered',
    'Mail Sent': xp ? 'Windows XP Hardware Insert' : 'Windows Hardware Insert',
    'Case Confirm': xp ? 'Windows XP Print complete' : 'Windows Print complete'
  };
  const file = cues[event] || (xp ? 'Windows XP ' + (event === 'Navigation Start' ? 'Start' : event) : 'Windows ' + event);
  const a = new Audio('stereo/' + (test ? event : file) + '.wav');
  a.volume = state.volume / 100;
  players.add(a);
  a.onended = a.onerror = () => players.delete(a);
  a.play().catch(() => players.delete(a));
  return a;
}
function ask(title, message, done, value, options = ['OK', tr("Cancel", "Storno")], extra = '') {
  hide();
  dialog.close();
  dialog.innerHTML = '<form><header>' + icon('flag', 17) + esc(title) + tool('X', tr("Close", "Zavřít"), 'type="button"') + '</header><article><label>' + esc(message) + (value === undefined ? '' : '<input required autocomplete="off" value="' + esc(value) + '">') + '</label>' + extra + '</article><footer>' + options.map((t, i) => '<button class="winui-button" value="' + i + '">' + t + '</button>').join('') + '</footer></form>';
  $('header button', dialog).onclick = () => dialog.close();
  $('form', dialog).onsubmit = e => {
    e.preventDefault();
    const v = $('input', dialog)?.value.trim(),
      i = Number(e.submitter?.value || 0),
      loc = $('select', dialog)?.value;
    dialog.close();
    if (i === 0 || options.length === 3 && i === 1) done?.(v, i, loc);
  };
  const cancel = $('footer button:last-child', dialog);
  if (options.length > 1) {
    cancel.type = 'button';
    cancel.onclick = () => dialog.close();
  }
  dialog.showModal();
  const input = $('input', dialog);
  (input || $('footer button', dialog)).focus();
  if (input) input.setSelectionRange(0, input.value.lastIndexOf('.') > 0 ? input.value.lastIndexOf('.') : input.value.length);
}
function notify(msg) {
  sound('Exclamation');
  ask('Windows', msg, null, undefined, ['OK']);
}
const writable = id => nodes[id]?.kind === 'dir' && !['pc', 'bin', 'network', 'sys32'].includes(id) && !ancestors(id).includes('bin');
function valid(parent, name, skip) {
  if (!writable(parent) || !name || name.length > 180 || /[\\/:*?"<>|\x00-\x1f]|[. ]$/.test(name)) {
    notify(tr("Invalid name or destination folder.", "Neplatný název nebo cílová složka."));
    return false;
  }
  const clash = byName(parent, name);
  if (clash && clash.id !== skip) {
    notify(tr("An item with this name already exists.", "Položka s tímto názvem již existuje."));
    return false;
  }
  return true;
}
function unique(parent, name) {
  let i = 1,
    s = name;
  const dot = name.lastIndexOf('.'),
    a = dot > 0 ? name.slice(0, dot) : name;
  while (byName(parent, s)) s = a + ' (' + ++i + ')' + name.slice(a.length);
  return s;
}
function create(parent, name, kind = 'dir', data = '', ico = kind) {
  if (!valid(parent, name)) return;
  const id = 'n' + Date.now() + '-' + ++uid;
  nodes[id] = {
    id,
    parent,
    name,
    kind,
    data,
    ico,
    modified: +storyDate()
  };
  if (commit()) return nodes[id];
}
function newItem(parent, text = false) {
  ask(text ? tr("New Text Document", "Nový textový dokument") : tr("New folder", "Nová složka"), tr("Name:", "Název:"), name => create(parent, name, text ? 'text' : 'dir'), unique(parent, text ? tr("New Text Document.txt", "Nový textový dokument.txt") : tr("New folder", "Nová složka")));
}
function rename(n) {
  if (n.fixed || n.id === 'sys32') return;
  ask(tr("Rename", "Přejmenovat"), tr("Name:", "Název:"), name => {
    if (valid(n.parent, name, n.id)) {
      n.name = name;
      n.customName = true;
      commit();
    }
  }, n.name);
}
function purge(id) {
  for (const c of children(id)) purge(c.id);
  delete state.positions[id];
  delete nodes[id];
}
function emptyBin() {
  if (children('bin').length) ask(tr("Empty Recycle Bin", "Vysypat koš"), tr("Permanently delete all items?", "Trvale odstranit všechny položky?"), () => {
    children('bin').forEach(n => purge(n.id));
    if (commit()) sound('Recycle');
  }, undefined, [tr("Yes", "Ano"), tr("No", "Ne")]);
}
function transfer(id, parent, cut = true) {
  const n = nodes[id];
  if (!n || !writable(parent) || cut && n.fixed || ancestors(parent).includes(id)) return notify(tr("This item cannot be moved or copied here.", "Tuto položku sem nelze přesunout ani zkopírovat."));
  if (cut && n.parent === parent) return;
  const name = unique(parent, n.name);
  function clone(src, to, label) {
    const key = 'n' + Date.now() + '-' + ++uid;
    nodes[key] = {
      ...src,
      id: key,
      name: label,
      parent: to,
      fixed: false
    };
    for (const child of children(src.id)) clone(child, key, child.name);
  }
  if (cut) {
    n.name = name;
    n.parent = parent;
    delete state.positions[id];
  } else clone(n, parent, name);
}
function importFiles(parent, files, onImport) {
  for (const f of files) {
    const kind = f.type.startsWith('image/') ? 'image' : f.type.startsWith('audio/') ? 'audio' : f.type.startsWith('text/') || /\.(txt|md|csv|json|log)$/i.test(f.name) ? 'text' : 'binary';
    if (f.size > 3500000) {
      notify(tr("This file is too large for local storage.", "Soubor je pro místní úložiště příliš velký."));
      continue;
    }
    const r = new FileReader();
    r.onload = () => {
      const item = create(parent, unique(parent, f.name), kind, r.result);
      if (item) onImport?.(item);
    };
    r.onerror = () => notify(tr("This file cannot be read.", "Soubor nelze přečíst."));
    if (kind === 'text') r.readAsText(f);else r.readAsDataURL(f);
  }
}
function upload(parent) {
  let f = document.createElement('input');
  f.type = 'file';
  f.multiple = true;
  f.onchange = () => importFiles(parent, f.files);
  f.click();
}
function download(n) {
  const a = document.createElement('a');
  a.download = n.name;
  a.href = n.kind === 'text' ? URL.createObjectURL(new Blob([n.data], {
    type: 'text/plain'
  })) : n.data;
  a.click();
  if (n.kind === 'text') setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const typeLabels = () => ({
  text: tr("Text document", "Textový dokument"),
  dir: tr("File folder", "Složka souborů"),
  image: tr("Picture", "Obrázek"),
  link: tr("Shortcut", "Zástupce"),
  audio: tr("Audio file", "Zvukový soubor"),
  binary: tr("File", "Soubor")
});
const types = typeLabels();
function properties(n) {
  ask(tr("Properties:", "Vlastnosti:") + " " + n.name, types[n.kind] + "\n" + tr("Location:", "Umístění:") + " " + pathOf(n.parent) + (n.kind === 'dir' ? "\n" + tr("Items:", "Počet položek:") + " " + children(n.id).length : '') + (n.modified ? "\n" + tr("Modified:", "Změněno:") + " " + new Date(n.modified).toLocaleString(language) : ''), null, undefined, ['OK']);
}
function hide() {
  popup.hidden = menu.hidden = true;
  $('#start').setAttribute('aria-expanded', 'false');
}
function context(x, y, items) {
  menu.replaceChildren();
  menu.hidden = false;
  for (const item of items.filter(Boolean)) {
    if (item === '-') {
      menu.append(document.createElement('hr'));
      continue;
    }
    const [label, fn, g, disabled] = item,
      b = document.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.disabled = !!disabled;
    b.innerHTML = (g ? glyph(g) : '<i></i>') + '<span>' + esc(label) + '</span>';
    b.onclick = () => {
      hide();
      fn();
    };
    menu.append(b);
  }
  menu.style.left = Math.max(0, Math.min(x, innerWidth - menu.offsetWidth - 3)) + 'px';
  menu.style.top = Math.max(0, Math.min(y, innerHeight - menu.offsetHeight - 4)) + 'px';
}
function at(btn, items) {
  const r = btn.getBoundingClientRect();
  context(r.left, r.bottom, items);
}
function folderMenu(parent) {
  return [[tr("New folder", "Nová složka"), () => newItem(parent), 'FolderPlus'], [tr("New Text Document", "Nový textový dokument"), () => newItem(parent, true), 'FileText'], [tr("Import files…", "Importovat soubory…"), () => upload(parent), 'Upload'], [tr("Paste", "Vložit"), () => pasteGroup(parent), 'Clipboard', !clipboard?.ids.some(id => nodes[id])], '-', [tr("Refresh", "Aktualizovat"), redraw, 'RefreshCw']];
}
function createShortcut(id, name, key) {
  create('desktop', unique('desktop', name), 'link', id, key);
}
function fileMenu(n, open) {
  if (n.id === 'sys32') return [[tr('Open', 'Otevřít'), open, 'FolderOpen'], [tr('Delete', 'Odstranit'), () => trash(n), 'Trash2']];
  if (n.parent === 'bin') return [[tr("Restore", "Obnovit"), () => restoreGroup([n]), 'Undo2'], [tr("Delete", "Odstranit"), () => trash(n), 'Trash2']];
  return [[tr("Open", "Otevřít"), open, 'FolderOpen'], [tr("Send to desktop (create shortcut)", "Odeslat na plochu (zástupce)"), () => createShortcut(n.kind === 'link' ? n.data : n.id, n.name, n.ico), 'MoveRight'], n.kind === 'link' && n.data === 'bin' && [tr("Empty Recycle Bin", "Vysypat koš"), emptyBin, 'Trash2', !children('bin').length], n.kind === 'image' && [tr("Set as desktop background", "Nastavit jako pozadí plochy"), () => wallpaper(n.data), 'Image'], !['link', 'dir'].includes(n.kind) && [tr("Download", "Stáhnout"), () => download(n), 'Download'], '-', !n.fixed && [tr("Cut", "Vyjmout"), () => copyGroup([n], true), 'Scissors'], !n.fixed || n.kind !== 'dir' ? [tr("Copy", "Kopírovat"), () => copyGroup([n], false), 'Copy'] : null, !n.fixed && [tr("Rename", "Přejmenovat"), () => rename(n)], !n.fixed && [tr("Delete", "Odstranit"), () => trash(n), 'Trash2'], '-', [tr("Properties", "Vlastnosti"), () => properties(n), 'Settings']];
}
function selectedItems(area) {
  return $$(':scope > button.selected', area).map(el => nodes[el.dataset.id]).filter(Boolean);
}
function paintSelection(area, items = []) {
  const wanted = new Set(items);
  for (const b of $$('.selected')) if (!wanted.has(b)) b.classList.remove('selected');
  for (const b of wanted) b.classList.add('selected');
  for (const w of windowsList) if (w.folder) {
    const count = w.body.contains(area) ? wanted.size : 0;
    $('.status', w.body).textContent = count ? tr('Selected: ', 'Vybráno: ') + count : tr('Items: ', 'Počet položek: ') + $$('.files > button', w.body).length;
  }
}
function select(el) {
  paintSelection(el?.parentElement || shortcuts, el ? [el] : []);
}
function marquee(area) {
  area.onpointerdown = e => {
    if (e.button !== 0 || e.target !== area || e.pointerType === 'touch') return;
    const startX = e.clientX,
      startY = e.clientY,
      bounds = area.getBoundingClientRect();
    const previous = e.ctrlKey || e.metaKey || e.shiftKey ? $$('.selected', area) : [];
    const items = $$(':scope > button[data-id]', area).map(b => [b, b.getBoundingClientRect()]);
    const box = document.createElement('div');
    box.className = 'marquee';
    document.body.append(box);
    area.setPointerCapture(e.pointerId);
    paintSelection(area, previous);
    area.onpointermove = ev => {
      const x = clamp(ev.clientX, bounds.left, bounds.right),
        y = clamp(ev.clientY, bounds.top, bounds.bottom);
      const left = Math.min(startX, x),
        top = Math.min(startY, y),
        right = Math.max(startX, x),
        bottom = Math.max(startY, y);
      Object.assign(box.style, {
        left: left + 'px',
        top: top + 'px',
        width: right - left + 'px',
        height: bottom - top + 'px'
      });
      const hits = items.filter(([, r]) => r.right > left && r.left < right && r.bottom > top && r.top < bottom).map(([b]) => b);
      paintSelection(area, previous.concat(hits));
    };
    area.onlostpointercapture = () => {
      box.remove();
      area.onpointermove = null;
      area.onlostpointercapture = null;
    };
  };
}
// A recursive search can list both a directory and its descendants.
function rootsOf(list) {
  const ids = new Set(list.map(n => n.id));
  return list.filter(n => !ancestors(n.parent).some(id => ids.has(id)));
}
function trash(n, permanent = false) {
  trashGroup([n], permanent);
}
function trashGroup(list, permanent = false) {
  const targets = rootsOf(list.filter(n => n && !n.fixed));
  if (!targets.length) return;
  const hard = permanent || targets.every(n => n.parent === 'bin');
  const title = hard ? tr('Delete permanently', 'Trvalé odstranění') : tr('Move to Recycle Bin', 'Přesunout do koše');
  const subject = targets.length === 1 ? targets[0].name : targets.length + tr(' items', ' položek');
  ask(title, title + ': ' + subject + '?', () => {
    if (targets.some(n => n.id === 'sys32')) return finishCase('windows');
    for (const item of targets) {
      if (hard) purge(item.id);else {
        item.origin = item.parent;
        item.parent = 'bin';
      }
    }
    if (commit()) sound('Recycle');
  }, undefined, [tr('Yes', 'Ano'), tr('No', 'Ne')]);
}
function restoreGroup(list) {
  for (const n of list) {
    if (n.parent !== 'bin') continue;
    const dest = writable(n.origin) ? n.origin : 'desktop';
    n.name = unique(dest, n.name);
    n.parent = dest;
    delete n.origin;
  }
  commit();
}
function copyGroup(list, cut) {
  const ids = rootsOf(list.filter(n => n.id !== 'sys32' && (!n.fixed || !cut && n.kind !== 'dir'))).map(n => n.id);
  clipboard = ids.length ? {
    ids,
    cut
  } : null;
}
function pasteGroup(parent) {
  if (clipboard) moveGroup(clipboard.ids, parent, clipboard.cut);
}
function moveGroup(ids, parent, cut) {
  const items = rootsOf(ids.map(id => nodes[id]).filter(Boolean));
  if (!items.length || !writable(parent) || items.some(n => n.id === 'sys32' || n.fixed && (cut || n.kind === 'dir') || ancestors(parent).includes(n.id))) return notify(tr('Cannot move or copy these items here.', 'Sem nelze položky přesunout ani zkopírovat.'));
  for (const n of items) transfer(n.id, parent, cut);
  if (commit() && cut) clipboard = null;
}
function groupMenu(list) {
  if (list.every(n => n.parent === 'bin')) return [[tr('Restore', 'Obnovit'), () => restoreGroup(list), 'Undo2'], [tr('Delete', 'Odstranit'), () => trashGroup(list), 'Trash2']];
  return [[tr('Cut', 'Vyjmout'), () => copyGroup(list, true), 'Scissors', list.some(n => n.fixed || n.id === 'sys32')], [tr('Copy', 'Kopírovat'), () => copyGroup(list, false), 'Copy', list.some(n => n.fixed && n.kind === 'dir' || n.id === 'sys32')], [tr('Delete', 'Odstranit'), () => trashGroup(list), 'Trash2', list.some(n => n.fixed)]];
}
function bindItem(el, n, open) {
  el.dataset.id = n.id;
  el.title = n.name;
  el.onclick = e => {
    const area = el.parentElement,
      all = $$(':scope > button', area),
      multi = e.ctrlKey || e.metaKey;
    if (e.shiftKey && area.contains(area.anchorItem || null)) {
      const i = all.indexOf(area.anchorItem),
        j = all.indexOf(el);
      paintSelection(area, all.slice(Math.min(i, j), Math.max(i, j) + 1));
      return;
    }
    area.anchorItem = el;
    if (multi) {
      el.classList.toggle('selected');
      paintSelection(area, $$('.selected', area));
      return;
    }
    select(el);
    if (e.pointerType === 'touch' || e.detail === 0 || state.singleClick) open();
  };
  el.ondblclick = e => {
    if (!state.singleClick && !e.ctrlKey && !e.metaKey && !e.shiftKey) open();
  };
  function current() {
    if (!el.classList.contains('selected')) select(el);
    return selectedItems(el.parentElement);
  }
  el.oncontextmenu = e => {
    e.preventDefault();
    e.stopPropagation();
    const list = current();
    context(e.clientX, e.clientY, list.length > 1 ? groupMenu(list) : fileMenu(n, open));
  };
  el.draggable = !n.fixed;
  el.ondragstart = e => {
    const list = current();
    if (list.some(v => v.fixed)) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('win/id', n.id);
    e.dataTransfer.setData('win/group', list.map(v => v.id).join(','));
    e.dataTransfer.effectAllowed = 'copyMove';
  };
  const to = n.kind === 'link' ? n.data : n.id;
  if (writable(to) || to === 'bin') droppable(el, to);
}
function droppable(el, parent) {
  el.ondragover = e => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = e.ctrlKey || e.metaKey ? 'copy' : 'move';
  };
  el.ondrop = e => {
    e.stopPropagation();
    e.preventDefault();
    const id = e.dataTransfer.getData('win/id');
    if (!id) {
      if (writable(parent)) importFiles(parent, e.dataTransfer.files);
      return;
    }
    const ids = (e.dataTransfer.getData('win/group') || id).split(',').filter(k => Object.hasOwn(nodes, k));
    if (!ids.includes(id) || ids.includes(parent) || ids.includes(el.dataset.id)) return;
    if (parent === 'bin') return trashGroup(ids.map(k => nodes[k]));
    const cut = !e.ctrlKey && !e.metaKey;
    if (parent === 'desktop' && el === shortcuts && ids.every(k => nodes[k].parent === 'desktop') && cut) {
      const all = new Map($$('.shortcut', shortcuts).map(b => [b.dataset.id, [Math.round((b.offsetLeft - 3) / 86), Math.round((b.offsetTop - 6) / rowH())]]));
      const [col, row] = all.get(id),
        dx = Math.round((e.clientX + shortcuts.scrollLeft - 45) / 86) - col,
        dy = Math.round((e.clientY - 45) / rowH()) - row;
      for (const k of ids) {
        const [x, y] = all.get(k);
        state.positions[k] = [x + dx, y + dy];
      }
      commit();
      paintSelection(shortcuts, $$('.shortcut', shortcuts).filter(b => ids.includes(b.dataset.id)));
    } else moveGroup(ids, parent, cut);
  };
}
function openNode(n) {
  if (n?.evidence && n.fixed) return viewEvidence(n.evidence);
  if (!n) return;
  if (n.parent === 'bin') return ask(tr("Restore", "Obnovit"), n.name + "\n" + tr("Restore this item?", "Obnovit položku?"), () => restoreGroup([n]));
  if (n.kind === 'dir') return explorer(n.id);
  if (n.kind === 'link') return launch(n.data);
  if (n.kind === 'text') return notepad(n.id);
  if (n.kind === 'image') return photo(n.id);
  if (n.kind === 'audio') return player(n.id);
  download(n);
}
function launch(id) {
  hide();
  if (desktopSiteMode && storyAppIds.includes(id)) return;
  if (nodes[id]) {
    if (ancestors(id).includes('bin') && id !== 'bin') return notify(tr("The shortcut target is in the Recycle Bin.", "Cíl zástupce je v koši."));
    return openNode(nodes[id]);
  }
  if (!Object.hasOwn(apps, id)) return notify(tr("The shortcut target could not be found.", "Cíl zástupce nebyl nalezen."));
  const f = {
    mail: () => caseApp('mail'),
    casebook: () => caseApp('casebook'),
    radio: () => caseApp('radio'),
    wallet: () => caseApp('wallet'),
    explorer: () => explorer('pc'),
    browser,
    player: () => player(),
    pad: () => notepad(),
    paint,
    calc: calculator,
    cmd: terminal,
    settings: () => settings(),
    sticky,
    info: () => settings('system'),
    run: runBox
  };
  f[id]?.();
}
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
function focusWin(w) {
  active?.el.classList.remove('active');
  active = w;
  if (w) {
    w.el.hidden = false;
    w.el.style.zIndex = ++z;
    w.el.classList.add('active');
  }
  drawTasks();
}
function front() {
  focusWin([...windowsList].filter(w => !w.el.hidden).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]);
}
function fit(w) {
  const el = w.el,
    s = el.style;
  s.left = clamp(el.offsetLeft, 0, desk.clientWidth - el.offsetWidth) + 'px';
  s.top = clamp(el.offsetTop, 0, desk.clientHeight - el.offsetHeight) + 'px';
}
function drag(handle, el, finish) {
  handle.onpointerdown = e => {
    if (e.button || e.target.closest('button,input,select')) return;
    const x = e.clientX - el.offsetLeft,
      y = e.clientY - el.offsetTop;
    handle.setPointerCapture(e.pointerId);
    handle.onpointermove = ev => {
      if (el.classList.contains('max')) return;
      el.style.left = clamp(ev.clientX - x, 0, desk.clientWidth - el.offsetWidth) + 'px';
      el.style.top = clamp(ev.clientY - y, 0, desk.clientHeight - el.offsetHeight) + 'px';
    };
    handle.onlostpointercapture = () => {
      handle.onpointermove = null;
      finish?.();
    };
  };
}
function frame(app, title, width, height, key = apps[app][1], resize = true) {
  hide();
  const el = document.createElement('section'),
    offset = windowsList.size % 6 * 22;
  el.className = 'window' + (resize ? ' resizable' : '');
  el.style.cssText = 'width:' + width + 'px;height:' + height + 'px;left:' + Math.max(0, (innerWidth - width) / 2 + offset) + 'px;top:' + Math.max(0, (desk.clientHeight - height) * .4 + offset) + 'px';
  el.innerHTML = '<header>' + icon(key, 16) + '<span></span><div>' + tool('Minus', tr("Minimize", "Minimalizovat")) + (resize ? tool('Square', tr("Maximize", "Maximalizovat")) : '') + tool('X', tr("Close", "Zavřít")) + '</div></header><div class="body"></div>';
  $('#windows').append(el);
  const head = $('header', el),
    body = $('.body', el),
    buttons = $$('button', head);
  const w = {
    app,
    el,
    body,
    key,
    title,
    rename(t) {
      w.title = t;
      $('span', head).textContent = t;
      drawTasks();
    },
    min() {
      el.hidden = true;
      sound('Minimize');
      front();
    },
    close() {
      if (w.before) return w.before(w.destroy);
      w.destroy();
    },
    destroy() {
      w.dispose?.();
      windowsList.delete(w);
      el.remove();
      if (active === w) front();else drawTasks();
    }
  };
  windowsList.add(w);
  w.rename(title);
  el.onpointerdown = () => {
    if (active !== w) focusWin(w);
  };
  buttons[0].onclick = w.min;
  buttons.at(-1).onclick = w.close;
  if (resize) {
    w.toggle = () => {
      const max = el.classList.toggle('max');
      buttons[1].innerHTML = glyph(max ? 'Copy' : 'Square');
      buttons[1].title = max ? tr("Restore", "Obnovit") : tr("Maximize", "Maximalizovat");
      if (!max) fit(w);
    };
    buttons[1].onclick = w.toggle;
    head.ondblclick = e => {
      if (!e.target.closest('button')) w.toggle();
    };
  }
  drag(head, el);
  fit(w);
  focusWin(w);
  return w;
}
function drawTasks() {
  tasks.replaceChildren();
  const buttons = [...windowsList];
  function addTask(id, w) {
    const b = document.createElement('button');
    b.dataset.program = id;
    b.title = w?.title || apps[id][0];
    b.setAttribute('aria-label', b.title);
    b.className = (w ? 'running ' : '') + (w && w === active ? 'current' : '');
    b.innerHTML = icon(w?.key || apps[id][1], 32);
    b.onclick = e => {
      hide();
      if (!w || e.shiftKey) launch(id);else if (active === w) w.min();else {
        if (w.el.hidden) sound('Restore');
        focusWin(w);
        if (id === 'mail') w.openLatest?.();
      }
    };
    b.oncontextmenu = e => {
      const pin = state.pins.includes(id);
      context(e.clientX, e.clientY, [[apps[id][0], () => launch(id), 'Plus'], [pin ? tr("Unpin from taskbar", "Odepnout z hlavního panelu") : tr("Pin to taskbar", "Připnout na hlavní panel"), () => {
        state.pins = pin ? state.pins.filter(k => k !== id) : [...state.pins, id];
        commit(false);
        drawTasks();
      }, pin ? 'PinOff' : 'Pin'], w && [tr("Close window", "Zavřít okno"), w.close, 'X']]);
    };
    tasks.append(b);
  }
  state.pins.forEach(id => {
    const i = buttons.findIndex(w => w.app === id);
    addTask(id, i >= 0 ? buttons.splice(i, 1)[0] : null);
  });
  buttons.forEach(w => addTask(w.app, w));
}
let peek = [];
function showDesktop() {
  const list = [...windowsList].filter(w => !w.el.hidden);
  if (list.length) {
    peek = list;
    list.forEach(w => w.el.hidden = true);
  } else {
    peek.forEach(w => w.el.hidden = false);
    peek = [];
  }
  front();
}
const rowH = () => state.size + 46;
function drawDesk() {
  desk.style.backgroundImage = 'url("' + state.wall + '")';
  document.documentElement.style.setProperty('--tint', state.hue);
  shortcuts.replaceChildren();
  shortcuts.hidden = !state.show;
  const rows = Math.max(1, Math.floor((desk.clientHeight - 6) / rowH())),
    cols = Math.max(1, Math.floor(desk.clientWidth / 86)),
    occupied = new Set();
    const list = children('desktop').filter(n => !desktopSiteMode || !(n.kind === 'link' && storyAppIds.includes(n.data))).sort((a, b) => !!state.positions[b.id] - !!state.positions[a.id]);
  for (const n of list) {
    const b = document.createElement('button'),
      pos = state.positions[n.id];
    let slot = pos ? clamp(pos[0], 0, cols - 1) * rows + clamp(pos[1], 0, rows - 1) : 0;
    while (occupied.has(slot)) slot++;
    occupied.add(slot);
    b.className = 'shortcut';
    b.style.left = Math.floor(slot / rows) * 86 + 3 + 'px';
    b.style.top = slot % rows * rowH() + 6 + 'px';
    b.style.height = rowH() - 3 + 'px';
    const link = n.kind === 'link' && (!n.id.startsWith('s-') || apps[n.data]);
    b.innerHTML = '<div>' + icon(n.kind === 'link' && n.data === 'bin' && children('bin').length ? 'full' : n.ico, state.size) + (link ? '<i></i>' : '') + '</div><span>' + esc(n.name) + '</span>';
    bindItem(b, n, () => openNode(n));
    shortcuts.append(b);
  }
}
function wallpaper(path) {
  state.wall = path;
  commit();
}
function showPopup(type, html) {
  const on = !popup.hidden && popup.className === type;
  hide();
  if (on) return false;
  popup.className = type;
  popup.innerHTML = html;
  popup.hidden = false;
  return true;
}
function startMenu() {
  if (!showPopup('startMenu', '<div class="programs"><div class="results"></div><button id="all">' + glyph('ChevronRight', 13) + tr("All Programs", "Všechny programy") + "</button><div class=\"search\"><input type=\"search\" class=\"winui-searchbox\" placeholder=\"" + tr("Search programs and files", "Prohledat programy a soubory") + "\" aria-label=\"" + tr("Search programs and files", "Prohledat programy a soubory") + "\">" + glyph('Search') + '</div></div><div class="places"><div class="avatar">' + (desktopSiteMode ? '<span class="hostAvatar">' + profileMark + '</span>' : '<img width="51" height="51" alt="" src="mercer.jpg">') + "</div><div id=\"places\"></div><div class=\"power\"><button>" + tr("Shut down", "Vypnout") + "</button>" + tool('ChevronRight', tr("More shutdown options", "Další možnosti vypnutí")) + '</div></div>')) return;
  $('#start').setAttribute('aria-expanded', 'true');
  let all = false;
  const input = $('input', popup),
    results = $('.results');
  function display() {
    const q = fold(input.value.trim());
    results.replaceChildren();
    const add = (name, key, fn, id) => {
      const b = document.createElement('button');
      b.innerHTML = icon(key, all || q ? 23 : 32) + '<span>' + esc(name) + '</span>';
      b.onclick = () => {
        hide();
        fn();
      };
      b.oncontextmenu = e => context(e.clientX, e.clientY, [[tr("Open", "Otevřít"), fn, 'FolderOpen'], [tr("Create desktop shortcut", "Vytvořit zástupce na ploše"), () => createShortcut(id, name, key), 'MoveRight']]);
      results.append(b);
    };
    const ids = desktopSiteMode ? (all || q ? desktopApps : ['browser', 'explorer', 'paint', 'pad', 'calc', 'settings']) : (all || q ? Object.keys(apps) : ['mail', 'browser', 'casebook', 'radio', 'wallet', 'paint', 'pad', 'calc']);
    for (const id of ids) {
      const [name, key] = apps[id];
      if (fold(name + ' ' + id + ' ' + ({
        pad: 'notepad',
        paint: 'paint',
        settings: 'control settings nastaveni',
        cmd: 'command',
        calc: 'calculator'
      }[id] || '')).includes(q)) add(name, key, () => launch(id), id);
    }
    if (q) for (const n of Object.values(nodes)) if (n.kind !== 'link' && !(desktopSiteMode && n.evidence) && !ancestors(n.id).includes('bin') && fold(n.name).includes(q)) add(n.name, n.ico, () => openNode(n), n.id);
    if (!results.children.length) results.textContent = tr("No items found.", "Nebyly nalezeny žádné položky.");
  }
  const placeIds = desktopSiteMode ? ['user', 'docs', 'pics', 'downloads', '-', 'pc', 'network', '-', 'settings', 'info'] : ['user', 'docs', 'pics', 'music', 'downloads', '-', 'pc', 'network', '-', 'settings', 'info', 'run'];
  for (const id of placeIds) {
    if (id === '-') {
      $('#places').append(document.createElement('hr'));
      continue;
    }
    const b = document.createElement('button');
    b.textContent = nodes[id]?.name || apps[id][0];
    b.onclick = () => launch(id);
    $('#places').append(b);
  }
  input.oninput = display;
  input.onkeydown = e => {
    if (e.key === 'Enter') $('button', results)?.click();
    if (e.key === 'ArrowDown') $('button', results)?.focus();
  };
  $('#all').onclick = () => {
    input.value = '';
    all = !all;
    $('#all').innerHTML = glyph(all ? 'ChevronLeft' : 'ChevronRight', 13) + (all ? tr("Back", "Zpět") : tr("All Programs", "Všechny programy"));
    display();
  };
  display();
  input.focus();
  $('.power button').onclick = () => session('off');
  $('.power button:last-child').onclick = e => at(e.currentTarget, [[tr("Lock", "Uzamknout"), () => session('lock')], [tr("Restart", "Restartovat"), () => session('restart'), 'RefreshCw']]);
}
function trayInit() {
  tray.innerHTML = tool('ChevronUp', tr("Show hidden icons", "Zobrazit skryté ikony")) + (desktopSiteMode ? '' : tool('Flag', tr('Investigation','Vyšetřování'))) + tool('Monitor', tr("Network", "Síť")) + tool('Volume2', tr("Speakers", "Reproduktory")) + "<button id=\"time\"></button><button id=\"peek\" title=\"" + tr("Show desktop", "Zobrazit plochu") + "\" aria-label=\"" + tr("Show desktop", "Zobrazit plochu") + "\"></button>";
  const [more, ...rest] = $$('button', tray);
  const [flag, network, volume, time, peekBtn] = desktopSiteMode ? [null, ...rest] : rest;
  more.onclick = () => at(more, [[tr("Sounds", "Zvuky"), () => settings('sound'), 'Volume2'], [tr("Personalization", "Přizpůsobení"), () => settings('settings'), 'Palette']]);
  if (flag) flag.onclick = () => caseApp('casebook');
  network.onclick = () => explorer('network');
  volume.innerHTML = glyph(state.volume ? 'Volume2' : 'VolumeX');
  volume.onclick = () => {
    if (!showPopup('volume', '<output>' + state.volume + "%</output><input aria-label=\"" + tr("Volume", "Hlasitost") + "\" type=\"range\" value=\"" + state.volume + '">' + tool(state.volume ? 'Volume2' : 'VolumeX', tr("Mute", "Ztlumit")) + "<button class=\"link\">" + tr("Sounds", "Zvuky") + "</button>")) return;
    const range = $('input', popup),
      mute = $('button', popup);
    range.oninput = () => {
      state.volume = +range.value;
      $('output', popup).value = range.value + '%';
      volume.innerHTML = mute.innerHTML = glyph(state.volume ? 'Volume2' : 'VolumeX');
      players.forEach(a => a.volume = state.volume / 100);
      commit(false);
    };
    range.onchange = () => sound('Ding');
    mute.onclick = () => {
      range.value = state.volume ? 0 : 50;
      range.oninput();
    };
    $('.link', popup).onclick = () => settings('sound');
  };
  time.onclick = () => {
    if (!popup.hidden && popup.className === 'calendar') hide();else calendar(storyDate());
  };
  peekBtn.onclick = showDesktop;
  tick();
}
function calendar(date) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1),
    month = first.toLocaleDateString(language, {
      month: 'long',
      year: 'numeric'
    }),
    days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  hide();
  showPopup('calendar', '<div>' + tool('ChevronLeft', tr("Previous month", "Předchozí měsíc")) + esc(month) + tool('ChevronRight', tr("Next month", "Další měsíc")) + '</div><article>' + tr(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne']).map(t => '<b>' + t + '</b>').join('') + '<i></i>'.repeat((first.getDay() + 6) % 7) + Array.from({
    length: days
  }, (_, i) => '<span class="' + (new Date(first.getFullYear(), first.getMonth(), i + 1).toDateString() === storyDate().toDateString() ? 'today' : '') + '">' + (i + 1) + '</span>').join('') + '</article>');
  $$('button', popup).forEach((b, i) => b.onclick = () => calendar(new Date(first.getFullYear(), first.getMonth() + (i ? 1 : -1), 1)));
}
function tick() {
  const d = storyDate();
  if (!desktopSiteMode) storyTick();
  $('#time').style.width = state.seconds && state.hour12 ? '104px' : '';
  $('#time').innerHTML = d.toLocaleTimeString(language, {
    hour: '2-digit',
    minute: '2-digit',
    second: state.seconds ? '2-digit' : undefined,
    hour12: !!state.hour12
  }) + '<br>' + d.toLocaleDateString(language).replaceAll(' ', '');
  $('#time').title = d.toLocaleDateString(language, {
    dateStyle: 'full'
  });
  ['hour', 'minute', 'second'].forEach((id, i) => {
    const el = $('#' + id);
    if (el) el.style.transform = 'rotate(' + [d.getHours() % 12 * 30 + d.getMinutes() / 2, d.getMinutes() * 6, d.getSeconds() * 6][i] + 'deg)';
  });
}
let slideIndex = -1;
const scenery = wallpapers.filter(f => f.includes('/Landscapes/') || f.includes('/Nature/'));
function slide(step) {
  slideIndex = (slideIndex + step + scenery.length) % scenery.length;
  const img = $('#slides img');
  if (img) img.src = media(scenery[slideIndex]);
}
function gadgets() {
  const g = $('#gadgets');
  g.innerHTML = (state.clock ? '<div id="clock" class="gadget"><div class="dial">' + Array.from({
    length: 60
  }, (_, i) => '<i style="transform:rotate(' + i * 6 + 'deg)"></i>').join('') + Array.from({
    length: 12
  }, (_, i) => '<span style="left:' + (50 + 38 * Math.sin(i * Math.PI / 6)) + '%;top:' + (50 - 38 * Math.cos(i * Math.PI / 6)) + '%">' + (i || 12) + '</span>').join('') + '<b id="hour"></b><b id="minute"></b><b id="second"></b><em></em></div></div>' : '') + (state.slides ? "<div id=\"slides\" class=\"gadget\"><img draggable=\"false\" alt=\"" + tr("Slide Show", "Prezentace") + "\"><div>" + tool('ChevronLeft', tr("Previous", "Předchozí")) + tool(state.paused ? 'Play' : 'Pause', tr("Play or pause", "Přehrát nebo pozastavit")) + tool('ChevronRight', tr("Next", "Další")) + '</div></div>' : '');
  for (const el of $$('.gadget', g)) {
    const id = el.id,
      pos = state[id + 'Pos'];
    if (pos) {
      el.style.left = pos[0] + 'px';
      el.style.top = pos[1] + 'px';
      fit({
        el
      });
    }
    drag(el, el, () => {
      state[id + 'Pos'] = [el.offsetLeft, el.offsetTop];
      commit(false);
    });
    el.oncontextmenu = e => {
      e.preventDefault();
      e.stopPropagation();
      context(e.clientX, e.clientY, [[tr("Close gadget", "Zavřít miniaplikaci"), () => {
        state[id] = false;
        commit(false);
        gadgets();
      }, 'X']]);
    };
  }
  if (state.slides) {
    if (slideIndex < 0) slideIndex = scenery.findIndex(f => f.endsWith('/img8.jpg'));
    slide(0);
    $('#slides img').ondblclick = () => photo('pic' + wallpapers.indexOf(scenery[slideIndex]));
    $$('#slides button').forEach((b, i) => b.onclick = () => {
      if (i !== 1) slide(i - 1);else {
        state.paused = !state.paused;
        commit(false);
        b.innerHTML = glyph(state.paused ? 'Play' : 'Pause');
      }
    });
  }
  tick();
}
// Only built-in labels follow the selected language. Files the player edited stay intact.
function localizeDesktop() {
  document.documentElement.lang = language;
  document.title = 'Windows 7 | ' + tr('Desktop', 'Plocha');
  desk.setAttribute('aria-label', tr('Desktop', 'Plocha'));
  Object.assign(apps, appLabels());
  Object.assign(types, typeLabels());
  installCase();
  if (desktopSiteMode && nodes.user) nodes.user.name = accountName;
  const defaults = fresh().nodes;
  for (const n of Object.values(nodes)) {
    const original = defaults[n.id];
    if (!original || n.customName) continue;
    if (n.fixed || n.id.startsWith('s-') || n.id === 'welcome') {
      const conflict = Object.values(nodes).some(other => other.id !== n.id && other.parent === n.parent && other.name.toLowerCase() === original.name.toLowerCase());
      if (!conflict) n.name = original.name;
    }
    if (n.id === 'welcome' && !n.modified) n.data = original.data;
  }
  saved = JSON.stringify(state);
}
function init() {
  $('#start').innerHTML = '<div>' + icon('flag', 28) + '</div>';
  $('#start').onclick = startMenu;
  trayInit();
  drawTasks();
  drawDesk();
  gadgets();
  droppable(shortcuts, 'desktop');
  marquee(shortcuts);
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#menu')) menu.hidden = true;
    if (!e.target.closest('#menu,#popup,#bar')) hide();
    if (shortcuts.contains(e.target) || e.target === desk) {
      if (e.target === desk) select();
      if (active) focusWin(null);
    }
  }, true);
  document.addEventListener('contextmenu', e => {
    if (!e.target.closest('input,textarea')) e.preventDefault();
  });
  desk.oncontextmenu = e => {
    if (e.target !== desk && e.target !== shortcuts) return;
    context(e.clientX, e.clientY, [[tr("Show desktop icons", "Zobrazit ikony na ploše"), () => {
      state.show = !state.show;
      commit();
    }, state.show ? 'Check' : null], [tr("Sort by name", "Seřadit podle názvu"), () => {
      state.positions = {};
      children('desktop').sort((a, b) => a.name.localeCompare(b.name, language)).forEach((n, i) => state.positions[n.id] = [Math.floor(i / Math.max(1, Math.floor(desk.clientHeight / rowH()))), i % Math.max(1, Math.floor(desk.clientHeight / rowH()))]);
      commit();
    }, 'List'], '-', ...folderMenu('desktop'), '-', [tr("Gadgets", "Miniaplikace"), () => settings('settings'), 'Clock'], [tr("Personalize", "Přizpůsobit"), () => settings('settings'), 'Palette']]);
  };
  document.addEventListener('keydown', e => {
    if ($('dialog[open]') || !$('#session').hidden) return;
    const k = e.key.toLowerCase(),
      ctrl = e.ctrlKey || e.metaKey;
    if (k === 'escape' && !ctrl) {
      select();
      hide();
      return;
    }
    if (ctrl && k === 'escape') {
      e.preventDefault();
      startMenu();
      return;
    }
    if (ctrl && k === 's' && active?.save) {
      e.preventDefault();
      active.save(e.shiftKey);
      return;
    }
    if (e.altKey && k === 'f4') {
      e.preventDefault();
      active?.close();
      return;
    }
    if (e.target.closest('input,textarea,[contenteditable]') || !popup.hidden) return;
    if (active && !active.folder) return;
    const id = active?.folder || 'desktop',
      area = active ? $('.files', active.body) : shortcuts,
      list = selectedItems(area);
    if (ctrl && k === 'a') {
      e.preventDefault();
      paintSelection(area, $$(':scope > button[data-id]', area));
    }
    if (ctrl && k === 'v' && clipboard && writable(id)) {
      e.preventDefault();
      pasteGroup(id);
    }
    if (ctrl && e.shiftKey && k === 'n' && writable(id)) {
      e.preventDefault();
      newItem(id);
    }
    if (!list.length) return;
    if (k === 'delete' && !list.some(n => n.fixed)) trashGroup(list, e.shiftKey);
    if (k === 'f2' && list.length === 1 && list[0].id !== 'sys32') rename(list[0]);
    if (ctrl && ['x', 'c'].includes(k)) {
      e.preventDefault();
      copyGroup(list, k === 'x');
    }
  });
  window.onresize = () => {
    drawDesk();
    gadgets();
    windowsList.forEach(fit);
  };
  setInterval(tick, 1000);
  setInterval(() => {
    if (!state.paused && state.slides) slide(1);
  }, 15000);
}
