'use strict';

function products() {
  const t = tr;
  return {
    blank: {
      store: 'shop',
      name: 'B-14',
      price: 18,
      ico: 'Archive',
      desc: t('Returned • roster cancelled', 'Vráceno • směna zrušena')
    },
    box: {
      store: 'shop',
      name: 'B-41',
      price: 24,
      ico: 'Archive',
      desc: t('Dry Dock • night records', 'Suchý dok • noční záznamy')
    },
    hall: {
      store: 'shop',
      name: 'B-44',
      price: 15,
      ico: 'Archive',
      desc: t('Dry Dock • time sheets', 'Suchý dok • výkazy')
    },
    ticket: {
      store: 'beacon',
      name: t('Shift guide', 'Příručka směny'),
      price: 9,
      ico: 'BookOpen',
      desc: t('Notes from the driver of the night bus', 'Poznámky řidiče nočního autobusu')
    },
    notes: {
      store: 'beacon',
      name: t('Court bulletin', 'Soudní věstník'),
      price: 12,
      ico: 'Newspaper',
      desc: t('Last month’s court rulings', 'Rozsudky z minulého měsíce')
    }
  };
}
const owns = k => story().orders.includes(k);
function trade(k, refund = false) {
  const c = story(),
    p = products()[k];
  if (!p || owns(k) !== refund || refund && k === 'box' && (c.step > 5 || c.step === 5 && c.due)) return;
  if (!refund && p.price > c.money) return notify(tr('Not enough funds. Return an item in Wallet.', 'Nedostatek peněz. Vrať položku v Peněžence.'));
  if (storySave({
    orders: refund ? c.orders.filter(i => i !== k) : c.orders.concat(k),
    money: c.money + (refund ? 1 : -1) * p.price
  })) sound('Ding');
}
function sites() {
  const t = tr;
  const all = {
    home: ['port.home', 'Port Union', t('Local search', 'Místní hledání'), 'House'],
    news: ['ledger.press', 'The Ledger', t('Glass Street cleared after power cut', 'Po výpadku proudu vyklidili Glass Street'), 'Newspaper', 'news paper zpravy sklo eviction outage lights electricity noviny proud'],
    blackout: ['ledger.press/archive', 'The Ledger | 1999', t('The last shift at Dry Dock', 'Poslední směna v Suchém doku'), 'Newspaper', 'archive anniversary Paul Mercer drowning archiv vyroci'],
    gi: ['gingergram.social', 'Gingergram', t('Photos of Port Union', 'Fotky Port Union'), 'Camera', 'social instagram gi photo feed fotky síť'],
    mara: ['gingergram.social/mara.last', '@mara.last', t('Mara Mercer • Glass Street', 'Mara Mercer • Glass Street'), 'Camera', 'gingergram last sister fotka sestra'],
    shop: ['rewind.store', 'Rewind', t('Lost property auction', 'Dražba ztrát a nálezů'), 'ShoppingCart', 'box employee b41 b-41 bell shop buy krabice nákup obchod'],
    beacon: ['beacon.store', 'Beacon', t('Secondhand books', 'Antikvariát'), 'BookOpen', 'store shop guide obchod knihy'],
    transit: ['union.rail', 'Union Rail', t('Train and bus departures', 'Odjezdy vlaků a autobusů'), 'Tickets', 'tram train east dry dock bus timetable vlak nádraží jízdní řád spoje'],
    library: ['port.library', t('Public Library', 'Městská knihovna'), t('Reading room and local events', 'Čítárna a místní akce'), 'BookOpen', 'library books reading events knihovna knihy čtení akce'],
    harbor: ['port.harbor', t('Harbor Office', 'Přístavní správa'), t('Weather, tide and ferry notices', 'Počasí, příliv a oznámení trajektů'), 'MapPin', 'harbor weather ferry tide fog přístav počasí trajekt příliv mlha'],
    notices: ['port.union/notices', t('Community Board', 'Městská nástěnka'), t('Local notices and exchanges', 'Místní oznámení a výměna'), 'Clipboard', 'community notices events market lost found inzerce nálezy akce'],
    night: ['platform.zero', 'Platform Zero', '', 'LockKeyhole']
  };
  if (!desktopSiteMode) return all;
  return Object.fromEntries(['home', 'transit', 'library', 'harbor', 'notices'].map(id => [id, all[id]]));
}
function distance(a, b) {
  let row = Array.from({
    length: b.length + 1
  }, (_, i) => i);
  for (const ch of a) {
    const next = [row[0] + 1];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + Number(ch !== b[j - 1]));
    row = next;
  }
  return row.at(-1);
}
function searchSites(query) {
  const terms = fold(query).slice(0, 100).split(/[^a-z0-9]+/).filter(Boolean).slice(0, 8);
  return Object.entries(sites()).filter(([id]) => !['night', 'home'].includes(id)).map(([id, [url, title, desc,, tags]]) => {
    const words = fold([title, url, desc, tags].join(' ')).split(/[^a-z0-9]+/).filter(Boolean);
    const score = terms.reduce((sum, t) => sum + Math.max(...words.map(word => word === t ? 1 : word.startsWith(t) ? .9 : 1 - distance(word, t) / Math.max(word.length, t.length))), 0);
    return {
      id,
      score: score + (fold(title).includes(fold(query)) ? 1 : 0)
    };
  }).sort((a, b) => b.score - a.score).slice(0, 5);
}
const companyCatalog = {
  games: [
    {id:'catnip-spain',name:"Let's grow catnip: Spain",kind:'Cat simulation · Co-op',description:'Start with an empty wallet in a lively Spanish town. Grow, harvest and sell catnip, earn the trust of the locals, and play alone or with friends.',image:'media/lets-grow-catnip-spain.png',itch:'https://palmovka-productions.itch.io/lets-grow-catnip-spain',keywords:'cat catnip Spain co-op farming grow simulator kočka šanta farma'},
    {id:'catnip',name:'Just regular cat activities.',kind:'Cat simulation · Demo',description:'Grow catnip, fill orders for neighborhood cats, and reinvest your earnings in better equipment. Try to make your first sale in speedrun mode.',image:'media/catnip.jpg',itch:'https://palmovka-productions.itch.io/lets-grow-catnip',keywords:'cat catnip demo speedrun farming kočka šanta'},
    {id:'lost',name:'Lost.',kind:'Atmospheric exploration',description:'A German soldier returns to his hometown after World War I. Explore the quiet streets, piece together memories, and capture the city in photo mode.',image:'media/lost.jpg',itch:'https://palmovka-productions.itch.io/lost',keywords:'war soldier city exploration photo mode lost'},
    {id:'sobs',name:'smoking on balcon simulator',kind:'Lo-fi simulation · PSX',description:'A first-person balcony sim with PSX-style visuals, a shop full of upgrades, and a leaderboard.',image:'media/balcony.jpg',itch:'https://palmovka-productions.itch.io/sobs',keywords:'balcony smoking psx simulator shop leaderboard'},
    {id:'botanicula',name:'Botanicula',kind:'Story-driven adventure',description:'A short 3D adventure about strange plants. A collaboration with Lowkey Maty featured in several game jams.',image:'media/botanicula.jpg',itch:'https://lwkmaty.itch.io/botaniculus',keywords:'plants adventure 3d game jam botanicula'},
    {id:'feed',name:'FEED YOUR FROG',kind:'Horror adventure',description:'Look after your pet frog in a mountain home. It grows and changes a little each day, until the routine takes an unexpected turn.',image:'media/feed-your-frog.jpg',itch:'https://palmovka-productions.itch.io/feed-your-frog',keywords:'frog horror pet grow žába horor'},
    {id:'lahuda',name:'Lahuda Tower',kind:'Roblox game',description:'A Roblox tower experience by Palmovka Productions.',image:'media/roblox-lahuda-tower.webp',itch:'https://www.roblox.com/games/105578762514252/Lahuda-Tower',keywords:'roblox tower lahuda'},
    {id:'raven-rock',name:'Voices To Vanish: Raven Rock Lookout',kind:'Roblox game',description:'A Roblox experience set at Raven Rock Lookout.',image:'media/roblox-raven-rock.webp',itch:'https://www.roblox.com/games/15633726386/Voices-To-Vanish-Raven-Rock-Lookout',keywords:'roblox voices vanish raven rock lookout'}
  ],
  assets: [
    {id:'frog-model',name:'Frog',kind:'Rigged character · FBX',description:'An untextured, rigged frog character. Rotate and zoom the model here.',model:'frog',itch:'https://palmovka-productions.itch.io/frog',keywords:'frog žába rigged character fbx model 3d'},
    {id:'cat-model',name:'Cute fat cat model',kind:'Rigged · Textured',description:'A stylized cat built and rigged in Blender, with hand-made textures for posing and animation.',model:'cute-fat-cat',itch:'https://palmovka-productions.itch.io/cute-fat-cat-model',keywords:'cat cute fat cat model kočka blender rigged textured 3d'},
    {id:'twingo',name:'Twingo-inspired car',kind:'Blender · FBX · Unity',description:'A low-poly car inspired by the Renault Twingo. It includes an interior, an FBX export, the Blender source, and a Unity package.',model:'twingo',itch:'https://lwkmaty.itch.io/twingoinspiredcar',keywords:'car twingo renault auto fbx unity blender 3d'},
    {id:'shotgun',name:'Shotgun Model',kind:'Stylized prop · Blender',description:'A stylized Blender prop for game environments, animation, and renders.',model:'shotgun',itch:'https://palmovka-productions.itch.io/shotgun-model',keywords:'shotgun gun weapon prop blender 3d model'}
  ]
};
function companySearch(query) {
  const terms = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  if (!terms.length) return [];
  const items = [...companyCatalog.games.map(item=>({...item,section:'games'})), ...companyCatalog.assets.map(item=>({...item,section:'assets'}))];
  const scored = items.map(item => {
    const haystack = fold([item.name,item.kind,item.description,item.keywords].join(' '));
    const words = haystack.split(/[^a-z0-9]+/).filter(Boolean);
    const score = terms.reduce((total,term) => total + (haystack.includes(term) ? 1 : Math.max(0,...words.map(word=>1-distance(term,word)/Math.max(term.length,word.length)))),0);
    return {...item,score};
  }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
  const best = scored[0]?.score || 0;
  return scored.filter(item=>item.score>=Math.max(.45,best*.55)).slice(0,8);
}
function companyBrowser(initial = 'home') {
  const w = frame('browser','Internet Explorer',930,650), body = w.body;
  body.innerHTML = '<form class="address">' + tool('ArrowLeft',tr('Back','Zpět'),'type="button"') + tool('ArrowRight',tr('Forward','Vpřed'),'type="button"') + icon('browser',20) + '<input type="text" aria-label="Address" autocomplete="off" maxlength="150"><button class="winui-button">Go</button>' + tool('RotateCw',tr('Refresh','Obnovit'),'type="button"') + tool('House',tr('Home','Domů'),'type="button"') + '</form><div class="site"></div>';
  const buttons=$$('.address button',body);
  const address=$('.address input',body), site=$('.site',body), back=buttons[0], forward=buttons[1], refresh=buttons[3], home=buttons[4];
  let history=[{id:'home',query:''}], cursor=0, modelTimers=new Set();
  const base='palmovkaproductionswebiste-main/';
  const trCompany=(en,cs)=>tr(en,cs);
  function label(id){if(id.startsWith('item:'))return [...companyCatalog.games,...companyCatalog.assets].find(x=>x.id===id.slice(5))?.name||trCompany('Project','Projekt');return ({home:trCompany('Home','Úvod'),games:trCompany('Games','Hry'),assets:trCompany('3D models','3D modely'),studio:trCompany('Studio','Studio'),search:trCompany('Search results','Výsledky hledání')})[id]||trCompany('Project','Projekt')}
  function nav(id,query='',push=true){
    if(push){history=history.slice(0,cursor+1);history.push({id,query});cursor=history.length-1;}
    render(id,query);
  }
  function imageFor(item){return base+item.image}
  function card(item){const visual=item.model?'<canvas class="palmThumb" width="190" height="135" data-model="'+item.model+'" aria-label="'+esc(item.name)+' 3D preview"></canvas>':'<img src="'+imageFor(item)+'" alt="">';return '<article class="palmCard">'+visual+'<div><small>'+esc(item.kind)+'</small><h2>'+esc(item.name)+'</h2><p>'+esc(item.description)+'</p><button class="winui-button" data-item="'+esc(item.id)+'">'+trCompany('Details','Detail')+'</button> <a target="_blank" rel="noreferrer" href="'+esc(item.itch)+'">'+(item.itch.includes('itch.io')?trCompany('Open on itch.io','Otevřít na itch.io'):trCompany('Open on Roblox','Otevřít na Robloxu'))+'</a></div></article>'}
  function render(page='home',query=''){
    for(const timer of modelTimers)clearInterval(timer);modelTimers.clear();
    address.value=page==='search'?query:'palmovka.local/'+page;
    w.rename(label(page)+' - Internet Explorer');
    const navBar='<header class="palmMast"><img src="'+base+'media/palmovka-logo.webp" alt=""><b>Palmovka Productions</b><nav><button data-page="home">'+trCompany('Home','Úvod')+'</button><button data-page="games">'+trCompany('Games','Hry')+'</button><button data-page="assets">'+trCompany('3D models','3D modely')+'</button><button data-page="studio">'+trCompany('Studio','Studio')+'</button></nav></header>';
    let content='';
    if(page==='home') content='<section class="palmHero"><small>'+trCompany('INDEPENDENT GAME STUDIO · PRAGUE','NEZÁVISLÉ HERNÍ STUDIO · PRAHA')+'</small><h1>Palmovka Productions</h1><p>'+trCompany('We’re Matyáš and Michael. We make games in Unity and 3D assets in Blender.','Jsme Matyáš a Michael. V Unity děláme hry a v Blenderu tvoříme 3D assety.')+'</p><form class="palmSearch"><input type="search" placeholder="'+trCompany('Search games, 3D models, projects…','Hledat hry, 3D modely, projekty…')+'" aria-label="'+trCompany('Search the studio website','Hledat na webu studia')+'"><button class="winui-button">'+trCompany('Search','Hledat')+'</button></form><div class="palmTiles"><button data-page="games"><img src="'+base+'media/lets-grow-catnip-spain.png" alt=""><b>'+trCompany('Games','Hry')+'</b><span>'+trCompany('Six Unity games','Šest her v Unity')+'</span></button><button data-page="assets"><canvas width="56" height="56" style="grid-row:span 2" data-model="cute-fat-cat" aria-hidden="true"></canvas><b>'+trCompany('3D models','3D modely')+'</b><span>'+trCompany('Four interactive models','Čtyři interaktivní modely')+'</span></button><button data-page="studio"><img src="'+base+'media/palmovka-logo.webp" alt=""><b>'+trCompany('Studio','Studio')+'</b><span>'+trCompany('Meet the team','Poznejte tým')+'</span></button></div></section>';
    else if(page==='games') content='<section class="palmPage"><h1>'+trCompany('Games','Hry')+'</h1><p>'+trCompany('Unity games, small experiments and Roblox projects from our studio.','Hry v Unity, malé experimenty a projekty na Robloxu z našeho studia.')+'</p>'+companyCatalog.games.map(card).join('')+'</section>';
    else if(page==='assets') content='<section class="palmPage"><h1>'+trCompany('3D models','3D modely')+'</h1><p>'+trCompany('Characters, vehicles and props. Drag a model to rotate it.','Postavy, vozidla a rekvizity. Tažením model otočíte.')+'</p>'+companyCatalog.assets.map(item=>'<article class="palmModel"><canvas width="288" height="288" data-model="'+item.model+'" aria-label="'+esc(item.name)+' 3D model"></canvas><div><small>'+esc(item.kind)+'</small><h2>'+esc(item.name)+'</h2><p>'+esc(item.description)+'</p><a target="_blank" rel="noreferrer" href="'+esc(item.itch)+'">'+trCompany('Open on itch.io','Otevřít na itch.io')+'</a></div></article>').join('')+'</section>';
    else if(page==='studio') content='<section class="palmPage palmStudio"><h1>'+trCompany('Our studio','O našem studiu')+'</h1><p>'+trCompany('We’re a two-person studio based in Prague. We build games in Unity across genres, from quiet exploration to horror and peculiar simulations. We make our 3D assets in Blender.','Jsme dvoučlenné nezávislé studio z Prahy. V Unity tvoříme hry různých žánrů, od tichého průzkumu po horor a neobvyklé simulace. 3D assety vytváříme v Blenderu.')+'</p><div><article><b>Matyáš</b><a target="_blank" rel="noreferrer" href="https://lwkmaty.itch.io/">Lowkey Maty</a></article><article><b>Michael</b></article></div><p><a href="mailto:info@palmovkaproductions.site">info@palmovkaproductions.site</a></p></section>';
    else if(page.startsWith('item:')) {const item=[...companyCatalog.games,...companyCatalog.assets].find(x=>x.id===page.slice(5));content=item?'<section class="palmPage palmDetail"><button class="winui-button" data-page="'+(item.model?'assets':'games')+'">'+trCompany('Back to collection','Zpět do kolekce')+'</button><h1>'+esc(item.name)+'</h1><small>'+esc(item.kind)+'</small>'+(item.model?'<canvas width="288" height="288" data-model="'+item.model+'" aria-label="'+esc(item.name)+' 3D model"></canvas>':'<img src="'+base+item.image+'" alt="'+esc(item.name)+'" style="display:block;max-width:100%;max-height:360px;margin:14px 0;object-fit:contain">')+'<p>'+esc(item.description)+'</p><a target="_blank" rel="noreferrer" href="'+esc(item.itch)+'">'+(item.itch.includes('itch.io')?trCompany('Open on itch.io','Otevřít na itch.io'):trCompany('Open on Roblox','Otevřít na Robloxu'))+'</a></section>':'<section class="palmPage"><h1>'+trCompany('Project not found','Projekt nenalezen')+'</h1></section>';}
    else {const hits=companySearch(query);content='<section class="palmPage"><h1>'+trCompany('Search results','Výsledky hledání')+'</h1><p>'+trCompany('Results for','Výsledky pro')+' “'+esc(query)+'” · '+hits.length+'</p>'+ (hits.length?hits.map(card).join(''):'<p>'+trCompany('No matching games or models were found. Try another term.','Nebyly nalezeny odpovídající hry ani modely. Zkuste jiné hledání.')+'</p>')+'</section>';}
    site.innerHTML='<style>.palmSite{min-height:100%;background:#d6d6d6;color:#111;font:13px Tahoma,Arial,sans-serif}.palmMast{display:flex;align-items:center;gap:9px;padding:8px 14px;background:linear-gradient(#fff,#e5edf5 48%,#d5dfeb 51%,#f5f8fb);border-bottom:1px solid #9baaba}.palmMast img{width:38px;height:38px}.palmMast b{font-size:16px;color:#173d69}.palmMast nav{margin-left:auto;display:flex;gap:2px}.palmMast nav button{color:#143e69;padding:6px 9px;border:1px solid transparent}.palmMast nav button:hover{border-color:#9db6cd;background:#edf6ff}.palmHero,.palmPage{margin:12px;padding:20px;background:#fff;border:1px solid #aab7c2;box-shadow:0 1px 2px #888}.palmHero{background:linear-gradient(135deg,#fff 48%,#e6f1fa);min-height:340px}.palmHero small,.palmPage small{color:#526b83}.palmHero h1{font-size:28px;color:#183f69;margin:10px 0}.palmHero>p{font-size:15px}.palmSearch{display:flex;gap:7px;margin:18px 0}.palmSearch input{width:min(460px,70%);height:30px!important}.palmTiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:22px}.palmTiles button{display:grid;grid-template-columns:56px 1fr;text-align:left;column-gap:9px;align-content:center;white-space:normal;padding:8px;background:linear-gradient(#fff,#eaf1f7);border:1px solid #b8c5d1}.palmTiles img{grid-row:span 2;width:56px;height:56px;object-fit:cover}.palmTiles b{color:#153f6b}.palmTiles span{font-size:11px;color:#444}.palmPage h1{font-size:22px;color:#193f68;margin-top:0}.palmCard,.palmModel{display:grid;grid-template-columns:190px minmax(0,1fr);gap:14px;padding:12px 0;border-top:1px solid #c6cbd0}.palmCard>img{width:190px;height:135px;object-fit:cover;border:1px solid #b6bec6;background:#eee}.palmCard h2,.palmModel h2{margin:5px 0;font-size:17px;color:#183e67}.palmCard p,.palmModel p{line-height:1.45}.palmCard a,.palmModel a,.palmStudio a{color:#0645ad}.palmModel{grid-template-columns:288px minmax(0,1fr)}.palmModel canvas{width:288px;max-width:100%;height:auto;background:#f3f3f3;border:1px solid #aeb7bf;touch-action:none;cursor:grab}.palmModel canvas:active{cursor:grabbing}.palmStudio>div{display:flex;gap:12px}.palmStudio article{display:grid;gap:7px;min-width:180px;padding:14px;background:#edf3f8;border:1px solid #bbc6d0}@media(max-width:680px){.palmMast{flex-wrap:wrap}.palmMast nav{width:100%;margin:0;overflow:auto}.palmTiles{grid-template-columns:1fr}.palmCard,.palmModel{grid-template-columns:1fr}.palmCard>img{width:100%;height:180px}.palmStudio>div{flex-direction:column}}</style><div class="palmSite">'+navBar+content+'<footer class="palmFooter">Palmovka Productions · Prague · <a target="_blank" rel="noreferrer" href="https://palmovka-productions.itch.io/">itch.io</a> · <a target="_blank" rel="noreferrer" href="https://www.instagram.com/palmovkaproductions/">Instagram</a></footer></div>';
    $$('.palmMast [data-page],.palmTiles [data-page],.palmDetail [data-page]',site).forEach(button=>button.onclick=()=>nav(button.dataset.page));
    const searchForm=$('.palmSearch',site);if(searchForm)searchForm.onsubmit=e=>{e.preventDefault();const q=$('input',searchForm).value.trim();nav('search',q)};
    $$('.palmCard [data-item]',site).forEach(button=>button.onclick=()=>nav('item:'+button.dataset.item));
    mountCompanyModels(site);
    back.disabled=cursor<=0;forward.disabled=cursor>=history.length-1;
  }
  function mountCompanyModels(root){
    for(const canvas of $$('canvas[data-model]',root)){
      const ctx=canvas.getContext('2d'), image=new Image();
      const {width,height}=canvas, size=Math.min(width,height);
      let frame=0, dragX=null;
      function draw(){
        if(!image.naturalWidth)return;
        const side=image.naturalWidth/8;
        // Transparent pixels in the new pose must replace the previous silhouette.
        ctx.clearRect(0,0,width,height);
        ctx.drawImage(image,(frame%8)*side,Math.floor(frame/8)*side,side,side,
          Math.floor((width-size)/2),Math.floor((height-size)/2),size,size);
      }
      function turn(step){frame=(frame+step+48)%48;draw()}
      image.onload=()=>{draw();canvas.dataset.ready='true'};
      image.src=base+'orbit/'+canvas.dataset.model+'/4.webp';
      if(canvas.closest('.palmTiles'))continue;
      canvas.tabIndex=0;
      canvas.style.touchAction='none';
      canvas.onpointerdown=e=>{dragX=e.clientX;canvas.setPointerCapture(e.pointerId)};
      canvas.onpointermove=e=>{
        if(dragX===null)return;
        const d=e.clientX-dragX;
        if(Math.abs(d)>5){turn(d<0?1:-1);dragX=e.clientX}
      };
      canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{dragX=null};
      canvas.onkeydown=e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();turn(e.key==='ArrowLeft'?-1:1);
        }
      };
      modelTimers.add(setInterval(()=>{if(!document.hidden&&dragX===null)turn(1)},180));
    }
  }
  buttons[0].onclick=()=>{if(cursor>0){cursor--;render(history[cursor].id,history[cursor].query)}};
  buttons[1].onclick=()=>{if(cursor<history.length-1){cursor++;render(history[cursor].id,history[cursor].query)}};
  buttons[3].onclick=()=>render(history[cursor].id,history[cursor].query);
  buttons[4].onclick=()=>nav('home');
  $('.address',body).onsubmit=e=>{e.preventDefault();const value=address.value.trim();const key=fold(value);const route=['home','games','assets','studio'].find(id=>key===id||key==='palmovka.local/'+id);if(route)nav(route);else nav('search',value)};
  site.onclick=e=>{const button=e.target.closest('[data-item]');if(button)return;};
  render(initial,'');
  w.close=(()=>{const close=w.close;return()=>{for(const timer of modelTimers)clearInterval(timer);close()}})();
  return w;
}
function jump(id, label, ico = '') {
  return '<button class="jump" data-go="' + id + '">' + (ico ? glyph(ico) : '') + esc(label) + '</button>';
}
function webHome() {
  const db = sites();
  return '<div class="port"><header><b>PORT UNION</b><span>' + storyDate().toLocaleDateString(language, {
    dateStyle: 'full'
  }) + '</span></header><div class="portalSearch"><h1>Port<span>Union</span></h1><form data-form="search"><input type="search" maxlength="100" required aria-label="' + tr('Search', 'Hledat') + '" placeholder="' + tr('Search Port Union', 'Prohledat Port Union') + '">' + tool('Search', tr('Search', 'Hledat')) + '</form></div><nav>' + ['news', 'gi', 'shop', 'beacon', 'transit', 'library', 'harbor', 'notices'].map(k => jump(k, db[k][1], db[k][3])).join('') + '</nav><div class="frontPage"><button data-go="news"><img src="union-city.jpg" alt="Port Union"><span><small>THE LEDGER &nbsp; / &nbsp; 21:35</small>' + db.news[2] + '</span></button><aside><h3>' + tr('Around town', 'Ve městě') + '</h3>' + ['blackout', 'mara', 'shop', 'library', 'harbor', 'notices'].map(id => jump(id, db[id][2], db[id][3])).join('') + '</aside></div><section class="townBrief"><h2>' + tr('Around Port Union', 'Co se děje v Port Union') + '</h2><div>' + ['harbor', 'library', 'notices'].map(k => '<article>' + glyph(db[k][3], 20) + '<div>' + jump(k, db[k][1]) + '<p>' + esc(db[k][2]) + '</p></div></article>').join('') + '</div></section></div>';
}
function ledger(id) {
  const t = tr,
    archive = id === 'blackout',
    printed = story().decisions.includes('print');
  return '<section class="ledger"><div class="edition">The Ledger</div><div class="dateline">PORT UNION &nbsp; / &nbsp; ' + (archive ? '13 NOV 1999' : '17 NOV 2010') + '<span>' + t('Independent since 1884', 'Nezávislé noviny od roku 1884') + '</span></div><nav>' + jump('news', t('City desk', 'Město')) + jump('blackout', t('Archive', 'Archiv')) + jump('transit', t('Transport', 'Doprava')) + jump('home', 'Port Union') + '</nav><div class="newsGrid"><article><small>' + (archive ? t('FROM THE ARCHIVE', 'Z ARCHIVU') : t('HOUSING', 'BYDLENÍ')) + '</small><h1>' + sites()[id][2] + '</h1><div class="byline">Eli Ward &nbsp; | &nbsp; ' + (archive ? '06:45' : '21:35') + '</div><figure><img src="' + (archive ? 'union-city.jpg' : 'union-tower.jpg') + '" alt="Port Union"><figcaption>' + (archive ? 'Dry Dock, 1999' : 'Glass Street, Port Union') + '</figcaption></figure><p>' + (archive ? t('At the end of the late shift on Friday, November 12, Paul Mercer failed to return his keys. A coat was found floating off Dry Dock. His daughter Mara, six, was the last to see him.', 'V pátek 12. listopadu po večerní směně Paul Mercer nevrátil klíče. V zátoce u Suchého doku našli plavat kabát. Jako poslední ho viděla šestiletá dcera Mara.') : t('The city disconnected power to 6 Glass Street at 21:20 on Wednesday, according to Meridian. A spokesman said the last family left in August. No compensation will be paid.', 'Město odpojilo ve středu ve 21:20 proud v Glass Street 6, uvedl Meridian. Podle mluvčího odešla poslední rodina už v srpnu. Náhrady se nebudou vyplácet.')) + '</p><p>' + (archive ? t('His widow declined a settlement. The same evening Meridian opened its first branch in the former payroll office.', 'Vdova odmítla vyrovnání. Téhož večera otevřel Meridian první pobočku v bývalé mzdové účtárně.') : t('Our photographer reports she was still inside when the locks were changed. The utility declined to release meter readings.', 'Naše fotografka tvrdí, že při výměně zámků byla ještě uvnitř. Dodavatel odmítl vydat odečty elektroměrů.')) + '</p>' + (!archive && printed ? '<p class="correction">' + t('CORRECTION 22:40. Daniel Mercer disputes the order. A photograph taken 38 minutes later shows occupied flats.', 'OPRAVA 22:40. Daniel Mercer napadl příkaz. Snímek o 38 minut později ukazuje obydlené byty.') + '</p>' : '') + '</article><aside><strong>' + t('Related coverage', 'Související') + '</strong>' + jump(archive ? 'news' : 'blackout', sites()[archive ? 'news' : 'blackout'][2]) + jump('mara', 'Gingergram / @mara.last') + jump('transit', 'Union Rail') + '</aside></div></section>';
}
function getPosts() {
  const c = story(),
    t = tr;
  const community = [{
    id: 'ferry', author: 'harborwatch', time: '18:42', pic: 'union-night.jpg', likes: 18,
    text: t('Ferry 4 is back on the late schedule. Last crossing leaves the east quay at 19:10.', 'Trajekt 4 se vrací k večernímu jízdnímu řádu. Poslední spoj odplouvá z východního mola v 19:10.')
  }, {
    id: 'library', author: 'northbankreads', time: '17:26', pic: 'union-city.jpg', likes: 27,
    text: t('Saturday reading group: short mysteries, warm tea, absolutely no homework. Room 2 at the library.', 'Sobotní čtenářský klub: krátké detektivky, teplý čaj a žádné úkoly. V knihovně, místnost 2.')
  }, {
    id: 'market', author: 'glassstreetmarket', time: '16:08', pic: 'union-tower.jpg', likes: 9,
    text: t('The covered market stays open until seven tonight. Fresh bread is at the west entrance.', 'Krytá tržnice má dnes otevřeno do sedmi. Čerstvý chléb najdete u západního vchodu.')
  }, {
    id: 'weather', author: 'meteo_port', time: '14:51', pic: 'union-night.jpg', likes: 41,
    text: t('Clear skies after sunset. Low tide at 20:35. The north walking path is open again.', 'Po západu slunce jasno. Odliv ve 20:35. Severní pěší stezka je opět otevřená.')
  }, {
    id: 'repair', author: 'oldclockrepair', time: '13:14', pic: 'union-tower.jpg', likes: 12,
    text: t('Found: brass pocket watch near Pier 9. Stopped at 2:13. Bring a description to the harbor office.', 'Nález: mosazné kapesní hodinky u mola 9. Zastavily se ve 2:13. Popis čeká na přístavní správě.')
  }, {
    id: 'busnote', author: 'nightbus_n6', time: '12:03', pic: 'union-city.jpg', likes: 33,
    text: t('Route N6 is using the library stop again. Thanks to everyone who reported the broken sign.', 'Linka N6 opět staví u knihovny. Díky všem, kdo nahlásili rozbitou ceduli.')
  }, {
    id: 'bakery', author: 'westendoven', time: '11:18', pic: 'union-city.jpg', likes: 16,
    text: t('First tray of rye rolls is out. Window table is free if you have a book and ten quiet minutes.', 'První plech žitných housek je venku. Stůl u okna je volný, pokud máš knihu a deset minut klidu.')
  }, {
    id: 'sketch', author: 'inesdraws', time: '10:42', pic: 'union-tower.jpg', likes: 23,
    text: t('Trying to draw the old clock tower without looking at the page. It is going exactly as well as expected.', 'Zkouším kreslit starou hodinovou věž a nekoukat na papír. Jde to přesně tak dobře, jak čekáte.')
  }, {
    id: 'football', author: 'northbankfc', time: '09:55', pic: 'union-city.jpg', likes: 38,
    text: t('A muddy 2–1 at Northbank. Juniors train Thursday; spare boots are in the clubhouse box.', 'Blátivé vítězství 2:1 na Northbanku. Junioři trénují ve čtvrtek, náhradní kopačky jsou v klubovně.')
  }, {
    id: 'records', author: 'needleandgroove', time: '09:12', pic: 'union-night.jpg', likes: 11,
    text: t('Listening bar playlist tonight: old soul, local bands, and requests written on the back of receipts.', 'Dnešní playlist v poslechovém baru: starý soul, místní kapely a přání napsaná na účtenky.')
  }, {
    id: 'garden', author: 'allotment12', time: '08:34', pic: 'union-city.jpg', likes: 20,
    text: t('The community greenhouse has extra parsley and two tomato seedlings. Take what you need.', 'Ve skleníku komunitní zahrady je přebytek petržele a dvě sazenice rajčat. Vezměte si, co potřebujete.')
  }, {
    id: 'repairbench', author: 'fixitlen', time: '08:06', pic: 'union-tower.jpg', likes: 7,
    text: t('Free repair table at the library on Friday. Bring a lamp, a radio, or the thing you were about to throw away.', 'V pátek je v knihovně opravárenský stůl zdarma. Přineste lampu, rádio nebo věc, kterou jste chtěli vyhodit.')
  }];
  return [...c.posts.map(p => ({
    ...p,
    pic: p.file ? nodes[p.file]?.data : p.pic
  })), ...community, {
    id: 'glass',
    author: 'mara.last',
    time: '21:58',
    pic: 'union-night.jpg',
    text: t('6 Glass Street. Still reading by the kitchen light. Mum, please call me.', 'Glass Street 6. Pořád čtu pod kuchyňskou lampou. Mami, zavolej mi.'),
    likes: 32
  }, {
    id: 'copy',
    author: 'eli.ward',
    time: '22:01',
    pic: 'union-tower.jpg',
    text: t('Repost / @mara.last. The city says the windows have been dark since August.', 'Sdíleno / @mara.last. Podle města jsou okna od srpna zhasnutá.'),
    likes: 19
  }, {
    id: 'city',
    author: 'mara.last',
    time: '19:06',
    pic: 'union-city.jpg',
    text: t('Another evening at the desk. Eleven years ago Dad walked out of that door.', 'Další večer v redakci. Před jedenácti lety těmi dveřmi odešel táta.'),
    likes: 54
  }];
}
function postReplies(id) {
  const replies = {
    ferry: [['northbankreads', tr('Made the last one by seconds last week. Thank you for posting this.', 'Minulý týden jsem ho stihla o pár vteřin. Díky za zprávu.')]],
    library: [['inesdraws', tr('Please tell me the mystery group is choosing the book this time.', 'Doufám, že tentokrát vybírá knihu detektivní klub.')], ['fixitlen', tr('I can bring the repaired reading lamp back on Friday.', 'V pátek můžu přinést zpátky opravenou lampičku.')]],
    market: [['westendoven', tr('We will save two loaves for the late shift.', 'Dvě šišky schováme pro pozdní směnu.')]],
    weather: [['harborwatch', tr('Pier 9 is still foggy, mind the wet boards.', 'U mola 9 je pořád mlha, pozor na mokrá prkna.')]],
    repair: [['fixitlen', tr('If nobody claims it, I can check whether the spring is fixable.', 'Jestli se nikdo nepřihlásí, zkusím zjistit, zda jde opravit pružina.')]],
    busnote: [['harborwatch', tr('The stop sign is bolted in properly now.', 'Cedule zastávky je teď pořádně připevněná.')]],
    garden: [['northbankreads', tr('Parsley for soup, seedlings for the sunny window. Perfect.', 'Petržel do polévky, sazenice na slunné okno. Paráda.')]],
    glass: [['eli.ward', tr('I left the desk light on. Call me when you get this.', 'Nechal jsem rozsvíceno na stole. Zavolej, až si to přečteš.')]],
    copy: [['harborwatch', tr('I remember those windows lit on Tuesday. That post is wrong.', 'V úterý si pamatuju rozsvícená okna. Ten příspěvek nesedí.')]]
  };
  return replies[id] || [];
}
function ginger(profile) {
  const c = story(),
    t = tr,
    posts = getPosts().filter(p => !profile || profile === p.author),
    follow = c.following.includes(profile);
  return '<div class="ginger"><header>' + jump('gi', 'Gingergram') + action('compose', t('Post', 'Přidat'), 'Camera') + action('profile:daniel.m', '@daniel.m', 'UserRound') + '</header>' + (profile ? '<div class="profileLine"><b>@' + esc(profile) + '</b>' + (profile === 'daniel.m' ? t('Following: ', 'Sleduji: ') + c.following.length : action('follow:' + profile, follow ? t('Following', 'Sleduji') : t('Follow', 'Sledovat'), follow ? 'Check' : 'Plus')) + jump('gi', t('All posts', 'Příspěvky')) + '</div>' : '') + '<div class="feed">' + (posts.map(p => {
    const liked = c.likes.includes(p.id),
      comments = c.comments[p.id] || [],
      replies = postReplies(p.id),
      img = p.author === 'daniel.m' ? 'mercer.jpg' : p.author === 'mara.last' ? 'mara.jpg' : 'union-city.jpg';
    return '<article><div class="byUser"><button class="author" data-act="profile:' + p.author + '"><img src="' + img + '" alt="">' + esc(p.author) + '</button><time>' + esc(p.time) + '</time></div>' + (p.pic ? '<img class="postImage" src="' + esc(p.pic) + '" alt="' + esc(p.text) + '">' : '<p>' + t('Photo removed', 'Fotka odstraněna') + '</p>') + '<div class="caption"><div class="reactions"><button aria-label="' + t('Like', 'To se mi líbí') + '" aria-pressed="' + liked + '" data-act="like:' + p.id + '" class="' + (liked ? 'liked' : '') + '">' + glyph('Heart', 20) + (p.likes + Number(liked)) + '</button><button aria-label="' + t('Comment', 'Komentovat') + '" data-act="comment:' + p.id + '">' + glyph('MessageCircle', 20) + (comments.length + replies.length) + '</button></div><p><b>' + esc(p.author) + '</b> ' + esc(p.text) + '</p>' + replies.map(([author, text]) => '<p><b>' + esc(author) + '</b> ' + esc(text) + '</p>').join('') + comments.map(v => '<p><b>daniel.m</b> ' + esc(v) + '</p>').join('') + '<form data-form="comment" data-post="' + p.id + '"><input required maxlength="400" placeholder="' + t('Add a comment…', 'Přidat komentář…') + '">' + tool('Send', t('Send', 'Odeslat')) + '</form></div></article>';
  }).join('') || '<p>' + t('No posts yet.', 'Zatím žádné příspěvky.') + '</p>') + '</div></div>';
}
function storePage(id) {
  const c = story();
  return '<div class="market ' + id + '"><header><b>' + sites()[id][1] + '</b>' + action('wallet', '$' + c.money, 'Wallet') + '</header><h2>' + sites()[id][2] + '</h2>' + Object.entries(products()).filter(([, p]) => p.store === id).map(([k, p]) => '<article><div class="product">' + glyph(p.ico, 58) + '</div><div><h3>' + p.name + '</h3><p>' + p.desc + '</p><b>$' + p.price + '.00</b> ' + (owns(k) ? action('item:' + k, tr('Open purchase', 'Otevřít nákup'), 'Check') : action('buy:' + k, tr('Buy', 'Koupit'), 'ShoppingCart')) + '</div></article>').join('') + jump(id === 'shop' ? 'beacon' : 'shop', id === 'shop' ? 'Beacon' : 'Rewind', 'ShoppingCart') + '</div>';
}
function rail() {
  const t = tr;
  const railRows = [
    ['21:55', 'East', 'Northbank', 'NOR', 'On time'],
    ['22:05', 'West', 'West End', 'WES', 'On time'],
    ['22:05', 'East', 'Dry Dock', 'DRY', 'On time'],
    ['22:15', 'East', 'East Bay', 'BAY', 'On time']
  ];
  const busRows = [
    ['00:04', 'N4', 'Northbank'],
    ['00:08', 'N6', 'Dry Dock'],
    ['00:19', 'N9', 'Dry Dock'],
    ['00:30', 'N7', 'Glass Street']
  ];
  return '<div class="departures"><header><span>UNION RAIL</span><small>' + t('PORT UNION • EVENING SERVICE', 'PORT UNION • VEČERNÍ PROVOZ') + '</small></header>' +
    '<h2>' + t('Departures', 'Odjezdy') + '</h2><table><thead><tr><th>' + t('Time', 'Čas') + '</th><th>' + t('Direction', 'Směr') + '</th><th>' + t('Destination', 'Cíl') + '</th><th>' + t('Code', 'Kód') + '</th><th>' + t('Status', 'Stav') + '</th></tr></thead><tbody>' +
    railRows.map(([time, direction, destination, code, status]) => '<tr><td>' + time + '</td><td>' + t(direction, direction === 'East' ? 'Východ' : 'Západ') + '</td><td>' + t(destination, destination === 'Northbank' ? 'Severní nábřeží' : destination === 'West End' ? 'Západní konec' : destination === 'Dry Dock' ? 'Suchý dok' : 'Východní záliv') + '</td><td><b>' + code + '</b></td><td><span class="railStatus">' + t(status, 'Včas') + '</span></td></tr>').join('') +
    '</tbody></table><p class="railNote">' + t('Bus departures · Depot', 'Autobusové odjezdy · Depo') + '</p><table class="busTable"><thead><tr><th>' + t('Time', 'Čas') + '</th><th>' + t('Route', 'Linka') + '</th><th>' + t('Destination', 'Cíl') + '</th></tr></thead><tbody>' +
    busRows.map(([time, route, destination]) => '<tr><td>' + time + '</td><td><b>' + route + '</b></td><td>' + t(destination, destination === 'Northbank' ? 'Severní nábřeží' : destination === 'Dry Dock' ? 'Suchý dok' : 'Glass Street') + '</td></tr>').join('') +
    '</tbody></table><p class="railFoot">' + t('Timetable valid Wednesday, 17 November 2010.', 'Jízdní řád platný ve středu 17. listopadu 2010.') + '</p>' + jump('home', t('Port Union home', 'Domů Port Union')) + '</div>';
}
function civicPage(id) {
  const t = tr;
  const rows = {
    library: [
      [t('Today · 18:30', 'Dnes · 18:30'), t('Reading room: short mysteries', 'Čítárna: krátké detektivky')],
      [t('Tomorrow · 16:00', 'Zítra · 16:00'), t('Children’s drawing table', 'Dětská výtvarná dílna')],
      [t('Friday · 17:00', 'Pátek · 17:00'), t('Repair table · bring a small appliance', 'Opravárenský stůl · přineste drobný spotřebič')],
      [t('Saturday · 11:00', 'Sobota · 11:00'), t('Harbor history with Len Ward', 'Historie přístavu s Len Wardovou')]
    ],
    harbor: [
      [t('Next ferry', 'Další trajekt'), t('Ferry 4 · east quay · 19:10')],
      [t('Tide', 'Příliv a odliv'), t('Low tide · 20:35')],
      [t('Visibility', 'Dohlednost'), t('Light fog beyond Pier 9', 'Za molem 9 slabá mlha')],
      [t('Public access', 'Přístup pro veřejnost'), t('North walking path reopened', 'Severní pěší cesta je znovu otevřená')]
    ],
    notices: [
      [t('Found', 'Nález'), t('Brass pocket watch near Pier 9. Describe the engraving at the harbor desk.', 'Mosazné hodinky u mola 9. Popište rytinu u přepážky přístavu.')],
      [t('Exchange', 'Výměna'), t('Two tomato seedlings for clean glass jars. Ask for Len at the greenhouse.', 'Dvě sazenice rajčat za čisté sklenice. Ptejte se po Len ve skleníku.')],
      [t('Volunteers', 'Dobrovolníci'), t('Saturday shore cleanup, 09:00. Gloves and bags supplied.', 'Sobotní úklid pobřeží v 9:00. Rukavice a pytle budou k dispozici.')],
      [t('Room to rent', 'Pronájem místnosti'), t('Quiet desk in a shared studio, weekday evenings. Call the community office.', 'Klidný stůl ve sdíleném ateliéru, všední večery. Volejte komunitní kancelář.')]
    ]
  }[id];
  const nav = desktopSiteMode ? ['transit', 'library', 'harbor', 'notices', 'home'] : ['transit', 'gi', 'news', 'home'];
  return '<div class="civic"><header><b>' + sites()[id][1] + '</b><span>PORT UNION &nbsp; / &nbsp; ' + storyDate().toLocaleDateString(language) + '</span></header>' + (id === 'harbor' ? '<img src="union-night.jpg" alt="Port Union harbor at night">' : '') + '<section class="civicBody"><h1>' + sites()[id][2] + '</h1><table><tbody>' + rows.map(([a, b]) => '<tr><th>' + a + '</th><td>' + b + '</td></tr>').join('') + '</tbody></table><nav>' + nav.map(k => jump(k, sites()[k][1], sites()[k][3])).join('') + '</nav></section></div>';
}
function canVisit() {
  if (desktopSiteMode) return false;
  return story().step > 6 || story().step === 6 && story().read.includes(6);
}
function nightPage() {
  const t = tr,
    c = story();
  if (!canVisit()) return '404';
  return '<div class="nightNet"><div class="auctionHead">PLATFORM ZERO <small>' + t('MEMBERS ONLY', 'POUZE PRO ČLENY') + '</small></div><div class="auctionBody"><div>MERIDIAN &nbsp; / &nbsp; ' + t('Closed exchange', 'Uzavřená burza') + '</div>' + (c.step === 6 && !c.due ? '<h2>' + t('Unclaimed payroll', 'Nevyzvednuté mzdy') + '</h2><p>' + t('Enter both paid amounts in chronological order.', 'Zapiš obě vyplacené částky v časovém pořadí.') + '</p><form data-form="punch"><input required maxlength="4" inputmode="numeric" aria-label="ID">' + action('punch', t('Redeem', 'Uplatnit')) + '</form><output></output>' : '<h2>' + t('Private settlement ledger', 'Soukromý přehled plateb') + '</h2><table><thead><tr><th>' + t('Lot', 'Položka') + '</th><th>USD</th><th>' + t('Status', 'Stav') + '</th></tr></thead><tbody>' + [[71, 800, 1], [17, 320, 1], [71, 280, 0], [71, 320, 1], [17, 105, 0]].map(([k, v, ok]) => '<tr><td>' + k + '</td><td>' + v + '</td><td class="' + (ok ? '' : 'returned') + '">' + (ok ? t('Cleared', 'Přijato') : t('Returned', 'Vráceno')) + '</td></tr>').join('') + '</tbody></table><p>' + t('Lot 71 / M. Mercer · Hearing at 05:30', 'Položka 71 / M. Mercer · Jednání v 05:30') + '</p>') + action('radio', t('Evidence', 'Důkazy'), 'FileText') + '</div></div>';
}
function visit(id) {
  const w = [...windowsList].findLast(w => w.app === 'browser');
  if (!w) return browser(id);
  focusWin(w);
  w.navigate(id);
}
function browser(initial = 'home') {
  if (desktopSiteMode) return companyBrowser(initial);
  const db = sites(),
    w = frame('browser', 'Internet Explorer', 900, 625),
    b = w.body;
  b.classList.add('inGame');
  b.innerHTML = '<form class="address">' + tool('ArrowLeft', tr('Back', 'Zpět'), 'type="button"') + tool('ArrowRight', tr('Forward', 'Vpřed'), 'type="button"') + icon('browser', 20) + '<input type="text" aria-label="' + tr('Address', 'Adresa') + '" autocomplete="off" maxlength="150">' + tool('ArrowRight', tr('Go', 'Přejít')) + tool('RotateCw', tr('Refresh', 'Aktualizovat'), 'type="button"') + tool('House', tr('Home', 'Domů'), 'type="button"') + '</form><div class="site"></div>';
  const [back, forward,, refresh, home] = $$('button', b),
    address = $('input', b),
    site = $('.site', b);
  let stack = [],
    index = -1;
  const banner = document.createElement('div');
  banner.className = 'caseFoot netFoot';
  if (!desktopSiteMode) b.append(banner);
  function updateGoal() {
    if (desktopSiteMode) return;
    const {
        id,
        query
      } = stack[index],
      c = story(),
      source = id === 'gi' && query === 'mara.last' ? 'mara' : id;
    const pin = sourcesForStep().includes(source);
    banner.innerHTML = (pin ? action('collect', pinned(source) ? tr('Pinned', 'Připnuto') : tr('Pin evidence', 'Připnout důkaz'), pinned(source) ? 'Check' : 'Pin', !!pinned(source)) : '') + (c.due ? '<span data-wait></span>' : '<button data-act="backToTask">' + glyph('Flag', 14) + esc(goal()) + '</button>');
    banner.onclick = e => {
      const act = e.target.closest('button')?.dataset.act;
      if (act === 'backToTask') followGoal();
      if (act === 'collect' && pin) {
        c.clippings ??= {};
        c.clippings[c.step + ':' + source] = true;
        if (storySave({}, false)) {
          sound('Ding');
          for (const v of windowsList) {
            if (v.app === 'radio') v.storyRefresh();
            v.updateGoal?.();
          }
        }
      }
    };
  }
  w.updateGoal = updateGoal;
  function navigate(id, query = '') {
    if (desktopSiteMode && !['home', 'search', 'transit', 'library', 'harbor', 'notices'].includes(id)) id = 'home';
    stack.splice(index + 1);
    stack.push({
      id,
      query
    });
    index++;
    render();
    sound('Navigation Start');
  }
  function render(keep = false) {
    const {
        id,
        query
      } = stack[index],
      y = site.scrollTop;
    address.value = id === 'search' ? query : query ? 'gingergram.social/' + query : db[id][0];
    back.disabled = index === 0;
    forward.disabled = index === stack.length - 1;
    w.rename((db[id]?.[1] || tr('Search', 'Hledat')) + ' - Internet Explorer');
    switch (id) {
      case 'home':
        site.innerHTML = webHome();
        break;
      case 'news':
      case 'blackout':
        site.innerHTML = ledger(id);
        break;
      case 'shop':
      case 'beacon':
        site.innerHTML = storePage(id);
        break;
      case 'gi':
      case 'mara':
        site.innerHTML = ginger(id === 'mara' ? 'mara.last' : query);
        break;
      case 'night':
        site.innerHTML = nightPage();
        break;
      case 'transit':
        site.innerHTML = rail();
        break;
      case 'library':
      case 'harbor':
      case 'notices':
        site.innerHTML = civicPage(id);
        break;
      case 'search':
        site.innerHTML = '<div class="webResults"><h2>' + tr('Closest matches for', 'Nejbližší výsledky pro') + ' “' + esc(query) + '”</h2>' + searchSites(query).map(({
          id: k
        }) => '<article>' + jump(k, db[k][1], db[k][3]) + '<small>' + db[k][0] + '</small><p>' + db[k][2] + '</p></article>').join('') + '</div>';
        break;
    }
    site.scrollTop = keep ? y : 0;
    updateGoal();
  }
  function search(value) {
    const term = value.trim(),
      key = fold(term).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    if (!key) return navigate('home');
    const found = Object.keys(db).find(k => db[k][0] === key);
    if (found && found !== 'night') navigate(found);else if (found === 'night' && canVisit()) navigate('night');else if (key.startsWith('gingergram.social/') && getPosts().some(p => p.author === key.split('/')[1])) navigate('gi', key.split('/')[1]);else navigate('search', term);
  }
  back.onclick = () => {
    index--;
    render();
  };
  forward.onclick = () => {
    index++;
    render();
  };
  refresh.onclick = () => render();
  home.onclick = () => navigate('home');
  address.onfocus = () => address.select();
  $('form', b).onsubmit = e => {
    e.preventDefault();
    search(address.value);
    address.blur();
  };
  site.onsubmit = e => {
    e.preventDefault();
    const form = e.target,
      v = $('input', form).value.trim(),
      c = story();
    if (!v) return;
    if (form.dataset.form === 'search') search(v);
    if (form.dataset.form === 'comment') {
      const k = form.dataset.post;
      $('input', form).value = '';
      storySave({
        comments: {
          ...c.comments,
          [k]: (c.comments[k] || []).concat(v)
        }
      });
    }
    if (form.dataset.form === 'punch') {
      if (!c.due && c.step === 6 && canVisit() && v === currentScene().solution) moveOn();else $('output', site).textContent = tr('Rejected. Check the payment times.', 'Zamítnuto. Zkontroluj časy plateb.');
    }
  };
  site.onclick = e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.go) return navigate(btn.dataset.go);
    if (!btn.dataset.act) return;
    const [act, k] = btn.dataset.act.split(':'),
      c = story();
    if (act === 'comment') return $('[data-post="' + k + '"] input', site).focus();
    if (act === 'wallet' || act === 'radio') caseApp(act);
    if (act === 'like' || act === 'follow') {
      const key = act === 'like' ? 'likes' : 'following',
        arr = c[key];
      storySave({
        [key]: arr.includes(k) ? arr.filter(v => v !== k) : arr.concat(k)
      });
    }
    if (act === 'profile') navigate('gi', k);
    if (act === 'compose') filePicker({
      kind: 'image',
      start: 'pics'
    }, n => {
      ask('Gingergram', tr('Caption', 'Popisek'), caption => {
        if (caption && storySave({
          posts: [{
            id: 'user' + Date.now(),
            author: 'daniel.m',
            file: n.id,
            text: caption,
            likes: 0,
            time: currentScene().time
          }, ...story().posts]
        })) navigate('gi');
      }, '', [tr('Post', 'Přidat'), tr('Cancel', 'Storno')], '<img class="publishPreview" alt="" src="' + esc(n.data) + '">');
    });
    if (act === 'buy') trade(k);
    if (act === 'item') {
      const label = {
        blank: tr('Cancelled. No payment.', 'Storno. Nevyplaceno.'),
        box: tr('Bell, 22:00. Check the ID against Rota.txt.', 'Bell, 22:00. Ověř číslo v Rota.txt.'),
        hall: tr('Hall, 22:00. Not Bell.', 'Hall, 22:00. Nejde o Bella.'),
        ticket: tr('Depot clock ahead by eleven minutes.', 'Hodiny v depu jdou o jedenáct minut napřed.'),
        notes: tr('The court rejects packets with visible identities.', 'Soud odmítá balíčky s viditelnými údaji.')
      }[k];
      ask(products()[k].name, label, null, undefined, ['OK']);
    }
  };
  w.navigate = navigate;
  w.storyRefresh = () => {
    const fields = $$('input', site).map(el => el.value);
    const focused = $$('input', site).indexOf(document.activeElement);
    const typing = address === document.activeElement;
    if (typing) {
      updateGoal();
      return;
    }
    render(true);
    if (stack[index].id !== 'night') $$('input', site).forEach((el, i) => {
      if (fields[i]) el.value = fields[i];
      if (i === focused) el.focus({
        preventScroll: true
      });
    });
  };
  navigate(initial);
}
