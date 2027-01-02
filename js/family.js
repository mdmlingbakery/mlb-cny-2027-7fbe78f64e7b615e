/* ============================================================
   WHO'S AT THE HOUSE (the mustard door).
   One person lists a house they are visiting and who will be there (more houses are optional), and saves it as a cheat sheet. The whole street travels inside the link,
   so nothing is stored anywhere. Whoever opens the link taps "I am…" and sees every title from their own seat.
   ============================================================ */
(function(){
  const ROOMS = window.ROOMS = window.ROOMS || {};
  const COLS = ['#4BA27C','#F3BDB6','#E5AC3E','#7FB7C9','#E3372A'];
  let fam = null, shared = false, seat = null, view = store.get('fam.view', 'tree');   /* seat: null = the builder, else {h, m} */

  const blank = () => ({n:'', me:'', s:state.sex, h:[]});
  /* compact form for the link: [name, sex, [[house, when, gift, [[path digits, name], …]], …]] */
  /* 3 Jan 2027 (Kien): two uncles with a son each, and a 堂哥 plus a 堂弟. Each person can now carry
     u: the id of the person they hang under (which uncle is this son's dad), and a: 'o' older or 'y' younger than me.
     In the link they travel as [path, name, a, index of u in the house]. */
  const newId = () => Math.random().toString(36).slice(2, 8);
  const ensureIds = h => { (h.m || []).forEach(m => { if(!m.id) m.id = newId(); }); return h; };
  const pack = f => b64.enc([f.n, f.s, f.h.map(h => { ensureIds(h); const ix = {}; h.m.forEach((m, i) => { ix[m.id] = i; }); return [h.n, h.w, h.g || '', h.m.map(m => { const r = [m.p.join(''), m.n || '']; const u = m.u != null && ix[m.u] != null ? ix[m.u] : -1; if(m.a || u >= 0) r.push(m.a || '', u); return r; })]; }), f.me || '']);
  const unpack = s => { const d = b64.dec(s); if(!Array.isArray(d)) return null;
    try{ return {n:String(d[0] || '').slice(0,40), me:String(d[3] || '').slice(0,24), s:d[1] ? 1 : 0, h:d[2].slice(0,12).map(h => ({n:String(h[0]).slice(0,40), w:+h[1] || 0, g:GIFTS[h[2]] ? h[2] : '', m:(() => { const raw = h[3].slice(0,60), ms = raw.map(m => ({p:String(m[0]).split('').map(Number).filter(i => KEYS[i]).slice(0,5), n:String(m[1] || '').slice(0,24), id:newId(), a:m[2] === 'o' || m[2] === 'y' ? m[2] : undefined}));
        raw.forEach((m, i) => { const u = +m[3]; if(Number.isInteger(u) && u >= 0 && u < ms.length && u !== i) ms[i].u = ms[u].id; }); ms.forEach(m => { if(!m.a) delete m.a; }); return ms.filter(m => m.p.length); })()}))}; }catch(e){ return null; } };
  const save = () => { if(shared) return; const was = (ROOMS.family && ROOMS.family.most ? ROOMS.family.most() : 0); store.set('family', fam); const now = (ROOMS.family && ROOMS.family.most ? ROOMS.family.most() : 0);
    /* the list's two tickets arrive the moment a house has its third person */
    if(was < 3 && now >= 3 && window.syncTickets){ if(!syncTickets() && RN.state === 'open' && !(window.drawState && drawState().ticket)) toast('Three people on the list: two chances in the lucky draw are waiting. Tap Enter The Lucky Draw.'); }
    if(window.paintChip) paintChip(); };
  const seatPath = () => seat ? keysOf(fam.h[seat.h].m[seat.m].p) : [];
  const isSeat = (hi, mi) => seat && seat.h === hi && seat.m === mi;
  const label = m => m.n || chainShort(keysOf(m.p));
  /* two people on far sides of the family (your mum's cousin, seen by your dad's cousin) have textbook titles nobody uses: say 亲戚, relative */
  /* a pair that only differs by older and younger (堂哥 / 堂弟, 表姐 / 表妹) */
  const ageSplit = t => t.length === 2 && t[0].length === t[1].length && t[0].slice(0, -1) === t[1].slice(0, -1) && /[哥姐]$/.test(t[0]) && /[弟妹]$/.test(t[1]);
  const byAge = (t, m) => m && m.a && ageSplit(t) ? [m.a === 'y' ? t[1] : t[0]] : t;
  /* two people added the same way ("dad's elder brother's son" twice) are brothers, or cousins when their fathers differ:
     seen from one of them, the other must not come out as "you" (3 Jan 2027 test) */
  const twinTitle = m => { if(!seat) return null; const sm = fam.h[seat.h].m[seat.m]; if(!sm || m === sm || m.p.join() !== sm.p.join()) return null;
    const lk = m.p[m.p.length - 1]; if(lk > 5 && lk < 8) return null; const male = KEYS[lk].male, me = KEYS[sm.p[sm.p.length - 1]].male ? 1 : 0; let t;
    if((m.u || '') === (sm.u || '') || m.p.length < 2) t = male ? ['哥哥', '弟弟'] : ['姐姐', '妹妹'];
    else { const pk = KEYS[m.p[m.p.length - 2]]; t = lookup(keysOf([pk.male ? 0 : 1, pk.male ? 2 : 4, lk]), me).fwd.slice(0, 2); }
    if(m.a && sm.a && m.a !== sm.a && t.length === 2) t = [m.a === 'o' ? t[0] : t[1]]; return t; };
  /* seen from someone else on the list: work out older or younger from what the builder marked (older or younger than the builder) */
  const seatM = () => seat ? fam.h[seat.h].m[seat.m] : null;
  const seatAge = (t, m) => { const sm = seatM(); if(!sm || !ageSplit(t)) return t; if(m && m.a && sm.a && m.a !== sm.a) return [m.a === 'o' ? t[0] : t[1]]; return t; };
  /* textbook in-law titles nobody says at the door (姊妹姻侄, 叔眷姨母): a relative sees 亲戚 instead */
  const bookish = x => /[眷姻]|^姊妹/.test(x);
  const titleFor = m => { const tt = twinTitle(m); if(tt) return tt; const t0 = seatOf(keysOf(m.p), seatPath(), fam.s).slice(0,2), t = seat ? seatAge(t0, m) : byAge(t0, m); return t.length && t.every(x => pinyin(x) && (!seat || (x.length <= 4 && !bookish(x)))) ? t : t.length ? ['亲戚'] : t; };
  /* one line for a tree face: a pair that only differs by age and can't be settled reads 堂哥/弟 rather than guessing */
  const sibPair = t => t.length === 2 && ((t[0] === '哥哥' && t[1] === '弟弟') || (t[0] === '姐姐' && t[1] === '妹妹'));
  const faceCn = t => sibPair(t) ? t[0][0] + '/' + t[1][0] : t.length === 2 && ageSplit(t) ? t[0] + '/' + t[1].slice(-1) : t[0];
  const facePy = t => { if(sibPair(t)) return (pinyin(t[0]) || '').split(' ')[0] + ' / ' + (pinyin(t[1]) || '').split(' ')[0]; if(t.length === 2 && ageSplit(t)){ const a = pinyin(t[0]) || '', b = (pinyin(t[1]) || '').split(' ').pop(); return a + ' / ' + b; } return pinyin(t[0]) || ''; };   /* the far-side 亲戚 rule is for when someone else is seated; your own great-grandparents keep their full title */
  const people = () => fam.h.reduce((n,h) => n + h.m.length, 0);

  function draw(){
    const el = $('#room-family'); const has = fam && fam.h.length;
    let h = roomBar('谁在家', "Who's At The House", 1) + '<div class="rbody fam">';
    if(!has){
      h += `<div class="f-hero"><div class="f-pre" aria-hidden="true"><svg viewBox="0 0 280 150"><path d="M140 52C140 74 52 66 52 88"/><path d="M140 52V88"/><path d="M140 52C140 74 228 66 228 88"/></svg>
        <span class="p0"><i style="background-image:url(assets/people/elderF.webp)"></i><b>奶奶</b></span><span class="p1"><i style="background-image:url(assets/people/midM.webp)"></i><b>叔叔</b></span>
        <span class="p2 me"><i style="background-image:url(assets/people/peerF.webp)"></i><b>You</b></span><span class="p3"><i style="background-image:url(assets/people/kidM.webp)"></i><b>堂弟</b></span></div>
        <h2>Who's at the house today</h2>
        <p>Pick one house and add the people you'll meet there. It takes about a minute. You get a cheat sheet with what to call each of them, to save or send to the family chat.</p>
        <button class="btn" id="f-start">Start With One House</button>
        <button class="link" id="f-demo">See an example</button></div>`;
    }else{
      const who = seat ? label(fam.h[seat.h].m[seat.m]) : (shared ? (fam.me || 'the sender') : (fam.me || 'me'));
      h += `<div class="f-top"><div><small>${shared ? 'Sent to you' : 'Your house list'}</small><h2>${esc(fam.n || 'Our family')}</h2></div>
        <button class="seat" id="f-seat"><small>I am</small><b>${esc(who)}</b></button></div>`;
      if(shared && !seat && !store.get('seen-' + pack(fam).slice(0,12))) h += '<p class="f-hint">Tap <b>I am</b> and choose yourself. Every title below changes to what <b>you</b> call them.</p>';
      if(seat){ let t = seatOf([], seatPath(), fam.s).slice(0,2); const sm0 = seatM(); if(sm0 && sm0.a && ageSplit(t)) t = [sm0.a === 'o' ? t[1] : t[0]];
        h += `<article class="f-house from" style="--c:var(--navy)"><ul><li><span>${esc(fam.me || 'The one who sent this')}<em>made this list</em></span><b>${t.length && t.every(x => pinyin(x) && x.length <= 4 && !bookish(x)) ? t.join(' · ') : t.length ? '亲戚' : '问一问'}</b><small>${t.length && t.every(x => pinyin(x) && x.length <= 4) ? t.map(pinyin).join(' · ') : ''}</small></li></ul></article>`; }
      fam.h.forEach((ho, hi) => {
        const g = GIFTS[ho.g];
        h += `<article class="f-house" style="--c:${COLS[hi % COLS.length]}"><header><i></i><div><b>${esc(ho.n)}</b><span>${HOUSE_WHEN[ho.w] || ''} · ${ho.m.length} ${ho.m.length === 1 ? 'person' : 'people'}</span></div>${shared ? '' : '<button class="link" data-edit="' + hi + '">Edit</button>'}</header><ul>`;
        const asList = view === 'list';
        if(!asList && ho.m.length){ h = h.slice(0, -4) + inlineTree(hi) + '<ul hidden>'; }
        ho.m.forEach((m, mi) => { const t = titleFor(m), me = isSeat(hi, mi) || t[0] === '自己';
          h += `<li${me ? ' class="me"' : ''}><span>${esc(label(m))}</span><b>${me ? '你 You' : t.length ? t.join(' · ') : '问一问'}</b><small>${me ? '' : t.length ? t.map(pinyin).filter(Boolean).join(' · ') : 'ask the family'}</small></li>`; });
        if(!ho.m.length) h += '<li class="none"><span>Nobody here yet. Tap Edit to add them.</span></li>';
        h += '</ul>' + (ho.m.length ? '<p class="t-tip">' + (asList ? '' : '<span class="tw-swipe" hidden>Slide sideways to see everyone. </span>' + (shared ? '' : 'Tap a face to change the name or photo, or to take someone out. ')) + '<button class="link" data-view>' + (asList ? 'Show as a family tree' : 'Show as a list') + '</button></p>' : '') + (ho.m.length > 1 ? '<button class="f-full" data-full="' + hi + '"><i></i><span>See The Whole Tree<small>Full screen. Zoom in, or turn it sideways.</small></span></button>' : '') + (ho.m.length ? '<button class="f-save" data-save="' + hi + '">Save This Cheat Sheet</button>' : '') + (g ? `<a class="f-gift" href="${STORE + g.url}" target="_blank" rel="noopener"><img src="assets/gifts/${g.img}.jpg" alt=""><span><small>Bringing</small>${esc(g.name)}</span></a>` : '') + '</article>';
      });
      h += '<div class="f-act">';
      if(!shared) h += '<button class="btn" id="f-send">Send The Link To The Family</button><p class="f-note">Whoever opens the link picks who they are and sees their own titles.</p>';
      h += '<button class="btn line" id="f-play"' + (people() < 4 ? ' disabled' : '') + '>Play Our Family\'s Challenge</button>';
      if(people() < 4) h += '<p class="f-note">Add four people or more to unlock your family\'s own challenge.</p>';
      if(shared) h += '<button class="btn jade" id="f-own">Make My Own List</button>';
      else { const dn = (ROOMS.family && ROOMS.family.most ? ROOMS.family.most() : 0), inn = (window.drawState && drawState().ticket);
        if(RN.state === 'open' || inn) h += '<button class="btn jade" id="f-draw">' + (inn ? 'See My Ticket' : 'Enter The Lucky Draw') + '</button>';
        if(RN.state === 'open') h += '<p class="f-note">' + (dn >= 3 ? 'This list is worth two chances in the lucky draw, this week and every week.' : 'A house with three people or more is worth two chances in the weekly lucky draw. Yours has ' + dn + '.') + '</p>';
        h += '<button class="link" id="f-add">Add another house</button><button class="link" id="f-clear">Start over</button>'; }
      h += '</div>';
    }
    el.innerHTML = h + '</div>';
    $$('#room-family .tw').forEach(el => { const hi = +el.dataset.tw; wireInline(el, fam.h[hi], hi, false, o => { if(shared) return; if(o.ghost){ toast('Not on this list yet. Tap Edit to add them.'); return; } personSheet(hi, o.root ? -1 : o.mi); }); });
    $$('[data-full]').forEach(b => b.onclick = () => openTree(+b.dataset.full));
    $$('[data-view]').forEach(b => b.onclick = () => { view = view === 'list' ? 'tree' : 'list'; store.set('fam.view', view); draw(); });
    $$('[data-tidy]').forEach(b => b.onclick = () => { const ho = fam.h[+b.dataset.tidy]; delete ho.rx; delete ho.ry; ho.m.forEach(m => { delete m.x; delete m.y; }); save(); draw(); });
    const on = (id, fn) => { const b = $(id); if(b) b.onclick = fn; };
    on('#f-start', () => { fam = blank(); editHouse(-1); });
    on('#f-demo', () => { fam = unpack(pack({n:'The Tan family', me:'Mei Ling', s:0, h:[
        {n:"Ah Ma's house", w:1, g:'tenfold', m:[{p:[0,1], n:'Ah Ma'},{p:[0,0], n:'Ah Gong'},{p:[0,2], n:'Uncle Boon'},{p:[0,2,7], n:'Auntie Mei'},{p:[0,2,8], n:'Jun Wei'}]}]})); shared = true; seat = null; draw(); toast('An example family. Tap "I am" to change seats.'); });
    on('#f-seat', pickSeat);
    on('#f-add', () => editHouse(-1));
    $$('[data-edit]').forEach(b => b.onclick = () => editHouse(+b.dataset.edit));
    $$('[data-save]').forEach(b => b.onclick = () => saveAsk(+b.dataset.save));
    on('#f-send', () => share({title:(fam.n || 'Our family') + ' · 拜年见面礼', text:'Who\'s at the house this Chinese New Year, and what to call everyone. Open the link and choose who you are: ' + SITE_URL + '?fam=' + pack(fam)})   /* the link sits inside the text, so apps that ignore a separate link still carry it */);
    on('#f-play', () => { const r = rounds(); if(r.length < 3){ toast('Add a few more relatives first.'); return; } openRoom('play', {rounds:r, name:fam.n || 'Our family'}); });
    on('#f-own', () => { shared = false; seat = null; fam = store.get('family', null); setHash('family'); draw(); if(!fam || !fam.h.length){ fam = blank(); } });
    on('#f-draw', () => openEntry({}));
    on('#f-clear', () => confirmBox('Clear your list?', 'This removes every house and person you have added on this phone.', 'Clear It', () => { fam = blank(); save(); seat = null; draw(); }));
  }
  /* ---------- the family tree: one house drawn as people and the lines between them ----------
     Each person hangs from the relative their chain passes through (Dad's mum hangs from Dad), or from you. Rows run from the eldest down.
     Anyone can be dragged to a new spot; the spot is kept on this phone. */
  const NW = 80, RH = 124;
  const face = (ph, path, male) => ph ? 'url(' + ph + ')' : 'url(assets/people/' + (path ? portraitOf(path) : 'peer' + (male ? 'M' : 'F')) + '.webp)';
  function treeNodes(ho){ const ns = [{root:1, p:[], gen:0}]; ho.m.forEach((m, mi) => ns.push({m, mi, p:m.p, gen:genOf(keysOf(m.p))}));
    ns.forEach(n => { n.up = null; if(n.root) return; let best = ns[0]; ns.forEach(o => { if(o !== n && !o.root && o.p.length < n.p.length && o.p.length > best.p.length && o.p.every((k, i) => k === n.p[i])) best = o; }); n.up = best; });
    return ns; }
  function treeHTML(ho, hi, ed){ const ns = treeNodes(ho), S = ed ? null : seat; let h = '<div class="f-tree' + (ed ? ' ed' : '') + '" data-tree="' + hi + '"><svg aria-hidden="true"></svg>';
    ns.forEach((n, i) => { if(n.root){ const t = S ? seatOf([], seatPath(), fam.s).slice(0,2) : [], ok = t.length && t.every(x => pinyin(x) && x.length <= 4);
        h += `<button type="button" class="tn root${S ? '' : ' me'}" data-i="0"><i style="background-image:${face(fam.ph, null, fam.s)}"></i><span>${esc(fam.me || (shared ? 'Sender' : 'Me'))}</span><b>${S ? (ok ? t[0] : t.length ? '亲戚' : '问一问') : '你 You'}</b><small>${S && ok ? pinyin(t[0]) : ''}</small></button>`; return; }
      const k = keysOf(n.p), t = ed ? byAge(lookup(k, fam.s).fwd.slice(0,2), n.m) : titleFor(n.m), me = (!ed && isSeat(hi, n.mi)) || t[0] === '自己';
      h += `<button type="button" class="tn${me ? ' me' : ''}" data-i="${i}"><i style="background-image:${face(n.m.ph, k)}"></i><span>${esc(label(n.m))}</span><b>${me ? '你 You' : t.length ? t[0] : '问一问'}</b><small>${me ? '' : t.length ? pinyin(t[0]) || '' : 'ask the family'}</small>${ed ? '<s class="tx" aria-label="Remove">×</s>' : ''}</button>`; });
    return h + '</div>'; }
  /* where everyone sits, for a tree W wide: eldest row first, dad's side left and mum's side right, then anyone the family has dragged. Returns the height. */
  /* A BIG HOUSE (1 Jan 2027, Kien: thirty people at one visit is normal). Rows by generation turn into a knot of crossing lines past a dozen people,
     so a big house is laid out family by family instead: dad's side, mum's side, our own family, in-laws. Inside each family the couple sits on one row
     with their children under them, and lines are only drawn inside a family, never across the page. */
  const BIG = 8;
  function groupLay(ho, ns, W){
    const cap = Math.max(2, Math.floor(W / (NW + 4))), cw = W / cap, last = n => n.p[n.p.length - 1], isHead = n => n.root || last(n) < 6;
    ns.forEach(n => { let h = n; while(!isHead(h)) h = h.up; n.head = h; n.pair = null; });
    ns.forEach(n => { if(!n.root && last(n) === 1) n.pair = ns.find(o => !o.root && o.p.length === n.p.length && last(o) === 0 && o.p.slice(0, -1).join() === n.p.slice(0, -1).join()) || null; });
    const famOf = n => n.head.pair || n.head, depth = n => n.p.slice(n.head.p.length).filter(k => k > 7).length;
    const sec = h => h.root || (h.p.length === 1 && h.p[0] < 2) ? 2 : h.p[0] === 0 ? 0 : h.p[0] === 1 ? 1 : h.p[0] < 6 ? 2 : 3;
    const who = seat ? (fam.me || 'the sender') + "'s " : '';
    const NAMES = seat ? [who + "dad's side", who + "mum's side", who + 'own family', who + 'in-laws'] : ["爸爸那边 · Dad's side", "妈妈那边 · Mum's side", '我们家 · Our family', 'In-laws'];
    ns.forEach(n => { n.ln = n.pair ? n.pair : n.up && famOf(n.up) === famOf(n) ? n.up : null; });
    const heads = uniq(ns.map(famOf)); let y = 8;
    [0, 1, 2, 3].forEach(s => { const hs = heads.filter(h => sec(h) === s).sort((a, b) => b.gen - a.gen || (b.root ? 1 : 0) - (a.root ? 1 : 0) || String(a.p.join('')).localeCompare(String(b.p.join(''))));
      if(!hs.length) return; ns.labels.push({y, t:NAMES[s]}); y += 34;
      /* each family is a block (couple on top, children under); blocks sit side by side on a shelf while they fit, on a tinted card each */
      const blocks = hs.map(h => { const mem = ns.filter(n => famOf(n) === h), key = n => (n.head === h ? '0' : '1') + n.p.slice(n.head.p.length).join(''), rows = [];
        uniq(mem.map(depth)).sort((a, b) => a - b).forEach(d => { const row = mem.filter(n => depth(n) === d).sort((a, b) => key(a).localeCompare(key(b))); for(let i = 0; i < row.length; i += cap) rows.push(row.slice(i, i + cap)); });
        return {rows, w:Math.max.apply(null, rows.map(r => r.length))}; });
      for(let i = 0; i < blocks.length;){ const shelf = [blocks[i++]]; let used = shelf[0].w; while(i < blocks.length && used + blocks[i].w <= cap){ used += blocks[i].w; shelf.push(blocks[i++]); }
        let bx = (W - used * cw) / 2; const sh = Math.max.apply(null, shelf.map(b => b.rows.length));
        shelf.forEach(b => { ns.labels.push({box:1, x:bx + 3, y:y, w:b.w * cw - 6, h:b.rows.length * RH + 2});
          b.rows.forEach((part, ri) => { const x0 = bx + (b.w - part.length) * cw / 2; part.forEach((n, j) => { n.ax = x0 + cw * (j + .5); n.ay = y + 8 + ri * RH; }); }); bx += b.w * cw; });
        y += sh * RH + 12; }
      y += 12; });
    return y; }
  function treeLay(ho, ns, W){ ns.labels = []; ns.forEach(n => { n.ln = n.up; });
    if(ns.length > BIG){ const y = groupLay(ho, ns, W);
      ns.forEach(n => { const sx = n.root ? ho.rx : n.m.x, sy = n.root ? ho.ry : n.m.y; n.x = sx != null ? Math.min(W - NW / 2, Math.max(NW / 2, sx * W)) : n.ax; n.y = sy != null ? Math.max(0, sy) : n.ay; });
      return Math.max(y, Math.max.apply(null, ns.map(n => n.y)) + RH) + 6; }
    const gens = uniq(ns.map(n => n.gen)).sort((a, b) => b - a), cap = Math.max(2, Math.floor(W / (NW + 2))); let y = 10;
    const side = n => n.root ? 2 : n.p[0] === 0 ? 0 : n.p[0] === 1 ? 4 : n.p[0] === 6 || n.p[0] === 7 ? 3 : n.p[0] > 7 ? 2.5 : 1;
    gens.forEach(gv => { const row = ns.filter(n => n.gen === gv).sort((a, b) => side(a) - side(b) || String(a.p.join('')).localeCompare(String(b.p.join(''))));
      for(let s = 0; s < row.length; s += cap){ const part = row.slice(s, s + cap); part.forEach((n, i) => { n.ax = W * (i + 1) / (part.length + 1); n.ay = y; }); y += RH; } });
    ns.forEach(n => { const sx = n.root ? ho.rx : n.m.x, sy = n.root ? ho.ry : n.m.y; n.x = sx != null ? Math.min(W - NW / 2, Math.max(NW / 2, sx * W)) : n.ax; n.y = sy != null ? Math.max(0, sy) : n.ay; });
    return Math.max(y, Math.max.apply(null, ns.map(n => n.y)) + RH) + 6; }
  function wireTree(el, ho0, ed){ const hi = +el.dataset.tree, ho = ho0 || fam.h[hi], ns = treeNodes(ho), btn = [...el.querySelectorAll('.tn')], svg = el.querySelector('svg'); let W = 0, H = 0;
    function lay(){ W = el.clientWidth; if(!W) return; el.dataset.w = W;
      H = treeLay(ho, ns, W); el.style.height = H + 'px'; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
      ns.forEach((n, i) => { btn[i].style.left = (n.x - NW / 2) + 'px'; btn[i].style.top = n.y + 'px'; });
      el.querySelectorAll('.tl').forEach(x => x.remove()); ns.labels.forEach(l => { const e = document.createElement('em'); e.className = 'tl' + (l.box ? ' box' : ''); e.style.top = l.y + 'px'; if(l.box){ e.style.left = l.x + 'px'; e.style.right = 'auto'; e.style.width = l.w + 'px'; e.style.height = l.h + 'px'; } e.textContent = l.t || ''; el.insertBefore(e, svg); }); lines(); }
    function lines(){ svg.innerHTML = ns.filter(n => n.ln).map(n => { const a = n.ln, ax = a.x, ay = a.y + 32, bx = n.x, by = n.y + 32, mid = (ay + by) / 2;
      return '<path d="M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + (Math.abs(ay - by) < 40 ? ' L' : ' C' + ax.toFixed(1) + ' ' + mid.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + mid.toFixed(1) + ' ') + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>'; }).join(''); }
    btn.forEach((b, i) => { const n = ns[i]; let d = null;
      b.addEventListener('pointerdown', e => { d = {x:e.clientX, y:e.clientY, nx:n.x, ny:n.y, moved:false, del:!!(e.target.closest && e.target.closest('.tx'))}; try{ b.setPointerCapture(e.pointerId); }catch(x){} });
      b.addEventListener('pointermove', e => { if(!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if(!d.moved && Math.hypot(dx, dy) < 7) return; d.moved = true; b.classList.add('drag');
        n.x = Math.min(W - NW / 2, Math.max(NW / 2, d.nx + dx)); n.y = Math.min(H - RH + 20, Math.max(0, d.ny + dy)); b.style.left = (n.x - NW / 2) + 'px'; b.style.top = n.y + 'px'; lines(); });
      const up = e => { if(!d) return; const moved = d.moved, del = d.del; d = null; b.classList.remove('drag');
        if(moved){ if(n.root){ ho.rx = n.x / W; ho.ry = n.y; } else { n.m.x = n.x / W; n.m.y = n.y; } clack(); if(ed){ lay(); return; } save(); lay(); if(!el.parentNode.querySelector('[data-tidy]')) draw(); }
        else if(ed){ if(del && !n.root && e.type === 'pointerup') ed.del(n.mi); }
        else if(!shared && e.type === 'pointerup') personSheet(hi, n.root ? -1 : n.mi); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('click', e => e.preventDefault()); });
    lay(); addEventListener('resize', () => { if(el.isConnected) lay(); }); }
  /* a square photo, small enough to keep on the phone. It never leaves the phone: the link carries names and relations only. */
  function pickPhoto(camera, done){ const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if(camera) inp.capture = 'user';
    inp.onchange = () => { const f = inp.files && inp.files[0]; if(!f) return; const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const S = 160, c = document.createElement('canvas'); c.width = c.height = S; const s = Math.min(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, S, S); URL.revokeObjectURL(url); done(c.toDataURL('image/jpeg', .8)); };
      im.onerror = () => { URL.revokeObjectURL(url); toast('That picture couldn’t be opened. Try another.'); }; im.src = url; };
    inp.click(); }
  window.famPickPhoto = pickPhoto;
  function personSheet(hi, mi){ const ho = fam.h[hi], root = mi < 0, m = root ? null : ho.m[mi]; let ph = root ? fam.ph : m.ph, rel = null;   /* rel: the new chain while "change how they're related" is open */
    const paint = () => { const k = root ? null : keysOf(rel || m.p), p = rel ? keysOf(rel) : null;
      modal(`<div class="mhead"><h3>${root ? 'You' : k.length ? esc(chainShort(k)) : 'How are they related'}</h3><button class="link" id="ps-x">Close</button></div>
      <div class="ps"><i id="ps-face" style="background-image:${face(ph, k && k.length ? k : null, fam.s)}"></i><div><button type="button" class="btn sm" id="ps-cam">Take A Photo</button><button type="button" class="btn sm line" id="ps-up">Choose A Photo</button>${ph ? '<button type="button" class="link" id="ps-no">Remove photo</button>' : ''}</div></div>
      <label class="fld"><span>${root ? 'Your name' : 'Their name'}</span><input id="ps-n" maxlength="24" placeholder="${root ? 'Mei Ling' : 'What the family calls them'}" value="${esc(root ? fam.me || '' : m.n || '')}" autocomplete="off"></label>
      ${root ? '<div class="fld"><span>I am a</span></div><div class="chips pick" id="ps-sex"><button type="button" aria-pressed="' + !fam.s + '">Woman</button><button type="button" aria-pressed="' + !!fam.s + '">Man</button></div>' : ''}
      ${root ? '' : rel ? `<div class="ps-rel"><div class="astep"><b>›</b>How are they related to you</div>
        <div class="apath"><span class="me">Me</span>${p.map((x,i) => '<span class="arrow">›</span><span class="tok">' + (i === p.length-1 ? x.en : x.poss) + '</span>').join('') || '<span class="arrow">›</span><span class="ghost">tap below, one step at a time</span>'}${p.length ? tcell(lookup(p, fam.s).fwd) + '<button type="button" class="link" id="ps-undo">Undo</button>' : ''}</div>
        <div class="akeys">${KEYS.map((x,i) => '<button type="button" class="' + x.cls + '" data-k="' + i + '"' + (p.length >= 5 || !allowed(x, p) ? ' disabled' : '') + '><b>' + x.cn + '</b><span>' + (x.sh || x.en) + '</span></button>').join('')}</div></div>`
        : '<button type="button" class="link" id="ps-rel">Change how they\'re related</button>'}
      <p class="f-note">Photos stay on this phone. The link you send carries names only.</p>
      <div class="mbtns${root ? '' : ' two'}">${root ? '' : '<button type="button" class="btn line" id="ps-del">Remove</button>'}<button type="button" class="btn" id="ps-ok"${rel && !rel.length ? ' disabled' : ''}>Done</button></div>`);
      const keepN = () => $('#ps-n').value.trim();
      const hold = () => { const v = keepN(); if(root) fam.me = v; else m.n = v; };
      const set = v => { hold(); ph = v; paint(); };
      $('#ps-x').onclick = closeModal; $('#ps-cam').onclick = () => pickPhoto(true, set); $('#ps-up').onclick = () => pickPhoto(false, set); const no = $('#ps-no'); if(no) no.onclick = () => set('');
      $$('#ps-sex button').forEach((b, i) => b.onclick = () => { hold(); fam.s = i; pip(600); paint(); });
      const dl = $('#ps-del'); if(dl) dl.onclick = () => { ho.m.splice(mi, 1); if(seat && seat.h === hi) seat = null; save(); closeModal(); draw(); pip(420); };
      const rb = $('#ps-rel'); if(rb) rb.onclick = () => { hold(); rel = []; paint(); };
      if(rel){ $$('.ps-rel .akeys button').forEach(b => b.onclick = () => { hold(); rel.push(+b.dataset.k); clack(); paint(); }); const un = $('#ps-undo'); if(un) un.onclick = () => { hold(); rel.pop(); paint(); }; }
      $('#ps-ok').onclick = () => { const v = keepN(); if(root){ fam.me = v; if(ph) fam.ph = ph; else delete fam.ph; } else { m.n = v; if(ph) m.ph = ph; else delete m.ph; if(rel && rel.length){ m.p = rel; delete m.x; delete m.y; } } save(); closeModal(); draw(); chime(); }; };
    paint(); }

  /* the family's own challenge: their real relatives, from the current seat */
  function rounds(){
    const out = []; fam.h.forEach((ho, hi) => ho.m.forEach((m, mi) => { if(isSeat(hi, mi)) return; const t = titleFor(m), p = keysOf(m.p); if(!t.length || t[0] === '自己') return;
      out.push({q: m.n ? m.n : chainShort(p), you: m.n ? 'What do you call' : 'At the door', a:t[0], py:pinyin(t[0]), male:p[p.length-1].male, gen:genOf(p), who:portraitOf(p)}); }));
    return uniq(out.map(r => r.a)).length >= 3 ? out : [];
  }

  /* ---------- the cheat sheet: one house as a picture for the family chat ---------- */
  /* Save This Cheat Sheet asks which picture: the family tree, the list, or both together (28 Dec 2026) */
  function saveAsk(hi){ const ho = fam.h[hi]; if(!ho || !ho.m.length) return;
    modal(`<div class="mhead"><h3>Save your cheat sheet</h3><button class="link" id="sv-x">Close</button></div><p class="mp">Two pictures of ${esc(ho.n)}: the family tree, and the list of names with what to call each one.</p>
      <div class="mbtns"><button class="btn" data-sv="both">Save Both Pictures</button><div class="mbtns two sv2"><button class="btn line" data-sv="tree">The Family Tree</button><button class="btn line" data-sv="list">The List</button></div></div>`);
    $('#sv-x').onclick = closeModal; $$('[data-sv]').forEach(b => b.onclick = () => { closeModal(); saveSheet(hi, b.dataset.sv); }); }
  async function saveSheet(hi, what){
    const ho = fam.h[hi]; if(!ho || !ho.m.length) return; what = what || 'list'; toast(what === 'both' ? 'Making your two pictures' : 'Making your cheat sheet');
    const kinds = what === 'both' ? ['tree', 'list'] : [what], out = [];
    for(const k of kinds){ const cv = k === 'tree' ? await paintTree(ho, bigTree(ho, hi)) : await paintSheet(hi, k); const b = await new Promise(r => cv.toBlob(r, 'image/png')); if(b) out.push(new File([b], k === 'tree' ? 'family-tree.png' : 'whos-at-the-house.png', {type:'image/png'})); }
    if(!out.length){ toast('Could not make the picture on this phone.'); return; }
    /* a phone sends both pictures through its share menu in one go. A browser with no share menu only lets a site save one file per tap,
       so there the two pictures get a button each */
    let can = false; try{ can = !!(navigator.canShare && navigator.canShare({files:out})); }catch(e){}
    if(out.length > 1 && !can){
      modal(`<div class="mhead"><h3>Your two pictures are ready</h3><button class="link" id="sv-x">Close</button></div><p class="mp">Tap each one to save it.</p>
        <div class="mbtns">${out.map((f, i) => `<a class="btn${i ? ' line' : ''}" data-dl="${i}" download="${f.name}" href="${URL.createObjectURL(f)}">Save ${i ? 'The List' : 'The Family Tree'}</a>`).join('')}</div>`);
      $('#sv-x').onclick = closeModal; $$('[data-dl]').forEach(a => a.addEventListener('click', () => { a.textContent = 'Saved'; a.classList.add('line'); })); return; }
    share({title:ho.n, text:ho.n + ': what to call everyone.', url:SITE_URL, files:out});
  }
  async function paintSheet(hi, kind){
    const ho = fam.h[hi], tree = kind === 'tree';
    const rows = ho.m.map((m, mi) => { const t = titleFor(m), me = isSeat(hi, mi) || t[0] === '自己';
      return me ? {n:label(m), cn:'你', sub:'You'} : t.length ? {n:label(m), cn:t.join(' · '), sub:[t.map(pinyin).filter(Boolean).join(' · '), uniq(t.map(gloss).filter(Boolean)).join(' · ')].filter(Boolean).join('   ')} : {n:label(m), cn:'问一问', sub:'wèn yī wèn   ask the family'}; });
    try{ await Promise.all([document.fonts.load('900 60px "Noto Serif SC"', rows.map(r => r.cn).join('') + '拜年见面礼先拜年再吃饼初一二三你亲戚问一'), document.fonts.load('700 40px Inter'), document.fonts.load('500 40px Inter')]); }catch(e){}
    /* the tree is drawn from the same sum as the one on screen, at the width it has there, so anyone the family dragged stays where they put them */
    const ns = tree ? treeNodes(ho) : [], live = document.querySelector('#room-family .f-tree[data-tree="' + hi + '"]'), TW = (live && +live.dataset.w) || 350, TH = tree ? treeLay(ho, ns, TW) : 0;
    const W = 1080, R = 118, TOP = 430, K = (W - 140) / TW, BODY = tree ? Math.round(TH * K) + 30 : rows.length * R + 24, H = Math.max(1350, TOP + BODY + 276), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const S = seat, srcOf = n => n.root ? (fam.ph || 'assets/people/peer' + (fam.s ? 'M' : 'F') + '.webp') : (n.m.ph || 'assets/people/' + portraitOf(keysOf(n.p)) + '.webp');
    const [logo, flower] = await Promise.all([loadImg('assets/mlb-logo.png'), loadImg('assets/flower.png')]);
    const faces = tree ? await Promise.all(ns.map(n => loadImg(srcOf(n)))) : [];
    const rr = (a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
    const sp = (t, px, py, gap) => { let w = 0; for(const ch of t) w += x.measureText(ch).width + gap; let cx = px - (w - gap) / 2; x.textAlign = 'left'; for(const ch of t){ x.fillText(ch, cx, py); cx += x.measureText(ch).width + gap; } x.textAlign = 'center'; };
    const fit = (t, font, max, size) => { x.font = font.replace('#', size); while(x.measureText(t).width > max && size > 22){ size -= 2; x.font = font.replace('#', size); } };
    x.fillStyle = '#FFF7E6'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#E5AC3E'; x.fillRect(0, 0, W, 26); for(let i = 0; i < 18; i++){ x.beginPath(); x.arc(30 + i * 60, 26, 30, 0, Math.PI); x.fill(); }
    x.textAlign = 'center'; x.fillStyle = '#16324A'; x.font = '700 24px Inter'; sp('MDM LING BAKERY  ·  CHINESE NEW YEAR 2027', W / 2, 118, 6);
    x.fillStyle = '#E3372A'; x.font = '900 60px "Noto Serif SC"'; sp('先拜年，再吃饼', W / 2, 196, 6);
    x.fillStyle = '#16324A'; fit(ho.n, '700 #px Inter', W - 160, 66); x.fillText(ho.n, W / 2, 300);
    const who = seat ? label(fam.h[seat.h].m[seat.m]) : (fam.me || '');
    x.fillStyle = '#4E3C37'; x.font = '500 30px Inter'; x.fillText([HOUSE_WHEN[ho.w], who ? 'what ' + who + ' calls everyone' : 'what to call everyone'].filter(Boolean).join('  ·  ').slice(0, 60), W / 2, 356);
    /* the list */
    const X = 70, CW = W - 140, CH = BODY;
    x.save(); x.shadowColor = 'rgba(22,50,74,.16)'; x.shadowBlur = 50; x.shadowOffsetY = 22; rr(X, TOP - 12, CW, CH, 34); x.fillStyle = '#fff'; x.fill(); x.restore();
    x.fillStyle = '#E3372A'; rr(X, TOP - 12, CW, 12, 6); x.fill();
    if(tree){ const OY = TOP + 12, cut = (t, max) => { if(x.measureText(t).width <= max) return t; while(t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
      x.strokeStyle = '#E5AC3E'; x.lineWidth = 2.5 * K; x.lineCap = 'round'; x.globalAlpha = .85;
      ns.filter(n => n.ln).forEach(n => { const a = n.ln, ax = X + a.x * K, ay = OY + (a.y + 32) * K, bx = X + n.x * K, by = OY + (n.y + 32) * K, mid = (ay + by) / 2;
        x.beginPath(); x.moveTo(ax, ay); if(Math.abs(a.y - n.y) < 40) x.lineTo(bx, by); else x.bezierCurveTo(ax, mid, bx, mid, bx, by); x.stroke(); });
      x.globalAlpha = 1;
      ns.labels.forEach(l => { const ly = OY + l.y * K; if(l.box){ x.save(); rr(X + l.x * K, ly, l.w * K, l.h * K, 14 * K); x.fillStyle = 'rgba(229,172,62,.11)'; x.fill(); x.strokeStyle = 'rgba(184,138,46,.3)'; x.lineWidth = 2; x.stroke(); x.restore(); } else { x.fillStyle = '#1E7F86'; x.font = "700 " + Math.round(11.5 * K) + "px Inter, 'Noto Sans SC', sans-serif"; x.fillText(l.t, W / 2, ly + 16 * K); } });
      ns.forEach((n, i) => { const cx = X + n.x * K, cy = OY + (n.y + 28) * K, r = 28 * K; let cn, sub = '', me = false;
        if(n.root){ const t = S ? seatOf([], seatPath(), fam.s).slice(0,2) : [], ok = t.length && t.every(v => pinyin(v) && v.length <= 4); me = !S; cn = S ? (ok ? t[0] : t.length ? '亲戚' : '问一问') : '你 You'; sub = S && ok ? pinyin(t[0]) : ''; }
        else { const t = titleFor(n.m); me = isSeat(hi, n.mi) || t[0] === '自己'; cn = me ? '你 You' : t.length ? t[0] : '问一问'; sub = me ? '' : t.length ? pinyin(t[0]) || '' : 'ask the family'; }
        const name = n.root ? (fam.me || (shared ? 'Sender' : 'Me')) : label(n.m), ring = me ? '#2E8B6E' : '#E5AC3E';
        x.save(); x.shadowColor = 'rgba(22,50,74,.2)'; x.shadowBlur = 10 * K; x.shadowOffsetY = 5 * K; x.fillStyle = ring; x.beginPath(); x.arc(cx, cy, r + 4.5 * K, 0, 7); x.fill(); x.restore();
        x.fillStyle = '#FFFDF7'; x.beginPath(); x.arc(cx, cy, r + 3 * K, 0, 7); x.fill();
        x.fillStyle = '#F6E7C6'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
        const im = faces[i]; if(im && im.width){ const s = Math.max(2 * r / im.width, 2 * r / im.height), dw = im.width * s, dh = im.height * s; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.drawImage(im, cx - dw / 2, cy - r, dw, dh); x.restore(); }
        x.textAlign = 'center'; x.fillStyle = '#16324A'; x.font = '600 ' + Math.round(11.5 * K) + 'px Inter'; x.fillText(cut(name, 78 * K), cx, OY + (n.y + 74) * K);
        x.fillStyle = me ? '#2E8B6E' : '#E3372A'; x.font = me ? '700 ' + Math.round(12.5 * K) + 'px Inter' : '900 ' + Math.round(16 * K) + 'px "Noto Serif SC"'; x.fillText(cut(cn, 92 * K), cx, OY + (n.y + 93) * K);
        if(sub){ x.fillStyle = '#4E3C37'; x.font = '500 ' + Math.round(9.5 * K) + 'px Inter'; x.fillText(cut(sub, 92 * K), cx, OY + (n.y + 106) * K); } }); }
    else rows.forEach((r, i) => { const y = TOP + i * R + 12;
      if(i){ x.strokeStyle = 'rgba(22,50,74,.09)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X + 40, y); x.lineTo(X + CW - 40, y); x.stroke(); }
      x.textAlign = 'left'; x.fillStyle = '#16324A'; fit(r.n, '600 #px Inter', 380, 38); x.fillText(r.n, X + 44, y + 72);
      x.textAlign = 'right'; x.fillStyle = r.cn === '你' ? '#2E8B6E' : '#E3372A'; fit(r.cn, '900 #px "Noto Serif SC"', 440, 52); x.fillText(r.cn, X + CW - 44, y + 62);
      x.fillStyle = '#4E3C37'; fit(r.sub, '500 #px Inter', 470, 24); x.fillText(r.sub, X + CW - 44, y + 98); });
    x.textAlign = 'center';
    if(flower){ x.fillStyle = '#FFF7E6'; x.beginPath(); x.arc(W / 2, TOP - 12, 46, 0, 7); x.fill(); x.drawImage(flower, W / 2 - 32, TOP - 44, 64, 64); }
    const F = TOP + CH + 30;
    x.fillStyle = '#16324A'; x.font = '700 30px Inter'; x.textAlign = 'left'; x.fillText('拜年见面礼  The Visiting Guide', X + 6, F + 70);
    x.font = '500 26px Inter'; x.fillStyle = '#4E3C37'; x.fillText('Make one for the house you’re visiting.', X + 6, F + 114);
    if(PUBLIC_URL){ x.font = '500 22px Inter'; x.fillStyle = '#8A7468'; x.fillText(PUBLIC_URL.replace(/^https?:\/\/|\/$/g, ''), X + 6, F + 156); }
    if(logo){ const h = 76, w = logo.width * h / logo.height; x.drawImage(logo, W - X - w, F + 60, w, h); }
    if(tree) window.lastTree = cv; else window.lastSheet = cv;
    return cv;
  }

  /* ---------- sheets ---------- */
  const modal = html => { const m = $('#modal'); m.innerHTML = '<div class="msheet">' + html + '</div>'; m.classList.add('open'); requestAnimationFrame(() => m.classList.add('on')); m.onclick = e => { if(e.target === m) closeModal(); }; if(window.navSync) navSync(); return m; };
  window.modalSheet = modal;
  window.closeModal = () => { $('#modal').classList.remove('on', 'open'); if(window.paintChip) paintChip(); if(window.navSync) navSync(); };
  window.confirmBox = (t, d, yes, fn) => { modal(`<div class="mhead"><h3>${t}</h3></div><p class="mp">${d}</p><div class="mbtns"><button class="btn" id="c-yes">${yes}</button><button class="btn line" id="c-no">Keep It</button></div>`); $('#c-yes').onclick = () => { closeModal(); fn(); }; $('#c-no').onclick = closeModal; };

  function pickSeat(){
    let h = '<div class="mhead"><h3>Who are you?</h3><button class="link" id="s-x">Close</button></div><p class="mp">Choose yourself. The titles change to what you call everyone.</p><div class="seats">';
    h += `<button class="sopt${seat ? '' : ' on'}" data-s="me"><b>${esc(fam.me || (shared ? 'The one who sent this' : 'Me'))}</b><span>${shared ? 'sent you the link' : 'made this list'}</span></button>`;
    fam.h.forEach((ho, hi) => ho.m.forEach((m, mi) => h += `<button class="sopt${isSeat(hi, mi) ? ' on' : ''}" data-s="${hi}.${mi}"><b>${esc(label(m))}</b><span>${esc(ho.n)}</span></button>`));
    modal(h + '</div>'); $('#s-x').onclick = closeModal;
    $$('.sopt').forEach(b => b.onclick = () => { const v = b.dataset.s; seat = v === 'me' ? null : {h:+v.split('.')[0], m:+v.split('.')[1]}; store.set('seen-' + pack(fam).slice(0,12), 1); closeModal(); draw(); chime(); });
  }

  /* camera or library: phones show their own chooser for a plain picker, so one tap is enough; the camera button is offered where there is room */
  window.famPhotoMenu = done => pickPhoto(false, done);
  function editHouse(hi){
    const isNew = hi < 0; const ho = ensureIds(isNew ? {n:'', w:fam.h.length ? 1 : 0, g:'', m:[]} : JSON.parse(JSON.stringify(fam.h[hi])));
    let adding = null, fresh = -1;   /* adding: the path being built for a new person. fresh: the person just added, so their face can pop into the tree */
    const parents = () => { if(adding.p.length < 2) return []; const q = adding.p.slice(0, -1).join(','); return ho.m.map((m, i) => ({m, i})).filter(o => o.m.p.join(',') === q && o.i !== adding.edit); };   /* used by both the adder and its buttons, so it lives here (3 Jan 2027 fix) */
    const paint = () => {
      let h = `<div class="mhead"><h3>${isNew ? 'Add a house' : 'Edit this house'}</h3><button class="link" id="h-x">Cancel</button></div>`;
      if(isNew && !fam.h.length) h += `<div class="two"><label class="fld"><span>Your family</span><input id="h-fam" maxlength="30" placeholder="The Tan family" value="${esc(fam.n)}" autocomplete="off"></label><label class="fld"><span>Your name</span><input id="h-me" maxlength="24" placeholder="Mei Ling" value="${esc(fam.me || '')}" autocomplete="off"></label></div>
        <div class="fld"><span>I am a</span></div><div class="chips pick" id="h-sex"><button type="button" aria-pressed="${!fam.s}">Woman</button><button type="button" aria-pressed="${!!fam.s}">Man</button></div>`;
      h += `<label class="fld"><span>Whose house</span><input id="h-n" maxlength="30" placeholder="Ah Ma's house" value="${esc(ho.n)}" autocomplete="off"></label>
        <div class="chips" id="h-names">${HOUSE_NAMES.map(n => '<button type="button">' + n + '</button>').join('')}</div>
        <div class="fld"><span>When you visit</span></div><div class="chips pick" id="h-when">${HOUSE_WHEN.map((w,i) => '<button type="button" aria-pressed="' + (ho.w === i) + '">' + w + '</button>').join('')}</div>
        <div class="fld"><span>Who's there</span></div>${inlineTree(-1, true)}<p class="t-tip ed"><span class="tw-swipe" hidden>Slide sideways to see everyone. </span>${ho.m.length ? 'Tap anyone to change them or add their family. Tap yourself to add your own.' : 'Your family tree starts with you. Add the first person below and watch it grow.'}</p>`;
      const rootQuick = () => '<div class="astep"><b>+</b>Add your family</div><div class="chips qadd">' + [6,7,8,9,2,3,4,5,0,1].map(k => '<button type="button" data-q="' + k + '"><b>' + KEYS[k].cn + '</b>' + (KEYS[k].sh || KEYS[k].en) + '</button>').join('') + '</div>';
      if(adding && adding.root){
        h += `<div class="adder" id="adder"><div class="astep"><b>›</b>You</div>
          <div class="arow who"><button type="button" class="aface" id="a-ph" style="background-image:${face(fam.ph, null, fam.s)}" aria-label="Change your photo">${''}</button><input id="a-me" maxlength="24" placeholder="Your name" value="${esc(fam.me || '')}" autocomplete="off"></div>
          <div class="astep"><b>›</b>I am a</div><div class="chips pick" id="a-sex"><button type="button" aria-pressed="${!fam.s}">Woman</button><button type="button" aria-pressed="${!!fam.s}">Man</button></div>
          <p class="f-note">Tap the face to use your own photo. It stays on this phone.</p>
          ${rootQuick()}
          <div class="mbtns"><button type="button" class="btn" id="a-x">Done</button></div></div>`;
      }else if(adding){
        /* 3 Jan 2027: older or younger than me, when the title depends on it; and whose child or partner, when two people share the description above them */
        /* one dad and one mum each (3 Jan 2027 test: a second Dad had nowhere to go in the tree) */
        const twin = () => { const k = adding.p[adding.p.length - 1]; if(k !== 0 && k !== 1) return null; const q = adding.p.join(','); return ho.m.find((m, i) => i !== adding.edit && m.p.join(',') === q && (m.u || '') === (adding.u || '')) || null; };
        const extra = () => { let s = ''; const tw = twin(); if(tw) return '<p class="f-note a-twin">' + esc(chainShort(keysOf(adding.p))) + ' is already on the list' + (tw.n ? ' as ' + esc(tw.n) : '') + '. Tap them in the tree to change them.</p>'; const f = lookup(keysOf(adding.p), fam.s).fwd.slice(0, 2), last = KEYS[adding.p[adding.p.length - 1]];
          if(adding.p.length && ageSplit(f)) s += '<div class="astep"><b>3</b>Older or younger than you</div><div class="chips pick" id="a-age"><button type="button" data-a="o" aria-pressed="' + (adding.a === 'o') + '">Older · ' + f[0] + '</button><button type="button" data-a="y" aria-pressed="' + (adding.a === 'y') + '">Younger · ' + f[1] + '</button></div>';
          const ps = parents(); if(ps.length > 1){ if(!ps.some(o => ensureIds(ho) && o.m.id === adding.u)) adding.u = ps[0].m.id;
            s += '<div class="astep"><b>' + (ageSplit(f) ? 4 : 3) + '</b>Whose ' + esc(last.en.toLowerCase()) + '</div><div class="chips pick" id="a-up">' + ps.map(o => '<button type="button" data-u="' + o.m.id + '" aria-pressed="' + (adding.u === o.m.id) + '">' + esc(label(o.m)) + '</button>').join('') + '</div>'; }
          return s; };
        /* 3 Jan 2027 (Kien: a friend with 50 relatives kept rebuilding the chain from Me). Tap anyone, then add their family in one tap. */
        const quickHTML = (base, who) => { if(base.length >= 5) return ''; const bk = keysOf(base), ks = [6,7,8,9,2,3,4,5,0,1].filter(k => allowed(KEYS[k], bk));
          return '<div class="astep"><b>+</b>Add ' + (base.length ? esc(who) + '\'s' : 'your') + ' family</div><div class="chips qadd">' + ks.map(k => '<button type="button" data-q="' + k + '"><b>' + KEYS[k].cn + '</b>' + (KEYS[k].sh || KEYS[k].en) + '</button>').join('') + '</div>'; };
        const p = keysOf(adding.p), t = p.length ? tcell(lookup(p, fam.s).fwd) : '', edit = adding.edit != null;
        h += `<div class="adder" id="adder"><div class="astep"><b>1</b>${edit ? 'Change this person' : 'Who is it'}</div>
          <div class="arow who"><button type="button" class="aface" id="a-ph" style="background-image:${adding.ph ? 'url(' + adding.ph + ')' : 'none'}" aria-label="Add a photo">${adding.ph ? '' : '<span>Add<br>photo</span>'}</button><input id="a-n" maxlength="24" placeholder="Their name, e.g. Uncle Boon" value="${esc(adding.n)}" autocomplete="off"></div>
          <div class="astep"><b>2</b>How are they related to you</div>
          <div class="apath"><span class="me">Me</span>${p.map((k,i) => '<span class="arrow">›</span><span class="tok">' + (i === p.length-1 ? k.en : k.poss) + '</span>').join('') || '<span class="arrow">›</span><span class="ghost">tap below, one step at a time</span>'}${t}${edit && !adding.chg ? '<button type="button" class="link" id="a-chg">Change</button>' : p.length ? '<button type="button" class="link" id="a-undo">Undo</button>' : ''}</div>
          <div class="akeys"${edit && !adding.chg ? ' hidden' : ''}>${KEYS.map((k,i) => '<button type="button" class="' + k.cls + '" data-k="' + i + '"' + (p.length >= 5 || !allowed(k, p) ? ' disabled' : '') + '><b>' + k.cn + '</b><span>' + (k.sh || k.en) + '</span></button>').join('')}</div>
          ${extra()}
          ${edit ? quickHTML(adding.p, adding.n || chainShort(p)) : ''}
          <div class="mbtns two"><button type="button" class="btn line" id="a-x">Cancel</button><button type="button" class="btn" id="a-ok"${p.length && !twin() ? '' : ' disabled'}>${edit ? 'Save' : 'Add Them'}</button></div>${!edit && p.length && !twin() && ![0, 1].includes(adding.p[adding.p.length - 1]) ? '<button type="button" class="link a-more" id="a-more">Add them, then another ' + esc((p[p.length - 1].sh || p[p.length - 1].en).toLowerCase()) + '</button>' : ''}${edit ? '<button type="button" class="link a-del" id="a-del">Take them out of this house</button>' : ''}</div>`;
      }else{
        h += '<button type="button" class="f-add small" id="h-addm"><i>+</i>Add a person</button>';
        h += `<div class="fld"><span>What you're bringing</span></div><div class="gpick" id="h-g"><button type="button" aria-pressed="${!ho.g}" data-g=""><i>?</i><span>Not sure yet</span></button>${Object.keys(GIFTS).map(k => '<button type="button" aria-pressed="' + (ho.g === k) + '" data-g="' + k + '"><img src="assets/gifts/' + GIFTS[k].img + '.jpg" alt="" loading="lazy"><span>' + esc(GIFTS[k].name.replace(/^[一-鿿]+ /, '')) + '</span></button>').join('')}</div>
        <div class="mbtns${isNew ? '' : ' two'}">${isNew ? '' : '<button type="button" class="btn line" id="h-del">Remove</button>'}<button type="button" class="btn" id="h-ok">${isNew ? 'Create The House' : 'Save This House'}</button></div>`;
      }
      const m = modal(h), sh = m.querySelector('.msheet'); m.classList.add('on');
      const tr = sh.querySelector('.tw');
      wireInline(tr, ho, -1, true, o => { keep(); adding = o.root ? {root:1} : o.ghost ? {p:o.p.slice(), n:'', ph:''} : {p:ho.m[o.mi].p.slice(), n:ho.m[o.mi].n || '', ph:ho.m[o.mi].ph || '', edit:o.mi, id:ho.m[o.mi].id, a:ho.m[o.mi].a || '', u:ho.m[o.mi].u}; clack(); paint(); }, fresh >= 0 ? fresh : adding && adding.edit != null ? adding.edit : -1);
      if(fresh >= 0){ sh.scrollTop = Math.max(0, tr.offsetTop - 64); fresh = -1; }
      const keep = () => { const n = $('#h-n'); if(n) ho.n = n.value.trim(); const f = $('#h-fam'); if(f) fam.n = f.value.trim(); const me = $('#h-me') || $('#a-me'); if(me) fam.me = me.value.trim(); const a = $('#a-n'); if(a && adding) adding.n = a.value.trim(); };
      $('#h-x').onclick = closeModal;
      $$('#h-names button').forEach(b => b.onclick = () => { $('#h-n').value = b.textContent; pip(600); });
      $$('#h-when button').forEach((b,i) => b.onclick = () => { keep(); ho.w = i; paint(); });
      $$('#h-sex button, #a-sex button').forEach((b, i) => b.onclick = () => { keep(); fam.s = i; pip(600); const y = sh.scrollTop; paint(); $('#modal .msheet').scrollTop = y; });
      const toAdder = () => { const a = $('#adder'), s2 = $('#modal .msheet'); if(a) s2.scrollTop = Math.max(0, a.offsetTop - 12); };
      if(adding && adding.root){
        $('#a-ph').onclick = () => famPhotoMenu(v => { keep(); fam.ph = v; paint(); });
        $$('.qadd button').forEach(b => b.onclick = () => { keep(); adding = {p:[+b.dataset.q], n:'', ph:''}; clack(); paint(); });
        $('#a-x').onclick = () => { keep(); adding = null; const y = sh.scrollTop; paint(); $('#modal .msheet').scrollTop = Math.max(0, $('#modal .tw').offsetTop - 64); };
        toAdder();
      }else if(adding){
        $$('.akeys button').forEach(b => b.onclick = () => { keep(); adding.p.push(+b.dataset.k); adding.a = ''; adding.u = undefined; clack(); paint(); });
        const un = $('#a-undo'); if(un) un.onclick = () => { keep(); adding.p.pop(); adding.a = ''; adding.u = undefined; paint(); };
        $('#a-ph').onclick = () => famPhotoMenu(v => { keep(); adding.ph = v; paint(); });
        $('#a-x').onclick = () => { keep(); adding = null; paint(); };
        const chg = $('#a-chg'); if(chg) chg.onclick = () => { keep(); adding.chg = 1; paint(); };
        $$('#a-age button').forEach(b => b.onclick = () => { keep(); adding.a = adding.a === b.dataset.a ? '' : b.dataset.a; pip(600); const y = sh.scrollTop; paint(); $('#modal .msheet').scrollTop = y; });
        $$('#a-up button').forEach(b => b.onclick = () => { keep(); adding.u = b.dataset.u; pip(600); const y = sh.scrollTop; paint(); $('#modal .msheet').scrollTop = y; });
        const commit = () => { ensureIds(ho); const nu = adding.ph ? {p:adding.p, n:adding.n, ph:adding.ph} : {p:adding.p, n:adding.n};
          nu.id = adding.id || newId(); if(adding.a && ageSplit(lookup(keysOf(adding.p), fam.s).fwd.slice(0, 2))) nu.a = adding.a; if(adding.u && parents().some(o => o.m.id === adding.u)) nu.u = adding.u;
          if(adding.edit != null){ ho.m[adding.edit] = nu; fresh = adding.edit; } else { ho.m.push(nu); fresh = ho.m.length - 1; } return nu; };
        $('#a-ok').onclick = () => { keep(); commit(); adding = null; chime(); paint(); };
        const more = $('#a-more'); if(more) more.onclick = () => { keep(); const p2 = adding.p.slice(), u2 = adding.u; commit(); adding = {p:p2, n:'', ph:'', u:u2}; chime(); paint(); const i = $('#a-n'); if(i) i.focus({preventScroll:true}); };
        $$('.qadd button').forEach(b => b.onclick = () => { keep(); const nu = commit(); adding = {p:adding.p.slice().concat(+b.dataset.q), n:'', ph:'', u:nu.id}; clack(); paint(); });
        const ad = $('#a-del'); if(ad) ad.onclick = () => { keep(); ho.m.splice(adding.edit, 1); adding = null; pip(420); paint(); $('#modal .msheet').scrollTop = Math.max(0, $('#modal .tw').offsetTop - 64); };
        toAdder();
      }else{
        $('#h-addm').onclick = () => { keep(); adding = {p:[], n:'', ph:''}; paint(); };
        $$('#h-g button').forEach(b => b.onclick = () => { keep(); ho.g = b.dataset.g; const y = sh.scrollTop; paint(); $('#modal .msheet').scrollTop = y; });
        const del = $('#h-del'); if(del) del.onclick = () => { fam.h.splice(hi, 1); save(); closeModal(); draw(); };
        $('#h-ok').onclick = () => { keep(); if(!ho.n) ho.n = HOUSE_NAMES[Math.min(fam.h.length, HOUSE_NAMES.length - 1)]; if(isNew) fam.h.push(ho); else fam.h[hi] = ho; save(); closeModal(); draw(); chime(); };
      }
    };
    paint();
  }

  /* ============================================================
     THE WHOLE TREE (1 Jan 2027, Kien: let them see the whole family properly, full screen and sideways).
     A real family tree, as wide as the family needs: grandparents on top, each couple side by side, children under their parents.
     It opens over the whole screen, and is moved with one finger and zoomed with two. "Turn Sideways" lays it along the long side
     of the phone for anyone whose screen is locked upright.
     The list only stores each person as a path from the one who made it (dad's elder brother's wife), so:
       - two people with the same description (two elder brothers) sit side by side, and a wife or child is drawn under the first of them;
       - someone described through a person who is not on the list (a cousin, with no uncle listed) gets a faint placeholder for that person.
     ============================================================ */
  const TCW = 96, TGH = 152, TPAD = 44;
  function bigTree(ho, hi, ed){ const S = ed ? null : seat;
    const P = {}, K = p => p.join(','), at = q => P[K(q)] || [], everyone = [];
    const add = (p, m, mi) => { const x = {p, m, mi, ghost:!m}; (P[K(p)] = P[K(p)] || []).push(x); x.first = P[K(p)].length === 1; everyone.push(x); return x; };
    const R = add([], null, -1); R.root = 1; R.ghost = false;
    ho.m.forEach((m, mi) => add(m.p, m, mi));
    ho.m.forEach(m => { for(let i = 1; i < m.p.length; i++){ const q = m.p.slice(0, i); if(!at(q).length) add(q, null, -1); } });
    /* who a person hangs under: the one their u names, if that person is on the list; otherwise the first with that description */
    const ids = {}; ho.m.forEach(m => { if(m.id) ids[m.id] = K(m.p); });
    const belongs = (x, o) => { const u = x.m && x.m.u; if(u && ids[u] === K(x.p.slice(0, -1))) return !!(o.m && o.m.id === u); return !!o.first; };
    const take = (o, ks) => { const out = []; ks.forEach(k => at(o.p.concat(k)).forEach(x => { if(!x.used && belongs(x, o)){ x.used = 1; out.push(x); } })); return out; };
    const withSibs = out => { for(let i = 0; i < out.length; i++) if(out[i].first) take(out[i], [2,3,4,5]).forEach(x => out.push(x)); return out; };
    const sibs = (o, ks) => withSibs(take(o, ks)), kids = o => withSibs(take(o, [8,9]));
    function unit(x){ x.used = 1; const u = {people:[x], kids:[]};
      take(x, [6,7]).forEach(s => { u.people.push(s); kids(s).forEach(c => u.kids.push(unit(c))); });
      kids(x).forEach(c => u.kids.push(unit(c))); return u; }
    const size = u => { u.kids.forEach(size); u.pw = u.people.length; u.w = Math.max(u.pw, u.kids.reduce((n, k) => n + k.w, 0), 1); };
    const head = u => u.people.length ? u.people[0] : head(u.kids[0]);
    let cur = null;
    const put = (x, px, g) => { x.x = px; x.g = g; cur.push(x); };
    function place(u, x, g){ const kg = u.people.length ? g + 1 : g, kw = u.kids.reduce((n, k) => n + k.w, 0); let kx = x + (u.w - kw) / 2;
      u.kids.forEach(k => { place(k, kx, kg); kx += k.w; });
      if(!u.people.length) return;
      let cx = u.kids.length ? (head(u.kids[0]).x + head(u.kids[u.kids.length - 1]).x) / 2 : x + u.w / 2;
      cx = Math.min(x + u.w - u.pw / 2, Math.max(x + u.pw / 2, cx));
      u.people.forEach((p, i) => put(p, cx - u.pw / 2 + i + .5, g)); }
    function lineage(X, link){ const q = X.p, L = [], nodes = cur = [], all = [];
      const walk = u => { if(u.people.length > 1) L.push({couple:u.people}); if(u.kids.length){ const hs = u.kids.map(head); if(u.people.length) L.push({from:u.people, to:hs}); else if(hs.length > 1) L.push({bracket:hs}); } u.kids.forEach(walk); };
      const xu = link ? {people:[{link:X, p:X.p}], kids:[]} : unit(X);
      const el = sibs(X, [2,4]).map(unit), yo = sibs(X, [3,5]).map(unit), top = {people:[], kids:el.concat([xu], yo)};
      let F = at(q.concat(0)).find(x => !x.used), M = at(q.concat(1)).find(x => !x.used);
      if(F && F.first && !M) M = at(F.p.concat(7)).find(x => !x.used); if(M && M.first && !F) F = at(M.p.concat(6)).find(x => !x.used);
      if(!F && !M){ size(top); place(top, 0, 0); all.push(top); }
      else { [F, M].forEach(x => { if(x){ x.used = 1; top.people.push(x); } });
        [F, M].forEach(x => { if(x) kids(x).forEach(c => top.kids.push(unit(c))); });
        const fs = F && F.first ? sibs(F, [2,3,4,5]).map(unit) : [], ms = M && M.first ? sibs(M, [2,3,4,5]).map(unit) : [];
        let x = 0; fs.concat([top], ms).forEach(u => { size(u); place(u, x, -1); x += u.w; all.push(u); });
        const gp = (child, group) => { if(!child || !child.first) return null; const pp = [at(child.p.concat(0)).find(x => !x.used), at(child.p.concat(1)).find(x => !x.used)].filter(Boolean);
          if(!pp.length){ if(group.length) L.push({bracket:group.map(head).concat([child])}); return null; }
          pp.forEach(x => { x.used = 1; }); const hs = group.map(u => head(u).x).concat([child.x]); return {pp, c:(Math.min.apply(null, hs) + Math.max.apply(null, hs)) / 2, to:group.map(head).concat([child])}; };
        const PF = gp(F, fs), PM = gp(M, ms), hasUp = x => x.first && (at(x.p.concat(0)).length || at(x.p.concat(1)).length);
        if(PF && PM){ const need = (PF.pp.concat(PM.pp).some(hasUp) ? 4.5 : (PF.pp.length + PM.pp.length) / 2 + .3) - (PM.c - PF.c); if(need > 0){ PF.c -= need / 2; PM.c += need / 2; } }
        [PF, PM].forEach(g => { if(!g) return; g.pp.forEach((x, i) => put(x, g.c - g.pp.length / 2 + i + .5, -2)); L.push({from:g.pp, to:g.to}); if(g.pp.length > 1) L.push({couple:g.pp}); g.nodes = g.pp.slice(); });
        /* each grandparent's brothers and sisters stand on that grandparent's own side (grandad's on his left, grandma's on her right),
           and that grandparent's parents sit over the lot, so the two families never share a line (3 Jan 2027, Kien drew the cross) */
        [PF, PM].forEach(g => { if(!g) return; g.pp.forEach((x, i) => { if(!x.first) return;
          const left = g.pp.length > 1 ? i === 0 : g === PF, grp = [x];
          sibs(x, [2,3,4,5]).map(unit).forEach(u => { size(u); const xs = g.nodes.filter(n => n.g === -2).map(n => n.x), n0 = nodes.length;
            const outer = u.kids.length > 0 && ((g === PF && !left) || (g === PM && left));   /* one with children of their own keeps to the outside, so they don't land under the other side */
            const goLeft = outer ? g === PF : left, all2 = outer ? nodes.filter(n => n.g === -2).map(n => n.x) : xs;
            place(u, goLeft ? Math.min.apply(null, all2) - .5 - u.w : Math.max.apply(null, all2) + .5, -2); nodes.slice(n0).forEach(n => g.nodes.push(n)); all.push(u); if(outer) L.push({bracket:[head(u), x]}); else grp.push(head(u)); });
          const pp = [at(x.p.concat(0)).find(y => !y.used), at(x.p.concat(1)).find(y => !y.used)].filter(Boolean);
          if(!pp.length){ if(grp.length > 1) L.push({bracket:grp}); return; }
          const hx = grp.map(n => n.x); let c = (Math.min.apply(null, hx) + Math.max.apply(null, hx)) / 2; if(grp.length === 1 && g.pp.length > 1) c += left ? -.62 : .62;
          pp.forEach((y, j) => { y.used = 1; put(y, c - pp.length / 2 + j + .5, -3); g.nodes.push(y); }); L.push({from:pp, to:grp}); if(pp.length > 1) L.push({couple:pp}); }); });
        if(PF && PM){ let need = 0; [-2, -3].forEach(gg => { const a = PF.nodes.filter(n => n.g === gg).map(n => n.x), b = PM.nodes.filter(n => n.g === gg).map(n => n.x);
            if(a.length && b.length) need = Math.max(need, Math.max.apply(null, a) + 1.2 - Math.min.apply(null, b)); });
          if(need > 0){ PF.nodes.forEach(n => { n.x -= need / 2; }); PM.nodes.forEach(n => { n.x += need / 2; }); } }
      }
      all.forEach(walk); return {nodes, L, who:X}; }
    const trees = [lineage(R)];
    /* a husband's or wife's own family is a second tree beside the first, with that person shown again (dashed) as its link */
    for(let guard = 0; guard < 6; guard++){ const s = everyone.find(x => x.used && x.first && !x.linked && x.p.length && x.p[x.p.length - 1] > 5 && x.p[x.p.length - 1] < 8 && [0,1,2,3,4,5].some(k => at(x.p.concat(k)).some(y => !y.used)));
      if(!s) break; s.linked = 1; trees.push(lineage(s, true)); }
    const rest = everyone.filter(x => !x.used && !x.ghost);
    /* onto one sheet, in pixels */
    const nameOf = x => x.root ? (fam.me || (shared ? 'Sender' : 'Me')) : x.m ? label(x.m) : chainShort(keysOf(x.p));
    const gmin = Math.min.apply(null, trees.map(t => Math.min.apply(null, t.nodes.map(n => n.g)))), gmax = Math.max.apply(null, trees.map(t => Math.max.apply(null, t.nodes.map(n => n.g))));
    const TOP = TPAD + (trees.length > 1 ? 34 : 0), Y = g => TOP + (g - gmin) * TGH, out = {nodes:[], paths:[], labels:[]}; let ox = 0;
    trees.forEach(t => { const xs = t.nodes.map(n => n.x), x0 = Math.min.apply(null, xs) - .5, w = Math.max.apply(null, xs) + .5 - x0, X = x => TPAD + (ox + x - x0) * TCW;
      if(trees.length > 1) out.labels.push({x:TPAD + (ox + w / 2) * TCW, y:TPAD - 4, t:t.who.root ? (fam.me ? fam.me + "'s family" : shared ? "The sender's family" : 'Your family') : nameOf(t.who) + "'s family"});
      t.nodes.forEach(n => out.nodes.push({n, px:X(n.x), py:Y(n.g)}));
      t.L.forEach(l => { if(l.couple){ for(let i = 1; i < l.couple.length; i++) out.paths.push('M' + (X(l.couple[i - 1].x) + 30) + ' ' + (Y(l.couple[i].g) + 28) + 'H' + (X(l.couple[i].x) - 30)); return; }
        const to = l.to || l.bracket, bus = Y(to[0].g) - 15, xs = to.map(k => X(k.x)); let d = '';
        if(l.from){ const a = l.from[0], two = l.from.length > 1, sx = two ? (X(a.x) + X(l.from[1].x)) / 2 : X(a.x); xs.push(sx); d += 'M' + sx + ' ' + (Y(a.g) + (two ? 28 : 112)) + 'V' + bus; }
        d += 'M' + Math.min.apply(null, xs) + ' ' + bus + 'H' + Math.max.apply(null, xs); to.forEach(k => { d += 'M' + X(k.x) + ' ' + bus + 'V' + (Y(k.g) - 5); }); out.paths.push(d); });
      ox += w + 1.1; });
    let W = TPAD * 2 + (ox - 1.1) * TCW, H = Y(gmax) + 122 + TPAD;
    if(rest.length){ out.labels.push({x:TPAD + Math.min(rest.length, 12) * TCW / 2, y:H - TPAD + 18, t:'Also on the list'});
      rest.forEach((x, i) => out.nodes.push({n:x, px:TPAD + (i % 12 + .5) * TCW, py:H - TPAD + 34 + Math.floor(i / 12) * TGH}));
      H += 34 + Math.ceil(rest.length / 12) * TGH; W = Math.max(W, TPAD * 2 + Math.min(rest.length, 12) * TCW); }
    out.W = Math.ceil(W); out.H = Math.ceil(H);
    /* what each person shows: the same name, title and pinyin as everywhere else, from whoever "I am" is set to */
    out.nodes.forEach(o => { const x = o.n.link || o.n; o.link = !!o.n.link; o.ghost = !!x.ghost; o.name = nameOf(x);
      o.mi = x.mi; o.root = !!x.root; o.p = x.p;
      if(x.root){ let t = S ? seatOf([], seatPath(), fam.s).slice(0,2) : []; const sm = S ? seatM() : null; if(sm && sm.a && ageSplit(t)) t = [sm.a === 'o' ? t[1] : t[0]];
        const ok = t.length && t.every(v => pinyin(v) && v.length <= 4 && !bookish(v)); o.me = !S; o.cn = S ? (ok ? faceCn(t) : t.length ? '亲戚' : '问一问') : '你 You'; o.sub = S && ok ? facePy(t) : ''; o.src = fam.ph || 'assets/people/peer' + (fam.s ? 'M' : 'F') + '.webp'; o.en = S && ok ? uniq(t.map(gloss).filter(Boolean)).join(' · ') : ''; }
      else { const t = ed ? byAge(lookup(keysOf(x.p), fam.s).fwd.slice(0,2), x.m) : titleFor(x.m || {p:x.p}); o.me = !!(!ed && x.m && isSeat(hi, x.mi)) || t[0] === '自己'; o.cn = o.me ? '你 You' : t.length ? faceCn(t) : '问一问'; o.sub = o.me ? '' : t.length ? facePy(t) : 'ask the family'; o.src = (x.m && x.m.ph) || 'assets/people/' + portraitOf(keysOf(x.p)) + '.webp'; o.en = o.me ? '' : uniq(t.map(gloss).filter(Boolean)).join(' · '); o.more = o.me || ageSplit(t) || sibPair(t) ? '' : t.slice(1).filter(v => pinyin(v)).join(' · '); } });
    return out; }

  /* THE TREE IN THE PAGE (2 Jan 2027, Kien: the dragged-about tree was messy, show the tidy whole tree everywhere).
     The same wide tree, at a readable size, in a strip that slides sideways with a finger. Every face is a button. */
  function inlineTree(hi, ed){ return '<div class="tw' + (ed ? ' ed' : '') + '" data-tw="' + hi + '"></div>'; }
  function wireInline(el, ho, hi, ed, onTap, focus){ const T = bigTree(ho, hi, ed), W = el.clientWidth || 340, s = Math.max(.74, Math.min(1, (W - 8) / T.W)), w = Math.ceil(T.W * s), h = Math.ceil(T.H * s);
    el.innerHTML = '<div class="tw-sz" style="width:' + Math.max(w, W) + 'px;height:' + h + 'px"><div class="tv-stage" style="width:' + T.W + 'px;height:' + T.H + 'px;left:' + Math.max(0, (W - w) / 2) + 'px;transform:scale(' + s.toFixed(4) + ')"><svg width="' + T.W + '" height="' + T.H + '" viewBox="0 0 ' + T.W + ' ' + T.H + '" aria-hidden="true">' + T.paths.map(d => '<path d="' + d + '"/>').join('') + '</svg>'
      + T.labels.map(l => '<em class="tv-l" style="left:' + l.x + 'px;top:' + l.y + 'px">' + esc(l.t) + '</em>').join('')
      + T.nodes.map((o, i) => '<button type="button" class="tn tvn' + (o.me ? ' me' : '') + (o.ghost ? ' ghost' : '') + (o.link ? ' lk' : '') + '" data-i="' + i + '" style="left:' + (o.px - 40) + 'px;top:' + o.py + 'px"><i style="background-image:url(' + o.src + ')"></i><span>' + esc(o.name) + '</span><b>' + o.cn + '</b><small>' + (o.ghost ? (ed ? 'tap to add' : 'not on this list') : o.sub) + '</small></button>').join('') + '</div></div>';
    const wide = w > W + 6, tip = el.parentNode.querySelector('.tw-swipe'); el.classList.toggle('wide', wide); if(tip) tip.hidden = !wide;
    const at = T.nodes.find(o => focus != null && focus >= 0 && !o.link && o.mi === focus) || T.nodes.find(o => o.root && !o.link) || T.nodes[0];
    if(wide) el.scrollLeft = Math.max(0, at.px * s - W / 2);
    if(focus != null && focus >= 0){ const b = el.querySelector('[data-i="' + T.nodes.indexOf(at) + '"]'); if(b) b.classList.add('pop'); }
    el.querySelectorAll('.tn').forEach(b => b.onclick = () => { if(onTap) onTap(T.nodes[+b.dataset.i]); });
    return T; }

  function openTree(hi){ const ho = fam.h[hi]; if(!ho) return; const T = bigTree(ho, hi), old = document.getElementById('tv'); if(old) old.remove();
    const tv = document.createElement('div'); tv.id = 'tv'; tv.className = 'tv';
    tv.innerHTML = `<div class="tv-in"><header><div><b>${esc(ho.n)}</b><span>${ho.m.length + 1} people · one finger to move, two to zoom</span></div><button type="button" id="tv-x">Close</button></header>
      <div class="tv-port"><div class="tv-stage" style="width:${T.W}px;height:${T.H}px"><svg width="${T.W}" height="${T.H}" viewBox="0 0 ${T.W} ${T.H}" aria-hidden="true">${T.paths.map(d => '<path d="' + d + '"/>').join('')}</svg>
        ${T.labels.map(l => '<em class="tv-l" style="left:' + l.x + 'px;top:' + l.y + 'px">' + esc(l.t) + '</em>').join('')}
        ${T.nodes.map(o => '<div class="tn tvn' + (o.me ? ' me' : '') + (o.ghost ? ' ghost' : '') + (o.link ? ' lk' : '') + '" style="left:' + (o.px - 40) + 'px;top:' + o.py + 'px"><i style="background-image:url(' + o.src + ')"></i><span>' + esc(o.name) + '</span><b>' + o.cn + '</b><small>' + (o.ghost ? 'not on this list' : o.sub) + '</small></div>').join('')}</div><div class="tv-card" hidden></div></div>
      <footer><button type="button" id="tv-out" aria-label="Zoom out">−</button><button type="button" id="tv-fit">Fit</button><button type="button" id="tv-in" aria-label="Zoom in">+</button><button type="button" id="tv-rot">Turn Sideways</button><button type="button" id="tv-save">Save Picture</button></footer></div>`;
    document.body.appendChild(tv);
    const box = tv.querySelector('.tv-in'), port = tv.querySelector('.tv-port'), stage = tv.querySelector('.tv-stage'), st = {s:1, x:0, y:0, rot:false, touched:false};
    const apply = () => { stage.style.transform = 'translate(' + st.x.toFixed(1) + 'px,' + st.y.toFixed(1) + 'px) scale(' + st.s.toFixed(4) + ')'; };
    const clampS = s => Math.max(.16, Math.min(2.4, s));
    function frame(){ const wide = innerWidth > innerHeight; tv.querySelector('#tv-rot').hidden = wide && !st.rot; if(wide && st.rot) st.rot = false;
      box.style.cssText = st.rot ? 'width:' + innerHeight + 'px;height:' + innerWidth + 'px;transform-origin:0 0;transform:rotate(90deg) translateY(-100%)' : '';
      tv.querySelector('#tv-rot').textContent = st.rot ? 'Turn Upright' : 'Turn Sideways'; box.classList.toggle('short', (st.rot ? innerWidth : innerHeight) < 520); box.classList.toggle('tight', (st.rot ? innerHeight : innerWidth) < 700); }
    function fit(){ const w = port.clientWidth, h = port.clientHeight, all = Math.min(w / T.W, h / T.H); st.s = Math.max(.38, Math.min(1.2, all));
      if(all >= .38){ st.x = (w - T.W * st.s) / 2; st.y = (h - T.H * st.s) / 2; }
      else { const me = T.nodes.find(o => o.me) || T.nodes[0]; st.x = Math.min(0, Math.max(w - T.W * st.s, w / 2 - me.px * st.s)); st.y = T.H * st.s <= h ? (h - T.H * st.s) / 2 : Math.min(0, Math.max(h - T.H * st.s, h / 2 - (me.py + 50) * st.s)); if(T.W * st.s <= w) st.x = (w - T.W * st.s) / 2; }
      apply(); }
    const whole = () => { const w = port.clientWidth, h = port.clientHeight; st.s = clampS(Math.min(w / T.W, h / T.H)); st.x = (w - T.W * st.s) / 2; st.y = (h - T.H * st.s) / 2; apply(); };
    const loc = e => { if(!st.rot){ const r = port.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; } return {x:e.clientY - port.offsetLeft, y:innerWidth - e.clientX - port.offsetTop}; };
    const zoomAt = (p, f) => { const ns = clampS(st.s * f); st.x = p.x - (p.x - st.x) * ns / st.s; st.y = p.y - (p.y - st.y) * ns / st.s; st.s = ns; apply(); };
    const pts = new Map(), card = tv.querySelector('.tv-card'), els = [...tv.querySelectorAll('.tvn')]; let tap = null;
    /* a tap on a face brings up that person in large type: the tree is small when the whole family is on screen */
    function pick(p){ const sx = (p.x - st.x) / st.s, sy = (p.y - st.y) / st.s, i = T.nodes.findIndex(o => Math.abs(sx - o.px) < 46 && sy > o.py - 8 && sy < o.py + 114); els.forEach(e => e.classList.remove('sel'));
      if(i < 0){ card.hidden = true; return; } const o = T.nodes[i]; els[i].classList.add('sel'); clack();
      card.innerHTML = '<i style="background-image:url(' + o.src + ')"></i><div><small>' + esc(o.name) + '</small><b' + (o.me ? ' class="me"' : '') + '>' + o.cn + (o.more ? '<u> · ' + o.more + '</u>' : '') + '</b><span>' + [o.sub, o.en].filter(Boolean).join('  ·  ') + '</span>' + (o.ghost ? '<em>Not on this list. Shown so the family lines join up.</em>' : o.link ? '<em>Shown twice: beside their husband or wife, and here with their own family.</em>' : '') + '</div>'; card.hidden = false; }
    port.addEventListener('pointerdown', e => { const p = loc(e); tap = pts.size ? null : {x:p.x, y:p.y, far:0}; pts.set(e.pointerId, p); try{ port.setPointerCapture(e.pointerId); }catch(x){} });
    port.addEventListener('pointermove', e => { if(!pts.has(e.pointerId)) return; const was = pts.get(e.pointerId), now = loc(e); st.touched = true; if(tap) tap.far = Math.max(tap.far, Math.hypot(now.x - tap.x, now.y - tap.y)); if(tap && tap.far < 8 && pts.size === 1){ return; }
      if(pts.size === 1){ st.x += now.x - was.x; st.y += now.y - was.y; apply(); }
      else { const o = [...pts.entries()].find(v => v[0] !== e.pointerId)[1], d0 = Math.hypot(was.x - o.x, was.y - o.y) || 1, d1 = Math.hypot(now.x - o.x, now.y - o.y) || 1;
        st.x += (now.x - was.x) / 2; st.y += (now.y - was.y) / 2; zoomAt({x:(now.x + o.x) / 2, y:(now.y + o.y) / 2}, d1 / d0); }
      pts.set(e.pointerId, now); });
    const drop = e => { const had = pts.has(e.pointerId); pts.delete(e.pointerId); if(had && e.type === 'pointerup' && tap && tap.far < 8 && !pts.size) pick(tap); tap = null; }; port.addEventListener('pointerup', drop); port.addEventListener('pointercancel', drop);
    port.addEventListener('wheel', e => { e.preventDefault(); st.touched = true; zoomAt(loc(e), e.deltaY < 0 ? 1.12 : 1 / 1.12); }, {passive:false});
    const mid = () => ({x:port.clientWidth / 2, y:port.clientHeight / 2});
    const resize = () => { if(!tv.isConnected){ removeEventListener('resize', resize); return; } frame(); fit(); };
    const close = () => { tv.remove(); removeEventListener('resize', resize); removeEventListener('keydown', key); };
    const key = e => { if(e.key === 'Escape') close(); };
    tv.querySelector('#tv-x').onclick = close; tv.querySelector('#tv-in').onclick = () => zoomAt(mid(), 1.3); tv.querySelector('#tv-out').onclick = () => zoomAt(mid(), 1 / 1.3);
    tv.querySelector('#tv-fit').onclick = whole; tv.querySelector('#tv-rot').onclick = () => { st.rot = !st.rot; frame(); fit(); pip(520); };
    tv.querySelector('#tv-save').onclick = async () => { toast('Making your family tree'); const cv = await paintTree(ho, T), b = await new Promise(r => cv.toBlob(r, 'image/png')); if(!b){ toast('Could not make the picture on this phone.'); return; }
      share({title:ho.n, text:ho.n + ': the whole family tree.', url:SITE_URL, files:[new File([b], 'family-tree-wide.png', {type:'image/png'})]}); };
    addEventListener('resize', resize); addEventListener('keydown', key); frame(); fit(); tv.tvState = st; tv.tvTree = T; pip(620);
    if(innerWidth < innerHeight && T.W > T.H * 1.3) tv.querySelector('#tv-rot').classList.add('nudge'); }

  /* the same tree as one wide picture, to keep or send */
  async function paintTree(ho, T){ const HEAD = 150, FOOT = 84, k = Math.max(1, Math.min(4, 2400 / T.W, Math.sqrt(15.5e6 / (T.W * (T.H + HEAD + FOOT)))), Math.min(3, Math.sqrt(15.5e6 / (T.W * (T.H + HEAD + FOOT))))), cv = document.createElement('canvas'); cv.width = Math.round(T.W * k); cv.height = Math.round((T.H + HEAD + FOOT) * k);
    const x = cv.getContext('2d'); x.scale(k, k); const W = T.W, H = T.H + HEAD + FOOT;
    try{ await Promise.all([document.fonts.load('900 16px "Noto Serif SC"', T.nodes.map(o => o.cn).join('') + '先拜年再吃饼'), document.fonts.load('700 14px Inter'), document.fonts.load('500 14px Inter')]); }catch(e){}
    const faces = await Promise.all(T.nodes.map(o => loadImg(o.src)));
    x.fillStyle = '#FFF7E6'; x.fillRect(0, 0, W, H); x.fillStyle = '#E5AC3E'; x.fillRect(0, 0, W, 10);
    x.textAlign = 'center'; x.fillStyle = '#E3372A'; x.font = '900 26px "Noto Serif SC", serif'; x.fillText('先拜年，再吃饼', W / 2, 56);
    x.fillStyle = '#16324A'; x.font = '700 30px Inter, sans-serif'; x.fillText(ho.n, W / 2, 98, W - 60);
    const who = seat ? label(fam.h[seat.h].m[seat.m]) : (fam.me || ''); x.fillStyle = '#4E3C37'; x.font = '500 14px Inter, sans-serif'; x.fillText([HOUSE_WHEN[ho.w], who ? 'what ' + who + ' calls everyone' : 'what to call everyone'].filter(Boolean).join('  ·  '), W / 2, 124, W - 60);
    x.save(); x.translate(0, HEAD); x.strokeStyle = '#E5AC3E'; x.lineWidth = 2.5; x.lineCap = 'round'; x.lineJoin = 'round'; x.globalAlpha = .9; T.paths.forEach(d => x.stroke(new Path2D(d))); x.globalAlpha = 1;
    x.fillStyle = '#1E7C84'; x.font = '700 12px Inter, sans-serif'; T.labels.forEach(l => x.fillText(l.t.toUpperCase(), l.x, l.y + 12));
    T.nodes.forEach((o, i) => { const cx = o.px, cy = o.py + 28, r = 28; x.globalAlpha = o.ghost ? .45 : 1;
      x.fillStyle = o.me ? '#1E7C84' : '#E5AC3E'; x.beginPath(); x.arc(cx, cy, r + 4.5, 0, 7); x.fill(); x.fillStyle = '#FFFDF7'; x.beginPath(); x.arc(cx, cy, r + 3, 0, 7); x.fill(); x.fillStyle = '#F6E7C6'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      if(o.link){ x.save(); x.strokeStyle = '#1E7C84'; x.lineWidth = 2; x.setLineDash([5, 4]); x.beginPath(); x.arc(cx, cy, r + 9, 0, 7); x.stroke(); x.restore(); }
      const im = faces[i]; if(im && im.width && !o.ghost){ const s = Math.max(2 * r / im.width, 2 * r / im.height), dw = im.width * s, dh = im.height * s; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.drawImage(im, cx - dw / 2, cy - r, dw, dh); x.restore(); }
      x.lineWidth = 5; x.strokeStyle = '#FFF7E6'; x.lineJoin = 'round';
      /* Safari draws nothing when text is wider than the maxWidth it is given (3 Jan 2027), so shrink the type to fit instead */
      const txt = (t, font, col, y) => { if(!t) return; const m = /([\d.]+)px/.exec(font), base = m ? +m[1] : 13; let sz = base; x.font = font;
        while(sz > base * .68 && x.measureText(t).width > TCW - 6){ sz -= .5; x.font = font.replace(m[0], sz + 'px'); }
        while(x.measureText(t).width > TCW - 6 && t.length > 3) t = t.slice(0, -2) + '…';
        x.fillStyle = col; x.strokeText(t, cx, y); x.fillText(t, cx, y); };
      txt(o.name, '700 13px Inter, sans-serif', '#16324A', o.py + 77); if(o.me) txt(o.cn, '700 15px Inter, sans-serif', '#1E7C84', o.py + 97); else txt(o.cn, '900 20px "Noto Serif SC", serif', '#E3372A', o.py + 98);
      txt(o.ghost ? 'not on this list' : o.sub, '500 11.5px Inter, sans-serif', '#4E3C37', o.py + 113); x.globalAlpha = 1; });
    x.restore(); x.textAlign = 'left'; x.fillStyle = '#16324A'; x.font = '700 13px Inter, sans-serif'; x.fillText('拜年见面礼  The Visiting Guide', 28, H - 44); x.fillStyle = '#4E3C37'; x.font = '400 11px Inter, sans-serif'; x.fillText(SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, ''), 28, H - 26);
    return cv; }

  ROOMS.family = {
    open(arg){
      if(arg && arg.shared){ const f = unpack(arg.shared); if(f){ fam = f; shared = true; seat = null; draw(); if(!store.get('seen-' + pack(fam).slice(0,12))) setTimeout(() => { if(shared && !seat) pickSeat(); }, 900);   /* a relative opening the link is asked who they are, so the titles are theirs from the start */
        return; } toast('That link looks incomplete. Ask them to send it again.'); }
      if(!shared || !(arg && arg.keep)){ shared = false; fam = store.get('family', null); seat = null; }
      draw();
    },
    paint: (hi, kind) => paintSheet(hi, kind), tree: hi => bigTree(fam.h[hi], hi), openTree, paintTree: hi => paintTree(fam.h[hi], bigTree(fam.h[hi], hi)),   /* test hook: the cheat sheet picture */
    most: () => { const f = store.get('family', null); return f && f.h ? f.h.reduce((n,h) => Math.max(n, h.m ? h.m.length : 0), 0) : 0; }   /* the fullest house: three people or more earns the tickets */
  };
})();
