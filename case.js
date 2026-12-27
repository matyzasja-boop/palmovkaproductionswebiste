'use strict';

const casePrograms = ['mail', 'casebook', 'radio', 'wallet'];
function newCase() {
  return {
    edition: 2,
    money: 80,
    orders: [],
    likes: [],
    following: [],
    comments: {},
    posts: [],
    read: [],
    step: 0,
    decisions: [],
    sent: [],
    due: 0,
    ending: null,
    at: Date.now(),
    draft: null,
    started: false
  };
}
function story() {
  return state.story;
}
function installCase() {
  if (state.story?.edition !== 2) {
    if (state.story) state.deadAirSave = {
      story: state.story,
      endings: state.endings
    };
    state.story = newCase();
    state.endings = [];
  }
  state.endings ??= [];
  for (const id of casePrograms) {
    const [name, ico] = apps[id],
      pid = 'p-' + id,
      sid = 's-' + id;
    nodes[pid] = {
      id: pid,
      name,
      ico,
      parent: 'programs',
      kind: 'link',
      data: id,
      fixed: true
    };
    if (!state.caseInstalled && id !== 'wallet' && !nodes[sid]) nodes[sid] = {
      ...nodes[pid],
      id: sid,
      name: unique('desktop', name),
      parent: 'desktop',
      fixed: false
    };
    if (nodes[sid]) nodes[sid].ico = ico;
  }
  if (!state.caseInstalled && !state.pins.includes('mail')) state.pins.push('mail');
  state.caseInstalled = true;
  nodes.sys32 ??= {
    id: 'sys32',
    name: 'System32',
    ico: 'dir',
    parent: 'system',
    kind: 'dir',
    data: '',
    fixed: false
  };
  nodes.relay = {
    id: 'relay',
    name: 'Meridian.txt',
    ico: 'text',
    parent: 'sys32',
    kind: 'text',
    fixed: true,
    data: tr('Meridian auction service. Local copy.', 'Dražební služba Meridian. Místní kopie.')
  };
  syncEvidence();
  applyPanelPrefs();
}
function applyPanelPrefs() {
  for (const flag of ['noMotion', 'largeText', 'solid', 'compact']) document.body.classList.toggle(flag, !!state[flag]);
}
function extraPanels() {
  const panels = {
    folders: [tr('Folder Options', 'Možnosti složek'), 'dir', tr('Opening items and default view', 'Otevírání položek a výchozí zobrazení')],
    time: [tr('Clock and Taskbar', 'Hodiny a hlavní panel'), 'calc', tr('Time format and small icons', 'Formát času a malé ikony')],
    ease: [tr('Ease of Access', 'Usnadnění přístupu'), 'pc', tr('Text size, glass and motion', 'Velikost textu, průhlednost a pohyb')],
    history: [tr('Story and notifications', 'Příběh a oznámení'), 'casebook', tr('Second Shift • endings and progress', 'Druhá směna • konce a postup')]
  };
  if (desktopSiteMode) delete panels.history;
  return panels;
}
function panelContent(id, s) {
  function option(key, label) {
    const l = document.createElement('label');
    l.className = 'pref';
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.checked = !!state[key];
    c.name = key;
    l.append(c, label);
    s.append(l);
    c.onchange = () => {
      state[key] = c.checked;
      if (commit(false)) {
        applyPanelPrefs();
        tick();
        if (key === 'quietMail') $('#mailAlert')?.remove();
      }
    };
  }
  if (id === 'folders') {
    option('singleClick', tr('Open items with one click', 'Otevírat položky jedním kliknutím'));
    s.insertAdjacentHTML('beforeend', '<h3>' + tr('Default view for new windows', 'Výchozí zobrazení nových oken') + '</h3><select><option value="">' + tr('Automatic', 'Automaticky') + '</option><option value="grid">' + tr('Icons', 'Ikony') + '</option><option value="list">' + tr('Details', 'Podrobnosti') + '</option></select>');
    const sel = $('select', s);
    sel.value = state.fileView || '';
    sel.onchange = () => {
      state.fileView = sel.value;
      commit(false);
    };
  }
  if (id === 'time') {
    option('seconds', tr('Show seconds', 'Zobrazit sekundy'));
    option('hour12', tr('Use a 12-hour clock', 'Použít 12hodinový formát'));
    option('compact', tr('Use small taskbar icons', 'Malé ikony na hlavním panelu'));
  }
  if (id === 'ease') {
    option('largeText', tr('Larger interface text', 'Větší text rozhraní'));
    option('solid', tr('Disable Aero transparency', 'Vypnout průhlednost Aero'));
    option('noMotion', tr('Reduce animation', 'Omezit animace'));
  }
  if (id === 'history') {
    option('quietMail', tr('Mute mail notifications', 'Ztlumit oznámení pošty'));
    s.insertAdjacentHTML('beforeend', '<h3>' + tr('Endings', 'Konce') + ' · ' + state.endings.length + ' / 6</h3>' + endingList() + action('restart', tr('Restart story', 'Začít příběh znovu'), 'RotateCcw'));
    $('[data-act=restart]', s).onclick = restartCase;
  }
}
function action(id, label, ico = '', disabled = false) {
  return '<button class="winui-button" data-act="' + esc(id) + '" ' + (disabled ? 'disabled' : '') + '>' + (ico ? glyph(ico, 15) : '') + esc(label) + '</button>';
}
function currentScene() {
  return script()[story().step];
}
function storyDate(time) {
  if (desktopSiteMode) return new Date();
  const [h, m] = (time || (story().closed ? '05:30' : currentScene().time)).split(':').map(Number);
  return new Date(2010, 10, h < 12 ? 18 : 17, h, m, time ? 0 : Math.min(59, Math.max(0, Math.floor((Date.now() - story().at) / 1000))));
}
const packets = () => ['A   39   FULL    R51', 'B   38   EDIT    R75', 'C   39   EDIT    R57'].map((text, i) => ({
  name: 'Packet-' + 'ABC'[i] + '.txt',
  text: tr('COPY   SALES   TYPE   SEAL', 'KOPIE  PRODEJE TYP    PEČEŤ') + '\n' + text,
  time: '02:14'
}));
function syncEvidence() {
  const c = story(),
    list = script();
  const docs = list.slice(0, c.step + 1).filter((s, i) => s.name && c.read.includes(i));
  if (docs.some(s => s.attach)) docs.push(...packets());
  for (const s of docs) {
    const id = 'ev-' + s.name;
    if (!nodes[id]) nodes[id] = {
      id,
      parent: 'downloads',
      kind: 'text',
      ico: 'text',
      fixed: true,
      name: unique('downloads', s.name),
      evidence: s.name,
      modified: +storyDate(s.time)
    };
    nodes[id].data = s.text;
  }
}
function storySave(change = {}, refresh = true) {
  Object.assign(story(), change);
  if (!commit(false)) return false;
  if (refresh) for (const w of windowsList) w.storyRefresh?.();
  tick();
  return true;
}
function mailAlert(subject, app = 'mail') {
  $('#mailAlert')?.remove();
  if (state.quietMail || !$('#session').hidden || story().ending) return;
  const box = document.createElement('aside');
  box.id = 'mailAlert';
  box.setAttribute('role', 'status');
  box.innerHTML = '<button>' + icon(app, 32) + '<span><b>' + esc(apps[app][0]) + '</b>' + esc(subject) + '</span></button>' + tool('X', tr('Close', 'Zavřít'));
  document.body.append(box);
  $('button', box).onclick = () => {
    box.remove();
    launch(app);
  };
  $('button:last-child', box).onclick = () => box.remove();
  sound('Mail Received');
  setTimeout(() => box.remove(), 11000);
}
function goal() {
  const c = story(),
    s = currentScene();
  if (c.closed) return tr('Hearing concluded', 'Jednání skončilo');
  if (c.due) return tr('Waiting for a reply…', 'Čeká se na odpověď…');
  if (!c.read.includes(c.step)) return s.from + ': ' + s.subject;
  return s.goal;
}
function followGoal() {
  const c = story(),
    s = currentScene();
  if (c.closed) return caseApp('casebook');
  if (!c.read.includes(c.step) || !s.name || c.due) return caseApp('mail');
  viewEvidence(s.name);
}
function storyArrival() {
  if (desktopSiteMode) return;
  const c = story();
  if (c.ending) return endingScreen();
  if (!c.started) {
    c.started = true;
    c.at = Date.now();
    commit(false);
    sound('Mail Received');
    caseApp('mail');
  } else if (!c.due && !c.closed) mailAlert(goal(), c.read.includes(c.step) ? 'casebook' : 'mail');
  tick();
}
function storyTick() {
  if (desktopSiteMode) return;
  const c = story();
  if (!c || !$('#session').hidden) return;
  if (c.due && Date.now() >= c.due && !c.ending && !$('dialog[open]')) {
    if (c.step === script().length - 1) {
      c.due = 0;
      c.closed = true;
      c.at = Date.now();
      finishCase(verdict());
      return;
    }
    const step = c.step + 1;
    if (storySave({
      step,
      due: 0,
      at: Date.now()
    })) {
      mailAlert(goal());
      for (const w of windowsList) if (w.app === 'mail' && w === active) w.openLatest();
    }
    return;
  }
  const unread = !c.read.includes(c.step);
  document.body.classList.toggle('newMail', unread && !c.closed);
  let badge = $('#assignment');
  if (!badge) {
    badge = document.createElement('button');
    badge.id = 'assignment';
    desk.append(badge);
    badge.onclick = () => caseApp('casebook');
  }
  const key = [language, c.step, c.due, unread, c.closed].join('-');
  if (badge.dataset.key !== key) {
    badge.dataset.key = key;
    badge.innerHTML = icon(unread ? 'mail' : 'casebook', 24) + '<span><b>' + currentScene().time + ' &nbsp; ' + currentScene().title + '</b>' + esc(goal()) + '</span>';
  }
  badge.hidden = !!c.ending || !!active || innerHeight < 410;
  for (const el of $$('[data-wait]')) el.textContent = c.due ? tr('Waiting for a reply… ', 'Čeká se na odpověď… ') + Math.max(0, Math.ceil((c.due - Date.now()) / 1000)) + ' s' : '';
}
function sourcesForStep() {
  const c = story();
  if (c.closed || c.due || !c.read.includes(c.step)) return [];
  return (currentScene().source || []).filter(id => id !== 'shop' && id !== 'home');
}
function pinned(id) {
  return story().clippings?.[story().step + ':' + id];
}
function sourceNote(key) {
  const t = tr;
  return {
    news: t('Meridian: power disconnected at 21:20.', 'Meridian: proud odpojen ve 21:20.'),
    mara: t('Original post: 21:58. Kitchen light still on.', 'Původní příspěvek: 21:58. V kuchyni se svítí.'),
    night: t('Lot 71: $800 and $320 cleared. $280 returned.', 'Položka 71: přijato 800 a 320 dolarů. 280 vráceno.'),
    blackout: t('Paul disappeared on November 12.', 'Paul zmizel 12. listopadu.'),
    transit: story().step === 3 ? '21:55 E NOR   /   22:05 W WES   /   22:05 E DRY   /   22:15 E BAY' : '00:04 N4 Northbank   /   00:08 N6 Dry Dock   /   00:19 N9 Dry Dock'
  }[key];
}
function evidenceNotes() {
  return sourcesForStep().map(k => '<div class="clipNote">' + glyph(pinned(k) ? 'Check' : 'Pin', 14) + '<span><b>' + sites()[k][1] + ': </b>' + (pinned(k) ? sourceNote(k) : tr('Pin this source in the browser.', 'Připni zdroj v prohlížeči.')) + '</span></div>').join('');
}
function moveOn(change = {}, cue = 'Case Confirm') {
  const c = story();
  if (c.due || c.ending || c.closed) return;
  const due = Date.now() + 3500 + c.step % 4 * 750;
  if (storySave({
    ...change,
    due,
    draft: null
  })) {
    sound(cue);
    $('#mailAlert')?.remove();
  }
}
function caseApp(id, requested) {
  $('#mailAlert')?.remove();
  let w = [...windowsList].find(v => v.app === id);
  if (w) {
    focusWin(w);
    w.openLatest(requested);
    return;
  }
  w = frame(id, apps[id][0], id === 'wallet' ? 540 : 835, id === 'wallet' ? 410 : 558);
  const b = w.body;
  b.classList.add('caseApp', id);
  let chosen,
    folder = 'in',
    file,
    attached = '',
    hint = false,
    tab = 'log';
  function choose(n) {
    chosen = n;
    folder = 'in';
    const c = story();
    if (!c.read.includes(n)) {
      c.read.push(n);
      syncEvidence();
      commit();
      tick();
      for (const v of windowsList) if (v !== w && v.app === 'casebook') v.storyRefresh();else if (v.app === 'browser') v.updateGoal?.();
    }
  }
  function show(name) {
    const c = story();
    if (id === 'mail') {
      choose(typeof name === 'number' ? name : c.step);
      if (c.draft && !c.due && chosen === c.step) folder = 'write';
    }
    if (id === 'radio') {
      file = name || currentScene().name || Object.values(nodes).filter(n => n.evidence).at(-1)?.evidence;
      if (!nodes['ev-' + file]) file = null;
    }
    render();
  }
  const a = action,
    t = tr;
  function render() {
    const c = story(),
      s = currentScene(),
      list = script(),
      rows = list.slice(0, c.step + 1),
      ready = !c.due && !c.closed;
    const foot = '<div class="caseFoot">' + (c.due ? '<span data-wait></span>' : '<button data-act="goal">' + glyph('Flag', 14) + esc(goal()) + '</button>') + '</div>';
    const bar = '<div class="toolbar">' + casePrograms.filter(k => k !== id).map(k => '<button data-act="' + k + '">' + icon(apps[k][1], 17) + esc(apps[k][0]) + '</button>').join('') + '</div>';
    let html = bar;
    if (id === 'mail') {
      const label = t('Inbox', 'Doručené'),
        sent = t('Sent Items', 'Odeslané');
      html += '<div class="mailTabs">' + a('in', label + ' (' + rows.filter((s, i) => !c.read.includes(i)).length + ')', 'Mail') + a('sent', sent + ' (' + c.sent.length + ')', 'Send') + (c.draft ? a('write', t('Draft', 'Koncept'), 'Pencil') : '') + '</div>';
      if (folder === 'write' && c.draft) {
        b.innerHTML = html + composer(c.draft) + foot;
        bindWriter(w, b);
        return;
      }
      const outgoing = folder === 'sent',
        items = outgoing ? c.sent.map(k => letter(k.step, k.key)) : rows;
      const msg = items[chosen];
      html += '<div class="inbox"><aside>' + items.map((m, i) => '<button data-act="read:' + i + '" class="' + (i === chosen ? 'chosen ' : '') + (!outgoing && !c.read.includes(i) ? 'unread' : '') + '"><time>' + m.time + '</time><b>' + esc(outgoing ? m.to : m.from) + '</b>' + esc(m.subject) + '</button>').reverse().join('') + '</aside><article>';
      if (msg) {
        html += '<div class="mailMeta"><h2>' + esc(msg.subject) + '</h2><div>' + t('From: ', 'Od: ') + '<b>' + esc(msg.from) + '</b></div><time>' + storyDate(msg.time).toLocaleDateString(language) + ' ' + msg.time + '</time>' + t('To: ', 'Komu: ') + esc(msg.to || accountName) + '</div>';
        if (msg.name) html += '<button class="attachment" data-act="file:' + msg.name + '">' + icon('text', 22) + esc(nodes['ev-' + msg.name].name) + '</button>';
        html += '<p>' + esc(msg.body) + '</p>';
        if (!outgoing && chosen === c.step && ready) {
          html += '<div class="todo">' + esc(s.goal) + '</div><div class="actions">';
          if (s.name) html += a('file:' + s.name, t('Open attachment', 'Otevřít přílohu'), 'FolderOpen');else if (s.final) html += a('reply:summary', t('Reply to Mara', 'Odpovědět Maře'), 'Undo2');else html += s.choices.map(o => a('reply:' + o.key, o.label, 'Undo2')).join('');
          html += '</div>';
        }
      } else html += '<p>' + t('No sent messages.', 'Žádné odeslané zprávy.') + '</p>';
      html += '</article></div>';
    }
    if (id === 'casebook') {
      html += '<div class="brief"><small>' + t('SECOND SHIFT', 'DRUHÁ SMĚNA') + ' &nbsp; / &nbsp; ' + (s.chapter + 1) + ' / 7 &nbsp; &nbsp; ' + s.time + '</small><h2>' + s.title + '</h2>' + esc(goal()) + '<div class="actions">' + (ready ? a('goal', c.read.includes(c.step) && s.name ? t('Review evidence', 'Prohlédnout důkazy') : t('Open mail', 'Otevřít poštu'), 'ArrowRight') : '') + (s.hint && ready && c.read.includes(c.step) ? a('hint', t('Hint', 'Nápověda'), 'CircleHelp') : '') + '</div>' + (hint && s.hint ? '<p>' + s.hint + '</p>' : '') + '</div>';
      html += '<div class="mailTabs">' + a('log', t('Timeline', 'Časová osa')) + a('files', t('Attachments', 'Přílohy')) + a('ends', t('Endings', 'Konce') + ' ' + state.endings.length + '/6') + '</div><section class="journal">';
      if (tab === 'ends') html += endingList() + a('restart', t('Restart story', 'Začít znovu'), 'RotateCcw');else if (tab === 'files') html += Object.values(nodes).filter(n => n.evidence && n.fixed).map(n => a('file:' + n.evidence, n.name, 'FileText')).join('');else html += rows.map((m, i) => '<button data-act="letter:' + i + '"><time>' + m.time + '</time><span><b>' + m.from + ' · ' + m.subject + '</b>' + esc(c.read.includes(i) ? outcome(i) : t('Unread message', 'Nepřečtená zpráva')) + '</span></button>').reverse().join('');
      html += '</section>';
    }
    if (id === 'radio') {
      const files = Object.values(nodes).filter(n => n.evidence && n.fixed),
        n = nodes['ev-' + file];
      html += '<div class="viewer"><aside>' + files.map(v => '<button class="' + (v === n ? 'chosen' : '') + '" data-act="file:' + v.evidence + '">' + icon('text', 17) + esc(v.name) + '</button>').join('') + '</aside><article>' + (n ? '<div class="paperTitle">' + esc(n.name) + '</div><pre>' + esc(n.data) + '</pre>' : '<p>' + t('Open the current message to receive its attachment.', 'Otevři aktuální zprávu a stáhni její přílohu.') + '</p>');
      if (s.name && ready && c.read.includes(c.step)) {
        html += '<div class="taskBox"><b>' + s.goal + '</b>' + evidenceNotes() + '<div class="actions">' + (s.source || []).map(k => a('site:' + k, sites()[k][1], 'ArrowRight')).join('') + (s.attach ? a('pick', nodes[attached]?.name || t('Attach file…', 'Přiložit soubor…'), 'FolderOpen') : '') + '</div>';
        if (!s.gate) html += '<form class="checkProof"><label>' + s.question + '<input required autocomplete="off" maxlength="40"></label>' + a('verify', t('Check', 'Ověřit'), 'Check') + '</form>';
        html += '<output role="status"></output>' + a('hint', t('Hint', 'Nápověda'), 'CircleHelp') + (hint ? '<p>' + s.hint + '</p>' : '') + '</div>';
      }
      html += '</article></div>';
    }
    if (id === 'wallet') {
      html += '<article class="balance"><h2>' + t('Available funds', 'Disponibilní zůstatek') + ' &nbsp; $' + c.money + '.00</h2>' + a('site:shop', 'Rewind', 'ShoppingCart') + a('site:beacon', 'Beacon', 'ShoppingCart') + c.orders.map(k => '<div class="order"><span>' + products()[k].name + '</span> $' + products()[k].price + a('refund:' + k, t('Return', 'Vrátit'), 'Undo2', k === 'box' && (c.step > 5 || c.step === 5 && c.due)) + '</div>').join('') + '</article>';
    }
    b.innerHTML = html + foot;
    const wait = $('[data-wait]', b);
    if (wait) wait.textContent = t('Waiting for a reply…', 'Čeká se na odpověď…');
  }
  b.onsubmit = e => {
    e.preventDefault();
    if (!e.target.matches('.checkProof')) return;
    const s = currentScene(),
      c = story();
    if (c.due || !s.name || s.gate || !c.read.includes(c.step)) return;
    const v = fold($('input', e.target).value).replace(/[^a-z0-9]/g, '');
    let error = '';
    const missing = sourcesForStep().find(k => !pinned(k));
    if (missing) error = t('Pin the source in Internet Explorer: ', 'Připni v Internet Exploreru zdroj: ') + sites()[missing][1];else if (s.requires && !owns(s.requires)) error = t('Check the lot number and buy the matching box first.', 'Zkontroluj číslo a kup odpovídající krabici.');else if (s.attach && attached !== 'ev-Packet-C.txt') error = t('Check the count and privacy of the attached copy.', 'Zkontroluj počet a soukromí přiložené kopie.');else if (v !== s.solution) error = t('That doesn’t match. ', 'Údaj nesedí. ') + s.question;
    if (error) {
      $('output', b).textContent = error;
      return;
    }
    hint = false;
    moveOn();
  };
  b.onclick = e => {
    const button = e.target.closest('[data-act]');
    if (!button) return;
    const [act, arg] = button.dataset.act.split(':'),
      c = story(),
      s = currentScene();
    if (casePrograms.includes(act)) return caseApp(act);
    if (act === 'goal') return followGoal();
    if (act === 'letter') return caseApp('mail', +arg);
    if (act === 'file') return viewEvidence(arg);
    if (act === 'site') return visit(arg);
    if (act === 'restart') return restartCase();
    if (act === 'refund') return trade(arg, true);
    if (act === 'pick') return filePicker({
      kind: 'text',
      start: 'downloads'
    }, n => {
      attached = n.id;
      render();
    });
    if (act === 'hint') {
      hint = !hint;
      const v = $('.checkProof input', b)?.value;
      render();
      if (v) $('.checkProof input', b).value = v;
      return;
    }
    if (['ends', 'log', 'files'].includes(act)) tab = act;else if (act === 'in') {
      choose(c.step);
    } else if (act === 'sent') {
      folder = 'sent';
      chosen = c.sent.length - 1;
    } else if (act === 'read') {
      if (folder === 'sent') chosen = +arg;else choose(+arg);
    } else if (act === 'reply' && !c.due && !c.closed) {
      c.draft = {
        key: arg,
        step: c.step,
        count: 0
      };
      folder = 'write';
      commit(false);
    } else if (act === 'write') folder = 'write';else if (act === 'discard') {
      c.draft = null;
      commit(false);
      choose(c.step);
    } else if (act === 'send' && c.draft && c.draft.count >= 24) {
      const {
        step,
        key
      } = c.draft;
      folder = 'sent';
      chosen = c.sent.length;
      moveOn({
        sent: [...c.sent, {
          step,
          key
        }],
        decisions: s.final ? c.decisions : [...c.decisions, key]
      }, 'Mail Sent');
      return;
    } else return;
    render();
  };
  w.openLatest = show;
  w.storyRefresh = () => {
    if (id === 'radio' && nodes['ev-' + currentScene().name] && currentScene().name !== file && story().read.includes(story().step)) file = currentScene().name;
    hint = false;
    render();
  };
  show(requested);
}
function viewEvidence(name) {
  caseApp('radio', name);
}
function outcome(i) {
  const c = story(),
    s = script()[i],
    reply = c.sent.find(k => k.step === i);
  return reply ? s.choices?.find(o => o.key === reply.key)?.label || tr('Statement sent', 'Výpověď odeslána') : i < c.step || c.due ? tr('Verified: ', 'Ověřeno: ') + s.solution.toUpperCase() : s.goal;
}
function letter(i, key) {
  const c = story(),
    s = script()[i],
    o = s.choices?.find(x => x.key === key),
    t = tr;
  const history = c.sent.filter(x => x.step < i).map(x => {
    const q = script()[x.step].choices.find(opt => opt.key === x.key);
    return q.text;
  });
  const has = k => c.decisions.includes(k);
  const context = {
    4: has('block') ? t('Those families on your footage trusted me. Blur every face.', 'Ty rodiny na záběrech mi věřily. Rozmaž každý obličej.') : t('Keep Mara away from the windows in your office.', 'Nenechávej Maru stát u oken v redakci.'),
    8: has('print') ? t('Mum, you’ll see my name in the paper. I asked Eli to do that.', 'Mami, v novinách uvidíš moje jméno. Požádal jsem o to Eliho.') : t('The papers won’t say anything tonight. Don’t mistake silence for safety.', 'V novinách dnes nic nebude. To ticho neznamená bezpečí.'),
    11: has('boy') ? t('Mara no longer has a key. Please don’t send her back there.', 'Mara už nemá klíč. Neposílej ji tam prosím zpátky.') : t('I chose my sister before your story. I owe June an explanation.', 'Vybral jsem si sestru. Dlužím June vysvětlení.'),
    14: has('admit') ? t('My confession is already with the inquiry. They’ll be looking for me, not you.', 'Komise má moje přiznání. Budou hledat mě, ne tebe.') : t('I asked for a night to run. I won’t get another.', 'Chtěl jsem jednu noc na útěk. Další už nedostanu.')
  }[i];
  const body = s.final ? t('Mara, here is exactly what I sent tonight.', 'Maro, posílám ti přesně to, co jsem dnes v noci napsal.') + '\n\n' + history.join('\n\n') + '\n\n' + t('I used to think a clean name made a clean start. I was wrong.', 'Myslel jsem, že s čistým jménem se dá začít znovu. Mýlil jsem se.') : (context ? context + '\n\n' : '') + o.text;
  return {
    from: accountName,
    to: o?.to || s.from,
    subject: 'Re: ' + s.subject,
    body: body + '\n\nDaniel',
    time: s.time
  };
}
function composer(draft) {
  const t = tr;
  return '<section class="writer" tabindex="0"><div class="actions">' + action('send', t('Send', 'Odeslat'), 'Send', draft.count < 24) + action('discard', t('Discard draft', 'Zahodit koncept'), 'Trash2') + '</div>' + [t('From', 'Od'), t('To', 'Komu'), t('Subject', 'Předmět')].map(l => '<div class="field">' + l + ':<span></span></div>').join('') + '<p></p><button class="typeKey" data-act="type">' + glyph('Keyboard') + '<span></span></button></section>';
}
function bindWriter(w, b) {
  const draft = story().draft,
    msg = letter(draft.step, draft.key),
    area = $('.writer', b),
    fields = $$('.field span,.writer p', b),
    body = $('p', area);
  function draw() {
    [msg.from, msg.to, msg.subject, msg.body].forEach((text, i) => {
      const n = Math.max(0, Math.min(1, (draft.count - [0, 3, 6, 10][i]) / [3, 3, 4, 14][i]));
      fields[i].textContent = text.slice(0, Math.ceil(n * text.length));
    });
    body.scrollTop = body.scrollHeight;
    $('.typeKey span', b).textContent = tr('Type a reply', 'Napsat odpověď') + '  ' + draft.count + ' / 24';
    $('[data-act=send]', area).disabled = draft.count < 24;
    $('.typeKey', area).hidden = draft.count >= 24;
  }
  function type() {
    if (draft.count < 24) {
      draft.count++;
      commit(false);
      draw();
    }
  }
  $('.typeKey', area).onclick = type;
  area.onkeydown = e => {
    if (w !== active || e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.key.length !== 1) return;
    e.preventDefault();
    type();
  };
  draw();
  if (active === w) area.focus({
    preventScroll: true
  });
}
function verdict() {
  const d = story().decisions,
    has = k => d.includes(k);
  const witness = Number(has('block')) + Number(has('boy')) + Number(has('noah'));
  if (has('admit') && witness >= 2) return 'hearing';
  if (has('print') && has('records')) return 'paper';
  if (has('run') && witness >= 2) return 'flight';
  if (has('mara') && has('sister')) return 'home';
  return 'inherit';
}
function endings() {
  const t = tr;
  return {
    hearing: [t('Thirty-nine people stand up', 'Třicet devět lidí vstává'), t('When the judge asks for a witness, the whole gallery stands. The auction is void. You serve eighteen months for forging the first deed. On the day you get out, thirty-nine keys hang on your gate. Not one opens your door.', 'Když soudce požádá o svědka, vstane celá galerie. Dražba neplatí. Za padělání první listiny si odsedíš osmnáct měsíců. V den propuštění visí na tvé bráně třicet devět klíčů. Ani jeden neotevře tvoje dveře.')],
    paper: [t('The extra edition', 'Zvláštní vydání'), t('Eli prints the duplicate records before the court can seal them. Every branch of Meridian closes by noon. Noah is charged under your name. For the next six years you visit him every Sunday. He never comes to the glass.', 'Eli otiskne kopie dřív, než je soud zapečetí. Do poledne zavřou všechny pobočky Meridianu. Noaha obviní pod tvým jménem. Šest let za ním chodíš každou neděli. Ani jednou nepřijde ke sklu.')],
    flight: [t('No forwarding address', 'Bez zpáteční adresy'), t('The families cross the county line before sunrise. Nobody testifies. Meridian wins the empty flats. Every winter a postcard arrives with another front door on it. On the thirty-ninth card someone finally writes: Come home.', 'Rodiny překročí hranice okresu před svítáním. Nikdo nevypoví. Meridian získá prázdné byty. Každou zimu ti přijde pohled s jinými dveřmi. Na třicátý devátý někdo konečně připíše: Vrať se.')],
    home: [t('One light on Glass Street', 'Jediné světlo v Glass Street'), t('The court grants one exemption. Mara gets her flat back. Every other door is bricked up. At dinner she sets a plate for June, then asks how much you were paid for the others.', 'Soud udělí jedinou výjimku. Mara dostane svůj byt zpátky. Všechny ostatní dveře zazdí. Při večeři prostře pro June a zeptá se, kolik ti zaplatili za ty ostatní.')],
    inherit: [t('A family business', 'Rodinný podnik'), t('The judge rejects the appeal. A clerk returns D19. On the reverse is a succession clause. At 05:30 Paul retires and you become the legal owner of Meridian. Your first invoice is for the coat.', 'Soud zamítne odvolání. Úředník ti vrátí D19. Na rubu je doložka o nástupnictví. V 05:30 Paul odchází do důchodu a ty se stáváš majitelem Meridianu. První faktura je za kabát.')],
    windows: [t('Good ending: Task failed successfully', 'Dobrý konec: Úkol úspěšně selhal'), t('The auction needs Windows. Windows needs System32. You have prevented all further illegal activity on this computer. Please collect your medal at the help desk.', 'Dražba potřebuje Windows. Windows potřebují System32. Zabránil jsi veškeré další nelegální činnosti na tomto počítači. Medaili si vyzvedni u technické podpory.')]
  };
}
function endingList() {
  return '<ol class="endingList">' + Object.entries(endings()).map(([k, [title]]) => '<li>' + (state.endings.includes(k) ? title : '???') + '</li>').join('') + '</ol>';
}
function finishCase(id) {
  if (story().ending) return;
  if (!state.endings.includes(id)) state.endings.push(id);
  if (storySave({
    ending: id
  })) endingScreen();
}
function endingScreen() {
  hide();
  $('#mailAlert')?.remove();
  const c = story(),
    id = c.ending,
    [title, body] = endings()[id],
    joke = id === 'windows',
    end = document.createElement('dialog');
  end.className = 'finale ' + id;
  end.innerHTML = '<article><div class="edition">' + (joke ? 'Windows Boot Manager' : 'The Ledger') + '</div><small>' + (joke ? '0xc000000f   /   System32' : tr('THURSDAY, NOVEMBER 18, 2010   •   MORNING EDITION', 'ČTVRTEK 18. LISTOPADU 2010   •   RANNÍ VYDÁNÍ')) + '</small><h1>' + title + '</h1>' + (joke ? '' : '<img src="union-city.jpg" alt="Port Union">') + '<p>' + body + '</p>' + (!joke ? '<details><summary>' + tr('Your decisions', 'Tvoje rozhodnutí') + '</summary>' + c.sent.slice(0, -1).map(k => '<div>' + script()[k.step].time + ' &nbsp; ' + outcome(k.step) + '</div>').join('') + '</details>' : '') + '</article><footer>' + action('resume', joke ? tr('Repair Windows', 'Opravit Windows') : tr('Return to desktop', 'Zpět na plochu'), 'Undo2') + action('reset', tr('New story', 'Nový příběh'), 'RotateCcw') + '</footer>';
  document.body.append(end);
  end.showModal();
  sound(joke ? 'Error' : 'Notify');
  end.oncancel = e => e.preventDefault();
  end.onclick = e => {
    const act = e.target.closest('button')?.dataset.act;
    if (!act) return;
    end.close();
    end.remove();
    if (act === 'reset') resetCase();else storySave({
      ending: null
    });
  };
}
function restartCase() {
  ask(tr('Restart story', 'Začít znovu'), tr('Reset messages, purchases and evidence? Your files, posts and endings are kept.', 'Obnovit poštu, nákupy a důkazy? Soubory, příspěvky a konce zůstanou.'), resetCase);
}
function resetCase() {
  const {
    posts,
    following,
    comments,
    likes
  } = story();
  state.story = {
    ...newCase(),
    posts,
    following,
    comments,
    likes,
    started: true
  };
  for (const w of [...windowsList]) if (casePrograms.includes(w.app) || w.app === 'browser') w.destroy();
  for (const n of Object.values(nodes)) if (n.evidence && n.fixed) delete nodes[n.id];
  if (commit()) {
    caseApp('mail');
    tick();
  }
}
