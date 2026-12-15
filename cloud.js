'use strict';
const account=$('#account');
let db, user, active, jars=[], pending=false, version=0;
const statusText = text => $('#status').textContent=text;
const localNotes = () => JSON.parse(localStorage.getItem(key)||'[]');
const canClear = () => !active || active.owner_id===user?.id;
function check(result) {
  if(result.error) throw result.error;
  return result.data;
}
function emailAt(id) {
  const field=$(id);
  if(!field.value.trim() || !field.reportValidity()) throw Error('Enter a valid email address.');
  return field.value.trim().toLowerCase();
}
function resetLocal() {
  version++;
  user=active=null;
  jars=[];
  notes=localNotes();
  current=null;
  for(const d of [reader,gallery,confirmClear]) d.close();
  $('#grid').replaceChildren();
  $('#reader article').replaceChildren();
  $('#signed').hidden=true;
  $('#guestActions').hidden=false;
  $('#chooseJar').replaceChildren();
  $('#members').replaceChildren();
  $('#memberId').textContent='';
  $('#issued').hidden=true;
  account.querySelectorAll('input').forEach(field=>field.value='');
  $('#login').hidden=false;
  $('#jars').textContent='My jars';
  $('#confirmClear p').textContent='This permanently clears the jar on this browser.';
  statusText('Sign in to save memories across devices.');
  draw();
}
async function run(fn) {
  if(pending || busy) return;
  pending=true;
  account.querySelectorAll('button,select,input').forEach(item=>item.disabled=true);
  try {await fn();}
  catch(e){statusText(e.message || 'Could not connect. Try again.');}
  finally{
    pending=false;
    account.querySelectorAll('button,select,input').forEach(item=>item.disabled=false);
    $('#chooseJar').value=active?.id||'';
  }
}
account.oncancel=e=>{if(pending)e.preventDefault()};
$('#dismiss').onclick=()=>account.close();
$('#jars').onclick=()=>{
  if(busy || pending) return;
  account.showModal();
  if(user) run(()=>loadJars(active?.id||''));
};
function row(note,target) {
  return {jar_id:target,body:note.text,created_at:note.createdAt,color:note.color,shape:note.shape||'star'};
}
async function readNotes(id) {
  const list=[];
  for(let offset=0;;offset+=500) {
    const rows=check(await db.from('mj_notes').select('body,color,shape,created_at')
      .eq('jar_id',id).order('created_at').order('id').range(offset,offset+499));
    for(const r of rows) list.push({text:r.body,color:r.color,shape:r.shape,createdAt:r.created_at});
    if(rows.length<500) return list;
  }
}
async function persistNote(note) {
  if(!active) return save(note?[...notes,note]:[]);
  const target=active.id;
  try {
    if(note) check(await db.from('mj_notes').insert(row(note,target)).select('id').single());
    else {
      if(!canClear()) return false;
      check(await db.from('mj_notes').delete().eq('jar_id',target));
    }
    if(active?.id!==target) return false;
    version++;
    notes=note?[...notes,note]:[];
    return true;
  } catch {
    alert('Cloud update failed. Check your connection and jar access. Your changes have not been confirmed.');
    return false;
  }
}
function describe(){
  const label=active?active.name:'This browser';
  $('#jars').textContent=label+' ▾';
  $('#jars').title='My jars · '+label;
  statusText(user.email+' · '+(!active?'Only saved on this browser':active.personal?'Private cloud jar':canClear()?'Shared jar · Owner':'Shared jar · Read and add'));
  $('#confirmClear p').textContent=active?'This permanently deletes every memory in “'+label+'” across all devices for everyone with access.':'This permanently clears the jar on this browser.';
}
async function choose(id) {
  const target=jars.find(j=>j.id===id);
  const stamp=++version;
  const list=target?await readNotes(target.id):localNotes();
  if(stamp!==version || !user) return;
  active=target;
  notes=list;
  current=null;
  draw();
  describe();
  $('#personal').hidden=!active?.personal;
  $('#manage').hidden=!active || active.personal || !canClear();
  $('#members').replaceChildren();
  $('#issued').hidden=true;
  $('#inviteCode').value='';
  $('#chooseJar').value=id;
  if(!$('#manage').hidden) {
    const members=check(await db.from('mj_access').select('member_id').eq('jar_id',id));
    for(const m of members) {
      const remove=document.createElement('button');
      remove.textContent='Remove access · '+m.member_id.slice(0,8);
      remove.onclick=()=>run(async()=>{
        check(await db.from('mj_access').delete().eq('jar_id',id).eq('member_id',m.member_id));
        await choose(id);
      });
      $('#members').append(remove);
    }
  }
}
async function loadJars(id) {
  const fetchList=async()=>check(await db.from('mj_jars').select('*').order('name'));
  jars=await fetchList();
  if(!jars.some(j=>j.personal)) {
    const result=await db.from('mj_jars').insert({name:'Private jar',personal:true});
    if(result.error?.code!=='23505') check(result);
    jars=await fetchList();
  }
  const home=jars.find(j=>j.personal);
  $('#chooseJar').replaceChildren(new Option('This browser only',''));
  for(const j of jars) $('#chooseJar').add(new Option(j.name+(j.owner_id===user.id?'':' · Friend’s jar'),j.id));
  await choose(id===''?'':jars.find(j=>j.id===id)?.id||home.id);
}
async function start(session) {
  user=session.user;
  $('#login').hidden=true;
  $('#signed').hidden=false;
  $('#guestActions').hidden=true;
  $('#memberId').textContent=user.id.slice(0,8);
  $('#password').value='';
  await loadJars();
}
$('#guest').onclick=()=>account.close();
account.onclose=()=>{
  for(const id of ['password','newPassword','inviteCode','joinCode']) $('#'+id).value='';
  $('#issued').hidden=true;
};
function strongPassword(field){
  if(field.value.length<12) throw Error('Use at least 12 characters.');
  return field.value;
}
function authenticate(create){
  return run(async()=>{
    const email=emailAt('#email');
    const password=create?strongPassword($('#password')):$('#password').value;
    if(!password) throw Error('Enter your password.');
    statusText(create?'Creating your account…':'Signing in…');
    const data=check(await (create?db.auth.signUp({email,password}):db.auth.signInWithPassword({email,password})));
    if(!data.session) throw Error('No session yet. Check your email for confirmation or sign in with an existing account.');
    await start(data.session);
  });
}
$('#signin').onclick=()=>authenticate(false);
$('#signup').onclick=()=>authenticate(true);
$('#password').onkeydown=e=>{if(e.key==='Enter') authenticate(false)};
$('#changePassword').onclick=()=>run(async()=>{
  check(await db.auth.updateUser({password:strongPassword($('#newPassword'))}));
  $('#newPassword').value='';
  statusText('Password saved.');
});
$('#logout').onclick=()=>run(async()=>{
  check(await db.auth.signOut({scope:'local'}));
  resetLocal();
});
$('#refresh').onclick=()=>run(()=>loadJars(active?.id));
$('#chooseJar').onchange=e=>run(()=>choose(e.target.value));
$('#createJar').onclick=()=>run(async()=>{
  const name=$('#jarName').value.trim();
  if(!name) throw Error('Give your shared jar a name.');
  const created=check(await db.from('mj_jars').insert({name}).select().single());
  $('#jarName').value='';
  await loadJars(created.id);
});
$('#issue').onclick=()=>run(async()=>{
  $('#inviteCode').value=check(await db.rpc('mj_invite',{target:active.id,cancel_only:false}));
  $('#issued').hidden=false;
  statusText('Send your friend the website address and this single-use code.');
});
$('#copyCode').onclick=async()=>{
  try {await navigator.clipboard.writeText($('#inviteCode').value); statusText('Code copied.');}
  catch {$('#inviteCode').select();statusText('Copy the selected code.');}
};
$('#cancelInvite').onclick=()=>run(async()=>{
  check(await db.rpc('mj_invite',{target:active.id,cancel_only:true}));
  $('#issued').hidden=true;
  $('#inviteCode').value='';
  statusText('No unused invitation remains.');
});
$('#join').onclick=()=>run(async()=>{
  const token=$('#joinCode').value.trim();
  if(!/^[a-f0-9]{32}$/i.test(token)) throw Error('Paste the full invitation code.');
  const id=check(await db.rpc('mj_join',{token}));
  $('#joinCode').value='';
  await loadJars(id);
});
$('#importNotes').onclick=()=>run(()=>importPrivate(localNotes()));
async function importPrivate(list){
  if(!active?.personal) return;
  const rows=list.map(n=>row(n,active.id));
  if(rows.length) check(await db.from('mj_notes').upsert(rows,{onConflict:'jar_id,created_at,body',ignoreDuplicates:true}));
  await choose(active.id);
  statusText('Local memories copied to your private jar. Duplicates skipped.');
}

