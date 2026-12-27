const assetRoot = 'windows-ui-assets-main/';
const $ = (s, base = document) => base.querySelector(s);
const $$ = (s, base = document) => [...base.querySelectorAll(s)];
const esc = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const media = path => assetRoot + path;
const glyph = (name, size = 16) => '<svg aria-hidden="true" class="glyph" width="' + size + '" height="' + size + '"><use href="#' + name + '"/></svg>';
const tool = (name, label, attr = '') => '<button title="' + esc(label) + '" aria-label="' + esc(label) + '" ' + attr + '>' + glyph(name) + '</button>';
const gradient = (id, a, b) => '<linearGradient id="' + id + '" x2="0" y2="1"><stop stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
const art = {
  mail:'<rect x="3" y="11" width="58" height="44" rx="4" fill="url(#paper)" stroke="#275383" stroke-width="2"/><path d="M4 52L32 26L60 52" fill="#daecfa" stroke="#577495"/><path d="M4 13L32 38L60 13Z" fill="white" stroke="#5d8db8" stroke-width="2"/><circle cx="50" cy="47" r="12" fill="url(#orange)" stroke="white" stroke-width="2"/><path d="M50 39V50M50 52V55" stroke="white" stroke-width="4"/>',
  radio:'<path d="M9 22L52 3" stroke="#444b5b" stroke-width="3"/><rect x="2" y="16" width="60" height="41" rx="5" fill="url(#metal)" stroke="#233b55" stroke-width="2"/><circle cx="21" cy="37" r="15" fill="#263445" stroke="white"/><circle cx="21" cy="37" r="10" fill="url(#metal)"/><circle cx="21" cy="37" r="5" fill="#1b3048"/><path fill="#18364a" d="M39 23H58V35H39Z"/><path stroke="#80ffe7" stroke-width="2" d="M42 29H55M49 25V33"/><circle cx="49" cy="45" r="7" fill="url(#metal)" stroke="#2a3d4d"/>',
  casebook:'<path d="M6 12L47 3L58 51L17 61Z" fill="url(#folderGold)" stroke="#774713"/><path d="M12 15L45 8L54 48L21 54Z" fill="white"/><path stroke="#718294" stroke-width="2" d="M19 23L41 18M20 29L42 24M21 35L43 30"/><path stroke="#182535" stroke-width="7" d="M43 42L59 59"/><circle cx="36" cy="34" r="14" fill="#a2e7ff90" stroke="#314253" stroke-width="4"/><path d="M27 34Q28 25 36 25" stroke="white" stroke-width="3" fill="none"/>',
  wallet:'<path d="M4 23L47 4L53 25Z" fill="url(#green)" stroke="#225323"/><rect x="3" y="18" width="58" height="38" rx="6" fill="url(#orange)" stroke="#772e12" stroke-width="2"/><rect x="5" y="23" width="53" height="30" rx="4" fill="#8a4624" stroke="#ffcd84" stroke-dasharray="3 2"/><rect x="36" y="30" width="26" height="15" rx="5" fill="url(#folderGold)" stroke="#6d3611"/><circle cx="44" cy="37" r="4" fill="#603b23"/>',
  flag: '<g transform="translate(7.5 4) skewX(-12)"><path fill="url(#red)" d="M6 5Q17 0 29 5V26Q17 21 6 26Z"/><path fill="url(#green)" d="M32 6Q43 11 55 6V27Q43 32 32 27Z"/><path fill="url(#blue)" d="M6 29Q17 24 29 29V50Q17 45 6 50Z"/><path fill="url(#yellow)" d="M32 30Q43 35 55 30V51Q43 56 32 51Z"/></g>',
  browser: '<g transform="rotate(-39 32 32)" stroke="#ecae0a" stroke-width="4" fill="none"><ellipse cx="32" cy="32" rx="36" ry="14"/></g><path fill="url(#ocean)" stroke="#1577ae" d="M61 36H22C22 50 40 54 45 41H60C53 69 8 67 7 35C5 0 50 -6 59 23Q61 28 61 36M22 26H45C44 12 25 12 22 26Z" fill-rule="evenodd"/><path d="M6 55C-4 46 35 3 56 7Q63 8 59 19Q62 7 52 11C31 18 5 48 9 53Q12 57 30 51Q12 61 6 55" fill="url(#yellow)" stroke="#dea124"/>',
  explorer: '<path d="M3 9H25L31 15H60V53L3 57Z" fill="url(#folderGold)" stroke="#af6a0d"/><path fill="#fffde4" stroke="#c2ad63" d="M6 16L56 11V49H6Z"/><path fill="url(#folderGold)" stroke="#d2a23b" d="M2 22L62 18L58 54L5 58Z"/><path fill="#fff8bf" d="M3 23L61 19V22L4 27Z"/><path fill="#284354" d="M13 42L50 40V56L13 58Z"/><path fill="url(#blue)" d="M16 45L47 43V53L16 55Z"/><path fill="white" d="M19 47H27V53H19ZM36 46H44V52H36Z"/>',
  player: '<rect x="3" y="6" width="57" height="52" rx="7" fill="url(#ocean)" stroke="#184788" stroke-width="2"/><path fill="#fff" opacity=".4" d="M6 10H57V25L6 39Z"/><circle cx="32" cy="33" r="21" fill="url(#orange)" stroke="#fef6da" stroke-width="3"/><path fill="white" stroke="#aa5610" d="M25 20V46L46 33Z"/>',
  pad: '<g transform="rotate(12 32 32)"><path fill="#24719b" stroke="#1e4561" d="M10 6H56V58H6Z"/><path fill="url(#paper)" stroke="#377ba0" d="M9 8H54Q55 37 49 55H4Q11 36 9 8Z"/>' + Array.from({
    length: 8
  }, (_, i) => '<path d="M13 ' + (16 + 5 * i) + 'h34" stroke="#6aa1bb"/>').join('') + '<path stroke="#ec8181" d="M18 10L14 53"/>' + Array.from({
    length: 9
  }, (_, i) => '<rect x="' + (12 + i * 4.5) + '" y="4" width="2.2" height="8" rx="1" fill="white" stroke="#314450"/>').join('') + '</g>',
  paint: '<path d="M9 52C-5 38 9 13 31 12C58 10 66 36 55 46C48 53 40 45 35 49C28 53 31 60 22 59Q14 59 9 52" fill="url(#ivory)" stroke="#926d45"/><ellipse cx="43" cy="37" rx="6" ry="4" fill="#805835"/>' + ['#0976de', '#4cad28', '#ffc20d', '#df3024', '#833da9'].map((c, i) => '<circle cx="' + [15, 14, 22, 33, 45][i] + '" cy="' + [45, 33, 24, 20, 23][i] + '" r="5" fill="' + c + '" stroke="#fff5" stroke-width="2"/>').join('') + '<path d="M60 2Q64 6 35 36L31 32Q52 4 60 2" fill="url(#orange)" stroke="#733315"/><path d="M35 27L40 32L32 42L26 36Z" fill="url(#metal)" stroke="#667681"/><path d="M32 40Q31 50 17 49Q23 47 24 39Q28 34 32 40" fill="#294259"/>',
  calc: '<rect x="9" y="2" width="46" height="60" rx="6" stroke="#34445a" fill="url(#metal)"/><path fill="#d6f4e4" stroke="#34445a" d="M14 8H50V22H14Z"/>' + Array.from({
    length: 16
  }, (_, i) => '<rect x="' + (14 + i % 4 * 9.5) + '" y="' + (27 + (i >> 2) * 8) + '" width="8" height="6" rx="1" fill="' + (i % 4 === 3 ? '#f68737' : '#fcfeff') + '" stroke="#345"/>').join(''),
  cmd: '<rect x="2" y="8" width="60" height="48" rx="3" fill="url(#metal)"/><path fill="#171717" d="M5 15H59V53H5Z"/><path stroke="white" fill="none" stroke-width="3" d="M10 23L17 29L10 35M21 35H32"/>',
  sticky: '<path fill="url(#postit)" stroke="#c8ae41" d="M6 5H57V45L45 58H6Z"/><path fill="#ddbc3a" d="M57 45H45V58"/>'
};
$('#symbols').innerHTML = '<defs>' + symbols + gradient('red', '#ffb234', '#ee2602') + gradient('blue', '#65dcff', '#0866cf') + gradient('green', '#d0fb38', '#50b405') + gradient('yellow', '#fff584', '#ffb300') + gradient('orange', '#ffcc4a', '#e24800') + gradient('folderGold', '#ffef9e', '#eda71f') + gradient('metal', '#ebf9ff', '#526275') + gradient('ivory', '#fffbec', '#d0a270') + gradient('ocean', '#75e3ff', '#0064c9') + gradient('paper', '#96d9fa', '#fff') + gradient('postit', '#ffffc2', '#ffdc47') + Object.entries(art).map(([id, svg]) => '<symbol id="art-' + id + '" viewBox="0 0 64 64">' + svg + '</symbol>').join('') + '</defs>';
const icons = {
  pc: 109,
  network: 25,
  user: 123,
  bin: 55,
  full: 54,
  dir: 3,
  docs: 112,
  pics: 113,
  music: 108,
  settings: 27,
  text: 102,
  drive: 32,
  image: 113,
  audio: 108,
  games: 'shell:221',
  run: 'shell:25',
  info: 'shell:22'
};
function icon(key, size = 32) {
  const attr = 'class="icon" width="' + size + '" height="' + size + '"';
  if (Object.hasOwn(art, key)) return '<svg ' + attr + ' aria-hidden="true"><use href="#art-' + key + '"/></svg>';
  const id = String(icons[key] || 3),
    [dll, num] = id.startsWith('shell:') ? ['shell32', id.slice(6)] : ['imageres', id];
  return '<img draggable="false" alt="" ' + attr + ' src="' + media('Icons/Windows 7/ico/' + dll + '.dll/ICON' + num + '_1.ico') + '">';
}
