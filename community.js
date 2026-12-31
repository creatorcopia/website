// SPDX-License-Identifier: AGPL-3.0-only
window.initCommunity=({api,start,signed})=>{
const $=id=>document.getElementById('cf-'+id)
const active=()=>location.hash==='#community'||location.hash.startsWith('#community/')
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const topics=()=>['All topics',...data.topics]
let data,filter='All topics',mine=false,last='',pending=false,replyTo=null
const drafts=new Map()
const say=text=>{$('note').textContent=text}
function avatar(name){
  return '<span class="cf-avatar" data-tone="'+(name.charCodeAt(0)%4)+'">'+esc(name.slice(0,1).toUpperCase())+'</span>'
}
function age(t){
  const mins=Math.floor((Date.now()-t)/60000)
  return mins<1?'Just now':mins<60?mins+'m ago':mins<1440?Math.floor(mins/60)+'h ago':new Date(t).toLocaleDateString()
}
function message(m){
  if(!m.body)return '<p>This post was deleted.</p>'
  return '<div class="cf-line cf-by">'+avatar(m.author)+'<a href="#maker/'+esc(m.handle)+'"><b>'+esc(m.author)+'</b></a>'+
    '<time datetime="'+new Date(m.created).toISOString()+'">'+age(m.created)+'</time>'+
    (m.parent?'':'<span class="cf-tag">'+esc(m.topic)+'</span>')+'</div>'+
    '<p class="cf-text">'+esc(m.body)+'</p>'+
    '<div class="cf-line cf-actions"><button data-id="'+m.id+'" data-do="'+(m.liked?'unlike':'like')+'" aria-pressed="'+!!m.liked+'">'+
    (m.liked?'♥ Liked':'♡ Like')+(m.likes?' · '+m.likes:'')+'</button>'+
    (!m.parent?'<button data-id="'+m.id+'" data-do="reply">Reply</button>':'')+
    (m.member&&!m.mine?'<button data-id="'+m.member+'" data-do="message">Message</button>':'')+
    (m.mine?'<button data-id="'+m.id+'" data-do="delete">Delete</button>':'')+'</div>'
}
function render(){
  const focus=document.activeElement
  const pos=focus?.id==='cf-answer'?[focus.selectionStart,focus.selectionEnd]:null
  const roots=data.messages.filter(m=>!m.parent)
  const threads=new Map()
  for(const m of data.messages)if(m.parent){
    if(!threads.has(m.parent))threads.set(m.parent,[])
    threads.get(m.parent).unshift(m)
  }
  const matches=(m,t)=>t==='All topics'||m.topic===t
  const visible=roots.filter(m=>!mine||m.mine&&m.body)
  $('filters').innerHTML=topics().map(t=>'<button aria-pressed="'+(filter===t)+'" data-topic="'+t+'">'+t+'<span>'+visible.filter(m=>matches(m,t)).length+'</span></button>').join('')
  $('mobile').value=filter
  $('own').setAttribute('aria-pressed',mine)
  $('all').setAttribute('aria-pressed',!mine)
  $('stream').innerHTML=visible.filter(m=>matches(m,filter)).map(m=>{
    const replies=threads.get(m.id)||[]
    return '<article class="cf-box">'+message(m)+
      (replies.length?'<div class="cf-thread">'+replies.map(r=>'<div>'+message(r)+'</div>').join('')+'</div>':'')+
      (replyTo===m.id&&m.body?'<form id="cf-reply"><textarea id="cf-answer" maxlength="1000" required rows="2" placeholder="Write a reply…" aria-label="Reply text">'+esc(drafts.get(m.id)||'')+'</textarea><div class="cf-line"><button type="button" data-do="cancel">Cancel</button><button class="btn">Send reply</button></div></form>':'')+'</article>'
  }).join('')||'<p class="cf-box">No posts here yet. Start a conversation above.</p>'
  if(pos&&$('answer')){$('answer').focus({preventScroll:true});$('answer').setSelectionRange(...pos)}
}
let generation=0
function badge(n){
  for(const id of ['badge','unread']){
    $(id).hidden=!n
    $(id).textContent=n>99?'99+':n||''
  }
  $('envelope').setAttribute('aria-label',n?'Messages, '+n+' unread':'Messages')
}
function reset(){
  generation++
  data=null;last='';person=null;replyTo=null
  drafts.clear();notes.clear();badge(0)
  if(dialog.open)dialog.close()
  for(const id of ['stream','people','log','name','note'])$(id).replaceChildren()
  $('line').value=$('body').value=''
  $('content').hidden=true
  $('entry').hidden=false
  $('live').textContent='Members only'
  $('inbox').disabled=true
}
async function sync(body){
  if(!signed()||!active())return false
  if(pending){
    if(!body)return
    await pending
    return sync(body)
  }
  const version=generation,peer=person
  pending=(async()=>{
    try{
      const result=await api(body?'POST':'GET','/v1/community'+(peer?'?peer='+peer:''),body)
      if(version!==generation||!signed()||!active())return false
      data=result
      const user=data.members.find(m=>m.id===data.me)
      $('name').textContent=memberLabel(user)
      $('me').textContent=user.name[0].toUpperCase()
      if(!$('topic').length){
        const options=ts=>ts.map(t=>'<option>'+esc(t)+'</option>').join('')
        $('topic').innerHTML=options(data.topics)
        $('mobile').innerHTML=options(topics())
      }
      $('content').hidden=false
      $('entry').hidden=true
      $('live').textContent='● Members only'
      paintInbox()
      const current=JSON.stringify(data.messages)
      if(current!==last){last=current;render()}
      return true
    }catch(e){
      if(version===generation&&signed()){
        $('live').textContent=e.message
        if(dialog.open)$('alert').textContent=e.message
        else say(e.message)
      }
      return false
    }
  })()
  try{return await pending}finally{pending=false}
}
$('body').oninput=()=>{$('count').textContent=$('body').value.length+' / 1000'}
async function send(e){
  e.preventDefault()
  const reply=e.target.id==='cf-reply',field=reply?$('answer'):$('body')
  if(!field.value.trim()){field.focus();return}
  const id=replyTo
  e.submitter.disabled=true
  const ok=await sync({action:reply?'reply':'post',text:field.value,topic:$('topic').value,id})
  e.submitter.disabled=false
  if(!ok)return
  if(reply){drafts.delete(id);replyTo=null}
  else{field.value='';$('body').oninput();filter='All topics';mine=false}
  say(reply?'Reply sent.':'Posted to Community.')
  render()
}
$('compose').onsubmit=send
$('stream').onsubmit=send
$('stream').oninput=e=>drafts.set(replyTo,e.target.value)
$('stream').onclick=async e=>{
  const b=e.target.closest('[data-do]')
  if(!b)return
  const action=b.dataset.do,id=Number(b.dataset.id)
  if(action==='message')return show(id)
  if(action==='reply'||action==='cancel'){
    replyTo=action==='reply'?id:null
    render();$('answer')?.focus();return
  }
  if(action==='delete'&&!confirm('Delete your message? Replies will stay visible.'))return
  b.disabled=true
  if(await sync({action,id}))say('')
  b.disabled=false
}
function choose(t){filter=t;if(t!=='All topics')$('topic').value=t;render()}
$('filters').onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.topic)}
$('mobile').onchange=e=>choose(e.target.value)
$('all').onclick=()=>{if(data){mine=false;render()}}
$('own').onclick=()=>{if(data){mine=true;render()}}
const dialog=$('dm'),notes=new Map()
let person=null,reading=false,threadKey=''
const memberLabel=m=>m.name+' @'+m.handle
const inbox='#community/inbox'
function show(id){location.hash=inbox+(id?'/'+id:'')}
function paintInbox(){
  const {me,direct,members,previews}=data
  badge(previews.reduce((n,d)=>n+d.unread,0))
  $('inbox').disabled=false
  if(!location.hash.startsWith(inbox))return
  if(!dialog.open)dialog.showModal()
  const other=members.find(m=>m.id===person&&m.id!==me)
  $('back').hidden=!person
  $('people').hidden=!!person
  $('chat').hidden=!other||other.blocked
  $('block').hidden=!other
  $('dm-title').textContent=other?memberLabel(other):'Messages'
  if(person&&!other){$('alert').textContent='This member is unavailable.';return}
  if(!other){
    const latest=new Map(previews.map(d=>[d.peer,d]))
    const people=members.filter(m=>m.id!==me).sort((a,b)=>(latest.get(b.id)?.id||0)-(latest.get(a.id)?.id||0))
    const html=people.map(m=>{
      const d=latest.get(m.id)
      return '<button data-person="'+m.id+'">'+avatar(m.name)+'<span><b>'+esc(memberLabel(m))+'</b><small>'+
        (m.blocked?'Blocked':d?(d.sender===me?'You · ':'')+esc(d.text):'Start a conversation')+'</small></span>'+
        (d?.unread?'<strong>'+d.unread+'</strong>':'')+'</button>'
    }).join('')||'<p>No other members are available yet.</p>'
    if(threadKey!==html){$('people').innerHTML=html;threadKey=html}
    return
  }
  $('block').textContent=other.blocked?'Unblock messages':'Block messages'
  if(other.blocked||data.peer!==person){$('log').replaceChildren();threadKey='';return}
  const log=$('log'),key=person+'-'+direct.at(-1)?.id
  if(threadKey!==key){
    const scroll=!threadKey||log.scrollHeight-log.scrollTop-log.clientHeight<60||direct.at(-1)?.sender===me
    threadKey=key
    log.innerHTML=direct.map(d=>'<div class="'+(d.sender===me?'dm-mine':'dm-theirs')+'">'+esc(d.text)+
      '<small>'+new Date(d.created).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'</small></div>').join('')||'<p>Start a conversation with '+esc(other.name)+'.</p>'
    if(scroll)log.scrollTop=log.scrollHeight
  }
  const incoming=direct.filter(d=>d.recipient===me&&!d.seen).at(-1)
  if(incoming&&!reading&&!document.hidden&&log.scrollHeight-log.scrollTop-log.clientHeight<60){
    reading=true
    const id=person
    setTimeout(async()=>{if(person===id&&dialog.open)await sync({action:'read',id,through:incoming.id});reading=false},0)
  }
}
$('log').onscroll=()=>{if(dialog.open&&data)paintInbox()}
$('inbox').onclick=()=>show(null)
$('back').onclick=()=>show(null)
$('close').onclick=()=>location.hash='community'
dialog.oncancel=e=>{e.preventDefault();location.hash='community'}
$('people').onclick=e=>{const row=e.target.closest('[data-person]');if(row)show(Number(row.dataset.person))}
$('block').onclick=async()=>{
  const blocked=data.members.find(m=>m.id===person)?.blocked
  if(!blocked&&!confirm('Stop this member from messaging you?'))return
  $('alert').textContent=''
  await sync({action:blocked?'unblock':'block',id:person})
}
$('login').onclick=()=>start(location.hash).catch(e=>$('live').textContent=e.message)
$('send').onsubmit=async e=>{
  e.preventDefault()
  const id=person,text=$('line').value
  if(!text.trim()||!id||e.submitter.disabled)return
  e.submitter.disabled=true
  const ok=await sync({action:'dm',id,text})
  e.submitter.disabled=false
  if(ok&&notes.get(id)===text)notes.delete(id)
  if(person!==id)return
  if(ok)$('alert').textContent=''
  if(ok&&$('line').value===text)$('line').value=''
  $('line').focus()
}
$('line').onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('send').requestSubmit($('send').querySelector('button'))}
}
async function poll(){
  if(document.hidden||!signed())return
  if(active())return sync()
  const version=generation
  try{
    const {count}=await api('GET','/v1/community/unread')
    if(version===generation&&signed())badge(count)
  }catch{}
}
async function route(){
  generation++
  if(person)notes.set(person,$('line').value)
  person=Number(location.hash.match(/^#community\/inbox\/(\d+)$/)?.[1])||null
  if(dialog.open&&!location.hash.startsWith(inbox))dialog.close()
  $('line').value=notes.get(person)||''
  $('alert').textContent=''
  $('log').replaceChildren()
  threadKey=''
  if(!signed()){reset();return}
  if(pending)await pending
  await poll()
}
addEventListener('cc-signed-out',reset)
addEventListener('hashchange',route)
document.addEventListener('visibilitychange',poll)
setInterval(()=>{if(active())poll()},4000)
setInterval(()=>{if(!active())poll()},30000)
setInterval(()=>{if(active())$('stream').querySelectorAll('time').forEach(t=>t.textContent=age(Date.parse(t.dateTime)))},30000)
route()
}
