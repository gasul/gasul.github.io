'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const root = document.documentElement;
const stage = $('.stage'), opening = $('.opening'), hero = $('.hero'), film = $('#film');
const sections = $$('.scene');
const menu = $('#menu'), motionButton = $('#motion'), viewer = $('#viewer');
const isReduced = matchMedia('(prefers-reduced-motion: reduce)');
const compactMenu = matchMedia('(max-width:860px)');
const clamp = (x, min=0, max=1) => Math.min(max, Math.max(min, x));
const pad = n => String(n).padStart(2, '0');
function read(key) { try { return localStorage.getItem('gasul2-' + key); } catch { return null; } }
function save(key,value) { try { localStorage.setItem('gasul2-' + key,value); } catch {} }
const queryLanguage=new URL(location.href).searchParams.get('lang');
const preferred=[queryLanguage,read('language')].find(x=>['ru','en'].includes(x));
let english = preferred ? preferred==='en' : !/^ru(-|$)/i.test(navigator.language||'en');
let motion = read('motion') === null ? !isReduced.matches : read('motion') === '1';
const tr = (ru, en) => english ? en : ru;
const strings = [];
for (const [source, attribute] of [['data-en',null],['data-label','aria-label'],['data-alt','alt']]) {
  for (const el of $$('[' + source + ']')) {
    const ru = attribute ? el.getAttribute(attribute) : el.textContent;
    const en = el.getAttribute(source);
    strings.push(() => {
      if (attribute) el.setAttribute(attribute,tr(ru,en));
      else el.textContent=tr(ru,en);
    });
  }
}
function motionLabel() {
  const title = motion ? tr('Остановить анимацию','Pause motion') : tr('Включить анимацию','Enable motion');
  motionButton.title = title;
  motionButton.setAttribute('aria-label',title);
}
function translate(writeUrl=false) {
  const lang = tr('ru','en');
  root.lang=lang;
  strings.forEach(apply => apply());
  document.title=tr('gasul. — Магомед Гасулбегов','gasul. — Magomed Gasulbegov');
  $('meta[name=description]').content=tr('Магомед Гасулбегов, видеограф и монтажёр. Кино, съёмка для брендов, фотография и графический дизайн.','Magomed Gasulbegov, videographer and video editor. Independent film, brand videos, photography and graphic design.');
  $$('[data-lang]').forEach(el => el.setAttribute('aria-pressed',el.dataset.lang === lang));
  for(const a of document.querySelectorAll('#download,#short-cv'))a.href='Magomed-Gasulbegov-'+lang.toUpperCase()+'.pdf';
  beltLabels();
  motionLabel(); syncFilm();
  if (writeUrl) {
    save('language',lang);
    const url=new URL(location.href);
    url.searchParams.set('lang',lang);
    history.replaceState(history.state,'',url);
  }
  $('.copied').textContent='';
}
$$('[data-lang]').forEach(el => el.addEventListener('click',() => {
  english=el.dataset.lang==='en'; translate(true); setupStage();queue();
}));
function setMenu(open) {
  document.body.classList.toggle('menu-open',open);
  menu.setAttribute('aria-expanded',open);
}
menu.addEventListener('click',() => setMenu(menu.getAttribute('aria-expanded')!=='true'));
compactMenu.addEventListener('change',() => setMenu(false));
document.addEventListener('keydown',e => {
  if (e.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {setMenu(false);menu.focus();}
});
document.addEventListener('click',e => {if(!e.target.closest('.mast'))setMenu(false);});
document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))setMenu(false);});

// A tiny tiled grain texture. Only its transform moves.
function grain() {
  const c=document.createElement('canvas'), size=180;
  c.width=c.height=size;
  const g=c.getContext('2d');
  if(!g) return;
  const im=g.createImageData(size,size);
  for(let i=0;i<im.data.length;i+=4) {
    const col=Math.random()*255;
    im.data[i]=im.data[i+1]=im.data[i+2]=col;
    im.data[i+3]=255;
  }
  g.putImageData(im,0,0);
  $('#grain').style.backgroundImage='url(' + c.toDataURL() + ')';
}

