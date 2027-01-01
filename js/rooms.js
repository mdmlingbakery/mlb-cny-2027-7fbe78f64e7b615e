/* ============================================================
   The blue door (First Visit), the red door (What To Bring), and the giveaway entry.
   ============================================================ */
(function(){
  const ROOMS = window.ROOMS = window.ROOMS || {};
  const RANGE = 'https://www.mdmlingbakery.com/category/cookies-snacks';

  ROOMS.guests = { open(){
    if($('#room-guests').innerHTML) return;
    $('#room-guests').innerHTML = roomBar('做客', 'First Visit', 1) + `<div class="rbody">
      <div class="g-hero"><img src="assets/people/peerF.webp" alt=""><div><h2>Invited to a Chinese home this New Year</h2><p>Seven things to know before you ring the bell. Nobody expects you to get everything right. Turning up and trying is the point.</p></div></div>
      <ol class="g-list">${GUESTS.map((g,i) => `<li><i>${g.cn}</i><div><b>${g.t}</b><p>${g.d}</p></div></li>`).join('')}</ol>
      <button class="g-lohei" data-go="lohei"><img src="assets/lohei/plate.webp" alt=""><span><small>捞鱼生 · At the table</small><b>What To Say At Lo Hei</b>Eleven lines, one for each thing that goes on the plate.</span></button>
      <div class="g-next"><button class="btn" data-go="call">Learn How To Address Them</button><button class="btn line" data-go="bring">See What To Bring</button></div>
      <p class="tiny">Many Mdm Ling Bakery cookies are halal certified by JAKIM. Each product page says which.</p></div>`;
  }};

  ROOMS.bring = { open(){
    if($('#room-bring').innerHTML) return;
    const card = k => { const g = GIFTS[k]; return `<a class="b-card" href="${STORE + g.url}" target="_blank" rel="noopener"><img src="assets/gifts/${g.img}.jpg" alt="${esc(g.name)}" loading="lazy"><div><b>${esc(g.name)}</b><p>${g.fact} ${g.why}</p><span class="link">See It</span></div></a>`; };
    $('#room-bring').innerHTML = roomBar('见面礼', 'What To Bring', 1) + `<div class="rbody">
      <div class="b-prize"><img src="assets/gifts/${GIVEAWAY.prize.img}.jpg" alt=""><div><small>${GIVEAWAY.round} · the giveaway</small><h2>${GIVEAWAY.title}</h2><p>${RN.round.grand ? 'For the grand draw' : 'This week'} we knock on one door, and that family takes home <b>${GIVEAWAY.prize.tba ? 'a gift we will show here soon' : esc(/^the /i.test(GIVEAWAY.prize.name) ? GIVEAWAY.prize.name : 'the ' + GIVEAWAY.prize.name)}</b>.${RN.round.grand || RN.isLast || (DRAWS[RN.i + 1] || {}).grand ? '' : ' A new gift every week.'}</p><button class="btn" id="b-enter">How To Enter</button></div></div>
      <p class="b-lead">见面礼 <span class="b-py">(jiàn miàn lǐ)</span> is the gift you carry through the door. It says you thought of them before you arrived.</p>
      <p class="b-theme"><i class="theme">A Spring of Prosperity</i>Our Chinese New Year 2027 collection</p>
      ${BRING_GROUPS.map(gr => `<section class="b-group"><h3><i>${gr.cn}</i>${gr.title}</h3>${gr.keys.map(card).join('')}</section>`).join('')}
      <a class="btn line" href="${RANGE}" target="_blank" rel="noopener">See The Full Range</a>
      <p class="tiny">What's in each set comes from our store listing. Prices and delivery dates are on each product page.</p></div>`;
    $('#b-enter').onclick = () => openEntry({});
  }};

  /* ---------- the giveaway ----------
     One ticket number per person for the whole season (the ticket desk matches people by mobile or email). What grows is the number of
     chances that ticket has: each week, 1 for the game of the week and 2 for a house list of three or more. The weekly draw uses that week's
     chances; the grand draw uses every chance collected since week 1.
     Entries go to the ticket desk (js/desk.js). Before launch (GIVEAWAY.live false) they are sent as round 'test': recorded, never drawn. */
  window.submitEntry = function(entry){
    return deskSend({brand:'mlb', round:GIVEAWAY.live ? entry.round : 'test', name:entry.name, mobile:entry.mobile, email:entry.email, chances:entry.chances, follow:'yes', news:'', detail:entry.detail || '', have:(store.get('ticket', null) || {}).no});
  };
  const WHY = {closed:"This week's list has just closed.", full:'Every ticket for this New Year has been given out.', bad:'Check your name, mobile and email, then try again.'}, WHY_ELSE = "We couldn't reach the ticket desk. Check your connection and try again.";
  /* What has been earned this week. A house list counts once one house has three people or more. */
  const earnedNow = () => { const played = !!store.get('played.' + GIVEAWAY.id, 0), most = (ROOMS.family && ROOMS.family.most ? ROOMS.family.most() : 0), doors = most >= 3 ? 3 : 0;
    const did = GIVEAWAY.ways.map(w => w.id === 'list' ? doors >= 3 : w.id === 'game' ? played : !!store.get('did.grand.' + w.id, 0));
    return {did, played, doors, most, chances:GIVEAWAY.ways.reduce((n, w, i) => n + (did[i] ? w.n : 0), 0)}; };
  const detailOf = e => GIVEAWAY.ways.filter((w, i) => e.did[i]).map(w => w.id === 'list' ? 'house list' : w.id).join(' + ');
  const GR = !!RN.round.grand, NEXT_GRAND = !!(DRAWS[RN.i + 1] && DRAWS[RN.i + 1].grand);
  const dayOf = s => new Intl.DateTimeFormat('en-GB', {weekday:'long', day:'numeric', month:'long', timeZone:'Asia/Singapore'}).format(new Date(Date.parse(s))).replace(',', '');
  const myTicket = () => store.get('ticket', null);                                   /* {no, name}, once they have put their name down */
  const weekOf = id => store.get('entered.' + id, null);                               /* {name, chances} for a week they are in */
  const allChances = () => DRAWS.reduce((n, d) => n + ((weekOf(d.id) || {}).chances || 0), 0);
  const ch = n => n + (n === 1 ? ' chance' : ' chances');
  window.drawState = () => ({ticket:myTicket(), week:weekOf(GIVEAWAY.id), total:allChances()});
  /* Chances follow what has been earned. Called after a game and whenever the house list changes. Once someone holds a ticket, a new
     week needs no form: playing is enough, and the chance is added to the same number. */
  let topping = false, tried = '';
  window.syncTickets = function(quiet){
    const tk = myTicket(), me = store.get('me', null); if(!tk || RN.state !== 'open' || !me || !me.email) return 0;
    const e = earnedNow(), wk = weekOf(GIVEAWAY.id), before = wk ? wk.chances || 0 : 0, need = e.chances - before, key = GIVEAWAY.id + ':' + e.chances;
    if(need <= 0 || topping || tried === key){ paintChip(); return 0; }
    topping = true; tried = key;     /* the desk is asked once for each new total, so nothing can loop */
    submitEntry({round:GIVEAWAY.id, name:tk.name, mobile:me.mobile, email:me.email, chances:e.chances, detail:detailOf(e)}).then(r => {
      topping = false; if(!r.ok || !r.ticket) return; const now = Math.max(before, Math.min(e.chances, r.chances || e.chances)); if(now <= before) return;
      crackers(); store.set('ticket', {no:r.ticket, name:tk.name}); store.set('entered.' + GIVEAWAY.id, {name:tk.name, chances:now});
      if(!quiet) toast(before ? ch(now - before).replace(/^(\d+)/, '$1 more') + ' on ticket ' + r.ticket + (GR ? ' for the grand draw.' : ' this week.') : 'Ticket ' + r.ticket + ' is in ' + (GR ? 'the grand draw' : 'this week\'s draw') + ', with ' + ch(now) + '.');
      paintChip(); if($('#e-x')) openEntry({}); });
    paintChip(); return need;
  };
  /* The draw button on the street: says where the visitor stands this week, and opens the draw. */
  window.paintChip = function(){
    const c = $('#drawchip'); if(!c) return;
    const tk = myTicket(), wk = weekOf(GIVEAWAY.id), e = earnedNow(), n = wk ? wk.chances || 0 : 0;
    let k = '', v = '';
    if(RN.state === 'soon'){ k = 'Weekly lucky draw'; v = 'Opens ' + RN.opensOn.replace(/, 12 noon$/, ''); }
    else if(RN.state === 'over'){ if(!tk){ c.hidden = true; return; } k = 'The draws have ended'; v = 'Ticket ' + tk.no + ' · ' + ch(allChances()); }
    else if(tk && RN.state === 'shut'){ k = GR ? 'The grand draw has closed' : 'Winner shown ' + RN.drawnOn.replace(/, 12 noon$/, ''); v = 'Ticket ' + tk.no + ' · ' + ch(n); }
    else if(tk){ k = GR ? (n ? 'You\'re in the grand draw' : 'Play to add chances') : n ? 'You\'re in this week' : 'Play to join this week\'s draw'; v = 'Ticket ' + tk.no + ' · ' + ch(n); }
    else if(RN.state === 'shut'){ k = 'This week\'s list is closed'; v = 'Next draw ' + RN.drawnOn.replace(/, 12 noon$/, ''); }
    else if(e.chances){ k = ch(e.chances) + ' waiting'; v = 'Get my ticket number'; }
    else { k = GR ? 'The grand draw is open' : GIVEAWAY.round + ' lucky draw'; v = GR && GRAND.tba ? 'Every game adds a chance' : GIVEAWAY.prize.tba ? 'Prize to be announced' : 'Win ' + (/^the /i.test(GIVEAWAY.prize.name) ? GIVEAWAY.prize.name : 'the ' + GIVEAWAY.prize.name); }
    c.hidden = false; c.innerHTML = '<img src="assets/gifts/' + GIVEAWAY.prize.img + '.jpg" alt=""><span><small>' + esc(k) + '</small><b>' + esc(v) + '</b></span><em></em>';
    c.classList.toggle('in', !!(tk && n)); c.classList.toggle('wait', RN.state === 'open' && e.chances > n);
  };

  window.openEntry = function(ctx){
    syncTickets(true);
    const e = earnedNow(), played = e.played, doors = e.doors, chances = e.chances, tk = myTicket(), wk = weekOf(GIVEAWAY.id), mine = wk ? wk.chances || 0 : 0, total = allChances(), me = store.get('me', null), open = RN.state === 'open';
    let h = `<div class="mhead"><h3>${GIVEAWAY.title}</h3><button class="link" id="e-x">Close</button></div>
      <div class="e-prize"><img src="assets/gifts/${GIVEAWAY.prize.img}.jpg" alt=""><p><small>${GR ? 'Grand draw' : "This week's prize · " + GIVEAWAY.round}</small><b>${GR && GRAND.tba ? 'Grand prize, to be announced' : esc(GIVEAWAY.prize.name)}</b>${open ? '<span>Closes ' + (GR ? GRAND.closesOn : RN.closesOn.replace(/, 11\.59pm$/, '')) + ', 11.59pm</span>' : ''}</p></div>`;
    /* each way to earn is a button to the place it is earned */
    const how = `<ul class="e-how${GR ? ' many' : ''}">${GIVEAWAY.ways.map((w, i) => `<li class="${e.did[i] ? 'ok' : ''}"><i></i><button type="button" class="e-go" data-to="${w.to}"${open ? '' : ' disabled'}><span>${w.text}${w.id === 'list' && e.most && e.most < 3 ? ' Your list has ' + e.most + ' so far.' : ''}</span>${open && !e.did[i] ? '<em>' + w.cta + '</em>' : ''}</button></li>`).join('')}</ul>`;
    const grand = GR ? '<p class="e-lead">The weekly draws are done. Until ' + GRAND.closesOn + ', every game and activity below adds a chance to your number, on top of what you collected since week 1.</p>' : GRAND.on ? `<div class="e-grand"><small>Later · the grand draw · closes ${GRAND.closesOn}</small><b>${GRAND.tba ? 'A grand prize, to be announced' : esc(GRAND.name)}</b><p>Every chance you collect from week 1 counts again there.${tk ? ' Yours so far: <strong>' + total + '</strong>.' : ''}</p></div>` : '';
    if(tk){
      h += `<div class="e-tk${ctx && ctx.fresh ? ' fresh' : ''}"><small>Your ticket number, for every draw this New Year</small><div class="e-no">${tk.no.split('').map(d => '<b>' + d + '</b>').join('')}</div>
        <div class="e-ch"><div><b>${mine}</b><span>${mine === 1 ? 'chance' : 'chances'} ${GR ? 'since 1 Feb' : 'this week'}<i>of ${GIVEAWAY.max}</i></span></div><div><b>${total}</b><span>collected since week 1</span></div></div>
        <p>${!open && RN.state === 'shut' ? 'This week\'s list is closed. ' : ''}Keep this number, ${esc(tk.name)}. If it is on the doors in our draw film ${GR ? 'after the grand draw closes' : 'on ' + GIVEAWAY.announce}, the ${GR ? 'grand prize' : 'gift'} is yours. We show the number only, never a name. More chances mean your number is in the draw more times.</p><button type="button" class="btn line e-save" id="e-save">Save My Ticket As A Picture</button><em class="e-kept">It also stays on this phone. Open the lucky draw here any time to see it again.</em></div>` + grand + how;
      if(open && mine >= GIVEAWAY.max) h += '<p class="e-lead">' + (GR ? 'All ten are in. Your number is in the grand draw ' + total + ' times.' : 'All three chances are in this week. ' + (NEXT_GRAND ? 'The grand draw opens next, on the same number.' : 'A new gift and three new chances follow next week, on the same number.')) + '</p>';
    }
    else if(RN.state === 'soon') h += how + '<p class="e-shut">We start knocking on ' + RN.opensOn + '. Come back then to put your name down.</p>';
    else if(RN.state === 'shut') h += '<p class="e-shut">This week\'s list is closed. We knock on the winning door ' + (GR ? 'soon' : 'on ' + RN.drawnOn) + (RN.isLast ? '.' : NEXT_GRAND ? ', and the grand draw opens then.' : ', and a new week opens then.') + '</p>';
    else if(RN.state === 'over') h += '<p class="e-shut">The draws have ended. Thank you for visiting with us this New Year.</p>';
    else if(!chances) h += grand + how + '<p class="e-lead">' + (GR ? 'Any one of these gets you a ticket number. Each one adds a chance in the grand draw.' : 'Either one gets you a ticket number. Do both and your number goes into this week\'s draw three times.') + '</p>';
    else h += grand + how + `<form id="e-form" novalidate>
        <label class="fld"><span>Your name</span><input name="name" maxlength="40" autocomplete="name" value="${me ? esc(me.name) : ''}" required></label>
        <label class="fld"><span>Mobile number</span><input name="mobile" type="tel" maxlength="16" autocomplete="tel" inputmode="tel" value="${me ? esc(me.mobile || '') : ''}" required></label>
        <label class="fld"><span>Email, so we know where to find you</span><input name="email" type="email" maxlength="60" autocomplete="email" inputmode="email" value="${me ? esc(me.email || '') : ''}" required></label>
        <label class="tick"><input type="checkbox" name="follow" required><span>I follow Mdm Ling Bakery on <a href="https://www.instagram.com/mdmlingbakery/" target="_blank" rel="noopener">Instagram</a> or <a href="https://www.facebook.com/mdmlingbakery" target="_blank" rel="noopener">Facebook</a>.</span></label>
        <label class="tick"><input type="checkbox" name="ok" required><span>I live in Singapore and agree to the terms below. Mdm Ling Bakery may contact me about this giveaway.</span></label>
        <p class="e-err" id="e-err" hidden></p>
        <button class="btn" type="submit">Get My Ticket Number</button></form><p class="e-lead after">You only do this once. One number is yours for every draw this New Year, and it starts with ${ch(chances)}${GR ? ' in the grand draw' : ' this week'}.</p>`;
    h += `<ul class="e-terms">${GIVEAWAY.terms.map(t => '<li>' + t + '</li>').join('')}</ul>` + (GIVEAWAY.live ? '' : '<p class="e-test">' + (deskReady() ? 'Try-out: this is a test ticket. It is not in any draw.' : 'Test mode: entries stay on this phone until the giveaway goes live.') + '</p>');
    modalSheet(h); $('#e-x').onclick = closeModal;
    /* the ticket as a picture for the photo gallery (2 Jan 2027): a number told once on a web page is easy to lose */
    const sv = $('#e-save'); if(sv) sv.onclick = async () => { sv.disabled = true; try{ await Promise.all([document.fonts.load('700 200px "Work Sans"', tk.no), document.fonts.load('900 60px "Noto Serif SC"', '先拜年再吃饼见面礼'), document.fonts.load('700 40px Inter'), document.fonts.load('500 40px Inter')]); }catch(x){}
      const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
      g.fillStyle = '#E3372A'; g.fillRect(0, 0, W, H); g.fillStyle = '#FFF7E6'; rr(54, 54, W - 108, H - 108, 44); g.fill(); g.strokeStyle = '#E5AC3E'; g.lineWidth = 5; rr(78, 78, W - 156, H - 156, 30); g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#E3372A'; g.font = '900 60px "Noto Serif SC", serif'; g.fillText('先拜年，再吃饼', W / 2, 218);
      g.fillStyle = '#16324A'; g.font = '700 24px Inter, sans-serif'; try{ g.letterSpacing = '6px'; }catch(x){} g.fillText('MDM LING BAKERY · CHINESE NEW YEAR 2027', W / 2 + 3, 284, W - 240);
      g.fillStyle = '#1E7C84'; g.font = '700 34px Inter, sans-serif'; try{ g.letterSpacing = '12px'; }catch(x){} g.fillText('MY LUCKY DRAW TICKET', W / 2 + 6, 420); try{ g.letterSpacing = '0px'; }catch(x){}
      const n = tk.no.length, tw = 180, gap = 26, x0 = (W - n * tw - (n - 1) * gap) / 2;
      tk.no.split('').forEach((d, i) => { const x = x0 + i * (tw + gap); g.fillStyle = '#A82015'; rr(x, 500 + 14, tw, 240, 30); g.fill(); g.fillStyle = '#E3372A'; rr(x, 500, tw, 240, 30); g.fill(); g.strokeStyle = 'rgba(255,223,154,.7)'; g.lineWidth = 6; rr(x + 10, 510, tw - 20, 220, 22); g.stroke();
        g.fillStyle = '#FFF6DC'; g.font = '700 150px "Work Sans", Inter, sans-serif'; g.fillText(d, x + tw / 2, 672); });
      g.fillStyle = '#16324A'; g.font = '700 50px Inter, sans-serif'; g.fillText(tk.name, W / 2, 870, W - 240);
      g.fillStyle = '#4E3C37'; g.font = '500 32px Inter, sans-serif'; ['One number for every draw this New Year.', 'The winning number is shown in our draw film,', 'by number only. If it is yours, look for our email.'].forEach((l, i) => g.fillText(l, W / 2, 950 + i * 48));
      g.fillStyle = '#E5AC3E'; g.fillRect(W / 2 - 70, 1110, 140, 4);
      g.fillStyle = '#16324A'; g.font = '700 30px Inter, sans-serif'; g.fillText(SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, 1176);
      if(!GIVEAWAY.live){ g.fillStyle = '#E3372A'; g.font = '700 24px Inter, sans-serif'; g.fillText('TRY-OUT TICKET · NOT IN ANY DRAW', W / 2, 1226); }
      c.toBlob(async b => { sv.disabled = false; if(!b){ toast('Could not make the picture on this phone. A screenshot works too.'); return; } const f = new File([b], 'mdm-ling-ticket-' + tk.no + '.png', {type:'image/png'});
        try{ if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return; } }catch(x){ if(x && x.name === 'AbortError') return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); toast('Ticket saved'); }, 'image/png'); };
    $$('.e-go').forEach(b => b.onclick = () => { closeModal(); goTo(b.dataset.to); });
    const f = $('#e-form'); if(f) f.onsubmit = ev => { ev.preventDefault(); const d = new FormData(f), name = (d.get('name') || '').trim(), email = (d.get('email') || '').trim(), mobile = (d.get('mobile') || '').replace(/[\s-]/g, '').replace(/^\+?65(?=\d{8}$)/, ''), err = $('#e-err');
      const bad = !name ? 'Add your name.' : !/^[89]\d{7}$/.test(mobile) ? 'Add your Singapore mobile number, eight digits.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Add an email we can write to you on.' : !d.get('follow') ? 'Tick the box to confirm you follow us on Instagram or Facebook.' : !d.get('ok') ? 'Tick the box to confirm you live in Singapore and agree to the terms.' : '';
      if(bad){ err.textContent = bad; err.hidden = false; const ms = $('#modal .msheet'); ms.scrollTop += err.getBoundingClientRect().bottom - ms.getBoundingClientRect().bottom + 90; buzz(); return; }
      const btn = f.querySelector('button[type=submit]'), label = btn.textContent; if(btn.disabled) return; btn.disabled = true; btn.textContent = 'Getting Your Number'; err.hidden = true;
      submitEntry({round:GIVEAWAY.id, name, mobile, email, chances, detail:detailOf(e)}).then(r => {
        if(!r || !r.ok || !r.ticket){ btn.disabled = false; btn.textContent = label; err.textContent = WHY[r && r.why] || WHY_ELSE; err.hidden = false; buzz(); return; }
        tried = GIVEAWAY.id + ':' + chances; crackers(); store.set('ticket', {no:r.ticket, name}); store.set('entered.' + GIVEAWAY.id, {name, chances:Math.max(1, Math.min(chances, r.chances || chances))}); store.set('me', {name, mobile, email}); rustle(); setTimeout(fanfare, 350); paintChip(); openEntry(Object.assign({}, ctx, {fresh:1})); }); };
  };
})();
