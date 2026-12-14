'use strict';
const $ = selector => document.querySelector(selector);
const jar = $('#jar'), sheet = $('#sheet'), input = $('textarea');
const reader = $('#reader'), gallery = $('#gallery'), confirmClear = $('#confirmClear');
const palette = {'Warm Gold':'#FFE599','Sage Mint':'#D5E8D4','Blush Coral':'#FADBD8','Sky Blue':'#D6EAF8','Lavender':'#E8DAEF'};
const key = 'memoryJar.notes.v1';
let notes = [], current, busy = false;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pause = ms => new Promise(done => setTimeout(done,reduced.matches ? 0 : ms));

function save(list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    notes = list;
    return true;
  } catch {
    alert('Could not save changes. Check browser storage and try again.');
    return false;
  }
}
function theme(evening) {
  document.documentElement.classList.toggle('night',evening);
  $('#mode').setAttribute('aria-pressed', evening);
  $('#mode span').textContent = evening ? 'Day Mode' : 'Evening Mode';
  $('#mode path').setAttribute('d', evening ? 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2' : 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z');
}
let overrideUntil = 0;
let themeTimer;
function syncTheme(manual = false) {
  const now = new Date();
  const hour = now.getHours();
  $('#today').textContent=now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
  const next = new Date(now);
  next.setHours(hour < 7 ? 7 : hour < 19 ? 19 : 31, 0, 0, 0);
  if (manual) {
    theme(!document.documentElement.classList.contains('night'));
    overrideUntil = next.getTime();
  } else if (overrideUntil !== next.getTime()) {
    overrideUntil = 0;
    theme(hour < 7 || hour >= 19);
  }
  $('#mode').title = 'Automatic day and night mode · 7 AM / 7 PM local time. Tap to switch temporarily.';
  clearTimeout(themeTimer);
  themeTimer = setTimeout(syncTheme, Math.min(60000, next - now));
}
$('#mode').onclick = () => syncTheme(true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncTheme(); });
window.addEventListener('pageshow', () => syncTheme());
syncTheme();
try {
  const stored = localStorage.getItem(key);
  if (stored !== null) notes = JSON.parse(stored);
  else save(['The whole kitchen smelled like cinnamon when I woke up.',
    'Finally rode my bike all the way up the hill without stopping!',
    'Mum and I laughed so hard on the phone that we both got the hiccups.'
  ].map((text,i)=>({text,color:Object.values(palette)[i],createdAt:new Date(Date.now()-(3-i)*77340000).toISOString()})));
} catch {
  alert('Saved memories are unavailable. Check browser storage before continuing.');
  $('form button').disabled = true;
}

for (const [name,color] of Object.entries(palette)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch';
  button.title = name;
  button.setAttribute('aria-label',name);
  button.style.setProperty('--color',color);
  button.onclick = () => {
    sheet.style.setProperty('--color',color);
    for (const swatch of $('#swatches').children) {
      swatch.setAttribute('aria-pressed',swatch===button);
      swatch.textContent = swatch===button ? '✓' : '';
    }
  };
  $('#swatches').append(button);
}
$('.swatch').click();
input.oninput = () => {
  input.setCustomValidity('');
  $('#length').textContent = input.value.length + ' / 500';
};


const shapes = {star:'Lucky star',heart:'Paper heart',scroll:'Tied scroll',slip:'Folded slip'};
let shape='star';
function folded(note) {
  const kind = Object.hasOwn(shapes,note.shape) ? note.shape : 'star';
  return '<use href="#fold-'+kind+'"/>';
}
for (const [kind,label] of Object.entries(shapes)) {
  const button=document.createElement('button');
  button.type='button';
  button.title=label;
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',kind===shape);
  button.innerHTML='<svg aria-hidden="true" viewBox="-60 -60 120 120">'+folded({shape:kind})+'</svg>';
  button.onclick=()=>{
    shape=kind;
    for(const item of $('#shapes').children) item.setAttribute('aria-pressed',item===button);
  };
  $('#shapes').append(button);
}