// The same selected work drives the image, the credits and the YouTube player.
const program=[
  {id:'J4GQxAyC2L8',time:'2:28',hue:'#04605a',warm:'#804114',
    ru:['Закат','Авторский мини-фильм','В кадре я.','За камерой тоже.','Написал сценарий, поставил, снял и смонтировал фильм. Главную роль сыграл сам.'],
    en:['Zakat','Independent short film','In front of the camera.','And behind it.','I wrote, directed, shot and edited the film. I also played the lead.']},
  {id:'pnfhPDg_-0Q',time:'1:40',hue:'#005556',warm:'#345052',
    ru:['За дверью','Авторский мини-фильм','Что там,','по ту сторону?','Первая глава из двух. Если смотришь обе подряд, начни с этой. Затем включи «Закат».'],
    en:['Behind the Door','Independent short film','What’s on','the other side?','Chapter One. If you’re watching both shorts, start here and follow it with Zakat.']},
  {id:'b40BtNX2IF8',time:'29:36',hue:'#933523',warm:'#ac6413',
    ru:['Азия','Путешествие','Китай','и Таиланд.','Снимал улицы, прохожих и дорогу к морю. Часть фотографий из поездки собрал ниже.'],
    en:['Asia','Travel film','China','and Thailand.','Two countries through my lens. City streets, the people I met and the road to the sea. My photos from the trip are below.']},
  {id:'rzFzg54c9PA',time:'15:39',hue:'#885334',warm:'#83681f',
    ru:['Комната','Личный влог','Как из','Pinterest.','Сохранять идеи для комнаты в Pinterest легко. А что получится, если собрать всё у себя дома?'],
    en:['My Room','Personal vlog','Inspired by','Pinterest.','Saving room ideas on Pinterest is easy. What happens when I try to put them together at home?']},
  {id:'JTFD2DIIn2w',time:'8:59',hue:'#882725',warm:'#244479',
    ru:['Любовь','Видеоэссе','Как найти её','в себе?','Личное видео о том, где искать любовь и что для меня значит любить.'],
    en:['Love','Video essay','How do you find it','within yourself?','A personal reflection on where to look for love and what it means to me.']}
];
const takes=$$('.takes button'), filmImg=$('#film-img'), watch=$('#playFilm'), player=$('#player');
let take=0,youtubeApi,youtubeInstance,playbackTimeout,session=0,external=false;

