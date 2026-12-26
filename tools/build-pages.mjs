// Writes the guide pages, the start page and the sitemap from the catalog. Run: node tools/build-pages.mjs
import {readFileSync,writeFileSync,readdirSync,unlinkSync} from 'node:fs';
const at=p=>new URL('../'+p,import.meta.url),load=f=>JSON.parse(readFileSync(at(`catalog/${f}.json`),'utf8'));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SITE='https://creatorcopia.com',DIR='free-alternative-to',{guides,updated}=load('alternatives'),works=Object.fromEntries(load('open-software').works.map(w=>[w.id,w])),by=Object.fromEntries(guides.map(g=>[g.slug,g]));
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1),day=new Date(updated+'T12:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const names=g=>g.picks.map(p=>{if(!works[p.id])throw Error(`${g.slug}: no work called ${p.id}`);return works[p.id].title});
const link=s=>{if(!by[s])throw Error('no guide called '+s);return `<li><a href="/${DIR}/${s}">${esc(by[s].name)}</a></li>`};
const search=`<div class="box"><h2>Look for something else</h2><p>Name an app you pay for. The search runs on your own device, and nobody can pay to be higher.</p><form class="find" id="f" role="search"><input type="search" id="q" aria-label="Search for free and open works" placeholder="Try excel or spotify"><button class="btn">Search</button></form><noscript><p>Search needs JavaScript. <a href="/${DIR}/">See every guide</a>.</p></noscript></div>
<script>document.getElementById('f').onsubmit=e=>{e.preventDefault();location.href='/#search/'+encodeURIComponent(document.getElementById('q').value.trim())}</script>`;
const page=(path,title,desc,body)=>`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/img/social.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo/icon.svg" type="image/svg+xml"><link rel="search" type="application/opensearchdescription+xml" title="Creatorcopia" href="/opensearch.xml"><link rel="stylesheet" href="/${DIR}/guide.css">
</head>
<body>
<header><div class="wrap"><a class="logo" href="/"><img src="/logo/mark-on-dark.svg" width="42" height="37" alt="">Creatorcopia</a><nav aria-label="Main"><a href="/#search">Search</a><a href="/${DIR}/">Free alternatives</a><a href="/start">Start here instead</a></nav></div></header>
<main class="wrap">
${body}
</main>
<footer><div class="wrap">Creatorcopia is an open, non-commercial commons. No ads, no paid placement and no affiliate links. <a href="https://github.com/creatorcopia/website" rel="noopener">See the code</a>.</div></footer>
</body>
</html>
`;
for(const f of readdirSync(at(DIR)))if(f.endsWith('.html'))unlinkSync(at(`${DIR}/${f}`));
for(const g of guides){
  const n=names(g),many=g.picks.length>1;
  writeFileSync(at(`${DIR}/${g.slug}.html`),page(`/${DIR}/${g.slug}`,`Free ${many?'alternatives':'alternative'} to ${g.name}: ${list(n)}`,`${g.answer.split('. ').slice(0,2).join('. ').replace(/\.?$/,'.')} What each one does well, what you give up and how to move your files.`,
`<h1>Free and open ${many?'alternatives':'alternative'} to ${esc(g.name)}</h1>
<p class="answer">${esc(g.answer)}</p>
<h2>${many?'Your choices':'What to expect'}</h2>
${g.picks.map(p=>{const w=works[p.id];return `<section class="pick"><h3>${esc(w.title)}</h3><p class="m">${esc((w.runs||[]).join(', '))} · Free and open source, ${esc(w.license)}</p><dl><div><dt>Good for</dt><dd>${esc(p.good)}</dd></div><div><dt>What you give up</dt><dd>${esc(p.miss)}</dd></div><div class="host"><dt>Who runs it, and can it cost you?</dt><dd>${esc(p.host||'You do. It runs on your own computer, with no account and no bill.')}</dd></div></dl><a class="btn" href="${esc(w.home)}" target="_blank" rel="noopener noreferrer">Go to the ${esc(w.title)} website</a></section>`}).join('\n')}
<h2>Moving your files</h2><p>${esc(g.move)}</p>
<h2>When to stay with ${esc(g.name)}</h2><p>${esc(g.stay)}</p>
<h2>Other ways out</h2><ul class="links">${g.related.map(link).join('')}</ul>
${search}
<p class="fine">Written ${day} from public information about each program, not from side-by-side testing. Programs change, so check the official website before you decide. Found a mistake? <a href="https://github.com/creatorcopia/website/issues/new?title=${encodeURIComponent('Fix: '+g.name)}" rel="noopener">Tell us</a>. Product names belong to their owners, and Creatorcopia is not connected to any of them.</p>`));
}
const groups=[['Photos, design and video',['photoshop','lightroom','illustrator','indesign','premiere-pro','adobe-animate','snagit']],['Office and notes',['microsoft-office','outlook','onenote','evernote','adobe-acrobat','visio']],['Money, files and passwords',['quickbooks','quicken','dropbox','lastpass']],['Music, games and 3D',['fl-studio','pro-tools','unity','maya']],['Engineering, maps and data',['autocad','solidworks','arcgis','matlab','spss']],['The big front doors',['google-chrome','youtube','twitter','zoom']]];
const listed=groups.flatMap(g=>g[1]);for(const g of guides)if(!listed.includes(g.slug))throw Error(g.slug+' is not in a group');
writeFileSync(at(`${DIR}/index.html`),page(`/${DIR}/`,'Free and open alternatives to the apps you pay for','Plain answers on what to use instead of Photoshop, Microsoft Office, QuickBooks and more. No ads, no paid placement and no affiliate links.',
`<h1>Find the free version</h1><p class="answer">Plain answers on what to use instead, what you give up and how to move your files. Nobody paid to be on these pages.</p>
<div class="box"><h2>Before you leave, check who hosts it</h2><p>Free software and free hosting are different things. The program can cost nothing while the company storing your files sends a bill. There are three kinds:</p><ul class="kinds"><li><b>It runs on your device.</b> Nobody can raise the price or shut you out. You look after your own backups.</li><li><b>Someone else hosts it.</b> You may pay a company, and that can be worth it. The difference from a locked service is that you can move to another host, or run it yourself.</li><li><b>You host it.</b> You have the most control. You also pay for the server and do the upkeep.</li></ul><p>A paid host is not a trap by itself. Being unable to leave is. Before you sign up, ask three things: Can I export everything? Can another company run the same software? What happens to my files if I stop paying?</p></div>
${groups.map(([t,s])=>`<h2>${t}</h2><ul class="links">${s.map(link).join('')}</ul>`).join('\n')}
${search}`));
const code='<script src="https://creatorcopia.com/search-box.js" async></script>';
writeFileSync(at('start.html'),page('/start','Start your searches somewhere else','Add Creatorcopia search to your browser, or put the search box on your own website with one line.',
`<h1>Start your searches somewhere else</h1><p class="answer">Most people begin wherever their browser sends them. You can change that in about a minute, and you can give other people a new place to start too.</p>
<h2>Add it to your browser</h2><p>After this, type <b>cc</b> in the address bar, press Tab, then type what you want. Your usual search engine stays as it is.</p>
<h3 style="margin-top:26px">Chrome, Edge or Brave on a computer</h3><ol class="steps"><li>Open Settings and search the settings page for <b>site search</b>.</li><li>Choose to manage search engines, then press <b>Add</b> next to site search.</li><li>For the name, type <b>Creatorcopia</b>. For the shortcut, type <b>cc</b>.</li><li>For the web address, paste this line and save:</li></ol><pre>https://creatorcopia.com/#search/%s</pre>
<h3 style="margin-top:26px">Firefox on a computer</h3><ol class="steps"><li>Open Settings and choose <b>Search</b>.</li><li>Find the list of search shortcuts and look for an <b>Add</b> button. Older versions may not have one.</li><li>Use the same name, shortcut and address as above.</li></ol>
<h3 style="margin-top:26px">On a phone</h3><p>Open <a href="/#search">the search page</a>, open the share or menu button, and choose <b>Add to Home Screen</b>.</p>
<h2>Put the box on your own website</h2><p>Paste this one line where you want the search box. It's free for schools, libraries, repair shops, clubs and anyone else.</p><pre>${esc(code)}</pre><p>For a dark page, add <b>data-theme="dark"</b> inside the tag. To change the heading, add <b>data-label="Your words"</b>.</p><p>This is the box:</p><div style="margin-top:18px"><script src="/search-box.js" data-theme="dark" async></script></div>
<p style="margin-top:22px">It sets no cookies and sends nothing until someone searches. The search opens in a new tab.</p>
<h2>Run the whole thing yourself</h2><p>You don't need us at all. The search, the guides and the catalog are in <a href="https://github.com/creatorcopia/website" rel="noopener">one public folder</a>. Copy it, change the list to suit your town, your class or your trade, and put it on your own site. The code is under the AGPL, so if you change it and put it online, share your version too.</p>`));
const urls=['/','/start',`/${DIR}/`,...guides.map(g=>`/${DIR}/${g.slug}`)];
writeFileSync(at('sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`  <url><loc>${SITE}${u}</loc><lastmod>${updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`${guides.length} guides, ${urls.length} addresses in the sitemap`);