async function sync() {
  if(!active || document.hidden || busy || pending || $('dialog[open]')) return;
  const stamp=version;
  try {
    const target=active.id;
    const list=await readNotes(target);
    if(stamp!==version || busy || pending || $('dialog[open]')) return;
    if(JSON.stringify(notes)!==JSON.stringify(list)){notes=list;draw();}
    $('#jars').textContent=active.name+' ▾';
  } catch {if(stamp===version) $('#jars').textContent='Sync paused';}
}
async function connect() {
  statusText('Cloud access needs a configured website. Local notes stay on this browser.');
  if(location.protocol==='file:') return;
  const config=await (await fetch('/api/config')).json();
  if(!config.url || !config.key) return;
  await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.onload=resolve;script.onerror=reject;
    script.src='supabase.js';document.head.append(script);
  });
  db=window.supabase.createClient(config.url,config.key);
  $('#login').hidden=false;
  statusText('Sign in to save memories across devices.');
  db.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT' || (user && session && session.user.id!==user.id)) resetLocal();
  });
  const {session}=check(await db.auth.getSession());
  if(session && !busy && !input.value && !$('dialog[open]')) await run(()=>start(session));
  setInterval(sync,20000);
  window.addEventListener('focus',sync);
}
connect().catch(()=>statusText('Cloud unavailable. Reload to retry. Local notes stay on this browser.'));
$('#backup').onclick=()=>{
  const link=document.createElement('a');
  link.download='memory-jar-local.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify(localNotes())],{type:'application/json'}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
};
$('#backupFile').onchange=()=>run(async()=>{
  const picker=$('#backupFile');
  const file=picker.files[0];
  picker.value='';
  if(!file || !active?.personal) return;
  if(file.size>10000000) throw Error('Choose a backup under 10 MB.');
  const list=JSON.parse(await file.text());
  if(!Array.isArray(list) || !list.every(n=>n && typeof n.text==='string' && n.text.trim() && n.text.length<=500 &&
    Object.values(palette).includes(n.color) && Number.isFinite(Date.parse(n.createdAt)) &&
    (!n.shape || Object.hasOwn(shapes,n.shape)))) throw Error('Invalid Memory Jar backup.');
  if(!confirm('Copy '+list.length+' memories into your private cloud jar?')) return;
  await importPrivate(list);
});