function loadAPI(){
  if(window.YT?.Player) return Promise.resolve(window.YT);
  if(!youtubeApi) {
    youtubeApi=new Promise((resolve,reject)=>{
      window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
      const api=document.createElement('script');
      api.src='https://www.youtube.com/iframe_api'; api.async=true;
      api.onerror=()=>{api.remove();youtubeApi=null;reject(new Error('YouTube API unavailable'));};
      document.head.append(api);
    });
  }
  return youtubeApi;
}
function syncFilm(){
  const item=program[take], [title,category,first,second,body]=item[root.lang];
  film.dataset.work=String(take);
  film.style.setProperty('--beam',item.hue+'88');
  film.style.setProperty('--spill',item.warm+'61');
  takes.forEach((b,i)=>{
    const text=program[i][root.lang];
    b.setAttribute('aria-pressed',String(i===take));
    b.setAttribute('aria-label',text[0]+' · '+program[i].time);
    b.title=text[0];b.tabIndex=i===take?0:-1;
  });
  const url='https://www.youtube.com/watch?v='+item.id;
  $('#movie').textContent=title;
  $('#category').textContent=category+' · '+item.time;
  $('#first-line').textContent=first;
  $('#second-line').textContent=second;
  $('#work-description').textContent=body;
  $('#film-status').textContent=title+' · '+category+' · '+item.time;
  filmImg.alt=tr('Обложка «'+title+'»',title+' cover');
  const label=take<2?tr('Смотреть фильм','Play film'):tr('Смотреть видео','Play video');
  $('#action-label').textContent=label;
  watch.setAttribute('aria-label',label+' · '+title);
  watch.hidden=!player.hidden||external;
  $('#externalFilm').href=url;
  $('#externalFilm').hidden=!external;
  $('.play-note').hidden=!external;
  $('#youtube').textContent=tr('Открыть на YouTube','Open on YouTube');
  $('#youtube').href=url;
  $('#retry').hidden=!external;
  if(player.firstElementChild)player.firstElementChild.title=title+' · YouTube';
}
function stopFilm(){
  if(player.hidden&&!external)return;
  session++;clearTimeout(playbackTimeout);external=false;
  if(youtubeInstance){try{youtubeInstance.destroy()}catch{}youtubeInstance=null;}
  player.replaceChildren();player.hidden=true;$('#frame').hidden=false;
  syncFilm();
}
function choose(input,direction=0){
  const next=(input+program.length)%program.length;
  if(next===take){stopFilm();return;}
  const dx=direction||Math.sign(input-take);
  stopFilm();take=next;
  const cover=takes[take].querySelector('img');
  filmImg.src=cover.src;
  syncFilm();
  if(motion){
    const sheet=$('#frame');
    sheet.getAnimations().forEach(a=>a.cancel());
    sheet.animate([
      {transform:'translateX('+dx*3+'%) scale(1.075)',filter:'brightness(.5)',clipPath:'inset(34% 0)'},
      {transform:'translateX(0) scale(1.015)',filter:'brightness(1.15)',clipPath:'inset(0%)',offset:.42},
      {transform:'translateX(0) scale(1)',filter:'brightness(1)',clipPath:'inset(0%)'}
    ],{duration:540,easing:'cubic-bezier(.17,.65,.29,1)'});
    for(const el of [$('#movie'),$('.cast .solo'),$('#work-description')]){
      el.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:385,easing:'ease-out'});
    }
  }
  queue();
}
takes.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
$('.cinema').addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  if(!e.target.closest('.takes, #playFilm, #externalFilm')||e.target.closest('iframe'))return;
  e.preventDefault();
  const dx=e.key==='ArrowRight'?1:-1;
  choose(e.key==='Home'?0:e.key==='End'?program.length-1:take+dx,dx);
  takes[take].focus({preventScroll:true});
});
let ignoreClick=false;
const deck=$('.screen-group');
let dragStart=null;
deck.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||e.target.closest('#player'))return;
  ignoreClick=false;
  dragStart={x:e.clientX,y:e.clientY,id:e.pointerId};
});
deck.addEventListener('pointermove',e=>{
  if(!dragStart||e.pointerId!==dragStart.id)return;
  const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;
  if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)&&!ignoreClick){dragStart=null;return;}
  if(!ignoreClick&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3){
    ignoreClick=true;deck.setPointerCapture(e.pointerId);
  }
});
deck.addEventListener('pointerup',e=>{
  if(!dragStart||e.pointerId!==dragStart.id)return;
  const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;
  if(Math.abs(dx)>39&&Math.abs(dx)>Math.abs(dy)*1.4){
    ignoreClick=true;
    const step=dx<0?1:-1;choose(take+step,step);
  }
  dragStart=null;
});
deck.addEventListener('pointercancel',()=>{dragStart=null;ignoreClick=false});
deck.addEventListener('click',e=>{if(ignoreClick&&e.detail>0){ignoreClick=false;e.preventDefault();e.stopPropagation()}},true);

function swipe(el,move) {
  let start;
  el.addEventListener('touchstart',e=>{start=e.touches.length===1 ? e.touches[0]:null;},{passive:true});
  el.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    const dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)*1.6)move(dx<0?1:-1);
    start=null;
  },{passive:true});
}
function playFilm(){
  const id=program[take].id;
  stopFilm();
  const ticket=++session;
  const iframe=document.createElement('iframe');
  iframe.id='selected-video';
  iframe.title=program[take][root.lang][0]+' · YouTube';
  const params=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',hl:root.lang,enablejsapi:'1',origin:location.origin});
  iframe.src='https://www.youtube.com/embed/'+id+'?'+params;
  iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; web-share';
  iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allowFullscreen=true;
  const failed=()=>{
    if(ticket!==session)return;
    const inFocus=player.contains(document.activeElement);
    stopFilm();external=true;syncFilm();
    if(inFocus)$('#externalFilm').focus({preventScroll:true});
  };
  iframe.addEventListener('error',failed,{once:true});
  // Loading and playback are separate. A paused or buffering player is usable.
  const ready=()=>{if(ticket===session)clearTimeout(playbackTimeout);};
  iframe.addEventListener('load',ready,{once:true});
  playbackTimeout=setTimeout(failed,25000);
  player.replaceChildren(iframe);player.hidden=false;watch.hidden=true;$('#frame').hidden=true;
  loadAPI().then(YT=>{
    if(ticket!==session)return;
    youtubeInstance=new YT.Player(iframe,{
      events:{
        onReady:({target})=>{
          if(ticket!==session)return;
          ready();
          const state=target.getPlayerState();
          if(state===YT.PlayerState.UNSTARTED || state===YT.PlayerState.CUED)target.playVideo();
        },
        onAutoplayBlocked:ready,
        onError:failed
      }
    });
  }).catch(()=>{ /* Keep the native iframe and the direct YouTube link. */ });
}
watch.addEventListener('click',playFilm);
$('#retry').addEventListener('click',playFilm);

