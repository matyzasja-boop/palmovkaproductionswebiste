'use strict';

function filePicker({
  kind,
  start,
  save
}, done) {
  hide();
  const t = tr,
    box = document.createElement('dialog'),
    isImage = kind === 'image',
    title = save ? t('Save As', 'Uložit jako') : t('Open', 'Otevřít');
  box.className = 'picker';
  box.innerHTML = '<header>' + icon('explorer', 16) + title + tool('X', t('Close', 'Zavřít')) + '</header><div class="body explorer"><div class="address">' + tool('ArrowLeft', t('Back', 'Zpět')) + tool('ArrowRight', t('Forward', 'Vpřed')) + tool('ArrowUp', t('Up', 'Výš')) + '<div class="path"><div></div></div><input type="search" aria-label="' + t('Search', 'Hledat') + '"></div><div class="toolbar">' + action('import', t('Import from computer…', 'Importovat z počítače…'), 'Upload') + action('mkdir', t('New folder', 'Nová složka'), 'FolderPlus') + tool('LayoutGrid', t('View', 'Zobrazení'), 'class="right"') + '</div><div class="split"><aside></aside><div class="files"></div></div><form><div class="pickName"><label for="pickName">' + t('File name:', 'Název souboru:') + '</label><input id="pickName" autocomplete="off" required><select aria-label="' + t('Type', 'Typ') + '"><option>' + types[kind] + '</option><option>' + t('All files', 'Všechny soubory') + ' (*.*)</option></select></div><output></output><footer>' + action('accept', save ? t('Save', 'Uložit') : title) + '<button type="button" class="winui-button">' + t('Cancel', 'Storno') + '</button></footer></form></div>';
  document.body.append(box);
  box.onclose = () => box.remove();
  const q = s => $(s, box),
    [back, next, up] = $$('.address>button', box),
    name = q('#pickName'),
    area = q('.files'),
    search = q('[type=search]'),
    filter = q('select'),
    error = q('output');
  let dir = start,
    grid = isImage,
    selected,
    history = [dir],
    i = 0;
  function finish(n) {
    box.close();
    done(n);
  }
  function choose(n) {
    selected = n;
    name.value = n.name;
    for (const b of $$('button', area)) b.classList.toggle('selected', b.dataset.file === n.id);
    error.textContent = '';
  }
  function accept(n) {
    if (n?.kind === 'dir') return visitDir(n.id);
    if (save) {
      if (!writable(dir)) return error.textContent = t('Choose a writable folder.', 'Zvol složku pro zápis.');
      return finish({
        name: name.value.trim(),
        parent: dir
      });
    }
    if (!n || n.kind !== kind || ancestors(n.id).includes('bin')) return error.textContent = t('Select a file of type: ', 'Vyber soubor typu: ') + types[kind];
    finish(n);
  }
  function visitDir(id, push = true) {
    if (!nodes[id]) return;
    dir = id;
    selected = null;
    search.value = '';
    if (!save) name.value = '';
    if (push) {
      history.splice(++i);
      history.push(id);
    }
    render();
    area.scrollTop = 0;
  }
  function render() {
    const term = fold(search.value.trim());
    error.textContent = '';
    back.disabled = i === 0;
    next.disabled = i === history.length - 1;
    up.disabled = !nodes[dir].parent;
    search.placeholder = t('Search ', 'Hledat: ') + nodes[dir].name;
    q('[data-act=import]').hidden = !!save || !writable(dir);
    q('[data-act=mkdir]').hidden = !writable(dir);
    q('.path div').innerHTML = ancestors(dir).map(k => '<button data-dir="' + k + '">' + esc(nodes[k].name) + '</button>' + glyph('ChevronRight', 12)).join('');
    q('.path div').scrollLeft = 10000;
    q('aside').innerHTML = '<strong>' + t('Favorites', 'Oblíbené') + '</strong>' + ['desktop', 'downloads', 'docs', 'pics', 'music', 'user', 'pc', 'c'].map(k => '<button data-dir="' + k + '" class="' + (dir === k ? 'chosen' : '') + '">' + icon(nodes[k].ico, 16) + esc(nodes[k].name) + '</button>').join('');
    area.className = 'files ' + (grid ? 'grid' : 'details');
    area.innerHTML = grid ? '' : '<div class="columns"><span>' + t('Name', 'Název') + '</span><span>' + t('Type', 'Typ') + '</span><span>' + t('Date modified', 'Datum změny') + '</span></div>';
    const list = (term ? Object.values(nodes).filter(n => n.id !== dir && ancestors(n.id).includes(dir) && fold(n.name).includes(term)) : children(dir)).filter(n => n.kind === 'dir' || n.kind === kind || filter.selectedIndex === 1).sort((a, b) => (b.kind === 'dir') - (a.kind === 'dir') || a.name.localeCompare(b.name, language));
    for (const n of list) {
      const btn = document.createElement('button');
      btn.title = pathOf(n.id);
      btn.dataset.file = n.id;
      btn.innerHTML = '<span>' + (grid && n.kind === 'image' ? '<img class="thumb" src="' + esc(n.data) + '" alt="">' : icon(n.ico, grid ? 44 : 16)) + esc(n.name) + '</span>' + (grid ? '' : '<span>' + types[n.kind] + '</span><span>' + (n.modified ? new Date(n.modified).toLocaleDateString(language) : '') + '</span>');
      btn.onclick = e => {
        if (n.kind === 'dir' && (!e.detail || e.pointerType === 'touch')) return visitDir(n.id);
        choose(n);
        if (!e.detail && !save) accept(n);
      };
      btn.ondblclick = () => accept(n);
      area.append(btn);
    }
    if (!list.length) area.innerHTML += '<p>' + t('No matching files.', 'Žádné odpovídající soubory.') + '</p>';
  }
  q('header button').onclick = q('footer button:last-child').onclick = () => box.close();
  back.onclick = () => visitDir(history[--i], false);
  next.onclick = () => visitDir(history[++i], false);
  up.onclick = () => visitDir(nodes[dir].parent);
  box.onclick = e => {
    const k = e.target.closest('[data-dir]')?.dataset.dir;
    if (k) visitDir(k);
  };
  q('.right').onclick = () => {
    grid = !grid;
    render();
  };
  search.oninput = filter.onchange = render;
  q('[data-act=mkdir]').onclick = () => ask(t('New folder', 'Nová složka'), t('Name:', 'Název:'), s => {
    const folder = create(dir, s);
    if (folder) visitDir(folder.id);
  }, '');
  q('[data-act=import]').onclick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = isImage ? 'image/*' : 'text/*,.log,.csv,.md,.json';
    input.onchange = () => importFiles(dir, input.files, n => {
      if (!box.open) return;
      visitDir(n.parent);
      choose(n);
      q('[data-file="' + n.id + '"]').scrollIntoView({
        block: 'nearest'
      });
    });
    input.click();
  };
  q('form').onsubmit = e => {
    e.preventDefault();
    accept(selected?.name === name.value ? selected : resolvePath(name.value, dir));
  };
  name.value = save || '';
  render();
  box.showModal();
  if (save) name.select();else search.focus();
}
function saveAs(kind, data, name, where, done) {
  filePicker({
    kind,
    start: where,
    save: name
  }, ({
    name: filename,
    parent
  }) => {
    if (!filename) return;
    if (!filename.includes('.')) filename += kind === 'text' ? '.txt' : '.png';
    const n = byName(parent, filename);
    if (!n) {
      const item = create(parent, filename, kind, data);
      if (item) done(item);
      return;
    }
    if (n.fixed || n.kind !== kind) return notify(tr('Choose another file name.', 'Zvol jiný název souboru.'));
    ask(tr('Confirm Save As', 'Potvrdit uložení'), tr('Replace ', 'Přepsat ') + filename + '?', () => {
      n.data = data;
      n.modified = +storyDate();
      if (commit()) done(n);
    }, undefined, [tr('Yes', 'Ano'), tr('No', 'Ne')]);
  });
}
