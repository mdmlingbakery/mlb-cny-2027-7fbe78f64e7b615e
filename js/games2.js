/* ============================================================
   THREE MORE GAMES (30 Dec 2026, the children asked for more): Catch The Fortune, Pluck The Greens, Reunion Dinner Rush.
   They use the same start screen, red packet ending and draw hooks as games.js (shared through window.GK).
   Art: assets/g2, cut by build_newgames_assets.py. The Chinese names, ranks and dish names here are new and not yet checked by a native speaker.
   ============================================================ */
(function(){
  const { R, q, view, rankOf, shuffle, startHTML, endHTML, intro, finish, wire, fitCanvas, okIm } = window.GK, ROOMS = window.ROOMS;
  const IM = {}, img = p => IM[p] || (IM[p] = Object.assign(new Image(), {src:'assets/' + p + (/\./.test(p) ? '' : '.webp')}));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  /* a drawing with its feet at x, y */
  const put = (g, im, x, y, w, rot, flip) => { if(!okIm(im)) return; const h = w * im.naturalHeight / im.naturalWidth; g.save(); g.translate(x, y - h / 2); if(rot) g.rotate(rot); if(flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
  const HUD = '<div class="hud"><div class="g2-lives" aria-label="Lives left"><i></i><i></i><i></i></div><div class="pk"><i></i><b class="g2-n">0</b></div></div>';
  const setLives = (id, n) => R(id).querySelectorAll('.g2-lives i').forEach((e, i) => e.classList.toggle('off', i >= n));
  const shake = id => { const s = q(id, '.gt-stage'); s.classList.remove('g2-shake'); void s.offsetWidth; s.classList.add('g2-shake'); try{ navigator.vibrate && navigator.vibrate(60); }catch(e){} };
  /* the little messages under the score */
  function floats(g, S, dt, W, y0){ S.floats = S.floats.filter(f => (f.t += dt) < 1.9); let row = 0;
    S.floats.forEach(f => { if(f.t < 0) return; const y = y0 + row++ * 26; g.globalAlpha = clamp((1.9 - f.t) / .4, 0, 1); g.textAlign = 'center'; g.font = '700 15px Inter, system-ui, sans-serif'; const tw = Math.min(W - 16, g.measureText(f.s).width + 22);
      g.fillStyle = 'rgba(255,248,228,.94)'; g.fillRect(W / 2 - tw / 2, y - 16, tw, 23); g.fillStyle = f.bad ? '#B5362B' : '#E3372A'; g.fillText(f.s, W / 2, y, W - 30); g.globalAlpha = 1; }); }
  /* the street behind the outdoor games, and the lawn and tiled kerb in front of it */
  function street(g, W, H, GY, scroll){ g.fillStyle = 'rgb(180,227,237)'; g.fillRect(0, 0, W, H); const bg = img('leap/meadow.jpg'), BG = GY - 26;
    if(okIm(bg)){ const bh = Math.min(BG, Math.max(BG * .7, 280)), bw = bh * bg.naturalWidth / bg.naturalHeight, off = ((scroll || 0) % (bw * 2) + bw * 2) % (bw * 2);
      for(let i = 0, x = -off; x < W; i++, x += bw){ if(x + bw < 0) continue; g.save(); if(i % 2){ g.translate(x + bw, BG - bh); g.scale(-1, 1); } else g.translate(x, BG - bh); g.drawImage(bg, 0, 0, bw + 1, bh + 2); g.restore(); } }
    g.fillStyle = 'rgba(255,250,236,.16)'; g.fillRect(0, 0, W, BG);
    g.fillStyle = 'rgb(178,201,128)'; g.fillRect(0, BG, W, H - BG); g.fillStyle = '#F3DDB0'; g.fillRect(0, GY + 30, W, H - GY - 30);
    for(let x = -(((scroll || 0) * 2) % 34 + 34) % 34; x < W; x += 34){ g.fillStyle = '#E3372A'; g.fillRect(x + 6, GY + 30, 22, 9); g.fillStyle = '#1E7C84'; g.fillRect(x + 12, GY + 32.5, 10, 4); } }
  const bigScore = (g, n, label, W, H) => { const fs = Math.min(64, W * .17), y = fs + 18; g.save(); g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '700 ' + fs + 'px "Work Sans",Inter,sans-serif'; g.lineWidth = 8; g.strokeStyle = 'rgba(22,50,74,.55)'; g.strokeText(n, W / 2, y); g.fillStyle = '#FFF8E4'; g.fillText(n, W / 2, y);
    g.font = '700 12px Inter,sans-serif'; g.lineWidth = 4; g.strokeText(label, W / 2, y + 20); g.fillText(label, W / 2, y + 20); g.restore(); return y + 48; };
  const drum = () => { tone(120, 0, .2, 'sine', .5, 52); noise(0, .05, 900, .22); };
  const bestLine = (key, n) => { const b = store.get(key, 0) || 0; if(n > b) store.set(key, n); return n > b && b ? ' A new best.' : b ? ' Your best is ' + Math.max(b, n) + '.' : ''; };

  /* ---------------- CATCH THE FORTUNE ----------------
     Drag the goat and its basket under the good things. Catch something that should never be given and a lantern goes out. Three and the round ends. */
  (function(){
    const ID = 'catch', G = gameOf(ID);
    const RANKS = [{min:0, cn:'小帮手', en:'Little Helper'}, {min:25, cn:'接福手', en:'Lucky Hands'}, {min:70, cn:'福气满满', en:'Full Of Fortune'}, {min:150, cn:'五福临门', en:'Five Blessings At The Door'}];
    const GOOD = [{t:'goat/orange', w:34, pts:1, p:30}, {t:'g2/tart', w:38, pts:1, p:26}, {t:'goat/packet', w:26, pts:2, p:22}, {t:'g2/tin', w:40, pts:3, p:10}, {t:'g2/coin', w:32, pts:3, p:9}, {t:'leap/ingot', w:38, pts:5, p:3}];
    const BAD = [{t:'g2/clock', w:40, say:'A clock. Never a New Year gift', why:'A clock ended it.'}, {t:'g2/broom', w:38, say:'A broom. No sweeping today', why:'A broom ended it.'}, {t:'g2/scissors', w:40, say:'Scissors. Sharp things cut ties', why:'Scissors ended it.'}, {t:'g2/pear', w:30, say:'A pear. It sounds like parting', why:'A pear ended it.'}];
    const CRACKER = {t:'leap/cracker', w:24, bang:1};          /* catch the firecrackers and everything unlucky on screen is chased away */
    const TOTAL = GOOD.reduce((n, o) => n + o.p, 0), pickGood = () => { let r = Math.random() * TOTAL; return GOOD.find(o => (r -= o.p) < 0) || GOOD[0]; };
    let cv, g, W = 0, H = 0, S = null, raf = 0, last = 0, over = true, bot = false; const keys = {};
    function build(){
      R(ID).innerHTML = roomBar(G.cn, G.en) + '<div class="play">' +
        startHTML(G, '<div class="gt-art lp-art g2a-catch"><i class="lp-ground"></i><img class="c1" src="assets/goat/orange.webp" alt=""><img class="c2" src="assets/g2/tart.webp" alt=""><img class="c3" src="assets/goat/packet.webp" alt=""><img class="c4" src="assets/g2/coin.webp" alt=""><img class="c5" src="assets/g2/clock.webp" alt=""><img class="cg" src="assets/g2/goat-basket.webp" alt=""></div>',
          'Catch What Is Lucky', 'Fill the basket', 'Drag the goat and its basket to catch oranges, tarts, red packets and gold. Dodge the clocks, brooms, scissors and pears: catch three and the round is over. Firecrackers chase the bad luck away.') + `
        <div class="view gt-game" hidden>${HUD}
          <div class="gt-stage"><canvas aria-label="Lucky things falling from the sky"></canvas><p class="gt-tip">Drag to move the basket</p></div>
        </div>` + endHTML() + '</div>';
      wire(ID, start); cv = q(ID, 'canvas');
      const move = e => { if(over || !S) return; e.preventDefault(); const r = cv.getBoundingClientRect(); S.tx = clamp(e.clientX - r.left, 34, W - 34); if(!S.started){ S.started = true; q(ID, '.gt-tip').hidden = true; } };
      cv.addEventListener('pointerdown', move); cv.addEventListener('pointermove', e => { if(e.pointerType === 'mouse' || e.buttons || e.pressure) move(e); });
      document.addEventListener('keydown', e => { if(over || !R(ID).classList.contains('on')) return; if(e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ keys[e.key] = 1; e.preventDefault(); } }); document.addEventListener('keyup', e => { keys[e.key] = 0; });
      addEventListener('resize', () => { if(cv && !over) [g, W, H] = fitCanvas(cv); });
      GOOD.concat(BAD, [CRACKER]).forEach(o => img(o.t)); ['g2/goat-basket', 'leap/meadow.jpg'].forEach(img);
    }
    function start(){ tuneOn(); audio(); view(ID, 'gt-game'); [g, W, H] = fitCanvas(cv); S = {x:W / 2, tx:W / 2, face:1, items:[], t:0, next:.7, n:0, pts:0, lives:3, row:0, bang:0, floats:[], pops:[], dead:0, why:'', started:false};
      over = false; q(ID, '.g2-n').textContent = '0'; setLives(ID, 3); q(ID, '.gt-tip').hidden = false; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); pip(660); }
    function update(dt){
      if(S.dead){ S.dead -= dt; if(S.dead <= 0) end(); return; }
      S.t += dt; const GY = H - 46, top = GY - 122;
      if(keys.ArrowLeft) S.tx = clamp(S.tx - 460 * dt, 34, W - 34); if(keys.ArrowRight) S.tx = clamp(S.tx + 460 * dt, 34, W - 34);
      if(bot){ const goods = S.items.filter(i => !i.bad && i.y < top).sort((a, b) => b.y - a.y), bads = S.items.filter(i => i.bad && i.y > top - 190 && i.y < top + 20);
        const safe = goods.find(i => !bads.some(b => Math.abs(b.x - i.x) < 58)); S.tx = safe ? safe.x : bads.length ? clamp(bads[0].x + (bads[0].x > W / 2 ? -110 : 110), 34, W - 34) : S.tx; }
      const dx = S.tx - S.x; if(Math.abs(dx) > 2) S.face = dx > 0 ? 1 : -1; S.x += dx * Math.min(1, dt * 15);
      if((S.next -= dt) <= 0){ const bad = Math.random() < Math.min(.4, .12 + S.t * .005), o = bad ? BAD[Math.floor(Math.random() * BAD.length)] : pickGood();
        if(!bad && S.t > 12 && Math.random() < .045) S.items.push({o:CRACKER, bad:false, x:rnd(26, W - 26), y:-20, vy:rnd(170, 210), rot:0, spin:rnd(-1, 1)});
        else S.items.push({o, bad, x:rnd(26, W - 26), y:-20, vy:rnd(150, 215) * Math.min(2.3, 1 + S.t / 42), rot:rnd(-.4, .4), spin:rnd(-1.6, 1.6)}); S.next = Math.max(.3, .92 - S.t * .011) * rnd(.7, 1.3); }
      S.items = S.items.filter(i => { const y0 = i.y; i.y += i.vy * dt; i.rot += i.spin * dt;
        if(y0 < top + 12 && i.y >= top && Math.abs(i.x - S.x) < 44){
          if(i.o.bang){ S.bang = .5; S.pts += 3; sfx('crackers', .5) || coin(); S.items.forEach(k => { if(k.bad){ k.gone = 1; S.pops.push({t:0, x:k.x, y:k.y, s:'Gone'}); } }); S.floats.push({t:0, s:'Bang. The bad luck is chased away'}); q(ID, '.g2-n').textContent = S.pts; return false; }
          if(i.bad){ S.lives--; S.row = 0; setLives(ID, S.lives); buzz(); shake(ID); S.floats.push({t:0, s:i.o.say, bad:1}); if(S.lives <= 0){ S.dead = .9; S.why = i.o.why; } }
          else { S.n++; S.row++; S.pts += i.o.pts; coin(); S.pops.push({t:0, x:i.x, y:top, s:'+' + i.o.pts}); if(S.row && S.row % 10 === 0){ S.pts += 5; S.floats.push({t:0, s:S.row + ' in a row. Five more points'}); } q(ID, '.g2-n').textContent = S.pts; }
          return false; }
        return !i.gone && i.y < H + 60; });
    }
    function draw(dt){ const GY = H - 46, now = performance.now(); street(g, W, H, GY, 0);
      S.items.forEach(i => { if(i.bad){ g.fillStyle = 'rgba(181,54,43,.16)'; g.beginPath(); g.arc(i.x, i.y - i.o.w * .5, i.o.w * .72, 0, 7); g.fill(); } put(g, img(i.o.t), i.x, i.y, i.o.w, i.rot); });
      g.fillStyle = 'rgba(40,60,20,.16)'; g.beginPath(); g.ellipse(S.x, GY + 3, 30, 4, 0, 0, 7); g.fill();
      const bob = S.dead ? 0 : Math.sin(now / 130) * 1.5 * Math.min(1, Math.abs(S.tx - S.x) / 12);
      put(g, img('g2/goat-basket'), S.x, GY + 4 + bob, 88, 0, S.face < 0);          /* one drawing: the goat on its hind legs, holding the basket up */
      if(S.bang > 0){ S.bang -= dt; g.fillStyle = 'rgba(255,236,170,' + (S.bang * .9).toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
      S.pops = S.pops.filter(p => (p.t += dt) < .7); S.pops.forEach(p => { g.globalAlpha = 1 - p.t / .7; g.textAlign = 'center'; g.font = '700 18px "Work Sans",Inter,sans-serif'; g.lineWidth = 4; g.strokeStyle = '#FFF8E4'; g.strokeText(p.s, p.x, p.y - 14 - p.t * 46); g.fillStyle = '#E3372A'; g.fillText(p.s, p.x, p.y - 14 - p.t * 46); g.globalAlpha = 1; });
      floats(g, S, dt, W, bigScore(g, S.pts, S.pts === 1 ? 'POINT' : 'POINTS', W, H)); }
    function loop(now){ if(over) return; const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); if(over) return; draw(dt); raf = requestAnimationFrame(loop); }
    function end(){ tuneOff(); over = true; cancelAnimationFrame(raf); const rk = rankOf(RANKS, S.pts);
      finish(ID, {n:S.pts, unit:S.pts === 1 ? 'point' : 'points', cn:rk.cn, en:rk.en, sum:S.why + ' You caught ' + S.n + (S.n === 1 ? ' lucky thing.' : ' lucky things.') + bestLine('best.catch', S.pts)}); }
    ROOMS[ID] = { open(){ tuneOff(); if(!R(ID).innerHTML) build(); over = true; cancelAnimationFrame(raf); intro(ID); const b = store.get('best.catch', 0); if(b) q(ID, '.g-tick').textContent = 'Your best: ' + b + ' points. ' + ticketLine(ID); }, close(){ over = true; cancelAnimationFrame(raf); },
      auto(on){ bot = on; }, state(){ return S ? {pts:S.pts, n:S.n, lives:S.lives, t:+S.t.toFixed(1), items:S.items.length, art:Object.keys(IM).filter(k => !okIm(IM[k]))} : null; } };
  })();

  /* ---------------- PLUCK THE GREENS ----------------
     The lion crosses the tall poles. Hold to send the gold marker out, let go when it sits over the next pole. Every sixth pole has the greens hanging over it. */
  (function(){
    const ID = 'lion', G = gameOf(ID);
    const RANKS = [{min:0, cn:'小狮子', en:'Lion Cub'}, {min:10, cn:'醒狮', en:'Awakened Lion'}, {min:28, cn:'梅花桩高手', en:'Master Of The Poles'}, {min:60, cn:'狮王', en:'King Of The Lions'}];
    let cv, g, W = 0, H = 0, S = null, raf = 0, last = 0, over = true, bot = false;
    function build(){
      R(ID).innerHTML = roomBar(G.cn, G.en) + '<div class="play">' +
        startHTML(G, '<div class="gt-art lp-art g2a-lion"><i class="lp-ground"></i><i class="lp1"></i><i class="lp2"></i><img class="lg" src="assets/g2/greens.webp" alt=""><img class="ll" src="assets/g2/lion-leap.webp" alt=""><img class="ld" src="assets/g2/drum.webp" alt=""></div>',
          'The Lion Dance', 'Across the poles to the greens', '采青 is the high point of a lion dance: a lettuce is hung up high with a red packet, and the lion climbs to pluck it and scatter good fortune. Hold to aim, let go to leap. Three falls and the dance is over.') + `
        <div class="view gt-game" hidden>${HUD}
          <div class="gt-stage"><canvas aria-label="The lion on the poles"></canvas><p class="gt-tip">Hold to aim. Let go to leap</p></div>
          <div class="gt-keys one"><button class="ln-j">Hold, Then Let Go</button></div>
        </div>` + endHTML() + '</div>';
      wire(ID, start); cv = q(ID, 'canvas');
      const dn = e => { e.preventDefault(); press(); }, up = e => { e.preventDefault(); release(); };
      [cv, q(ID, '.ln-j')].forEach(el => { el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up); el.addEventListener('contextmenu', e => e.preventDefault()); });
      document.addEventListener('keydown', e => { if(over || !R(ID).classList.contains('on') || e.repeat) return; if(e.key === ' ' || e.key === 'ArrowUp'){ e.preventDefault(); press(); } }); document.addEventListener('keyup', e => { if(!over && (e.key === ' ' || e.key === 'ArrowUp')) release(); });
      addEventListener('resize', () => { if(cv && !over) [g, W, H] = fitCanvas(cv); });
      ['g2/lion-stand', 'g2/lion-crouch', 'g2/lion-leap', 'g2/lion-rear', 'g2/greens', 'g2/drum', 'goat/packet', 'leap/meadow.jpg'].forEach(img);
    }
    const poleW = i => Math.max(34, 58 - i * .5);
    function grow(){ while(S.poles.length < S.cur + 8){ const i = S.poles.length, p = S.poles[i - 1]; S.poles.push({x:p.x + rnd(96, 150 + Math.min(70, i * 3)), w:poleW(i), h:rnd(-22, 22), greens:i % 6 === 0}); } }
    function start(){ tuneOn(); audio(); view(ID, 'gt-game'); [g, W, H] = fitCanvas(cv);
      S = {poles:[{x:0, w:62, h:0}], cur:0, cam:0, lx:0, ly:0, phase:'idle', c:0, ct:0, air:null, n:0, pts:0, greens:0, lives:3, floats:[], parts:[], beat:0, t:0, wait:0, started:false}; grow();
      over = false; q(ID, '.g2-n').textContent = '0'; setLives(ID, 3); q(ID, '.gt-tip').hidden = false; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); drum(); }
    const rate = () => 210 + Math.min(230, S.n * 7), reach = () => 60 + Math.abs(((S.ct * rate()) % 560) - 280);          /* the marker runs out to 340 and back */
    function press(){ if(over || !S || S.phase !== 'idle') return; audio(); S.phase = 'charge'; S.ct = 0; if(!S.started){ S.started = true; q(ID, '.gt-tip').hidden = true; } }
    function release(){ if(over || !S || S.phase !== 'charge') return; const tx = S.lx + reach(), k = S.poles.findIndex((p, i) => i > S.cur && Math.abs(p.x - tx) <= p.w / 2 + 5);
      S.air = {t:0, dur:.46, x0:S.lx, x1:tx, k, peak:74 + (tx - S.lx) * .22}; S.phase = 'air'; tone(330, 0, .16, 'triangle', .08, 620); }
    const topY = (p, GY) => GY - (H * .3 + p.h);
    function land(){ const a = S.air, p = S.poles[a.k], perfect = Math.abs(p.x - a.x1) < 7; S.n += a.k - S.cur; S.pts += a.k - S.cur + (perfect ? 1 : 0); S.cur = a.k; S.lx = a.x1; S.beat = 1; drum(); grow();
      if(perfect){ S.floats.push({t:0, s:'Dead centre. One more point'}); tone(880, .02, .2, 'triangle', .07); }
      if(p.greens){ p.greens = false; S.greens++; S.pts += 5; S.phase = 'rear'; S.wait = .95; S.floats.push({t:0, s:S.greens === 1 ? '采青. Lettuce, 生菜, sounds like growing wealth' : '采青. The greens are plucked'}); coin(); setTimeout(coin, 130); setTimeout(coin, 260); const GY = H - 46;
        for(let i = 0; i < 9; i++) S.parts.push({x:W * .26, y:topY(p, GY) - 96, vx:rnd(-150, 190), vy:rnd(-330, -130), r:rnd(-1, 1), t:0}); }
      else S.phase = 'idle'; q(ID, '.g2-n').textContent = S.pts; }
    function update(dt){ S.t += dt; S.beat = Math.max(0, S.beat - dt * 4); S.cam += (S.lx - S.cam) * Math.min(1, dt * 7);
      if(bot && S.phase === 'idle') press(); if(bot && S.phase === 'charge'){ const nx = S.poles[S.cur + 1]; if(Math.abs(S.lx + reach() - nx.x) < 5) release(); }
      if(S.phase === 'charge') S.ct += dt;
      else if(S.phase === 'air'){ const a = S.air; a.t += dt; if(a.t >= a.dur){ if(a.k > 0) land(); else { S.phase = 'fall'; S.fy = 0; S.fv = 80; S.lx = a.x1; S.lives--; setLives(ID, S.lives); buzz(); shake(ID); S.floats.push({t:0, s:S.lives ? 'Missed the pole. ' + S.lives + (S.lives === 1 ? ' try left' : ' tries left') : 'Missed the pole', bad:1}); } } }
      else if(S.phase === 'fall'){ S.fv += 1900 * dt; S.fy += S.fv * dt; if(S.fy > H){ if(S.lives <= 0){ end(); return; } S.cur++; S.n++; grow(); const p = S.poles[S.cur]; S.lx = p.x; p.greens = false; S.phase = 'idle'; } }
      else if(S.phase === 'rear'){ if((S.wait -= dt) <= 0) S.phase = 'idle'; }
      S.parts = S.parts.filter(p => { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < 1.4; }); }
    function draw(dt){ const GY = H - 46, GX = W * .26, now = performance.now(), sx = x => x - S.cam + GX; street(g, W, H, GY, S.cam * .18);
      /* a string of lanterns overhead */
      g.strokeStyle = 'rgba(120,60,30,.6)'; g.lineWidth = 1.5; g.beginPath(); for(let x = -((S.cam * .5) % 70) - 70; x < W + 70; x += 70){ g.moveTo(x, 10); g.quadraticCurveTo(x + 35, 30, x + 70, 10); } g.stroke();
      for(let x = -((S.cam * .5) % 70) - 35; x < W + 70; x += 70){ g.fillStyle = '#E3372A'; g.beginPath(); g.ellipse(x, 26, 8, 10, 0, 0, 7); g.fill(); g.fillStyle = '#F0A82E'; g.fillRect(x - 4, 15, 8, 2.5); g.fillRect(x - 4, 34.5, 8, 2.5); g.fillRect(x - .8, 37, 1.6, 7); }
      put(g, img('g2/drum'), 36, GY + 26, 54 * (1 + S.beat * .09));
      S.poles.forEach((p, i) => { const x = sx(p.x); if(x < -80 || x > W + 80) return; const y = topY(p, GY);
        g.fillStyle = '#C92C22'; g.fillRect(x - p.w * .3, y + 8, p.w * .6, GY + 28 - y - 8); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x - p.w * .3, y + 8, p.w * .16, GY + 28 - y - 8);
        g.fillStyle = '#F0A82E'; for(let yy = y + 34; yy < GY + 10; yy += 46) g.fillRect(x - p.w * .3, yy, p.w * .6, 5); g.fillRect(x - p.w * .42, GY + 20, p.w * .84, 9);
        g.fillStyle = i === S.cur + 1 && S.phase !== 'air' ? '#FFD35A' : '#F0A82E'; g.beginPath(); g.roundRect ? g.roundRect(x - p.w / 2, y, p.w, 11, 4) : g.rect(x - p.w / 2, y, p.w, 11); g.fill(); g.fillStyle = '#B5362B'; g.fillRect(x - p.w / 2 + 4, y + 8, p.w - 8, 3);
        if(p.greens){ const sway = Math.sin(now / 420 + i) * .07; g.strokeStyle = '#B5362B'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 150); g.stroke(); put(g, img('g2/greens'), x, y - 78, 34, sway); } });
      /* the lion */
      const cp = S.poles[S.cur], base = topY(cp, GY); let lx = sx(S.lx), ly = base, im = 'g2/lion-stand', rot = 0, w = 78;
      if(S.phase === 'charge'){ im = 'g2/lion-crouch'; w = 80; const r = reach(), tx = lx + r;
        g.setLineDash([5, 6]); g.strokeStyle = 'rgba(255,248,228,.95)'; g.lineWidth = 3; g.beginPath(); g.moveTo(lx + 16, base - 34); g.quadraticCurveTo(lx + r / 2, base - 78 - r * .36, tx, base - 10); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#FFD35A'; g.strokeStyle = '#B5362B'; g.lineWidth = 2; g.beginPath(); g.moveTo(tx, base - 22); g.lineTo(tx + 9, base - 10); g.lineTo(tx, base + 2); g.lineTo(tx - 9, base - 10); g.closePath(); g.fill(); g.stroke(); }
      else if(S.phase === 'air'){ const a = S.air, f = a.t / a.dur, to = a.k > 0 ? topY(S.poles[a.k], GY) : base; lx = sx(a.x0 + (a.x1 - a.x0) * f); ly = base + (to - base) * f - a.peak * 4 * f * (1 - f); im = 'g2/lion-leap'; w = 84; rot = (f - .5) * .5; }
      else if(S.phase === 'fall'){ ly = base + S.fy; im = 'g2/lion-leap'; rot = .9 + S.fy / 200; }
      else if(S.phase === 'rear'){ im = 'g2/lion-rear'; w = 70; }
      else ly += Math.sin(now / 260) * 1.2;
      put(g, img(im), lx, ly + 3, w, rot);
      S.parts.forEach(p => { g.globalAlpha = clamp(1.4 - p.t, 0, 1); put(g, img('goat/packet'), p.x, p.y, 20, p.r + p.t * 3); g.globalAlpha = 1; });
      floats(g, S, dt, W, bigScore(g, S.pts, S.pts === 1 ? 'POINT' : 'POINTS', W, H) + 20); }
    function loop(now){ if(over) return; const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); if(over) return; draw(dt); raf = requestAnimationFrame(loop); }
    function end(){ tuneOff(); over = true; cancelAnimationFrame(raf); const rk = rankOf(RANKS, S.pts);
      finish(ID, {n:S.pts, unit:S.pts === 1 ? 'point' : 'points', cn:rk.cn, en:rk.en, sum:'The lion crossed ' + S.n + (S.n === 1 ? ' pole' : ' poles') + (S.greens ? ' and plucked the greens ' + (S.greens === 1 ? 'once.' : S.greens + ' times.') : ' but didn\'t reach the greens this time.') + bestLine('best.lion', S.pts)}); }
    ROOMS[ID] = { open(){ tuneOff(); if(!R(ID).innerHTML) build(); over = true; cancelAnimationFrame(raf); intro(ID); const b = store.get('best.lion', 0); if(b) q(ID, '.g-tick').textContent = 'Your best: ' + b + ' points. ' + ticketLine(ID); }, close(){ over = true; cancelAnimationFrame(raf); },
      auto(on){ bot = on; }, press, release, state(){ return S ? {pts:S.pts, n:S.n, greens:S.greens, lives:S.lives, phase:S.phase, art:Object.keys(IM).filter(k => !okIm(IM[k]))} : null; } };
  })();

  /* ---------------- REUNION DINNER RUSH ----------------
     The lazy susan turns. Somebody asks for a dish: tap it before they give up. The asking gets harder: first a picture, then the name, then only what the dish stands for. */
  (function(){
    const ID = 'dinner', G = gameOf(ID);
    const RANKS = [{min:0, cn:'小帮手', en:'Little Helper'}, {min:6, cn:'好帮手', en:'Good Helper'}, {min:14, cn:'餐桌达人', en:'Knows The Table'}, {min:26, cn:'团圆大使', en:'Reunion Ambassador'}];
    const DISHES = [
      {id:'fish',      cn:'鱼',     py:'yú',              en:'steamed fish',       ask:'the one for plenty left over every year', mean:'Fish stands for plenty left over, year after year.'},
      {id:'dumplings', cn:'饺子',   py:'jiǎo zi',         en:'dumplings',          ask:'the ones shaped like silver ingots',      mean:'Dumplings are shaped like old silver ingots, for wealth.'},
      {id:'noodles',   cn:'长寿面', py:'cháng shòu miàn', en:'longevity noodles',  ask:'the one for a long life',                 mean:'Long noodles stand for a long life.'},
      {id:'niangao',   cn:'年糕',   py:'nián gāo',        en:'nian gao',           ask:'the one for rising higher every year',    mean:'Nian gao sounds like higher every year.'},
      {id:'chicken',   cn:'鸡',     py:'jī',              en:'whole chicken',      ask:'the one for a whole family together',     mean:'A whole chicken stands for a whole family, together.'},
      {id:'prawns',    cn:'虾',     py:'xiā',             en:'prawns',             ask:'the ones that sound like laughter',       mean:'In Cantonese, prawn sounds like laughter.'},
      {id:'rolls',     cn:'春卷',   py:'chūn juǎn',       en:'spring rolls',       ask:'the ones that look like bars of gold',    mean:'Spring rolls look like bars of gold.'},
      {id:'tangyuan',  cn:'汤圆',   py:'tāng yuán',       en:'tangyuan',           ask:'the round ones for togetherness',         mean:'Tangyuan are round, like a family all together.'}];
    /* the second course: after 30 dishes passed the table is cleared and these arrive; from 60 the two courses mix (3 Jan 2027, Kien: too repetitive) */
    const COURSE2 = [
      {id:'yusheng',   cn:'鱼生',     py:'yú shēng',       en:'yu sheng',            ask:'the one everybody tosses high',            mean:'Yu sheng is tossed high for a year of rising fortune.'},
      {id:'abalone',   cn:'鲍鱼',     py:'bào yú',         en:'abalone',             ask:'the treasure from the sea',                mean:'Abalone stands for plenty and good fortune.'},
      {id:'oysters',   cn:'蚝豉发菜', py:'háo chǐ fà cài', en:'dried oysters and black moss', ask:'the one for good business and prosperity', mean:'In Cantonese, it sounds like good business and prosperity.'},
      {id:'pencai',    cn:'盆菜',     py:'pén cài',        en:'pen cai',             ask:'the big basin of good things for everyone', mean:'Pen cai piles good things in layers for the whole table to share.'},
      {id:'lettuce',   cn:'生菜',     py:'shēng cài',      en:'lettuce',             ask:'the greens for growing wealth',            mean:'Sheng cai sounds like growing wealth.'},
      {id:'huatkueh',  cn:'发糕',     py:'fā gāo',         en:'huat kueh',           ask:'the cakes that rise and split open',       mean:'Huat kueh rise and split open, for prosperity.'},
      {id:'oranges',   cn:'柑',       py:'gān',            en:'mandarin oranges',    ask:'the gold ones for luck',                   mean:'In Cantonese, the orange sounds like gold.'},
      {id:'babaofan',  cn:'八宝饭',   py:'bā bǎo fàn',     en:'eight treasures rice', ask:'the sweet rice with eight treasures',     mean:'Eight treasures for a year of good fortune.'}];
    const WHO = ['Ah Ma', 'Ah Gong', 'Auntie', 'Uncle', 'Mum', 'Dad', 'Your cousin'];
    let cv, g, W = 0, H = 0, S = null, raf = 0, last = 0, over = true, bot = false, sayT = 0;
    function build(){
      R(ID).innerHTML = roomBar(G.cn, G.en) + '<div class="play">' +
        startHTML(G, '<div class="gt-art g2a-dinner">' + ['fish', 'dumplings', 'noodles', 'prawns', 'tangyuan', 'rolls'].map((d, i) => '<img class="d' + (i + 1) + '" src="assets/g2/dish-' + d + '.webp" alt="">').join('') + '</div>',
          'The Reunion Dinner', 'Pass the right dish', 'The table turns and everybody is hungry. Tap the dish each relative asks for before they give up waiting. Three wrong and dinner is over.') + `
        <div class="view gt-game" hidden>${HUD}
          <div class="dn-card"><img class="dn-pic" alt=""><div><small class="dn-who"></small><b class="dn-ask"></b><em class="dn-cn"></em></div><i class="dn-bar"><s></s></i></div>
          <div class="gt-stage dn-stage"><canvas aria-label="The dinner table, turning"></canvas><p class="dn-say" hidden></p></div>
        </div>` + endHTML() + '</div>';
      wire(ID, start); cv = q(ID, 'canvas');
      cv.addEventListener('pointerdown', e => { if(over || !S) return; e.preventDefault(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, L = lay(); let best = -1, bd = L.ds * .62;
        S.table.forEach((d, i) => { const p = pos(i, L), dd = Math.hypot(p[0] - x, p[1] - y); if(dd < bd){ bd = dd; best = i; } }); if(best >= 0) pick(best); });
      addEventListener('resize', () => { if(cv && !over) [g, W, H] = fitCanvas(cv); });
      DISHES.concat(COURSE2).forEach(d => img('g2/dish-' + d.id)); img('g2/dish-mushrooms');
    }
    const lay = () => { const Rr = Math.min(W * .485, (H - 50) / 2); return {cx:W / 2, cy:50 + (H - 50) / 2, Rr, rd:Rr * .68, ds:Rr * .5}; };          /* the top 50 px are kept for the message */
    const pos = (i, L) => { const a = S.a + i * Math.PI / 4; return [L.cx + Math.cos(a) * L.rd, L.cy + Math.sin(a) * L.rd]; };
    function say(s, bad){ const el = q(ID, '.dn-say'); el.textContent = s; el.className = 'dn-say' + (bad ? ' bad' : ''); el.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { el.hidden = true; }, 2300); }
    function order(){ const pool = S.table.filter(d => !S.o || d !== S.o.d), d = pool[Math.floor(Math.random() * pool.length)], n = S.n, k = S.course === 1 ? n - 30 : n, mode = k < 4 ? 'pic' : k < 10 ? 'name' : Math.random() < .6 ? 'mean' : 'name';   /* a new course starts with pictures again */
      S.o = {d, who:WHO[Math.floor(Math.random() * WHO.length)], T:Math.max(3.4, 7.5 - n * .14), t:0, mode};
      q(ID, '.dn-who').textContent = S.o.who + ' says'; q(ID, '.dn-ask').textContent = 'Pass ' + (mode === 'mean' ? d.ask : 'the ' + d.en) + ', please';
      q(ID, '.dn-cn').textContent = mode === 'mean' ? '' : d.cn + ' · ' + d.py; const pc = q(ID, '.dn-pic'); pc.hidden = mode !== 'pic'; if(mode === 'pic') pc.src = 'assets/g2/dish-' + d.id + '.webp';
      if(n && n % 5 === 0){ S.dir = -S.dir; } }
    /* a fresh course every 30 dishes, so the answers can't be learnt by heart */
    function course(){ const c = Math.floor(S.n / 30); if(c === S.course) return false; S.course = c;
      S.table = c === 1 ? shuffle(COURSE2) : shuffle(shuffle(DISHES).slice(0, 4).concat(shuffle(COURSE2).slice(0, 4)));
      say(c === 1 ? 'The second course arrives. 第二道菜!' : 'Fresh dishes on the table.'); pip(880); return true; }
    function miss(text){ S.lives--; setLives(ID, S.lives); buzz(); shake(ID); say(text, 1); if(S.lives <= 0){ S.dead = 1.1; } }
    function pick(i){ if(over || S.dead || S.fly) return; const d = S.table[i];
      if(!S.o) return; if(d === S.o.d){ S.n++; q(ID, '.g2-n').textContent = S.n; coin(); say(d.cn + ' · ' + d.mean); const L = lay(), p = pos(i, L); S.fly = {i, t:0, x:p[0], y:p[1]}; }
      else { S.wrong = {i, t:0}; miss('That was the ' + d.en + '. ' + S.o.who + ' is still waiting.'); } }
    function start(){ tuneOn(); audio(); view(ID, 'gt-game'); [g, W, H] = fitCanvas(cv); S = {a:0, dir:1, table:shuffle(DISHES), course:0, wait:0, n:0, lives:3, o:null, fly:null, wrong:null, dead:0, t:0, gone:{}};
      over = false; q(ID, '.g2-n').textContent = '0'; setLives(ID, 3); q(ID, '.dn-say').hidden = true; order(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); pip(660); }
    function update(dt){ S.t += dt; S.a += S.dir * (.34 + Math.min(1.0, S.n * .045)) * dt;
      if(S.dead){ if((S.dead -= dt) <= 0) end(); return; }
      if(S.wrong && (S.wrong.t += dt) > .4) S.wrong = null;
      if(S.fly){ if((S.fly.t += dt) > .45){ S.fly = null; if(course()){ S.o = null; S.wait = 1.3; q(ID, '.dn-who').textContent = 'The kitchen says'; q(ID, '.dn-ask').textContent = S.course === 1 ? 'Here comes the second course' : 'Fresh dishes for the table'; q(ID, '.dn-cn').textContent = ''; q(ID, '.dn-pic').hidden = true; return; } order(); } return; }
      if(S.wait){ if((S.wait -= dt) <= 0){ S.wait = 0; order(); } return; }
      S.o.t += dt; q(ID, '.dn-bar s').style.transform = 'scaleX(' + clamp(1 - S.o.t / S.o.T, 0, 1).toFixed(3) + ')'; q(ID, '.dn-bar').classList.toggle('low', S.o.t / S.o.T > .7);
      if(bot && S.o.t > .7) pick(S.table.indexOf(S.o.d));
      else if(S.o.t >= S.o.T){ miss(S.o.who + ' gave up waiting for the ' + S.o.d.en + '.'); if(!S.dead) order(); } }
    function draw(){ const L = lay(), now = performance.now(); g.clearRect(0, 0, W, H);
      /* four places laid at the corners, so the floor around the table is not bare */
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], k) => { const x = L.cx + sx * (W / 2 - 34), y = L.cy + sy * Math.min((H - 50) / 2 - 30, L.Rr + 26); if(Math.hypot(x - L.cx, y - L.cy) < L.Rr + 30) return;
        g.fillStyle = 'rgba(80,40,20,.12)'; g.beginPath(); g.arc(x, y + 3, 21, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill(); g.strokeStyle = '#1E7C84'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 18, 0, 7); g.stroke(); g.fillStyle = '#FFF7E6'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill();
        g.strokeStyle = '#8A4B2A'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - sx * 30, y - 20); g.lineTo(x - sx * 30, y + 22); g.moveTo(x - sx * 36, y - 20); g.lineTo(x - sx * 36, y + 22); g.stroke(); });
      /* the table: red cloth, then the turning glass with its gold rim */
      g.fillStyle = 'rgba(80,30,20,.16)'; g.beginPath(); g.arc(L.cx, L.cy + 7, L.Rr, 0, 7); g.fill();
      g.fillStyle = '#C92C22'; g.beginPath(); g.arc(L.cx, L.cy, L.Rr, 0, 7); g.fill(); g.strokeStyle = '#F0A82E'; g.lineWidth = 3; g.beginPath(); g.arc(L.cx, L.cy, L.Rr - 6, 0, 7); g.stroke();
      g.fillStyle = '#FFF3DC'; g.beginPath(); g.arc(L.cx, L.cy, L.Rr * .96, 0, 7); g.fill(); g.strokeStyle = 'rgba(199,138,48,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(L.cx, L.cy, L.Rr * .96, 0, 7); g.stroke();
      for(let i = 0; i < 16; i++){ const a = S.a + i * Math.PI / 8 + Math.PI / 16; g.fillStyle = i % 2 ? '#E3372A' : '#1E7C84'; g.beginPath(); g.arc(L.cx + Math.cos(a) * L.Rr * .905, L.cy + Math.sin(a) * L.Rr * .905, 3, 0, 7); g.fill(); }
      const mid = img('g2/dish-mushrooms'); if(okIm(mid)){ const s = L.ds * .78; g.drawImage(mid, L.cx - s / 2, L.cy - s / 2, s, s); }
      S.table.forEach((d, i) => { if(S.fly && S.fly.i === i) return; const p = pos(i, L), im = img('g2/dish-' + d.id); let s = L.ds, ox = 0;
        if(S.wrong && S.wrong.i === i) ox = Math.sin(S.wrong.t * 50) * 5; g.fillStyle = 'rgba(80,40,20,.14)'; g.beginPath(); g.arc(p[0] + ox, p[1] + 4, s * .5, 0, 7); g.fill(); if(okIm(im)) g.drawImage(im, p[0] - s / 2 + ox, p[1] - s / 2, s, s * im.naturalHeight / im.naturalWidth); });
      if(S.fly){ const f = Math.min(1, S.fly.t / .4), e = 1 - (1 - f) * (1 - f), d = S.table[S.fly.i], im = img('g2/dish-' + d.id), x = S.fly.x + (L.cx - S.fly.x) * e * .2, y = S.fly.y + (-L.ds - S.fly.y) * e, s = L.ds * (1 + .25 * Math.sin(f * Math.PI)); g.globalAlpha = 1 - f * .5; if(okIm(im)) g.drawImage(im, x - s / 2, y - s / 2, s, s); g.globalAlpha = 1; } }
    function loop(now){ if(over) return; const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); if(over) return; draw(); raf = requestAnimationFrame(loop); }
    function end(){ tuneOff(); over = true; cancelAnimationFrame(raf); clearTimeout(sayT); const rk = rankOf(RANKS, S.n);
      finish(ID, {n:S.n, unit:S.n === 1 ? 'dish passed' : 'dishes passed', cn:rk.cn, en:rk.en, sum:(S.n === 0 ? 'Nobody got their dish. They still love you.' : S.n < 6 ? 'Dinner got off to a slow start.' : S.n < 14 ? 'The table is fed and happy.' : 'Nobody waited long at this table.') + bestLine('best.dinner', S.n)}); }
    ROOMS[ID] = { open(){ tuneOff(); if(!R(ID).innerHTML) build(); over = true; cancelAnimationFrame(raf); intro(ID); const b = store.get('best.dinner', 0); if(b) q(ID, '.g-tick').textContent = 'Your best: ' + b + ' dishes. ' + ticketLine(ID); }, close(){ over = true; cancelAnimationFrame(raf); clearTimeout(sayT); },
      auto(on){ bot = on; }, pick, state(){ return S ? {n:S.n, lives:S.lives, mode:S.o && S.o.mode, ask:q(ID, '.dn-ask').textContent, want:S.o && S.table.indexOf(S.o.d), dead:S.dead, art:Object.keys(IM).filter(k => !okIm(IM[k]))} : null; } };
  })();
})();