// Cut on the closed shutter. A time-based close prevents a black frame if the scroll stops.
let pinned=false,rolling=false,wanted=false,cutting=false,cutStart=0,cutFrame=0;
const shutter=$('.shutter'),blades=[...shutter.children];
function switchShot(next) {
  rolling=next;
  stage.classList.toggle('rolling',next);
  hero.inert=pinned&&next;
  film.inert=pinned&&!next;
  if(!next && pinned)stopFilm();
  document.body.classList.toggle('scrolled',rolling || scrollY>16);
}
function finishCut() {
  cancelAnimationFrame(cutFrame);cutting=false;
  shutter.classList.remove('active');switchShot(wanted);
}
function tickCut(now){
  const t=clamp((now-cutStart)/525);
  const closed= t<.34?Math.pow(t/.34,1.55):t<.39?1:Math.pow(1-(t-.39)/.61,2.38);
  if(t>=.34 && rolling!==wanted && (t<.46 || !shutter.dataset.flipped)) {
    switchShot(wanted);shutter.dataset.flipped='1';
  }
  for(const [i,blade] of blades.entries())blade.style.transform='translateY('+((i?1:-1)*(1-closed)*101)+'%)';
  if(t>=1) {finishCut();return;}
  cutFrame=requestAnimationFrame(tickCut);
}
function requestShot(next,instant=false){
  wanted=next;
  if(instant || !motion || !pinned){if(cutting||rolling!==next)finishCut();return;}
  if(cutting||next===rolling)return;
  cutting=true;cutStart=performance.now();delete shutter.dataset.flipped;
  shutter.classList.add('active');
  cutFrame=requestAnimationFrame(tickCut);
}
function setupStage(){
  const short=matchMedia('(max-height:620px) and (orientation:landscape)').matches;
  const oldPinned=pinned;
  pinned=motion && !short && innerHeight>=640 && innerWidth>=345;
  root.classList.toggle('pinned',pinned);
  if(pinned && ($('.cinema').getBoundingClientRect().height + parseFloat(getComputedStyle(film).paddingTop)+16 > stage.clientHeight)){
    pinned=false;root.classList.remove('pinned');
  }
  if(!pinned) {wanted=false;finishCut();}
  else if(!oldPinned) {wanted=scrollY>stage.clientHeight*.28;finishCut();}
  queue();
}
const chapters=$$('nav a');
function go(id,historyChange=true,instant=false){
  const target=id==='top'?opening:document.getElementById(id);
  if(!target) return;
  setMenu(false);
  if (historyChange && location.hash!=='#'+id)history.pushState(null,'','#'+id);
  const destination=id==='film'&&pinned ? .62*stage.clientHeight : target.getBoundingClientRect().top+scrollY;
  if(id!=='film')stopFilm();
  const near=scrollY<=stage.clientHeight*.8;
  if(pinned && ['film','top'].includes(id) && (instant || !near))requestShot(id==='film',true);
  window.scrollTo({top:Math.round(destination),behavior:!instant && motion && near && ['film','top'].includes(id)?'smooth':'instant'});
  if(historyChange && !['top','film'].includes(id)){
    target.tabIndex=-1;target.focus({preventScroll:true});target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
  }
  queue();
}
$$('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();go(link.hash.slice(1));
}));
window.addEventListener('popstate',()=>{
  if(viewer.open)viewer.close();
  go(location.hash.slice(1)||'top',false,true);
});