function draw() {
  const order = [...notes];
  for(let i=order.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [order[i],order[j]] = [order[j],order[i]];
  }
  const n = notes.length;
  $('#badge span').textContent = n + (n===1 ? ' memory' : ' memories') + ' inside';
  $('#hint').textContent = n ? 'Tap the jar to read one' : 'Ready for your first memory';
  $('#pile').replaceChildren();
  const step = Math.min(39, 143/Math.max(1,Math.ceil(n/3)-1));
  order.forEach((note,i)=>{
    const row = Math.floor(i/3);
    const x = n===1 ? 170 : [103,237,170][i%3]+Math.random()*9-4;
    const y = 316-row*step-(i%3===2 ? 32 : 0)-Math.random()*6;
    const angle = [-14,13,-14][i%3]+Math.random()*20-10;
    const g = document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(1 .89)`);
    g.setAttribute('fill',note.color);
    g.innerHTML = folded(note);
    g.style.filter='drop-shadow(0 3px 3px #57271640)';
    if(note===current && reader.open) g.style.visibility='hidden';
    $('#pile').append(g);
  });
}
draw();

async function fly(element,reverse=false,rect,note=current) {
  if(reduced.matches) return;
  const a=rect || element.getBoundingClientRect(), b=jar.getBoundingClientRect();
  const ghost=element.cloneNode(true);
  ghost.style.visibility='visible';
  ghost.inert=true;
  ghost.setAttribute('aria-hidden','true');
  Object.assign(ghost.style,{position:'fixed',pointerEvents:'none',zIndex:10,left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',margin:0});
  document.body.append(ghost);
  const dx=b.left+b.width/2-a.left-a.width/2;
  const dy=b.top-a.top-a.height/2;
  const piece=document.createElementNS('http://www.w3.org/2000/svg','svg');
  piece.setAttribute('viewBox','-60 -60 120 120');
  piece.style.cssText='position:fixed;pointer-events:none;z-index:11;stroke:none;filter:drop-shadow(0 4px 4px #51213945)';
  piece.style.fill=note.color;
  piece.innerHTML=folded(note);
  const size=b.width*.35;
  Object.assign(piece.style,{width:size+'px',height:size+'px',left:(a.left+a.width/2-size/2)+'px',top:(a.top+a.height/2-size/2)+'px'});
  document.body.append(piece);
  const slip=' scale('+b.width*.32/a.width+','+b.width*.16/a.height+')';
  const frames=[
    {transform:'none'},
    {transform:'perspective(500px) rotateX(75deg) scaleX(.7)'},
    {transform:'translateY(-24px)'+slip+' rotate(-12deg)'},
    {transform:`translate(${dx}px,${dy}px)`+slip+' rotate(7deg)'},
    {transform:`translate(${dx}px,${dy+b.height*.78}px)`+slip+' rotate(-13deg)'}
  ];
  element.style.visibility='hidden';
  jar.classList.add('open');
  const foldedFrames=frames.map((frame,i)=>({
    transform:frame.transform.replace(slip,''),
    opacity:i<2?0:1
  }));
  frames.forEach((frame,i)=>frame.opacity=i<2?1:0);
  const timing={duration:930,easing:'ease-in-out',direction:reverse?'reverse':'normal'};
  await Promise.all([piece.animate(foldedFrames,timing).finished,ghost.animate(frames,timing).finished]);
  piece.remove();
  ghost.remove();
  element.style.visibility='';
  jar.classList.remove('open');
}
$('form').onsubmit = async event => {
  event.preventDefault();
  if(busy || pending) return;
  if(!input.value.trim()) {
    input.setCustomValidity('Write a memory first.');
    return input.reportValidity();
  }
  const note={text:input.value.trim(),shape,color:sheet.style.getPropertyValue('--color'),createdAt:new Date().toISOString()};

  busy=true;
  input.readOnly=true;
  if(!await persistNote(note)){ busy=false; input.readOnly=false; return; }
  if(innerWidth<=760 && !reduced.matches) jar.scrollIntoView({block:'center'});
  await fly(sheet,false,null,note);
  input.value='';
  input.oninput();
  input.readOnly=false;
  draw();
  jar.classList.add('shake');
  await pause(290);
  draw();
  await pause(380);
  jar.classList.remove('shake');
  busy=false;
};
function fill(card,note) {
  const body=document.createElement('div'), stamp=document.createElement('time');
  body.textContent=note.text;
  const date=new Date(note.createdAt);
  stamp.dateTime=note.createdAt;
  stamp.textContent='Written on '+date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+' at '+date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  card.style.setProperty('--color',note.color);
  card.replaceChildren(body,stamp);
}
async function pull() {
  if(busy || pending) return;
  if(!notes.length) return input.focus();
  busy=true;
  const options=notes.filter(note=>note!==current);
  current=options[Math.floor(Math.random()*options.length)];
  const card=$('#reader article');
  fill(card,current);
  $('#another').disabled=notes.length===1;
  if(!reader.open) {
    reader.showModal();
    const rect=card.getBoundingClientRect();
    reader.close();
    await fly(card,true,rect);
    reader.showModal();
  }
  reader.scrollTop=0;
  draw();
  if(!reduced.matches) card.animate([{transform:'scaleY(.15) rotate(-5deg)'},{transform:'none'}],{duration:350});
  busy=false;
}
jar.onclick=$('#another').onclick=pull;
async function closeReader() {
  if(busy || pending) return;
  busy=true;
  const card=$('#reader article');
  const rect=card.getBoundingClientRect();
  reader.close();
  await fly(card,false,rect);
  current=null;
  draw();
  busy=false;
}
reader.oncancel=e=>{e.preventDefault();closeReader()};
$('#back').onclick=closeReader;
$('#empty').onclick=()=>{
  if(busy || pending) return;
  const grid=$('#grid');
  grid.replaceChildren();
  for(const note of [...notes].reverse()){
    const card=document.createElement('article');
    card.className='paper';
    fill(card,note);
    grid.append(card);
  }
  if(!notes.length) grid.textContent='Your jar is empty.';
  $('#clear').disabled=!notes.length || !canClear();
  gallery.showModal();
  grid.scrollTop=0;
};
$('#returnAll').onclick=()=>gallery.close();
$('#clear').onclick=()=>confirmClear.showModal();
$('#cancel').onclick=()=>confirmClear.close();
$('#erase').onclick=async()=>{
  if(busy || pending) return;
  busy=true;
  const cleared=await persistNote(null);
  busy=false;
  if(!cleared) return;
  confirmClear.close();
  gallery.close();
  draw();
  input.focus();
};
