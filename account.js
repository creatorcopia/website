/* Creatorcopia accounts. People sign in with VeriLink, and the accounts server keeps their page.
   Copyright (C) 2026 Creatorcopia contributors. License: AGPL-3.0-or-later.
   Both settings are public and safe to share. Never put a client secret in this file. */
(() => {
const VERILINK = 'https://app.veri-link.com', CLIENT_ID = 'vl_HZodjQgGgXYqVnkV87NZYS_o';
const API = 'https://accounts-production-934d9293.up.railway.app'; // the accounts server's address, without a slash at the end

const $ = i => document.getElementById(i), box = $('acct'), eg = $('eg'), mk = $('maker'), HOME = location.origin + '/';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const href = u => /^https?:\/\//.test(u || '') ? esc(u) : '#';
const KEY = 'cc_token', FLOW = 'cc_flow';
const mem = {}, kept = (store, k, v) => { try { const s = window[store]; if (v === undefined) return s.getItem(k); v === null ? s.removeItem(k) : s.setItem(k, v); } catch { if (v === undefined) return mem[k] ?? null; mem[k] = v; } };
let token = kept('localStorage', KEY), me = null, note = '';

/* ---- talking to the server ---- */
const setToken = t => { token = t; kept('localStorage', KEY, t); if (!t) { me = null; dispatchEvent(new Event('cc-signed-out')); } };
const api = async (method, path, data) => {
  const raw = data instanceof Blob, h = {};
  if (token) h.Authorization = 'Bearer ' + token;
  if (data !== undefined) h['Content-Type'] = raw ? data.type || 'application/octet-stream' : 'application/json';
  let r, j;
  try { r = await fetch(API + path, { method, headers: h, body: data === undefined ? undefined : raw ? data : JSON.stringify(data) }); j = await r.json(); }
  catch { throw Error("Creatorcopia's server didn't answer. Check your connection and try again."); }
  if (r.status === 401 && token && path !== '/v1/signin') { setToken(null); note = 'You were signed out. Please sign in again.'; }
  if (!r.ok) throw Object.assign(Error(j.error || 'Something went wrong. Please try again.'), { status: r.status });
  return j;
};
/* runs a button's job once at a time, and always shows what went wrong */
const busy = async (b, words, say, job) => {
  if (b.disabled) return;
  const was = b.textContent; b.disabled = true; b.textContent = words; if (say) say.textContent = '';
  try { await job(); } catch (e) { if (b.id !== 'a-in' && !token && !location.hash.startsWith('#maker/')) return draw(); if (say) say.textContent = e.message; }
  finally { b.disabled = false; b.textContent = was; }
};

/* ---- signing in, with OpenID Connect and PKCE ---- */
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), rnd = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const start = async back => {
  const v = rnd(), state = rnd(), c = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))));
  kept('sessionStorage', FLOW, JSON.stringify({ v, state, back }));
  location.assign(VERILINK + '/oauth/authorize?' + new URLSearchParams({ response_type: 'code', client_id: CLIENT_ID, redirect_uri: HOME, scope: 'openid profile email', state, code_challenge: c, code_challenge_method: 'S256' }));
  await new Promise(r => setTimeout(r, 15000));
  throw Error("VeriLink is taking a long time to open. Please try again.");
};
const finish = async () => {
  const u = new URL(location.href), code = u.searchParams.get('code'), err = u.searchParams.get('error'), st = u.searchParams.get('state');
  if (!code && !err) return;
  let f = null; try { f = JSON.parse(kept('sessionStorage', FLOW)); } catch {}
  kept('sessionStorage', FLOW, null);
  /* the one-time code never stays in the address bar or the history */
  history.replaceState({}, '', '/' + (f && /^#(creator|forum(?:\/[0-9]+)?(?:\?[^#]*)?|community(?:\/inbox(?:\/[0-9]+)?)?|maker\/[a-z0-9-]+)$/.test(f.back) ? f.back : '#creator'));
  dispatchEvent(new HashChangeEvent('hashchange'));
  if (err) { note = err === 'access_denied' ? 'You chose not to sign in.' : "Sign-in didn't finish. Please try again."; return; }
  if (!f || f.state !== st) { note = 'That sign-in began in a different browser. Please start again here.'; return; }
  box.innerHTML = '<div class="wrap a-ac"><h2>Signing you in</h2></div>';
  try { const r = await api('POST', '/v1/signin', { code, code_verifier: f.v }); setToken(r.token); if (r.new) note = 'Your page is ready. It is public, so check your name and add a few words about you.'; }
  catch (e) { note = e.message; }
};

/* ---- shared pieces ---- */
const pic = p => `<div class="a-pic">${p.picture ? `<img src="${esc(API + p.picture)}" alt="">` : esc([...p.name][0].toUpperCase())}</div>`;
const plural = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;
const pageUrl = h => HOME + '#maker/' + h;
const workLi = (w, mine) => `<li><div><h4><a href="${href(w.link)}" target="_blank" rel="noopener noreferrer nofollow">${esc(w.title)}</a></h4><p>${esc(w.about)}</p><p class="a-m">${esc(w.kind)} · ${esc(w.license)}${w.source ? ` · <a href="${href(w.source)}" target="_blank" rel="noopener noreferrer nofollow">Source code</a>` : ''}</p>${w.built_on ? `<p class="a-m">Built on ${esc(w.built_on)}</p>` : ''}</div>${mine ? `<div class="acts"><button class="btn alt a-sm" data-edit="${w.id}" aria-label="Edit ${esc(w.title)}">Edit</button><button class="btn alt a-sm" data-drop="${w.id}" aria-label="Remove ${esc(w.title)}">Remove</button></div>` : ''}</li>`;
const save = (name, type, body) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([body], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); };

/* ---- your page ---- */
const load = async () => { if (token) me = await api('GET', '/v1/me'); };
const draw = () => {
  eg.hidden = true;
  if (!me) {
    box.innerHTML = `<div class="wrap a-ac" id="creator-entry">
      <div class="entry-panel">
        <div class="entry-art">
          <h1>A home for <em>your work.</em></h1>
          <p>Share what you make, tell your story and let people follow your next project.</p>
        </div>
        <div class="entry-body">
          <img src="logo/mark-on-dark.svg" alt="">
          <h2>Sign in to Creatorcopia</h2>
          <p>VeriLink will email you a link. Open it to create your page or return to one you already have.</p>
          <button class="btn" id="a-in" aria-describedby="entry-note">Sign in with VeriLink</button>
          <small id="entry-note">No password needed.</small>
          <p class="a-say" id="a-say" role="status">${esc(note)}</p>
        </div>
      </div>
      <div class="entry-links"><a href="#library">Browse the library</a>
        <button type="button" id="sample-page" aria-expanded="false" aria-controls="eg">View a sample page</button>
      </div>
    </div>`;
    const sample = $('sample-page');
    sample.onclick = () => {
      eg.hidden = !eg.hidden;
      sample.setAttribute('aria-expanded', String(!eg.hidden));
      sample.textContent = eg.hidden ? 'View a sample page' : 'Hide sample page';
      if (!eg.hidden) { eg.tabIndex = -1; eg.focus({preventScroll:true}); eg.scrollIntoView(); }
    };
    note = '';
    $('a-in').onclick = e => busy(e.target, 'Opening VeriLink', $('a-say'), () => start('#creator'));
    return;
  }
  const m = me;
  box.innerHTML = `<div class="wrap a-ac" id="account-home"><div class="a-who">${pic(m)}<div><h2>${esc(m.name)}</h2>${m.bio ? `<p class="lead a-bio">${esc(m.bio)}</p>` : '<p class="lead">Nothing about you yet.</p>'}<p class="a-meta"><span>${plural(m.followers, 'follower')}</span>${m.link ? `<a href="${href(m.link)}" target="_blank" rel="noopener noreferrer">${esc(m.link.replace(/^https?:\/\//, ''))}</a>` : ''}<a href="#maker/${esc(m.handle)}">See your public page</a></p>
<div class="acts"><button class="btn a-sm" id="a-edit">Edit your page</button><a class="btn alt a-sm" href="#community/inbox">Messages</a><button class="btn alt a-sm" id="a-copy">Copy your page's link</button><button class="btn alt a-sm" id="a-out">Sign out</button></div><p class="a-say" id="a-say" role="status">${esc(m.hidden ? 'Your page is hidden from other people right now. Please contact Creatorcopia.' : note)}</p></div></div>
<div id="a-form"></div>
<div class="a-sec"><div class="a-hd"><h3>Your work</h3><button class="btn a-sm" id="a-add">Add a work</button></div><div id="w-form"></div><p class="a-say" id="w-say" role="status"></p>${m.works.length ? `<ul class="a-wks" id="a-works">${m.works.map(w => workLi(w, 1)).join('')}</ul>` : '<p class="lead" style="margin-top:0">Nothing here yet. Add something you made, wherever it lives now.</p>'}</div>
<div class="a-sec"><h3>Take everything with you</h3><p class="lead">Download your profile, works, followers, forum posts, community posts and messages you sent.</p><div class="acts" style="margin-top:22px"><button class="btn alt a-sm" id="a-exp">Download my things</button><button class="btn alt a-sm" id="a-del">Delete my account</button></div><div id="d-form"></div><p class="a-say" id="x-say" role="status"></p></div></div>`;
  note = '';
  const say = $('a-say');
  $('a-edit').onclick = editMe;
  $('a-add').onclick = () => editWork();
  $('a-copy').onclick = async () => { const l = pageUrl(m.handle); try { await navigator.clipboard.writeText(l); say.textContent = 'Link copied.'; } catch { say.textContent = l; } };
  $('a-out').onclick = e => busy(e.target, 'Signing out', say, async () => { try { await api('POST', '/v1/signout'); } catch (x) { if (x.status !== 401) throw x; } setToken(null); note = 'You are signed out.'; draw(); });
  if (m.works.length) $('a-works').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.edit) return editWork(m.works.find(w => w.id === +b.dataset.edit));
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Remove for good?'; return; }
    busy(b, 'Removing', $('w-say'), async () => { await api('DELETE', '/v1/works/' + b.dataset.drop); await load(); draw(); });
  };
  $('a-exp').onclick = e => busy(e.target, 'Packing', $('x-say'), async () => {
    const x = await api('GET', '/v1/me/export'), { audience_csv, ...rest } = x;
    save('my-creatorcopia-page.json', 'application/json', JSON.stringify({ exported: new Date().toISOString(), ...rest }, null, 2));
    setTimeout(() => save('my-creatorcopia-followers.csv', 'text/csv', '\ufeff' + audience_csv), 400);
    $('x-say').textContent = 'Two files are in your downloads. Followers show an email only if they chose to share it with you.';
  });
  $('a-del').onclick = () => {
    $('d-form').innerHTML = `<form class="a-fm"><p>This permanently removes your page, works, followers, community and forum threads and direct conversations for both participants. Your VeriLink login is separate and stays.</p><label>Type <b>${esc(m.handle)}</b> to confirm<input name="c" autocomplete="off" autocapitalize="none"></label><div class="acts"><button class="btn a-sm">Delete my account</button><button type="button" class="btn alt a-sm" data-no>Keep it</button></div></form>`;
    const f = $('d-form').firstChild; f.c.focus(); f.querySelector('[data-no]').onclick = () => $('d-form').innerHTML = '';
    f.onsubmit = e => { e.preventDefault(); busy(f.querySelector('.btn'), 'Deleting', $('x-say'), async () => { await api('DELETE', '/v1/me', { confirm: f.c.value.trim() }); setToken(null); note = 'Your account and page are deleted.'; draw(); scrollTo(0, 0); }); };
  };
};
/* pictures are shrunk here first, so a phone photo uploads quickly */
const shrink = async file => {
  let im; try { im = await createImageBitmap(file); } catch { throw Error("That picture couldn't be read. Use a JPG, PNG or WebP."); }
  const n = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); x.drawImage(im, (im.width - n) / 2, (im.height - n) / 2, n, n, 0, 0, 512, 512);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error("That picture couldn't be read.")), 'image/jpeg', .9));
};
const editMe = () => {
  const m = me;
  $('a-form').innerHTML = `<form class="a-fm"><label>Name<input name="name" maxlength="60" required value="${esc(m.name)}"><small>Everyone can see this. It doesn't have to be your legal name.</small></label><label>Page address<input name="handle" maxlength="30" required autocapitalize="none" spellcheck="false" value="${esc(m.handle)}"><small>Your page is at ${esc(location.host)}/#maker/${esc(m.handle)}. If you change it, old links stop working.</small></label><label>About you<textarea name="bio" maxlength="600">${esc(m.bio)}</textarea></label><label>A link to you elsewhere<input name="link" type="url" maxlength="500" placeholder="https://" value="${esc(m.link)}"></label><label>Picture<input name="pic" type="file" accept="image/jpeg,image/png,image/webp"></label>${m.picture ? '<label class="a-ck"><input type="checkbox" name="nopic">Remove my picture</label>' : ''}<p class="a-say" role="status"></p><div class="acts"><button class="btn a-sm">Save</button><button type="button" class="btn alt a-sm" data-no>Cancel</button></div></form>`;
  const f = $('a-form').firstChild, say = f.querySelector('.a-say'); f.elements.name.focus(); f.querySelector('[data-no]').onclick = () => $('a-form').innerHTML = '';
  f.onsubmit = e => { e.preventDefault(); const v = f.elements; busy(f.querySelector('.btn'), 'Saving', say, async () => {
    const p = v.pic.files[0] && await shrink(v.pic.files[0]);
    await api('PUT', '/v1/me', { name: v.name.value, handle: v.handle.value.trim(), bio: v.bio.value, link: v.link.value.trim() });
    if (p) await api('PUT', '/v1/me/picture', p); else if (v.nopic?.checked) await api('DELETE', '/v1/me/picture');
    await load(); note = 'Saved.'; draw(); scrollTo(0, 0);
  }); };
};
const editWork = w => {
  const K = Object.keys(me.licenses), o = w || { kind: 'Software' };
  $('w-form').innerHTML = `<form class="a-fm"><label>Title<input name="title" maxlength="100" required value="${esc(o.title)}"></label><label>Kind<select name="kind">${K.map(k => `<option${k === o.kind ? ' selected' : ''}>${k}</option>`).join('')}</select></label><label>What is it?<textarea name="about" maxlength="300" required>${esc(o.about)}</textarea><small>Up to 300 characters.</small></label><label>Link to it<input name="link" type="url" maxlength="500" required placeholder="https://" value="${esc(o.link)}"><small>Where people can see it, play it or take a copy.</small></label><label id="w-src">Link to the source code<input name="source" type="url" maxlength="500" placeholder="https://" value="${esc(o.source)}"></label><label>Built on<input name="built_on" maxlength="200" value="${esc(o.built_on)}"><small>Credit any work this came from. Leave it empty if you started from scratch.</small></label><label>Open license<select name="license"></select></label><label class="a-ck"><input type="checkbox" name="mine" required>This is mine to share, or its license lets me share it. It is free to take under the license above.</label><p class="a-say" role="status"></p><div class="acts"><button class="btn a-sm">${w ? 'Save' : 'Add it'}</button><button type="button" class="btn alt a-sm" data-no>Cancel</button></div></form>`;
  const f = $('w-form').firstChild, v = f.elements, say = f.querySelector('.a-say');
  const fit = () => { const code = ['Software', 'Game'].includes(v.kind.value); $('w-src').hidden = !code; v.source.required = code; v.license.innerHTML = me.licenses[v.kind.value].map(l => `<option${l === o.license ? ' selected' : ''}>${l}</option>`).join(''); };
  fit(); v.kind.onchange = fit; v.title.focus(); f.querySelector('[data-no]').onclick = () => $('w-form').innerHTML = '';
  f.onsubmit = e => { e.preventDefault(); busy(f.querySelector('.btn'), 'Saving', say, async () => {
    const d = { title: v.title.value, kind: v.kind.value, about: v.about.value, link: v.link.value.trim(), source: v.source.required ? v.source.value.trim() : '', built_on: v.built_on.value, license: v.license.value, mine: v.mine.checked };
    await (w ? api('PUT', '/v1/works/' + w.id, d) : api('POST', '/v1/works', d));
    await load(); draw(); $('w-say').textContent = w ? 'Saved.' : 'Added to your page.'; $('w-say').scrollIntoView({ block: 'center' });
  }); };
};

/* ---- anyone's page ---- */
let turn = 0;
const maker = async h => {
  const t = ++turn; mk.innerHTML = '<div class="wrap a-ac"><p class="lead">Loading</p></div>';
  let p; try { p = await api('GET', '/v1/people/' + encodeURIComponent(h)); } catch (e) { if (t === turn) mk.innerHTML = `<div class="wrap a-ac"><h2>${e.status === 404 ? 'No page here' : "This page didn't load"}</h2><p class="lead">${esc(e.message)}</p></div>`; return; }
  if (t !== turn) return;
  mk.innerHTML = `<div class="wrap a-ac"><div class="a-who">${pic(p)}<div><h2>${esc(p.name)}</h2>${p.bio ? `<p class="lead a-bio">${esc(p.bio)}</p>` : ''}<p class="a-meta"><span>${plural(p.followers, 'follower')}</span>${p.link ? `<a href="${href(p.link)}" target="_blank" rel="noopener noreferrer nofollow">${esc(p.link.replace(/^https?:\/\//, ''))}</a>` : ''}<a href="https://github.com/creatorcopia/website/issues/new?title=${encodeURIComponent('Report a page: ' + p.handle)}" target="_blank" rel="noopener">Report this page</a></p>
<div class="acts">${p.mine ? '<a class="btn a-sm" href="#creator">Edit your page</a>' : `<button class="btn a-sm" id="m-f">${p.following ? 'Stop following' : token ? 'Follow' : 'Sign in to follow'}</button>`}<a class="btn alt a-sm" href="#community/inbox${p.mine ? '' : '/'+p.member_id}">${p.mine ? 'Messages' : 'Send message'}</a>${p.can_hide ? `<button class="btn alt a-sm" id="m-h">${p.hidden ? 'Put this page back' : 'Take this page down'}</button>` : ''}</div>${!p.mine && token ? `<label class="a-ck" style="margin-top:18px;max-width:56ch"><input type="checkbox" id="m-s"${p.sharing ? ' checked' : ''}><span>Share my email with ${esc(p.name)}, so they can still reach me if either of us leaves.</span></label>` : ''}<p class="a-say" id="m-say" role="status">${p.hidden ? 'This page is hidden from other people.' : ''}</p></div></div>
<div class="a-sec"><h3>Work</h3>${p.works.length ? `<ul class="a-wks">${p.works.map(w => workLi(w)).join('')}</ul>` : '<p class="lead">Nothing here yet.</p>'}</div></div>`;
  const say = $('m-say'), again = async () => { await maker(h); };
  if ($('m-f')) $('m-f').onclick = e => busy(e.target, token ? 'Saving' : 'Opening VeriLink', say, async () => { if (!token) return start('#maker/' + p.handle); p.following ? await api('DELETE', `/v1/people/${p.handle}/follow`) : await api('PUT', `/v1/people/${p.handle}/follow`, { share_email: $('m-s').checked }); await again(); });
  if ($('m-s')) $('m-s').onchange = async e => { if (!p.following) return; const c = e.target; c.disabled = true; try { await api('PUT', `/v1/people/${p.handle}/follow`, { share_email: c.checked }); say.textContent = c.checked ? 'Your email is shared with them.' : 'Your email is no longer shared with them.'; } catch (x) { c.checked = !c.checked; say.textContent = x.message; } c.disabled = false; };
  if ($('m-h')) $('m-h').onclick = e => busy(e.target, 'Saving', say, async () => { await api('PUT', `/v1/people/${p.handle}/hidden`, { hidden: !p.hidden }); await again(); });
};

const page = async () => {
  const h = location.hash;
  if (h.startsWith('#maker/')) return maker(h.slice(7).toLowerCase());
  if (h !== '#creator') return;
  if (token) { if (!me) box.innerHTML = '<div class="wrap a-ac"><p class="lead">Loading your page</p></div>'; try { await load(); } catch (e) { if (token) { eg.hidden = true; box.innerHTML = `<div class="wrap a-ac"><h2>Your page didn't load</h2><p class="lead">${esc(e.message)}</p><button class="btn" style="margin-top:22px" id="a-re">Try again</button></div>`; $('a-re').onclick = page; return; } } }
  if (location.hash === '#creator') draw();
};
if (!API) return;
addEventListener('storage', e=>{if(e.key===KEY||e.key===null)location.reload()});
finish().then(() => { window.initForum?.({api,start}); window.initCommunity?.({api,start,signed:()=>!!token}); addEventListener('hashchange', page); page(); });
})();