// Film timecode is decorative and only runs while the camera scene is in frame.
let drawPending=false, timer=0, started=0, ticks=0;
function timecode(on){
  if(on && !timer){
    started=performance.now();
    timer=setInterval(()=>{
      const f=Math.floor((ticks+performance.now()-started)/40);
      $('#counter').textContent=[Math.floor(f/90000)%24,Math.floor(f/1500)%60,Math.floor(f/25)%60,f%25].map(pad).join(':');
    },80);
  } else if(!on && timer){
    clearInterval(timer);timer=0;ticks+=performance.now()-started;
  }
}
function draw(){
  drawPending=false;
  const h=innerHeight, y=scrollY,openingHeight=stage.clientHeight;
  const amount=clamp(y/openingHeight);
  if(pinned) {
    if(amount>.30)requestShot(true,y>openingHeight*1.1);
    else if(amount<.18)requestShot(false);
    hero.style.setProperty('--push',clamp(amount/.42));
  } else hero.style.removeProperty('--push');
  document.body.classList.toggle('scrolled',rolling||y>16);
  const filmBox=film.getBoundingClientRect();
  let active=(!pinned||wanted)&&filmBox.top<h*.44 ? 'film' : '';
  if(!player.hidden && (filmBox.bottom<10 || filmBox.top>=h))stopFilm();
  let clock=false;
  for(const section of sections){
    const box=section.getBoundingClientRect();
    if(box.top<h*.44 || (section.id==='contact' && box.bottom<=h+1))active=section.id;
    const visible=box.top<h && box.bottom>0;
    if(visible && motion) {
      const timeline=clamp((h-box.top)/(h+box.height));
      section.style.setProperty('--phase',timeline.toFixed(5));
      if(section.id==='video') {
        clock=box.top<h*.92 && box.bottom>0 && player.hidden;
        const open=clamp((h-box.top)/Math.min(h,box.height)/.83);
        section.style.setProperty('--gate',(1-Math.pow(1-open,2.4)).toFixed(4));
      }
    }
  }
  timecode(clock&&!document.hidden&&!viewer.open);
  for(const a of chapters){
    if(a.hash==='#'+active){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','location');}
    else a.removeAttribute('aria-current');
  }
}
function queue(){if(!drawPending){drawPending=true;requestAnimationFrame(draw);}}
window.addEventListener('scroll',queue,{passive:true});
window.addEventListener('resize',setupStage);
function pauseBackground(){
  document.body.classList.toggle('suspended',viewer.open || document.hidden);rollState();
  queue();
}
document.addEventListener('visibilitychange',pauseBackground);
function applyMotion(keepPosition){
  const anchor=pinned ? (scrollY<stage.offsetHeight*1.35?(wanted?film:hero):null) : null;
  const focus=anchor||[hero,film,...sections].find(s=>s.getBoundingClientRect().bottom>=innerHeight*.28);
  const oldTop=focus?.getBoundingClientRect().top||0;
  root.classList.toggle('motion',motion);root.classList.toggle('still',!motion);
  if(!motion){
    cancelAnimationFrame(wipeFrame);
    sections.forEach(section=>{section.style.removeProperty('--phase');section.style.removeProperty('--gate');});
  }
  motionLabel();beltLabels();rollState();setupStage();
  if(keepPosition && focus){
    if(focus===film ||focus===hero)go(focus===hero?'top':'film',false,true);
    else scrollBy({top:focus.getBoundingClientRect().top-oldTop,behavior:'instant'});
  }
}
motionButton.addEventListener('click',()=>{
  motion=!motion;save('motion',motion?'1':'0');applyMotion(true);
});
isReduced.addEventListener('change',()=>{
  if(read('motion')===null){motion=!isReduced.matches;applyMotion(true);}
});

// The cover reveal has one short introduction. Any interaction takes precedence over it.
const compare=$('.compare'),slider=$('.compare input');
let wipeFrame=0,wipeDone=false;
function setSplit(value) {
  slider.value=Math.round(value);
  compare.style.setProperty('--split',clamp(value,0,100)+'%');
}
function wipe(from,to,duration){
  cancelAnimationFrame(wipeFrame);
  if(!motion) {setSplit(to);return;}
  const start=performance.now();
  function frame(now){
    const t=clamp((now-start)/duration);
    setSplit(from+(to-from)*(1-Math.pow(1-t,3)));
    if(t<1)wipeFrame=requestAnimationFrame(frame);
  }
  wipeFrame=requestAnimationFrame(frame);
}
function manual(){wipeDone=true;cancelAnimationFrame(wipeFrame);}
slider.addEventListener('pointerdown',manual);
slider.addEventListener('input',()=>{manual();setSplit(+slider.value);});
$$('[data-set]').forEach(b=>b.addEventListener('click',()=>{manual();wipe(+slider.value,+b.dataset.set,640);}));
const appear=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting){
      if(target===compare){
        if(!wipeDone && motion){wipeDone=true;wipe(5,71,1560);}
      }else if(target.classList.contains('scene'))target.classList.add('seen');
      else target.classList.add('exposed');
    }else if(target.getBoundingClientRect().top>innerHeight){
      target.classList.remove('seen','exposed');
    }
  }
},{threshold:.1});
[...sections,compare].forEach(el=>appear.observe(el));

