// Checks the catalog files against RECORD.md. Run: node tools/check.mjs
import {readFileSync} from 'node:fs';
const KINDS=['Software','Game','Film','Music','Hardware','Art','Writing'],RUNS=['Windows','Mac','Linux','Android','iPhone','Web'];
const KNOWN=['id','title','maker','kind','about','license','home','source','version','runs','similar','tags','from','files','help','key','sig'],SKILLS=['Code','Design','Art','3D','Sound','Writing','Translation','Testing'];
const url=u=>{try{return ['http:','https:'].includes(new URL(u).protocol)}catch{return false}};
let bad=0;
for(const name of ['works','open-software']){
  const own=name==='works',c=JSON.parse(readFileSync(new URL(`../catalog/${name}.json`,import.meta.url),'utf8')),seen=new Set();
  const say=(w,m)=>{bad++;console.error(`${name}.json, ${w.id||w.title||'unnamed'}: ${m}`)};
  if(c.format!==1)say({id:'file'},'format must be 1');
  for(const w of c.works){
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.id||''))say(w,'id needs lowercase letters, numbers and dashes');
    if(seen.has(w.id))say(w,'id is used twice');seen.add(w.id);
    for(const k of ['title','about','license'])if(typeof w[k]!=='string'||!w[k].trim())say(w,`${k} is missing`);
    if((w.about||'').length>300)say(w,'about is over 300 characters');
    if(!KINDS.includes(w.kind))say(w,'kind is not on the list');
    if(!url(w.home))say(w,'home must be a web address');
    if(w.source!==undefined&&!url(w.source))say(w,'source must be a web address');
    if(own&&!w.maker)say(w,'maker is missing');
    if(own&&['Software','Game'].includes(w.kind)){if(!w.source)say(w,'source is missing');if(!/^(AGPL|MPL)/.test(w.license))say(w,'software and games use the AGPL or MPL')}
    for(const k of ['runs','similar','tags','from'])if(w[k]!==undefined&&!(Array.isArray(w[k])&&w[k].every(x=>typeof x==='string')))say(w,`${k} must be a list of words`);
    if((w.runs||[]).some(x=>!RUNS.includes(x)))say(w,'runs has a name that is not on the list');
    if((w.tags||[]).length>14)say(w,'more than 14 tags');
    for(const f of w.files||[])if(!(url(f.url)||/^magnet:\?/.test(f.magnet||''))||!/^[0-9a-f]{64}$/.test(f.sha256||''))say(w,'each file needs a url or magnet link and a sha256');
    if(w.help!==undefined&&!Array.isArray(w.help))say(w,'help must be a list');
    else for(const h of w.help||[]){if(!SKILLS.includes(h.skill))say(w,'help has a skill that is not on the list');if(typeof h.need!=='string'||!h.need.trim()||h.need.length>80)say(w,'each help line needs a need, up to 80 characters');if(h.more!==undefined&&(typeof h.more!=='string'||h.more.length>200))say(w,'more is text up to 200 characters')}
    for(const k of Object.keys(w))if(!KNOWN.includes(k))console.warn(`${name}.json, ${w.id}: "${k}" is not in the format`);
  }
  console.log(`${name}.json: ${c.works.length} records`);
}
if(bad){console.error(`${bad} problem${bad===1?'':'s'} to fix`);process.exit(1)}
console.log('All good');
