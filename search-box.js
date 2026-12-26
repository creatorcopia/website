/* Creatorcopia search box. Put this line where you want the box to appear:
   <script src="https://creatorcopia.com/search-box.js" async></script>
   Options: data-theme="light" or "dark", data-label="your own heading".
   It sets no cookies and sends nothing until someone searches. AGPL-3.0. */
(()=>{
  const me=document.currentScript;if(!me)return;
  const base=new URL('.',me.src).href,dark=me.dataset.theme==='dark',box=document.createElement('div'),root=box.attachShadow({mode:'open'});
  root.innerHTML=`<style>
:host{all:initial;display:block;max-width:560px}form{font:16px/1.4 system-ui,sans-serif;background:${dark?'#0f3340':'#fff'};color:${dark?'#f3f7f8':'#08222d'};border:1px solid ${dark?'#2b5463':'#b9c8cd'};border-radius:10px;padding:18px}
label{display:block;font-weight:650;margin-bottom:10px}div{display:flex;gap:8px}input{flex:1;min-width:0;min-height:46px;box-sizing:border-box;padding:0 12px;font:inherit;color:inherit;background:${dark?'#08222d':'#fff'};border:1px solid ${dark?'#4b7b8b':'#6f868e'};border-radius:6px}
button{min-height:46px;padding:0 18px;font:650 16px system-ui,sans-serif;border:0;border-radius:6px;background:#ffb27d;color:#231007;cursor:pointer}p{margin:10px 0 0;font-size:14px}a{color:inherit}:focus-visible{outline:3px solid #1f8fb8;outline-offset:2px}
</style><form role="search"><label for="q"></label><div><input id="q" type="search" placeholder="Name an app you pay for"><button>Search</button></div><p>No ads, and nobody pays to be listed. From <a target="_blank" rel="noopener">Creatorcopia</a>.</p></form>`;
  root.querySelector('label').textContent=me.dataset.label||'Find the free version';
  root.querySelector('a').href=base;
  root.querySelector('form').onsubmit=e=>{e.preventDefault();const q=root.querySelector('input').value.trim();window.open(base+'#search'+(q?'/'+encodeURIComponent(q):''),'_blank','noopener')};
  me.after(box);
})();