// Always show a local preview while the high-resolution version decodes.
const photos=$$('[data-photo] img'),full=$('#viewimg');
let current=0,seq=0;
function showPhoto(input){
  const token=++seq;
  current=(input+photos.length)%photos.length;
  const from=photos[current];
  full.src=from.currentSrc||from.src;
  full.alt=from.alt;
  $('#photo-caption').textContent=from.alt;$('#num').textContent=pad(current+1)+' / '+pad(photos.length);
  const large=from.src.replace('-s.webp','.webp');
  if(from.src!==large){
    const hi=new Image();hi.src=large;
    hi.decode().then(()=>{if(token===seq)full.src=large;}).catch(()=>{});
  }
  if(motion)full.animate([{transform:'scale(.966)',opacity:.78},{transform:'scale(1)',opacity:1}],{duration:370,easing:'ease-out'});
}
// Two kinds of work, one viewfinder.
const videoStage=$('#video');
$$('[data-mode]').forEach(button=>button.addEventListener('click',()=>{
  const selected=button.dataset.mode;
  if(button.getAttribute('aria-pressed')==='true')return;
  videoStage.classList.toggle('on-set',selected==='podcasts');
  for(const item of $$('[data-mode]')){
    const yes=item===button;
    item.setAttribute('aria-pressed',String(yes));
    document.getElementById(item.dataset.mode).hidden=!yes;
  }
  if(motion)$('#'+selected).animate([{opacity:0,translate:'0 .35em'},{opacity:1,translate:'none'}],{duration:490,easing:'ease-out'});
  queue();
}));

