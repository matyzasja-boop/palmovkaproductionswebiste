'use strict';

function explorer(initial) {
  const w = frame('explorer', nodes[initial].name, 800, 510, 'explorer'),
    b = w.body;
  let history = [initial],
    step = 0,
    grid = state.fileView ? state.fileView === 'grid' : ['pics', 'pc'].includes(initial),
    sort = 1;
  b.classList.add('explorer');
  b.innerHTML = '<div class="address">' + tool('ArrowLeft', tr("Back", "Zpět")) + tool('ArrowRight', tr("Forward", "Vpřed")) + tool('ArrowUp', tr("Up one level", "O úroveň výš")) + "<div class=\"path\"><div></div><input hidden aria-label=\"" + tr("Address", "Adresa") + "\"></div>" + tool('RotateCw', tr("Refresh", "Aktualizovat")) + "<input type=\"search\" class=\"winui-searchbox\" aria-label=\"" + tr("Search", "Hledat") + "\"></div><div class=\"toolbar\"></div><div class=\"split\"><aside></aside><section class=\"files\"></section></div><div class=\"status\"></div>";
  const [back, next, up, reload] = $$('.address>button', b),
    address = $('.path input', b),
    crumb = $('.path div', b),
    search = $('[type=search]', b),
    area = $('.files', b),
    bar = $('.toolbar', b);
  function go(id, record = true) {
    if (!nodes[id]) return;
    if (record) {
      history = history.slice(0, step + 1);
      step = history.push(id) - 1;
    }
    w.folder = id;
    search.value = '';
    area.scrollTop = 0;
    select();
    render();
    sound('Navigation Start');
  }
  function render() {
    if (!nodes[w.folder] || w.folder !== 'bin' && ancestors(w.folder).includes('bin')) return go('pc');
    const id = w.folder,
      n = nodes[id],
      q = fold(search.value);
    w.rename(n.name);
    search.placeholder = tr("Search:", "Prohledat:") + " " + n.name;
    back.disabled = !step;
    next.disabled = step === history.length - 1;
    up.disabled = !n.parent;
    crumb.innerHTML = icon(n.ico, 16);
    for (const k of ancestors(id)) {
      const t = document.createElement('button');
      t.textContent = nodes[k].name;
      t.onclick = e => {
        e.stopPropagation();
        go(k);
      };
      crumb.append(t);
      crumb.insertAdjacentHTML('beforeend', glyph('ChevronRight', 11));
    }
    bar.innerHTML = "<button>" + tr("Organize", "Uspořádat") + " " + glyph('ChevronDown', 12) + '</button>' + (writable(id) ? "<button>" + tr("New folder", "Nová složka") + "</button><button>" + tr("New document", "Nový dokument") + "</button>" : id === 'bin' ? "<button>" + tr("Empty Recycle Bin", "Vysypat koš") + "</button>" : id === 'pc' ? "<button>" + tr("System properties", "Vlastnosti systému") + "</button>" : '') + tool(grid ? 'List' : 'LayoutGrid', tr("Change your view", "Změnit zobrazení"), 'class="right"');
    const ops = $$('button', bar);
    ops[0].onclick = () => at(ops[0], [[tr("Sort by name", "Seřadit podle názvu"), () => {
      sort = -sort;
      render();
    }, 'List'], ...(writable(id) ? folderMenu(id) : [[tr("Refresh", "Aktualizovat"), render, 'RefreshCw']])]);
    if (writable(id)) {
      ops[1].onclick = () => newItem(id);
      ops[2].onclick = () => newItem(id, true);
    } else if (id === 'bin') ops[1].onclick = emptyBin;else if (id === 'pc') ops[1].onclick = () => settings('system');
    ops.at(-1).onclick = () => {
      grid = !grid;
      render();
    };
    const nav = $('aside', b);
    nav.replaceChildren();
    for (const k of [tr("Favorites", "Oblíbené"), 'desktop', 'downloads', tr("Libraries", "Knihovny"), 'docs', 'music', 'pics', tr("Locations", "Umístění"), 'user', 'pc', 'c', 'network', 'bin']) {
      if (!nodes[k]) {
        nav.insertAdjacentHTML('beforeend', '<strong>' + k + '</strong>');
        continue;
      }
      const btn = document.createElement('button');
      btn.innerHTML = icon(k === 'bin' && children('bin').length ? 'full' : nodes[k].ico, 17) + esc(k === 'c' ? tr("Local Disk (C:)", "Místní disk (C:)") : nodes[k].name);
      btn.classList.toggle('chosen', id === k);
      btn.onclick = () => go(k);
      if (writable(k) || k === 'bin') droppable(btn, k);
      nav.append(btn);
    }
    area.className = 'files ' + (grid ? 'grid' : 'details');
    area.replaceChildren();
    area.ondrop = area.ondragover = null;
    if (writable(id)) droppable(area, id);
    area.oncontextmenu = e => {
      e.preventDefault();
      e.stopPropagation();
      context(e.clientX, e.clientY, writable(id) ? folderMenu(id) : [[tr("Refresh", "Aktualizovat"), render, 'RefreshCw']]);
    };
    marquee(area);
    if (!grid) area.innerHTML = "<div class=\"columns\"><span>" + tr("Name", "Název") + "</span><span>" + tr("Type", "Typ") + "</span><span>" + tr("Date modified", "Datum změny") + "</span></div>";
    const list = (q ? Object.values(nodes).filter(v => v.id !== id && ancestors(v.id).includes(id) && fold(v.name).includes(q)) : children(id)).sort((a, b) => (b.kind === 'dir') - (a.kind === 'dir') || a.name.localeCompare(b.name, language, {
      numeric: true
    }) * sort);
    if (!list.length) area.insertAdjacentHTML('beforeend', '<p>' + (q ? tr("No items match your search.", "Hledání neodpovídají žádné položky.") : id === 'network' ? tr("Port Union • Local network. No shared computers.", "Port Union • Místní síť. Žádné sdílené počítače.") : tr("This folder is empty.", "Tato složka je prázdná.")) + '</p>');
    for (const v of list) {
      const btn = document.createElement('button');
      let image = grid && v.kind === 'image' ? '<img class="thumb" loading="lazy" draggable="false" alt="" src="' + esc(v.data) + '">' : icon(v.ico, grid ? 54 : 17);
      btn.innerHTML = '<span>' + image + esc(v.id === 'c' ? tr("Local Disk (C:)", "Místní disk (C:)") : v.name) + '</span>' + (grid ? '' : '<span>' + types[v.kind] + '</span><span>' + (v.modified ? new Date(v.modified).toLocaleDateString(language) : '') + '</span>');
      bindItem(btn, v, () => v.kind === 'dir' && v.parent !== 'bin' ? go(v.id) : openNode(v));
      area.append(btn);
    }
    $('.status', b).textContent = tr("Items:", "Počet položek:") + " " + list.length;
  }
  function travel(delta) {
    step += delta;
    go(nodes[history[step]] ? history[step] : 'pc', false);
  }
  back.onclick = () => travel(-1);
  next.onclick = () => travel(1);
  up.onclick = () => go(nodes[w.folder].parent);
  reload.onclick = render;
  search.oninput = render;
  crumb.onclick = () => {
    crumb.hidden = true;
    address.hidden = false;
    address.value = pathOf(w.folder);
    address.select();
  };
  address.onblur = () => {
    address.hidden = true;
    crumb.hidden = false;
  };
  address.onkeydown = e => {
    if (e.key === 'Escape') address.blur();
    if (e.key === 'Enter') {
      const v = resolvePath(address.value, w.folder);
      address.blur();
      if (!v) notify(tr("The specified path does not exist.", "Zadaná cesta neexistuje."));else if (v.kind === 'dir') go(v.id);else openNode(v);
    }
  };
  w.refresh = render;
  go(initial);
}
function documentApp(w, kind, id, getData) {
  const name = () => nodes[id]?.name || (kind === 'text' ? tr("Untitled.txt", "Bez názvu.txt") : tr("Untitled.png", "Bez názvu.png"));
  function label() {
    w.rename((w.dirty ? '*' : '') + name() + ' - ' + apps[w.app][0]);
  }
  w.changed = () => {
    if (!w.dirty) {
      w.dirty = true;
      label();
    }
  };
  w.save = (as = false, after) => {
    const n = nodes[id],
      data = getData();
    function done(file) {
      id = file.id;
      w.dirty = false;
      label();
      w.refresh = label;
      after?.();
    }
    if (as || !n || n.fixed || !writable(n.parent)) return saveAs(kind, data, name(), writable(n?.parent) ? n.parent : kind === 'text' ? 'docs' : 'pics', done);
    n.data = data;
    n.modified = +storyDate();
    if (commit()) done(n);
  };
  w.before = finish => {
    if (!w.dirty) return finish();
    ask(apps[w.app][0], tr("Save changes to", "Uložit změny v souboru") + " " + name() + '?', (_, i) => i ? finish() : w.save(false, finish), undefined, [tr("Save", "Uložit"), tr("Don't Save", "Neukládat"), tr("Cancel", "Storno")]);
  };
  w.refresh = label;
  label();
}
function notepad(id) {
  const w = frame('pad', '', 615, 425),
    b = w.body;
  b.classList.add('notepad');
  b.innerHTML = "<div class=\"menubar\"><button>" + tr("File", "Soubor") + "</button><button>" + tr("Edit", "Úpravy") + "</button><button>" + tr("Format", "Formát") + "</button><button>" + tr("View", "Zobrazení") + "</button></div><textarea spellcheck=\"false\" aria-label=\"Text\"></textarea><div class=\"status\"></div>";
  const text = $('textarea', b),
    [file, edit, format, view] = $$('button', b);
  text.value = nodes[id]?.data || '';
  documentApp(w, 'text', id, () => text.value);
  const status = () => {
    let lines = text.value.slice(0, text.selectionStart).split('\n');
    $('.status', b).textContent = tr("Line", "Řádek") + " " + lines.length + tr(", column", ", sloupec") + " " + (lines.at(-1).length + 1) + '     |     UTF-8';
  };
  text.oninput = () => {
    w.changed();
    status();
  };
  text.onkeyup = text.onclick = status;
  status();
  text.focus();
  file.onclick = () => at(file, [[tr("New", "Nový"), () => notepad(), 'FilePlus2'], [tr("Open…", "Otevřít…"), () => filePicker({kind:'text',start:'docs'}, openNode), 'FolderOpen'], [tr("Save", "Uložit"), () => w.save(), 'Save'], [tr("Save As…", "Uložit jako…"), () => w.save(true)], [tr("Download", "Stáhnout"), () => download({
    name: w.title.split(' - ')[0].replace(/^\*/, ''),
    kind: 'text',
    data: text.value
  }), 'Download'], '-', [tr("Exit", "Konec"), w.close]]);
  edit.onclick = () => at(edit, [[tr("Undo", "Zpět"), () => {
    text.focus();
    document.execCommand('undo');
  }, 'Undo2'], [tr("Select All", "Vybrat vše"), () => text.select()], [tr("Find…", "Najít…"), () => ask(tr("Find", "Najít"), tr("Find what:", "Hledaný text:"), s => {
    let i = text.value.indexOf(s, text.selectionEnd);
    if (i < 0) i = text.value.indexOf(s);
    if (i < 0) return notify(tr("Text not found.", "Text nebyl nalezen."));
    text.focus();
    text.setSelectionRange(i, i + s.length);
  }, ''), 'Search'], [tr("Time and Date", "Čas a datum"), () => {
    text.setRangeText(storyDate().toLocaleString(language));
    text.oninput();
  }]]);
  format.onclick = () => at(format, [[tr("Word Wrap", "Zalamovat řádky"), () => text.wrap = text.wrap === 'off' ? 'soft' : 'off', text.wrap !== 'off' ? 'Check' : null], [tr("Bold", "Tučné"), () => text.style.fontWeight = text.style.fontWeight === 'bold' ? 'normal' : 'bold', 'Bold']]);
  view.onclick = () => at(view, [12, 14, 16, 20, 24].map(n => [n + ' px', () => text.style.fontSize = n + 'px']));
}
function paint(id) {
  const w = frame('paint', '', 770, 536),
    b = w.body;
  b.classList.add('paint');
  b.innerHTML = "<div class=\"toolbar\"><button>" + tr("File", "Soubor") + "</button>" + tool('Save', tr("Save", "Uložit")) + tool('Undo2', tr("Undo", "Zpět")) + tool('Redo2', tr("Redo", "Znovu")) + tool('Pencil', tr("Brush", "Štětec"), 'class="chosen"') + tool('Eraser', tr("Eraser", "Guma")) + tool('Trash2', tr("Clear canvas", "Vymazat plátno")) + "<input type=\"range\" aria-label=\"" + tr("Brush size", "Šířka štětce") + "\" min=\"1\" max=\"45\" value=\"4\"><input type=\"color\" aria-label=\"" + tr("Color", "Barva") + "\"></div><div class=\"paper\"><canvas width=\"900\" height=\"540\"></canvas></div>";
  const canvas = $('canvas', b),
    ctx = canvas.getContext('2d', {
      willReadFrequently: true
    }),
    [file, save, undo, redo, brush, rubber, clear] = $$('button', b),
    color = $('[type=color]', b),
    size = $('[type=range]', b);
  function wipe() {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  wipe();
  documentApp(w, 'image', id, () => canvas.toDataURL());
  if (id) {
    const image = new Image();
    image.onload = () => {
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      ctx.drawImage(image, 0, 0);
    };
    image.src = nodes[id].data;
  }
  let erase = false;
  const past = [],
    future = [],
    snap = () => ctx.getImageData(0, 0, canvas.width, canvas.height);
  function remember() {
    past.push(snap());
    if (past.length > 15) past.shift();
    future.length = 0;
    w.changed();
  }
  function restoreImage(from, to) {
    if (!from.length) return;
    to.push(snap());
    ctx.putImageData(from.pop(), 0, 0);
    w.changed();
  }
  undo.onclick = () => restoreImage(past, future);
  redo.onclick = () => restoreImage(future, past);
  clear.onclick = () => {
    remember();
    wipe();
  };
  brush.onclick = color.oninput = () => {
    erase = false;
    brush.classList.add('chosen');
    rubber.classList.remove('chosen');
  };
  rubber.onclick = () => {
    erase = true;
    rubber.classList.add('chosen');
    brush.classList.remove('chosen');
  };
  const point = e => {
    let r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
  };
  canvas.onpointerdown = e => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    remember();
    ctx.strokeStyle = erase ? 'white' : color.value;
    ctx.lineWidth = +size.value * (erase ? 4 : 1);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...point(e));
    canvas.onpointermove(e);
  };
  canvas.onpointermove = e => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      ctx.lineTo(...point(e));
      ctx.stroke();
    }
  };
  save.onclick = () => w.save();
  file.onclick = () => at(file, [[tr("New", "Nový"), paint, 'FilePlus2'], [tr('Open…','Otevřít…'), () => filePicker({kind:'image',start:'pics'}, n => paint(n.id)), 'FolderOpen'], [tr("Save", "Uložit"), save.onclick, 'Save'], [tr("Save As…", "Uložit jako…"), () => w.save(true)], [tr("Download PNG", "Stáhnout PNG"), () => download({
    name: tr("Picture.png", "Obrázek.png"),
    data: canvas.toDataURL()
  }), 'Download'], [tr("Exit", "Konec"), w.close]]);
}
function calculator() {
  const w = frame('calc', tr("Calculator", "Kalkulačka"), 285, 363, 'calc', false),
    b = w.body;
  b.classList.add('calculator');
  b.innerHTML = '<div class="display"><small></small><output>0</output></div><div class="keys"></div>';
  let value = '0',
    left = null,
    op = '',
    fresh = true;
  const fmt = v => String(v).replace('.', tr('.', ',')),
    compute = (x, y) => ({
      '+': x + y,
      '-': x - y,
      '*': x * y,
      '/': x / y
    })[op];
  function press(k) {
    if (k === 'C' || value === tr("Error", "Chyba")) {
      value = '0';
      left = null;
      op = '';
      fresh = true;
    }
    if (/[0-9.]/.test(k)) {
      if (fresh) value = '0';
      fresh = false;
      if (k === '.' && !value.includes('.')) value += '.';else if (k !== '.' && value.length < 15) value = value === '0' ? k : value + k;
    } else if (['+', '-', '*', '/', '='].includes(k)) {
      if (op && (!fresh || k === '=')) value = String(+compute(left, +value).toPrecision(13));
      left = +value;
      op = k === '=' ? '' : k;
      fresh = true;
    } else if (k === 'Backspace' && !fresh) value = value.slice(0, -1) || '0';else if (k === 'CE') {
      value = '0';
      fresh = true;
    } else if (k === '±') value = String(-value);else if (k === '%') value = String((['+', '-'].includes(op) ? left : 1) * value / 100);else if (k === '√') value = String(Math.sqrt(+value));else if (k === '1/x') value = String(1 / value);
    if (!Number.isFinite(+value)) {
      value = tr("Error", "Chyba");
      op = '';
    }
    $('output', b).value = fmt(value);
    $('small', b).textContent = op ? fmt(left) + ' ' + op : '';
  }
  for (const k of ['Backspace', 'CE', 'C', '±', '√', '7', '8', '9', '/', '%', '4', '5', '6', '*', '1/x', '1', '2', '3', '-', '=', '0', '.', '+']) {
    const btn = document.createElement('button');
    btn.className = 'winui-button';
    btn.innerHTML = {
      'Backspace': glyph('ArrowLeft'),
      '/': '÷',
      '*': '×',
      '.': tr('.', ',')
    }[k] || k;
    btn.dataset.key = k;
    btn.onclick = () => press(k);
    $('.keys', b).append(btn);
  }
  const key = e => {
    if (!$('#session').hidden || active !== w || dialog.open || !popup.hidden) return;
    let k = {
      Enter: '=',
      Escape: 'C',
      ',': '.'
    }[e.key] || e.key;
    if (/^[\d+*/.=%-]$|^Backspace$|^C$/.test(k)) {
      e.preventDefault();
      press(k);
    }
  };
  document.addEventListener('keydown', key);
  w.dispose = () => document.removeEventListener('keydown', key);
}
function sticky() {
  const old = [...windowsList].find(w => w.app === 'sticky');
  if (old) return focusWin(old);
  const w = frame('sticky', tr("Sticky Notes", "Rychlé poznámky"), 270, 255);
  w.body.innerHTML = "<textarea class=\"sticky\" aria-label=\"" + tr("Note", "Poznámka") + "\"></textarea>";
  const t = $('textarea', w.body);
  t.value = state.notes;
  t.oninput = () => {
    state.notes = t.value;
    commit(false);
  };
  t.focus();
}
function photo(id) {
  const w = frame('explorer', '', 685, 480, 'pics'),
    b = w.body;
  b.classList.add('photo');
  b.innerHTML = '<div><img alt=""></div><div class="toolbar">' + tool('ZoomOut', tr("Zoom out", "Oddálit")) + tool('ZoomIn', tr("Zoom in", "Přiblížit")) + tool('ChevronLeft', tr("Previous", "Předchozí")) + tool('ChevronRight', tr("Next", "Další")) + tool('Download', tr("Download", "Stáhnout")) + "<button>" + tr("Set as background", "Nastavit jako pozadí") + "</button></div>";
  const img = $('img', b),
    list = children(nodes[id].parent).filter(n => n.kind === 'image');
  let i = list.findIndex(n => n.id === id),
    zoom = 1;
  const edit = document.createElement('button');
  edit.innerHTML = glyph('Pencil') + tr("Edit", "Upravit");
  edit.onclick = () => paint(list[i].id);
  function draw(step) {
    i = (i + step + list.length) % list.length;
    w.rename(list[i].name + " " + tr("- Windows Photo Viewer", "- Prohlížeč fotografií Windows"));
    edit.hidden = !list[i].data.startsWith('data:image/png');
    img.src = list[i].data;
    img.style.width = '100%';
    zoom = 1;
  }
  $$('button', b).forEach((btn, j) => btn.onclick = () => {
    if (j < 2) {
      zoom = clamp(zoom + (j ? .25 : -.25), .25, 4);
      img.style.width = zoom * 100 + '%';
      img.style.height = zoom * 100 + '%';
    } else if (j < 4) {
      img.style.height = '100%';
      draw(j === 2 ? -1 : 1);
    } else if (j === 4) download(list[i]);else wallpaper(list[i].data);
  });
  $('.toolbar', b).append(edit);
  draw(0);
}
function player(id) {
  const w = frame('player', 'Windows Media Player', 530, 425),
    b = w.body;
  b.classList.add('player');
  b.innerHTML = '<header>' + icon('player', 32) + tr("Sound library", "Knihovna zvuků") + "</header><section></section><audio controls></audio>";
  const audio = $('audio', b);
  audio.volume = state.volume / 100;
  players.add(audio);
  w.dispose = () => {
    audio.pause();
    players.delete(audio);
  };
  w.refresh = () => {
    const list = $('section', b);
    list.replaceChildren();
    for (const n of Object.values(nodes).filter(n => n.kind === 'audio' && !ancestors(n.id).includes('bin'))) {
      const btn = document.createElement('button');
      btn.innerHTML = glyph('Music', 14) + esc(n.name) + '<small>' + esc(nodes[n.parent].name) + '</small>';
      btn.classList.toggle('chosen', id === n.id);
      btn.onclick = () => {
        id = n.id;
        $('.chosen', list)?.classList.remove('chosen');
        btn.classList.add('chosen');
        audio.src = n.fixed && /^Windows .*\.wav$/.test(n.name) && n.parent === 'sounds' ? 'stereo/' + n.name : n.data;
        audio.play().catch(() => notify(tr("This sound cannot be played.", "Tento zvuk nelze přehrát.")));
      };
      list.append(btn);
    }
  };
  w.refresh();
  if (id) $('.chosen', b)?.click();
}
function runBox() {
  ask(tr("Run", "Spustit"), tr("Open:", "Otevřít:"), s => {
    const cmd = fold(s).replace(/\.exe$/, ''),
      id = {
        notepad: 'pad',
        mspaint: 'paint',
        control: 'settings',
        iexplore: 'browser',
        wmplayer: 'player'
      }[cmd] || cmd;
    if (Object.hasOwn(apps, id)) launch(id);else {
      const n = resolvePath(s);
      if (n) openNode(n);else notify(tr("Windows cannot find", "Systém Windows nemůže najít položku") + " " + s + '.');
    }
  }, '');
}
function terminal() {
  const w = frame('cmd', tr("Command Prompt", "Příkazový řádek"), 660, 380),
    b = w.body;
  b.classList.add('terminal');
  let cwd = 'user',
    history = [],
    i = 0;
  b.innerHTML = "<div>Microsoft Windows [" + tr("Version", "Verze") + " 6.1.7601]\n\n</div><form><span></span><input aria-label=\"" + tr("Command", "Příkaz") + "\" autocomplete=\"off\" spellcheck=\"false\"></form>";
  const input = $('input', b),
    log = $('div', b),
    prompt = $('span', b);
  function ready() {
    if (!nodes[cwd] || ancestors(cwd).includes('bin')) cwd = 'user';
    prompt.textContent = pathOf(cwd) + '>';
    input.value = '';
    input.focus();
    b.scrollTop = b.scrollHeight;
  }
  $('form', b).onsubmit = e => {
    e.preventDefault();
    let s = input.value.trim(),
      [cmd, ...args] = s.split(/\s+/),
      arg = args.join(' ').replace(/^"|"$/g, ''),
      n = resolvePath(arg, cwd),
      result = '';
    history.push(s);
    i = history.length;
    log.textContent += prompt.textContent + s + '\n';
    switch (cmd.toLowerCase()) {
      case '':
        break;
      case 'help':
        result = 'dir   cd   mkdir   type   echo   del   start   date   cls   exit';
        break;
      case 'dir':
        result = n?.kind === 'dir' ? children(n.id).map(c => (c.kind === 'dir' ? '<DIR>   ' : '        ') + c.name).join('\n') : tr("Folder not found.", "Složka nenalezena.");
        break;
      case 'cd':
        if (!arg) result = pathOf(cwd);else if (n?.kind === 'dir' && !ancestors(n.id).includes('bin')) cwd = n.id;else result = tr("Path not found.", "Cesta nenalezena.");
        break;
      case 'mkdir':
      case 'md':
        create(cwd, arg);
        break;
      case 'type':
        result = n?.kind === 'text' ? n.data : tr("File not found.", "Soubor nenalezen.");
        break;
      case 'echo':
        {
          const [text, file] = arg.split('>');
          if (file) create(cwd, file.trim(), 'text', text.trim());else result = arg;
          break;
        }
      case 'del':
        if (arg && n && !n.fixed) trash(n);else result = tr("Unable to delete.", "Nelze odstranit.");
        break;
      case 'start':
        if (arg && n) openNode(n);else if (Object.hasOwn(apps, arg)) launch(arg);else result = tr("Item not found.", "Položka nenalezena.");
        break;
      case 'date':
        result = storyDate().toLocaleString(language);
        break;
      case 'cls':
        log.textContent = '';
        break;
      case 'exit':
        return w.close();
      default:
        result = tr("Unknown command:", "Neznámý příkaz:") + " " + cmd;
    }
    if (result) log.textContent += result + '\n';
    ready();
  };
  input.onkeydown = e => {
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      i = clamp(i + (e.key === 'ArrowUp' ? -1 : 1), 0, history.length);
      input.value = history[i] || '';
    }
  };
  b.onclick = () => input.focus();
  ready();
}
function settings(tab = 'home') {
  const w = frame('settings', tr("Control Panel", "Ovládací panely"), 735, 499),
    b = w.body;
  b.classList.add('settings');
  const options = {
    ...extraPanels(),
    settings: [tr("Personalization", "Přizpůsobení"), 'pc', tr("Desktop background, window colors and gadgets", "Pozadí plochy, barvy oken a miniaplikace")],
    sound: [tr("Sound", "Zvuk"), 'player', tr("Volume and system sound scheme", "Hlasitost a zvukové schéma systému")],
    system: [tr("System", "Systém"), 'settings', tr("Computer and storage information", "Informace o počítači a úložišti")]
  };
  function draw(id) {
    tab = id;
    b.innerHTML = '<div class="toolbar"><button>' + icon('settings', 18) + " " + tr("Control Panel", "Ovládací panely") + "</button>" + glyph('ChevronRight', 12) + esc(options[id]?.[0] || tr("All Control Panel Items", "Všechny položky")) + '</div><section><h2>' + esc(options[id]?.[0] || tr("Adjust your computer's settings", "Upravit nastavení počítače")) + '</h2></section>';
    $('button', b).onclick = () => draw('home');
    const s = $('section', b);
    panelContent(id, s);
    if (id === 'home') {
      for (const [k, [name, ico, desc]] of Object.entries(options)) {
        const btn = document.createElement('button');
        btn.innerHTML = icon(ico, 42) + '<span>' + name + '<small>' + desc + '</small></span>';
        btn.onclick = () => draw(k);
        s.append(btn);
      }
    }
    if (id === 'settings') {
      s.insertAdjacentHTML('beforeend', "<div class=\"choices\"><label>" + tr("Icon size", "Velikost ikon") + " <select>" + [32, 48, 64].map(v => '<option ' + (v === state.size ? 'selected' : '') + '>' + v + '</option>').join('') + '</select></label>' + [tr("Desktop icons", "Ikony plochy"), tr("Clock", "Hodiny"), tr("Slide Show", "Prezentace")].map((name, i) => '<label><input type="checkbox" ' + (state[['show', 'clock', 'slides'][i]] ? 'checked' : '') + '>' + name + '</label>').join('') + "<button class=\"winui-button\">" + tr("Arrange desktop", "Uspořádat plochu") + "</button></div><h3>" + tr("Window color", "Barva oken") + "</h3><div class=\"colors\"></div><h3>" + tr("Desktop background", "Pozadí plochy") + "</h3><div class=\"walls\"></div>");
      $('select', s).onchange = e => {
        state.size = +e.target.value;
        commit();
      };
      $$('input', s).forEach((c, i) => c.onchange = () => {
        state[['show', 'clock', 'slides'][i]] = c.checked;
        commit();
        gadgets();
      });
      $('.choices button', s).onclick = () => {
        state.positions = {};
        delete state.clockPos;
        delete state.slidesPos;
        commit();
        gadgets();
      };
      for (const color of ['#68b9ec', '#4b809d', '#63d9d6', '#9acb57', '#feb84a', '#ee807a', '#d990d2', '#948cca', '#adb7c6', '#555d67']) {
        const btn = document.createElement('button');
        btn.style.backgroundColor = color;
        btn.title = color;
        btn.classList.toggle('chosen', color === state.hue);
        btn.onclick = () => {
          state.hue = color;
          commit();
          $('.colors .chosen', s)?.classList.remove('chosen');
          btn.classList.add('chosen');
        };
        $('.colors', s).append(btn);
      }
      for (const f of [defaultWall, ...wallpapers.filter(f => f !== defaultWall)]) {
        const btn = document.createElement('button');
        btn.innerHTML = '<img loading="lazy" alt="' + esc(f.split('/').pop()) + '" src="' + esc(media(f)) + '">';
        btn.title = f.split('/').slice(1).join(' / ');
        btn.classList.toggle('chosen', media(f) === state.wall);
        btn.onclick = () => {
          wallpaper(media(f));
          $('.walls .chosen', s)?.classList.remove('chosen');
          btn.classList.add('chosen');
        };
        $('.walls', s).append(btn);
      }
    }
    if (id === 'sound') {
      s.insertAdjacentHTML('beforeend', "<h3>" + tr("Sound scheme", "Zvukové schéma") + "</h3><select><option value=\"7\">Windows 7</option><option value=\"XP\">Windows XP</option><option value=\"off\">" + tr("No Sounds", "Bez zvuků") + "</option></select><h3>" + tr("Volume", "Hlasitost") + "</h3><input type=\"range\" value=\"" + state.volume + '"><output>' + state.volume + "%</output><h3>" + tr("Program Events", "Události programů") + "</h3><div class=\"samples\"></div>");
      const sel = $('select', s);
      sel.value = state.scheme;
      sel.onchange = () => {
        state.scheme = sel.value;
        commit(false);
        sound('Notify');
      };
      $('input', s).oninput = e => {
        state.volume = +e.target.value;
        $('output', s).value = state.volume + '%';
        players.forEach(a => a.volume = state.volume / 100);
        commit(false);
        trayInit();
      };
      for (const [name, key] of Object.entries({
        [tr("Startup", "Spuštění")]: 'Startup',
        [tr("Shutdown", "Vypnutí")]: 'Shutdown',
        [tr("Error", "Chyba")]: 'Error',
        [tr("Recycle Bin", "Koš")]: 'Recycle',
        [tr("Notification", "Oznámení")]: 'Notify',
        [tr('New mail', 'Nová pošta')]: 'Mail Received',
        [tr('Sent mail', 'Odeslaná pošta')]: 'Mail Sent',
        [tr('Confirmation', 'Potvrzení')]: 'Case Confirm',
        [tr("Minimize", "Minimalizovat")]: 'Minimize'
      })) {
        const btn = document.createElement('button');
        btn.className = 'winui-button';
        btn.innerHTML = glyph('Play', 13) + name;
        btn.onclick = () => sound(key);
        $('.samples', s).append(btn);
      }
      s.insertAdjacentHTML('beforeend', '<h3>' + tr('Speaker test', 'Zkouška reproduktorů') + '</h3><div class="samples">' + action('left', tr('Left', 'Levý'), 'Volume2') + action('right', tr('Right', 'Pravý'), 'Volume2') + '</div>');
      for (const btn of $$('.samples [data-act]', s)) btn.onclick = () => sound(btn.dataset.act);
    }
    if (id === 'system') s.insertAdjacentHTML('beforeend', "<h3>" + tr("Windows edition", "Edice systému Windows") + "</h3><div class=\"edition\">" + icon('flag', 68) + "<span>Windows 7 Ultimate<br><small>Service Pack 1 · " + tr("HTML simulation", "Simulace v HTML") + "</small></span></div><h3>" + tr("Computer", "Počítač") + "</h3><p>" + tr("Computer name:", "Název počítače:") + " MERCER-PC</p><p>" + tr("User:", "Uživatel:") + " " + esc(accountName) + "</p><p>" + tr("Virtual disk C:", "Virtuální disk C:") + " &nbsp; " + Object.keys(nodes).length + " " + tr("items", "položek") + "</p><p>" + tr("Stored in this browser:", "Uloženo v tomto prohlížeči:") + " " + (saved.length * 2 / 1024).toFixed(1) + ' kB</p>');
  }
  draw(tab);
}
