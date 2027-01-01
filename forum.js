// SPDX-License-Identifier: AGPL-3.0-only
window.initForum=({api,start})=>{
  const root=document.getElementById('forum-view')
  const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
  const stamp=v=>new Date(v).toLocaleString([],{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
  const profile=p=>'<a href="#maker/'+esc(p.handle)+'">'+esc(p.name)+' @'+esc(p.handle)+'</a>'
  const note=s=>{root.querySelector('[role=status]').textContent=s}
  let version=0,thread=null
  function editor(reply,options){
    return '<form id="forum-edit" class="cf-box" '+(reply?'':'hidden')+'>'+
      (reply?'':'<label>Category<select name="board">'+options+'</select></label><label>Discussion title<input name="title" required maxlength="120"></label>')+
      '<label>'+(reply?'Your reply':'Your post')+'<textarea name="body" rows="4" maxlength="4000" required></textarea></label>'+
      '<p>Anyone can read this, including visitors without an account.</p><button class="btn">'+(reply?'Post reply':'Publish discussion')+'</button></form>'
  }
  async function draw(){
    const ticket=++version
    const match=location.hash.match(/^#forum(?:\/(\d+))?(?:\?(.*))?$/)
    if(!match){root.replaceChildren();return}
    thread=match[1]?Number(match[1]):null
    const params=new URLSearchParams(match[2])
    root.innerHTML='<p role="status">Loading discussions…</p>'
    try{
      const data=await api('GET','/v1/forum'+(thread?'/'+thread:'?'+params))
      if(ticket!==version)return
      const options=data.boards.map(b=>'<option'+(params.get('board')===b?' selected':'')+'>'+esc(b)+'</option>').join('')
      const login='<button class="btn" data-login>Sign in with VeriLink to '+(thread?'reply':'post')+'</button>'
      let html=''
      if(thread){
        const first=data.posts[0]
        html='<a href="#forum">← All discussions</a><h1>'+esc(first.title)+'</h1><p class="forum-meta">'+esc(first.board)+' · Public discussion</p>'
        for(const p of data.posts){
          html+='<article class="cf-box" id="forum-post-'+p.id+'"><div class="forum-row">'+profile(p)+'<small>'+stamp(p.created)+'</small></div>'+
            '<p class="forum-copy">'+esc(p.body)+'</p><div class="forum-row">'+
            (!p.mine?'<a href="#community/inbox/'+p.member+'">'+(data.signed?'Send message':'Sign in to message')+'</a>':'')+
            (p.mine||data.moderate?'<button data-remove="'+p.id+'">Delete</button>':'')+'</div></article>'
        }
        html+=data.signed?editor(true,''):login
      }else{
        html='<div class="forum-row"><h1>Forum</h1>'+(data.signed?'<button class="btn" data-new>New discussion</button>':login)+'</div>'+
          '<p class="forum-meta">Public discussions · Most recent activity first</p>'+
          (data.signed?editor(false,options):'')+
          '<form id="forum-search" class="forum-row"><input type="search" name="q" maxlength="100" aria-label="Search discussions" placeholder="Search discussions and replies" value="'+esc(params.get('q')||'')+'"><select name="board" aria-label="Category"><option value="">All categories</option>'+options+'</select><button class="btn">Search</button></form>'
        for(const t of data.threads){
          html+='<article class="cf-box"><div class="forum-row"><span>'+esc(t.board)+'</span><small>'+stamp(t.activity)+'</small></div><h2><a href="#forum/'+t.id+'">'+esc(t.title)+'</a></h2><div class="forum-row">'+profile(t)+'<small>'+t.replies+' '+(t.replies===1?'reply':'replies')+'</small></div></article>'
        }
        if(!data.threads.length)html+='<div class="cf-box">'+(params.get('q')||params.get('board')?'No matches. <a href="#forum">View all discussions</a>':'No discussions yet. Start the first one.')+'</div>'
        for(const [show,page,label] of [[data.page,data.page-1,'Previous'],[data.more,data.page+1,'Next']]){
          if(show){params.set('page',page);html+='<a class="btn alt" href="#forum?'+esc(params)+'">'+label+'</a> '}
        }
      }
      root.innerHTML=html+'<p role="status"></p>'
    }catch(e){if(ticket===version){root.innerHTML='<a href="#forum">All discussions</a><p role="status"></p>';note(e.message)}}
  }
  root.onclick=async e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.hasAttribute('data-login'))return start(location.hash).catch(x=>note(x.message))
    if(b.hasAttribute('data-new')){
      const form=root.querySelector('#forum-edit')
      form.hidden=!form.hidden
      if(!form.hidden)form.elements.title.focus()
      return
    }
    if(!b.dataset.remove)return
    const id=Number(b.dataset.remove)
    if(!confirm(id===thread?'Delete this public discussion and all replies?':'Delete this reply?'))return
    b.disabled=true
    try{
      await api('DELETE','/v1/forum/'+id)
      if(thread===id)location.hash='forum'
      else draw()
    }catch(x){note(x.message);b.disabled=false}
  }
  root.onsubmit=async e=>{
    e.preventDefault()
    const f=e.target,values=Object.fromEntries(new FormData(f))
    if(f.id==='forum-search'){
      location.hash='forum?'+new URLSearchParams(values)
      return
    }
    const ticket=version
    e.submitter.disabled=true
    try{
      const r=await api('POST','/v1/forum',{...values,parent:thread})
      if(ticket!==version)return
      if(!thread)location.hash='forum/'+r.id
      else{await draw();document.getElementById('forum-post-'+r.id)?.scrollIntoView({block:'center'})}
    }catch(x){if(ticket===version)note(x.message)}
    finally{e.submitter.disabled=false}
  }
  addEventListener('hashchange',draw)
  addEventListener('cc-signed-out',draw)
  draw()
}