// Three independent strips. Repeat just enough leading images to hide the seam.
const gallery=$('#gallery'),holdButton=$('#roll-pause');
const belts=$$('.track').map((el,i)=>({
  el,track:el.querySelector('.rail'),set:el.querySelector('.frames'),
  velocity:[30,-35,27][i],pos:0,width:0,drag:null,blocked:false,focused:false,
  active:0,starts:null,index:i
}));
let hold=false,inView=false,beltRAF=0,lastBeltTime=0;
function beltLabels(){
  holdButton.hidden=!motion;
  holdButton.setAttribute('aria-pressed',String(hold));
  holdButton.title=tr(hold?'Запустить плёнку':'Остановить плёнку',hold?'Play filmstrips':'Pause filmstrips');
  holdButton.setAttribute('aria-label',holdButton.title);
}
function pose(b) {
  b.pos=(b.pos%1+1)%1;
  b.track.style.transform='translate3d('+(-b.pos*b.width).toFixed(2)+'px,0,0)';
}
function buildBelts(){
  for(const b of belts){
    const cards=Array.from(b.set.children);
    const width=parseFloat(getComputedStyle(b.set).width);
    if(!(width>0))continue;
    const offsets=cards.map(btn=>btn.offsetLeft);
    const vw=b.el.clientWidth;
    if(!b.width)b.pos=([.16,.27,.12][b.index])*cards[0].offsetWidth/width;
    b.width=width;b.starts=offsets;
    const count=Math.max(1,offsets.findIndex(v=>v>vw+7));
    let tail=b.track.querySelector('.repeat');
    if(!tail){
      tail=document.createElement('div');tail.className='frames repeat';tail.setAttribute('aria-hidden','true');
      b.track.append(tail);
    }
    const total=offsets.at(-1)>vw+7?count:cards.length;
    while(tail.childElementCount>total)tail.lastElementChild.remove();
    while(tail.childElementCount<total){
      const clone=cards[tail.childElementCount].cloneNode(true);
      clone.tabIndex=-1;clone.querySelector('img').alt='';
      tail.append(clone);
    }
    pose(b);
  }
}
function canRoll(){return motion&&!hold&&inView&&!document.hidden&&!viewer.open}
function turnBelts(now){
  beltRAF=0;
  if(!canRoll()){lastBeltTime=0;return;}
  const dt=lastBeltTime?Math.min(.075,(now-lastBeltTime)/1000):0;
  lastBeltTime=now;
  for(const b of belts)if(b.width&&!b.drag&&!b.focused){
    b.pos+=dt*b.velocity*(compactMenu.matches ? .7 : 1)/b.width;
    pose(b);
  }
  beltRAF=requestAnimationFrame(turnBelts);
}
function rollState(){
  if(canRoll()){
    if(!beltRAF)beltRAF=requestAnimationFrame(turnBelts);
  }else{
    cancelAnimationFrame(beltRAF);
    beltRAF=0;lastBeltTime=0;
  }
}
holdButton.addEventListener('click',()=>{hold=!hold;beltLabels();rollState();});
new IntersectionObserver(entries=>{
  inView=entries[0].isIntersecting;rollState();
},{rootMargin:'75px'}).observe(gallery);
const resizeBelts=new ResizeObserver(()=>buildBelts());
resizeBelts.observe(gallery);
function focusFrame(b,index,focus){
  const cards=b.set.children;
  cards[b.active].tabIndex=-1;
  b.active=(index+cards.length)%cards.length;
  const btn=cards[b.active];
  btn.tabIndex=0;
  const r=btn.getBoundingClientRect(),width=document.documentElement.clientWidth;
  if(r.left<8||r.right>width-8){
    b.pos=Math.max(0,b.starts[b.active]-(b.el.clientWidth-btn.offsetWidth)/2)/b.width;pose(b);
  }
  if(focus)btn.focus({preventScroll:true});
}
for(const b of belts){
  const el=b.el;
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    b.blocked=false;b.focused=false;
    b.drag={x:e.clientX,y:e.clientY,origin:b.pos,id:e.pointerId};
  });
  el.addEventListener('pointermove',e=>{
    const d=b.drag;
    if(!d||d.id!==e.pointerId||!b.width)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!b.blocked&&Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>7){b.drag=null;return;}
    if(!b.blocked&&Math.abs(dx)<6)return;
    if(!b.blocked){el.setPointerCapture(d.id);b.blocked=true;el.classList.add('dragging')}
    b.pos=d.origin-dx/b.width;pose(b);
  });
  const drop=()=>{b.drag=null;el.classList.remove('dragging')};
  el.addEventListener('pointercancel',drop);
  el.addEventListener('pointerup',drop);
  el.addEventListener('lostpointercapture',drop);
  el.addEventListener('pointerleave',()=>{if(!b.blocked)drop()});
  el.addEventListener('focusin',e=>{
    if(!e.target.matches('button:focus-visible')||e.target.closest('.repeat'))return;
    b.focused=true;el.scrollLeft=0;
    focusFrame(b,Array.prototype.indexOf.call(b.set.children,e.target),false);
  });
  el.addEventListener('focusout',()=>{b.focused=false});
  el.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    focusFrame(b,e.key==='Home'?0:e.key==='End'?-1:b.active+(e.key==='ArrowRight'?1:-1),true);
  });
  el.addEventListener('click',e=>{
    const button=e.target.closest('button[data-photo]');
    if(!button||(b.blocked&&e.detail>0))return;
    drop();
    showPhoto(+button.dataset.photo);
    if(!viewer.open)viewer.showModal();
    document.body.classList.add('locked');
    pauseBackground();
  });
}
buildBelts();


viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
$('#close').addEventListener('click',()=>viewer.close());
viewer.addEventListener('close',()=>{document.body.classList.remove('locked');pauseBackground();});
viewer.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showPhoto(current+(e.key==='ArrowRight'?1:-1));}
});
$('#prev').addEventListener('click',()=>showPhoto(current-1));
$('#next').addEventListener('click',()=>showPhoto(current+1));
swipe($('.full'),n=>showPhoto(current+n));
let messageTimeout;
$('#copy').addEventListener('click',async()=>{
  const text=$('.mail a').textContent;
  let copied=false;
  try {await navigator.clipboard.writeText(text);copied=true;}catch{
    const range=document.createRange();range.selectNodeContents($('.mail a'));
    const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
    try{copied=document.execCommand('copy');}catch{}
    if(copied)selection.removeAllRanges();
  }
  $('.copied').textContent=copied?tr('Почта скопирована','Copied'):tr('Почта выделена','Email selected');
  clearTimeout(messageTimeout);messageTimeout=setTimeout(()=>$('.copied').textContent='',2500);
});
translate();grain();applyMotion(false);
function startAtChapter(){
  setupStage();
  if(location.hash)go(location.hash.slice(1),false,true);
  draw();
}
startAtChapter();
document.fonts.ready.then(startAtChapter);
