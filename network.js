// SPDX-License-Identifier: AGPL-3.0-only
// An illustration only. No peer discovery, file access or networking.
(() => {
  const page = document.getElementById('p2p')
  const el = id => document.getElementById('pn-' + id)
  const examples = [
    ['city','Game · 48 MB · Mara Okafor'],
    ['planet','Film · 96 MB · June Park'],
    ['turbine','Hardware · 24 MB · Sol Rivera']
  ]
  const canvas = page.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let shown = -1, running = false, amount = 0, peers = 3, last = 0, frame = 0
  const positions = [[276,215],[760,176],[618,630],[280,548],[828,498],[546,92]]
  const dot = (x,y,r,color) => {
    ctx.fillStyle=color
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  function orb(x,y,r,active,hub=false){
    const light=active?'#ffb27d':'#85defd'
    ctx.shadowColor=light;ctx.shadowBlur=r*.7
    dot(x,y,r,light);ctx.shadowBlur=0
    const g=ctx.createRadialGradient(x-r*.38,y-r*.45,1,x,y,r)
    g.addColorStop(0,active?'#fff2db':'#b0f3ff')
    g.addColorStop(.55,active?'#ff9d5c':'#337997')
    g.addColorStop(.94,active?'#ae4f29':'#0d3245')
    dot(x,y,r-2,g)
    ctx.strokeStyle=light;ctx.lineWidth=1.4
    ctx.beginPath();ctx.arc(x,y,r+10,0,2*Math.PI);ctx.stroke()
    if(hub){
      ctx.strokeStyle='#152e39';ctx.lineWidth=4;ctx.lineCap='round'
      ctx.strokeRect(x-18,y-14,36,24)
      ctx.beginPath();ctx.moveTo(x-24,y+16);ctx.lineTo(x+24,y+16);ctx.stroke()
    }
  }
  // Project a spherical lattice, keeping the far side dim.
  const vertices=Array.from({length:230},(_,i)=>{
    const z=1-(i+.5)/115, a=i*2.399963, r=Math.sqrt(1-z*z)
    return [r*Math.cos(a),r*Math.sin(a),z]
  })
  const edges=[]
  vertices.forEach(([x,y,z],i)=>vertices.slice(0,i).forEach(([u,v,w],j)=>{
    if(Math.hypot(x-u,y-v,z-w)<.29)edges.push([j,i])
  }))
  function draw(){
    ctx.clearRect(0,0,1100,780)
    const light=ctx.createRadialGradient(440,240,10,550,390,310)
    light.addColorStop(0,'#397a9580');light.addColorStop(.9,'#08222d99');light.addColorStop(1,'#64d2ff33')
    dot(550,390,310,light)
    const angle=motion.matches?0:amount*.03
    const points=vertices.map(([x,y,z])=>[550+310*(x*Math.cos(angle)+z*Math.sin(angle)),390+310*y,z*Math.cos(angle)-x*Math.sin(angle)])
    ctx.lineWidth=1.3
    for(const [i,j] of edges){
      const [x,y,z]=points[i],[u,v]=points[j]
      ctx.strokeStyle=z>0?'#8ddaff42':'#88cfee15'
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
    }
    points.forEach(([x,y,z])=>dot(x,y,z>0?3.3:1.7,z>0?'#a9e6ffc2':'#8ed1fb66'))
    ctx.strokeStyle='#86dbff70';ctx.lineWidth=1.6
    ctx.beginPath();ctx.ellipse(550,390,482,143,-.32,0,Math.PI*2);ctx.stroke()
    for(const [i,[x,y]] of positions.slice(0,peers).entries()){
      const a=(x+550)/2+(390-y)*.31,b=(y+390)/2+(x-550)*.31
      ctx.strokeStyle='#ffbf8ccc';ctx.lineWidth=3
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(a,b,550,390);ctx.stroke()
      if(running&&!motion.matches){
        const t=(amount/peers+i*.37)%1,k=1-t
        ctx.shadowColor='#ff9e58';ctx.shadowBlur=18
        dot(k*k*x+2*k*t*a+t*t*550,k*k*y+2*k*t*b+t*t*390,8,'#fff5da')
        ctx.shadowBlur=0
      }
      orb(x,y,18,true)
    }
    orb(550,390,43,amount===24,true)
  }
  function update(){
    const done=amount===24, n=Math.floor(amount)
    if(shown===n&&running){if(!motion.matches)draw();return}
    shown=running?n:-1
    el('percent').textContent=Math.floor(n/24*100)+'%'
    el('meter').value=n
    el('pieces').textContent=n+' of 24 pieces'
    el('count').textContent=peers+' sample peer'+(peers===1?'':'s')
    el('total').value=peers
    const status=done?'Copy complete':!peers?'Waiting for peers':running?'Receiving pieces':amount?'Paused':'Ready to receive'
    if(el('stage').textContent!==status)el('stage').textContent=status
    const label=done?'Replay demo':running?'Pause':amount?'Resume':'Start demo'
    if(el('play').textContent!==label)el('play').textContent=label
    el('play').disabled=!peers
    el('hint').textContent=done?'A real download would now be checked against the catalog fingerprint.':!peers?'Move the slider above zero to make a copy available.':'Change the number of peers to see how the speed changes.'
    draw()
  }
  function tick(time){
    if(!running||page.hidden)return
    if(last)amount=Math.min(24,amount+Math.min(time-last,200)*peers/1300)
    last=time
    if(amount===24||!peers)running=false
    update()
    if(running)frame=requestAnimationFrame(tick)
  }
  function pause(){
    cancelAnimationFrame(frame);running=false;last=0;update()
  }
  function reset(){
    amount=0;peers=3;el('range').value=3;pause()
  }
  el('reset').onclick=reset
  el('play').onclick=()=>{
    if(running)return pause()
    if(amount===24)amount=0
    if(!peers){update();el('range').focus();return}
    running=true;last=0;frame=requestAnimationFrame(tick)
  }
  el('range').oninput=e=>{
    shown=-1;peers=Number(e.target.value)
    if(!peers)pause()
    else update()
  }
  el('select').onchange=e=>{
    const [img,meta]=examples[e.target.selectedIndex]
    page.querySelector('.pn-work img').src='img/'+img+'.jpg'
    el('meta').textContent=meta;reset()
  }
  window.addEventListener('hashchange',()=>{if(page.hidden)pause()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()})
  motion.addEventListener('change',draw)
  reset()
})()
