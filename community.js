// SPDX-License-Identifier: AGPL-3.0-only
;(()=>{
const $=id=>document.getElementById('cf-'+id)
const active=()=>location.hash==='#community'
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const topics=()=>['All topics',...data.topics]
let data,filter='All topics',mine=false,key,last='',pending=false,replyTo=null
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
  return '<div class="cf-line cf-by">'+avatar(m.author)+'<b>'+esc(m.author)+'</b>'+
    (m.sample?'<small>Sample</small>':'')+'<time datetime="'+new Date(m.created).toISOString()+'">'+age(m.created)+'</time>'+
    (m.parent?'':'<span class="cf-tag">'+esc(m.topic)+'</span>')+'</div>'+
    '<p class="cf-text">'+esc(m.body)+'</p>'+
    (m.sample&&m.id===3?'<img class="cf-art" src="img/dunes.jpg" alt="A lone figure and a mirrored sphere in the dunes">':'')+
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
async function sync(body){
  if(pending){
    if(!body)return
    await pending
    return sync(body)
  }
  pending=(async()=>{
    try{
      if(!key){
        key=localStorage.getItem('cc_feed_key')||crypto.randomUUID()
        localStorage.setItem('cc_feed_key',key)
        $('name').value=localStorage.getItem('cc_feed_name')||''
        identity()
      }
      const r=await fetch('/api/community',{method:body?'POST':'GET',headers:{'X-Community':key},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)})
      if(!r.ok)throw Error()
      data=await r.json()
      if(!$('topic').length){
        const options=ts=>ts.map(t=>'<option>'+t+'</option>').join('')
        $('topic').innerHTML=options(data.topics)
        $('mobile').innerHTML=options(topics())
      }
      $('live').textContent='● Live on this laptop'
      paintInbox()
      const current=JSON.stringify(data.messages)
      if(current!==last){last=current;render()}
      return true
    }catch{
      $('live').textContent='Connection unavailable'
      if(body)say('Could not save. Check the community window and try again.')
      return false
    }
  })()
  try{return await pending}finally{pending=false}
}
function identity(){
  $('me').textContent=($('name').value.trim()[0]||'Y').toUpperCase()
}
$('name').oninput=identity
$('body').oninput=()=>{$('count').textContent=$('body').value.length+' / 1000'}
async function send(e){
  e.preventDefault()
  const reply=e.target.id==='cf-reply',field=reply?$('answer'):$('body'),author=$('name').value.trim()
  if(!author){say('Enter a display name above to join in.');$('name').focus();return}
  if(!field.value.trim()){field.focus();return}
  const id=replyTo
  e.submitter.disabled=true
  const ok=await sync({action:reply?'reply':'post',author,text:field.value,topic:$('topic').value,id})
  e.submitter.disabled=false
  if(!ok)return
  localStorage.setItem('cc_feed_name',author)
  if(reply){drafts.delete(id);replyTo=null}
  else{field.value='';$('body').oninput();filter='All topics';mine=false}
  say(reply?'Reply sent.':'Posted to the local feed.')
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
const memberLabel=m=>m.name+' #'+m.id
function show(id){
  if(person)notes.set(person,$('line').value)
  person=id
  $('line').value=notes.get(id)||''
  $('alert').textContent=''
  $('alias').value=$('name').value
  threadKey=''
  if(!dialog.open)dialog.showModal()
  paintInbox()
  if(!data.me)$('alias').focus()
  else if(person)$('line').focus()
}
function paintInbox(){
  const {me,direct,members}=data
  const unread=direct.filter(d=>d.recipient===me&&!d.seen)
  $('inbox').disabled=false
  $('unread').hidden=!unread.length
  $('unread').textContent=unread.length||''
  if(!dialog.open)return
  const other=members.find(m=>m.id===person)
  $('join').hidden=!!me
  $('back').hidden=!other
  $('people').hidden=!!other||!me
  $('chat').hidden=!other||!me
  $('dm-title').textContent=other?memberLabel(other):'Messages'
  if(!me)return
  if(!other){
    const latest=new Map(),counts=new Map()
    for(const d of direct)latest.set(d.sender===me?d.recipient:d.sender,d)
    for(const d of unread)counts.set(d.sender,(counts.get(d.sender)||0)+1)
    const people=members.filter(m=>m.id!==me).sort((a,b)=>(latest.get(b.id)?.id||0)-(latest.get(a.id)?.id||0))
    $('people').innerHTML='<small>Messaging as '+esc(memberLabel(members.find(m=>m.id===me)))+'</small>'+
      (people.map(m=>{
        const d=latest.get(m.id)
        return '<button data-person="'+m.id+'">'+avatar(m.name)+'<span><b>'+esc(memberLabel(m))+'</b><small>'+
          (d?(d.sender===me?'You · ':'')+esc(d.text):'Start a conversation')+'</small></span>'+
          (counts.has(m.id)?'<strong>'+counts.get(m.id)+'</strong>':'')+'</button>'
      }).join('')||'<p>No other members yet. Open the feed in a private window and join Messages with a second name.</p>')
    return
  }
  const thread=direct.filter(d=>d.sender===person||d.recipient===person)
  const log=$('log'),key=person+'-'+thread.at(-1)?.id
  if(threadKey!==key){
    const scroll=!threadKey||log.scrollHeight-log.scrollTop-log.clientHeight<60||thread.at(-1)?.sender===me
    threadKey=key
    log.innerHTML=thread.map(d=>'<div class="'+(d.sender===me?'dm-mine':'dm-theirs')+'">'+esc(d.text)+
      '<small>'+new Date(d.created).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'</small></div>').join('')||'<p>Start a conversation with '+esc(other.name)+'.</p>'
    if(scroll)log.scrollTop=log.scrollHeight
  }
  const incoming=unread.filter(d=>d.sender===person).at(-1)
  if(incoming&&!reading&&!document.hidden&&log.scrollHeight-log.scrollTop-log.clientHeight<60){
    reading=true
    const id=person
    setTimeout(async()=>{await sync({action:'read',id,through:incoming.id});reading=false},0)
  }
}
$('log').onscroll=()=>{if(dialog.open)paintInbox()}
$('inbox').onclick=()=>show(null)
$('back').onclick=()=>show(null)
$('close').onclick=()=>dialog.close()
dialog.onclose=()=>{if(person)notes.set(person,$('line').value);person=null}
$('people').onclick=e=>{const row=e.target.closest('[data-person]');if(row)show(Number(row.dataset.person))}
$('join').onsubmit=async e=>{
  e.preventDefault()
  const author=$('alias').value.trim()
  if(!author)return
  e.submitter.disabled=true
  if(await sync({action:'join',author})){
    $('name').value=author;identity();localStorage.setItem('cc_feed_name',author)
    if(person)$('line').focus()
  }else $('alert').textContent='Could not join. Please try again.'
  e.submitter.disabled=false
}
$('send').onsubmit=async e=>{
  e.preventDefault()
  const id=person,text=$('line').value
  if(!text.trim()||!id||e.submitter.disabled)return
  e.submitter.disabled=true
  const ok=await sync({action:'dm',id,text})
  e.submitter.disabled=false
  if(ok&&notes.get(id)===text)notes.delete(id)
  if(person!==id)return
  $('alert').textContent=ok?'':'Could not send. Please try again.'
  if(ok&&$('line').value===text)$('line').value=''
  $('line').focus()
}
$('line').onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('send').requestSubmit($('send').querySelector('button'))}
}
addEventListener('hashchange',()=>{if(!active())dialog.close()})
function poll(){if(active()&&!document.hidden)sync()}
addEventListener('hashchange',poll)
document.addEventListener('visibilitychange',poll)
setInterval(poll,2000)
setInterval(()=>{if(active())$('stream').querySelectorAll('time').forEach(t=>t.textContent=age(Date.parse(t.dateTime)))},30000)
poll()
})()
