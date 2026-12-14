/* =========================================================
   LEGACY OF LEGEND · arena.js
   PART 2 · Adventure battle engine
   Ilagay sa same folder ng dashboard.html, pagkatapos ng script.js.
   Awtomatikong nilo-load nito ang arena.css.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- settings ---------- */
  const ADV_W = 960, ADV_H = 540;                    // sukat ng battle field
  const HERO_ORDER = ['Arlott', 'Thamuz', 'Layla'];  // pareho ang order sa top bar at skill buttons
  const WAVES = [                                    // bawat wave ay listahan ng kalaban
    ['hound', 'hound', 'hound'],
    ['hound', 'hound', 'wyvern', 'wyvern'],
    ['hound', 'hound', 'hound', 'wyvern', 'golem'],
  ];

  const FIGHTERS = {
    Arlott: { role: 'Fighter', img: 'arlott.jpg', color: '#b48cff', hp: 620, dmg: 26, range: 70, speed: 150, rate: 0.7, r: 26, start: [190, 200],
      attack: 'Dual-blade slash', skill: 'Phantom Slash', sdesc: 'Dash in and slash all enemies close by' },
    Thamuz: { role: 'Tank', img: 'thamuz.jpg', color: '#ff8c4a', hp: 820, dmg: 20, range: 88, speed: 120, rate: 1.0, r: 34, start: [280, 300],
      attack: 'Scythe attack', skill: 'Cauterant Inferno', sdesc: 'Fire ring that burns enemies and heals Thamuz' },
    Layla: { role: 'Marksman', img: 'layla.jpg', color: '#7fd0ff', hp: 460, dmg: 18, range: 260, speed: 170, rate: 0.6, r: 24, start: [110, 390],
      attack: 'Energy projectile', skill: 'Destruction Rush', sdesc: 'Piercing beam through a line of enemies' },
  };

  const FOES = {
    hound:  { name: 'Ruin Hound',  hp: 260, dmg: 12, range: 42,  speed: 95, rate: 0.9, size: 20, color: '#a06bff', fly: false, bounty: 8 },
    wyvern: { name: 'Void Wyvern', hp: 170, dmg: 14, range: 230, speed: 70, rate: 1.5, size: 18, color: '#ff6bd6', fly: true,  bounty: 12 },
    golem:  { name: 'Stone Golem', hp: 600, dmg: 26, range: 56,  speed: 42, rate: 1.6, size: 34, color: '#7a5cff', fly: false, bounty: 40 },
  };

  let EL = null, C = null, DPR = 1, BATTLE = null, loopId = 0, lastFrame = 0;
  const ADV_IMG = {};
  const two = (n) => String(n).padStart(2, '0');
  const mmss = (s) => `${two(Math.floor(s / 60))}:${two(Math.floor(s % 60))}`;
  const clampN = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* ---------- load images and CSS ---------- */
  Object.keys(FIGHTERS).forEach((n) => {
    const im = new Image();
    im.src = FIGHTERS[n].img;
    ADV_IMG[n] = im;
  });
  if (!document.querySelector('link[href="arena.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'arena.css';
    document.head.append(link);
  }

  /* ---------- overlay markup (dibuo ng JS, isang beses lang) ---------- */
  const cardHtml = (name) => `
    <div class="hc" data-act="card" data-hero="${name}" title="${name} · ${FIGHTERS[name].role}">
      <span class="hc-img"><img src="${FIGHTERS[name].img}" alt="${name}" onerror="this.style.display='none'"></span>
      <span class="hc-bars">
        <span class="bt-bar"><i class="hp"></i></span>
        <span class="bt-bar"><i class="en"></i></span>
        <small class="rs muted small"></small>
      </span>
    </div>`;

  const skillHtml = (name, i) => `
    <button class="sk" data-act="skill" data-slot="${i}" title="${FIGHTERS[name].skill}: ${FIGHTERS[name].sdesc}">
      <small>${i + 1}</small><em>0%</em>
      <img src="${FIGHTERS[name].img}" alt="" onerror="this.style.display='none'">
      <span class="sk-name">${FIGHTERS[name].skill}</span>
      <span class="bt-bar"><i class="sk-en"></i></span>
    </button>`;

  function ensureAdv() {
    if (EL) return;
    const adv = document.createElement('div');
    adv.className = 'adv';
    adv.hidden = true;
    adv.innerHTML = `
      <section class="battle" hidden>
        <div class="bt-top">
          <div class="bt-left"><b>Adventure</b><span id="bt-time">00:00</span></div>
          <div class="bt-heroes">${HERO_ORDER.map(cardHtml).join('')}</div>
          <div class="bt-right"><span id="bt-wave">Wave 1/3</span><button class="btn btn-mini" data-act="leave">Leave</button></div>
        </div>
        <div class="bt-field">
          <canvas id="bt-canvas" width="960" height="540"></canvas>
          <div class="bt-pause" data-act="pause" hidden>PAUSED<small>Tap or press P to resume</small></div>
        </div>
        <div class="bt-bottom">
          <div class="bt-speed">
            <button class="sp" data-act="pause" aria-label="Pause">❚❚</button>
            <button class="sp on" data-act="speed" data-speed="1">x1</button>
            <button class="sp" data-act="speed" data-speed="2">x2</button>
          </div>
          <div class="bt-skills">${HERO_ORDER.map(skillHtml).join('')}</div>
          <button class="auto" data-act="auto">AUTO</button>
        </div>
        <p class="hint">Tap an enemy to focus fire · 1 2 3 = skills · A = auto · P = pause · Esc = leave</p>
      </section>
      <section class="adv-result" hidden>
        <h1 id="res-title">Victory!</h1>
        <p class="res-text muted"></p>
        <div class="res-row">
          <button class="btn btn-gold" data-act="retry">Play again</button>
          <button class="btn" data-act="home">Back home</button>
        </div>
      </section>`;
    document.body.append(adv);

    const canvas = adv.querySelector('#bt-canvas');
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = ADV_W * DPR;
    canvas.height = ADV_H * DPR;
    C = canvas.getContext('2d');

    EL = {
      adv, canvas,
      battle: adv.querySelector('.battle'),
      result: adv.querySelector('.adv-result'),
      stage: adv.querySelector('.bt-left b'),
      time: adv.querySelector('#bt-time'),
      wave: adv.querySelector('#bt-wave'),
      pauseOv: adv.querySelector('.bt-pause'),
      auto: adv.querySelector('.auto'),
      speeds: [...adv.querySelectorAll('[data-act="speed"]')],
      cards: [...adv.querySelectorAll('.hc')].map((el) => ({
        root: el, hp: el.querySelector('.hp'), en: el.querySelector('.en'), rs: el.querySelector('.rs'),
      })),
      skills: [...adv.querySelectorAll('.sk')].map((el) => ({
        root: el, em: el.querySelector('em'), en: el.querySelector('.sk-en'),
      })),
      resTitle: adv.querySelector('#res-title'),
      resText: adv.querySelector('.res-text'),
    };

    adv.addEventListener('click', onAdvClick);
    canvas.addEventListener('click', onFieldClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('blur', () => { if (BATTLE && !BATTLE.over) BATTLE.paused = true; });
  }

  /* ---------- account data (naka-save sa S) ---------- */
  function ensureAdvData() {
    S.adv = { chapter: 1, stage: 1, auto: false, ...(S.adv || {}) };
  }

  /* ---------- units ---------- */
  const makeHero = (name) => {
    const F = FIGHTERS[name], x = F.start[0], y = F.start[1];
    // level galing sa lobby: +12% HP at damage kada level
    const lvM = 1 + 0.12 * (((S.lobby && S.lobby.lv && S.lobby.lv[name]) || 1) - 1);
    return {
      kind: 'hero', name, color: F.color, x, y, home: [x, y], r: F.r,
      hp: F.hp * lvM, max: F.hp * lvM, dmg: F.dmg * lvM, range: F.range, speed: F.speed, rate: F.rate,
      cd: 0, energy: 0, dead: false, respawn: 0,
    };
  };

  function makeFoe(type) {
    const B = BATTLE, D = FOES[type];
    const k = 1 + 0.18 * (B.level - 1);   // mas matibay sa mas mataas na stage
    const kd = 1 + 0.1 * (B.level - 1);
    return {
      kind: 'foe', type, name: D.name, color: D.color, fly: D.fly, r: D.size,
      x: ADV_W + 40 + Math.random() * 40,
      y: D.fly ? 150 + Math.random() * 90 : 280 + Math.random() * 150,
      hp: D.hp * k, max: D.hp * k, dmg: D.dmg * kd, range: D.range, speed: D.speed, rate: D.rate,
      cd: 0.5 + Math.random() * 0.5, bounty: Math.round(D.bounty * kd), burn: null, phase: Math.random() * 6.28,
    };
  }

  function newBattle() {
    return {
      level: (S.adv.chapter - 1) * 5 + S.adv.stage,
      heroes: HERO_ORDER.map(makeHero), foes: [], pending: [], proj: [], fx: [],
      t: 0, lastSec: -1, wave: 0, phase: 'break', timer: 3, banner: null,
      speed: 1, paused: false, auto: !!S.adv.auto, focus: null,
      kills: 0, gold: 0, over: false, won: false, endT: 0, reward: 0,
    };
  }

  /* ---------- waves ---------- */
  function startWave() {
    const B = BATTLE, list = WAVES[B.wave];
    B.wave += 1;
    B.phase = 'fight';
    B.banner = { text: `WAVE ${B.wave}`, t: 2.2 };
    // hindi sabay-sabay: isa-isang lumalabas ang kalaban
    list.forEach((type, i) => B.pending.push({ at: B.t + 0.6 + i * 0.8, foe: makeFoe(type) }));
  }

  /* ---------- helpers ---------- */
  const nearest = (p, list) => {
    let best = null, bd = Infinity;
    for (const t of list) {
      if (t.hp <= 0) continue;
      const d = dist(p, t);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  };

  function stepToward(u, t, stop, step) {
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy);
    if (d <= stop || d === 0) return;
    const s = Math.min(step, d - stop);
    u.x += (dx / d) * s;
    u.y += (dy / d) * s;
  }

  const keepInside = (h) => {
    h.x = clampN(h.x, 30, ADV_W - 30);
    h.y = clampN(h.y, 70, ADV_H - 40);
  };

  const fx = (type, o) => BATTLE.fx.push({ type, t: 0, max: 0.4, ...o });
  const addText = (x, y, text, color) => BATTLE.fx.push({ type: 'text', x, y, text: String(text), color, t: 0, max: 0.9 });
  const gain = (h, n) => { if (!h.dead) h.energy = Math.min(100, h.energy + n); };

  function segDist(p, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy || 1;
    const t = clampN(((p.x - x1) * dx + (p.y - y1) * dy) / len, 0, 1);
    return Math.hypot(p.x - (x1 + t * dx), p.y - (y1 + t * dy));
  }

  /* ---------- damage, kills, respawn ---------- */
  function killed(t) {
    const B = BATTLE;
    if (t.kind === 'foe') {
      B.kills += 1;
      B.gold += t.bounty;
      addText(t.x, t.y - t.r - 24, `+${t.bounty}`, '#ffd66e');
      if (B.focus === t) B.focus = null;
    } else {
      t.dead = true;
      t.respawn = 8;                     // babalik after 8 seconds
      t.energy = 0;
      addText(t.x, t.y - t.r - 24, 'DOWN', '#ff9aa6');
    }
  }

  function hit(target, amount, source) {
    if (target.hp <= 0) return;
    target.hp = Math.max(0, target.hp - amount);
    addText(target.x, target.y - target.r - 10, Math.round(amount), target.kind === 'hero' ? '#ff9aa6' : '#ffffff');
    if (source && source.kind === 'hero') gain(source, 3);
    if (target.kind === 'hero') gain(target, 2);
    if (target.hp <= 0) killed(target);
  }

  function heal(h, amt) {
    h.hp = Math.min(h.max, h.hp + amt);
    addText(h.x, h.y - h.r - 24, `+${Math.round(amt)}`, '#5ff0a0');
  }

  function reviveHero(h) {
    Object.assign(h, { dead: false, hp: h.max, energy: 0, cd: 0, x: h.home[0], y: h.home[1] });
    addText(h.x, h.y - h.r - 20, 'Back!', '#5ff0a0');
  }

  /* ---------- AI: heroes ---------- */
  // Focus fire kung may napili ang player; kung wala, pinakamalapit na kalaban.
  const pickFoe = (h) => (BATTLE.focus && BATTLE.focus.hp > 0 ? BATTLE.focus : nearest(h, BATTLE.foes));

  function heroThink(h, dt) {
    const foe = pickFoe(h);
    if (!foe) return;
    const gap = dist(h, foe) - h.r - foe.r;
    if (gap <= h.range) {
      if (h.cd <= 0) {
        heroAttack(h, foe);
        h.cd = h.rate;
      }
    } else {
      stepToward(h, foe, h.r + foe.r + h.range - 4, h.speed * dt);
      keepInside(h);
    }
  }

  function heroAttack(h, foe) {
    const B = BATTLE, ang = Math.atan2(foe.y - h.y, foe.x - h.x);
    if (h.name === 'Arlott') {                 // dual-blade slash: dalawang hiwa
      fx('slash', { x: foe.x, y: foe.y, ang, color: h.color, max: 0.26 });
      hit(foe, h.dmg * 0.55, h);
      hit(foe, h.dmg * 0.55, h);
    } else if (h.name === 'Thamuz') {          // scythe: may tama rin ang malapit
      fx('scythe', { x: h.x, y: h.y, ang, color: h.color, max: 0.35 });
      hit(foe, h.dmg, h);
      for (const o of B.foes) if (o !== foe && o.hp > 0 && dist(o, foe) <= 80) hit(o, h.dmg * 0.6, h);
    } else {                                   // Layla: energy projectile
      B.proj.push({ x: h.x, y: h.y - 4, tx: foe, lx: foe.x, ly: foe.y, dmg: h.dmg, color: h.color, speed: 640, from: h });
    }
  }

  /* ---------- AI: enemies ---------- */
  function foeThink(f, dt) {
    f.cd = Math.max(0, f.cd - dt);
    f.phase += dt;
    const h = nearest(f, BATTLE.heroes.filter((x) => !x.dead));
    if (!h) return;
    const gap = dist(f, h) - f.r - h.r;
    if (gap <= f.range) {
      if (f.cd <= 0) {
        foeAttack(f, h);
        f.cd = f.rate;
      }
    } else {
      stepToward(f, h, f.r + h.r + f.range - 4, f.speed * dt);
    }
  }

  function foeAttack(f, h) {
    if (f.type === 'wyvern') {                 // wyvern: ranged, nagpapakawala ng bolt
      BATTLE.proj.push({ x: f.x, y: f.y, tx: h, lx: h.x, ly: h.y, dmg: f.dmg, color: '#ff6bd6', speed: 360, from: f });
      return;
    }
    fx('claw', { x: h.x, y: h.y, ang: Math.atan2(h.y - f.y, h.x - f.x), color: f.color, max: 0.22 });
    if (f.type === 'golem') fx('ring', { x: f.x, y: f.y, r: 80, color: '#7a5cff', max: 0.4 });
    hit(h, f.dmg, f);
  }

  // gumagalaw ang projectile papunta sa target; kung patay na ang target, mawawala lang ito
  function stepProj(p, dt) {
    const live = p.tx.hp > 0;
    if (live) { p.lx = p.tx.x; p.ly = p.tx.y; }
    const dx = p.lx - p.x, dy = p.ly - p.y, d = Math.hypot(dx, dy), step = p.speed * dt;
    if (d <= step + 4) {
      if (live) hit(p.tx, p.dmg, p.from);
      return false;
    }
    p.x += (dx / d) * step;
    p.y += (dy / d) * step;
    return true;
  }

  /* ---------- skills ---------- */
  function castSkill(h) {
    const B = BATTLE;
    if (!B || B.over || h.dead || h.energy < 100) return;
    h.energy = 0;
    const foes = B.foes.filter((f) => f.hp > 0);

    if (h.name === 'Arlott') {                 // Phantom Slash: dash papunta, saka slash
      const t = nearest(h, foes);
      if (t) {
        const d = dist(h, t) || 1;
        const step = Math.min(120, Math.max(0, dist(h, t) - h.r - t.r - 10));
        h.x += ((t.x - h.x) / d) * step;
        h.y += ((t.y - h.y) / d) * step;
        keepInside(h);
      }
      fx('ring', { x: h.x, y: h.y, r: 150, color: h.color, max: 0.5 });
      for (const f of foes) if (dist(h, f) - f.r <= 150) hit(f, h.dmg * 2.2, h);
    } else if (h.name === 'Thamuz') {          // Cauterant Inferno: apoy + heal
      fx('ring', { x: h.x, y: h.y, r: 150, color: '#ff8c4a', max: 0.6 });
      for (const f of foes) {
        if (dist(h, f) - f.r > 150) continue;
        hit(f, h.dmg * 1.8, h);
        f.burn = { t: 4, dps: 7 };
      }
      heal(h, h.max * 0.12);
    } else {                                   // Destruction Rush: piercing beam
      const t = nearest(h, foes), ang = t ? Math.atan2(t.y - h.y, t.x - h.x) : 0;
      const ex = h.x + Math.cos(ang) * 1300, ey = h.y + Math.sin(ang) * 1300;
      fx('beam', { x1: h.x, y1: h.y, x2: ex, y2: ey, color: h.color, max: 0.45 });
      for (const f of foes) {
        const along = (f.x - h.x) * Math.cos(ang) + (f.y - h.y) * Math.sin(ang);
        if (along > 0 && segDist(f, h.x, h.y, ex, ey) <= f.r + 14) hit(f, h.dmg * 3, h);
      }
    }
  }

  /* ---------- battle flow ---------- */
  function endBattle(won) {
    const B = BATTLE;
    if (!B || B.over) return;
    Object.assign(B, { over: true, won, endT: 1.4 });
  }

  function simulate(dt) {
    const B = BATTLE;
    B.t += dt;
    if (B.banner) {
      B.banner.t -= dt;
      if (B.banner.t <= 0) B.banner = null;
    }
    if (B.focus && B.focus.hp <= 0) B.focus = null;

    // wave timing: break (countdown) -> fight (kalaban lumalabas nang unti-unti)
    if (B.phase === 'break') {
      B.timer -= dt;
      if (B.timer <= 0) startWave();
    } else {
      B.pending = B.pending.filter((p) => {
        if (B.t < p.at) return true;
        B.foes.push(p.foe);
        return false;
      });
    }

    // energy, cooldown, at respawn ng heroes
    const anyAlive = B.heroes.some((h) => !h.dead);
    for (const h of B.heroes) {
      if (h.dead) {
        h.respawn -= dt;
        if (h.respawn <= 0 && anyAlive) reviveHero(h);
      } else {
        h.energy = Math.min(100, h.energy + 6 * dt);
        h.cd = Math.max(0, h.cd - dt);
      }
    }
    // dahan-dahang gumagaling kapag walang kalaban
    if (!B.foes.length && !B.pending.length) {
      for (const h of B.heroes) if (!h.dead) h.hp = Math.min(h.max, h.hp + h.max * 0.04 * dt);
    }
    // AUTO: kusang gamitin ang skill kapag READY
    if (B.auto && B.foes.length) {
      for (const h of B.heroes) if (!h.dead && h.energy >= 100) castSkill(h);
    }

    for (const h of B.heroes) if (!h.dead) heroThink(h, dt);
    for (const f of B.foes) if (f.hp > 0) foeThink(f, dt);
    B.proj = B.proj.filter((p) => stepProj(p, dt));

    for (const f of B.foes) {                  // burn (DoT) mula sa Cauterant Inferno
      if (!f.burn || f.hp <= 0) continue;
      const before = f.hp;
      f.hp = Math.max(0, f.hp - f.burn.dps * dt);
      f.burn.t -= dt;
      if (before > 0 && f.hp <= 0) killed(f);
      if (f.burn.t <= 0) f.burn = null;
    }

    for (const f of B.fx) f.t += dt;
    B.fx = B.fx.filter((f) => f.t < f.max);
    B.foes = B.foes.filter((f) => f.hp > 0);

    // tapos na ang wave: break muna, o panalo kung ito ang huli
    if (B.phase === 'fight' && !B.pending.length && !B.foes.length) {
      if (B.wave >= WAVES.length) return endBattle(true);
      B.phase = 'break';
      B.timer = 4;
    }
    if (B.heroes.every((h) => h.dead)) endBattle(false);
  }

  /* ---------- drawing ---------- */
  function shadow(x, y, r) {
    C.fillStyle = 'rgba(0,0,0,.35)';
    C.beginPath();
    C.ellipse(x, y, r * 1.1, r * 0.38, 0, 0, Math.PI * 2);
    C.fill();
  }

  function bar(x, y, w, pct, color) {
    C.fillStyle = 'rgba(0,0,0,.6)';
    C.fillRect(x - w / 2, y, w, 6);
    C.fillStyle = color;
    C.fillRect(x - w / 2, y, w * clampN(pct, 0, 1), 6);
  }

  function drawHero(h) {
    const c = C, r = h.r, img = ADV_IMG[h.name];
    c.save();
    c.globalAlpha = h.dead ? 0.3 : 1;
    shadow(h.x, h.y + r * 0.8, r);
    c.save();
    c.beginPath();
    c.arc(h.x, h.y, r, 0, Math.PI * 2);
    c.clip();
    if (img && img.complete && img.naturalWidth) {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      c.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) * 0.15, side, side, h.x - r, h.y - r, r * 2, r * 2);
    } else {
      c.fillStyle = h.color;
      c.fillRect(h.x - r, h.y - r, r * 2, r * 2);
      c.fillStyle = '#ffffff';
      c.font = `bold ${Math.round(r)}px Georgia, serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(h.name[0], h.x, h.y);
    }
    c.restore();
    c.lineWidth = 3;
    c.strokeStyle = h.color;
    c.beginPath();
    c.arc(h.x, h.y, r, 0, Math.PI * 2);
    c.stroke();
    if (!h.dead) bar(h.x, h.y - r - 14, r * 2.4, h.hp / h.max, '#5ff0a0');
    c.restore();
  }

  function drawFoe(f) {
    const c = C, t = BATTLE.t;
    c.save();
    if (f.fly) {
      const flap = Math.sin(t * 9 + f.phase) * 0.6;
      c.fillStyle = f.color;
      c.globalAlpha = 0.85;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.quadraticCurveTo(f.x + s * 30, f.y - 28 - flap * 18, f.x + s * 50, f.y - 4 + flap * 8);
        c.quadraticCurveTo(f.x + s * 20, f.y + 6, f.x, f.y + 6);
        c.fill();
      }
      c.globalAlpha = 1;
      c.fillStyle = '#2a0f3f';
      c.beginPath();
      c.ellipse(f.x, f.y, f.r * 1.1, f.r * 0.85, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = f.color;
      c.beginPath();
      c.arc(f.x - f.r * 0.5, f.y - 2, 2.5, 0, Math.PI * 2);
      c.fill();
    } else if (f.type === 'golem') {
      shadow(f.x, f.y + f.r * 0.9, f.r * 1.1);
      const g = c.createRadialGradient(f.x - 8, f.y - 12, 6, f.x, f.y, f.r * 1.4);
      g.addColorStop(0, '#9b86ff');
      g.addColorStop(1, '#1d1640');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(f.x, f.y, f.r * 1.1, f.r * 1.25, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(200,185,255,.6)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(f.x - 12, f.y - 10);
      c.lineTo(f.x + 4, f.y + 2);
      c.lineTo(f.x - 6, f.y + 16);
      c.stroke();
      c.fillStyle = '#ffd66e';
      c.beginPath();
      c.arc(f.x - 10, f.y - 14, 3, 0, Math.PI * 2);
      c.fill();
    } else {
      shadow(f.x, f.y + f.r * 0.7, f.r);
      const legs = Math.sin(t * 12 + f.phase) * 4;
      c.strokeStyle = '#2b1a4a';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(f.x - 8, f.y + f.r * 0.4);
      c.lineTo(f.x - 10 + legs, f.y + f.r * 1.1);
      c.moveTo(f.x + 8, f.y + f.r * 0.4);
      c.lineTo(f.x + 10 - legs, f.y + f.r * 1.1);
      c.stroke();
      c.fillStyle = '#2b1a4a';
      c.beginPath();
      c.ellipse(f.x + 4, f.y, f.r * 1.3, f.r * 0.75, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(f.x - f.r * 1.05, f.y - f.r * 0.25, f.r * 0.62, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ff6bd6';
      c.beginPath();
      c.arc(f.x - f.r * 1.2, f.y - f.r * 0.35, 2.2, 0, Math.PI * 2);
      c.fill();
    }
    if (f.burn) {
      c.strokeStyle = 'rgba(255,140,74,.85)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(f.x, f.y, f.r + 4, 0, Math.PI * 2);
      c.stroke();
    }
    bar(f.x, f.y - f.r - 18, Math.max(40, f.r * 2.2), f.hp / f.max, '#ff6b7f');
    c.restore();
  }

  function drawProj(p) {
    const g = C.createRadialGradient(p.x, p.y, 0, p.x, p.y, 13);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    C.fillStyle = g;
    C.beginPath();
    C.arc(p.x, p.y, 13, 0, Math.PI * 2);
    C.fill();
  }

  function drawFx(f) {
    const c = C, k = Math.min(1, f.t / f.max), a = Math.max(0, 1 - k);
    c.save();
    c.globalAlpha = a;
    c.lineCap = 'round';
    if (f.type === 'text') {
      c.font = 'bold 16px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(0,0,0,.75)';
      c.fillStyle = f.color;
      c.strokeText(f.text, f.x, f.y - k * 34);
      c.fillText(f.text, f.x, f.y - k * 34);
    } else if (f.type === 'slash') {
      c.strokeStyle = f.color;
      for (const rad of [30, 44]) {
        c.lineWidth = 6 * a + 1;
        c.beginPath();
        c.arc(f.x, f.y, rad, f.ang - 0.9, f.ang + 0.9);
        c.stroke();
      }
    } else if (f.type === 'scythe') {
      const a0 = f.ang - 1.2 + k * 2.4;
      c.strokeStyle = f.color;
      c.lineWidth = 12 * a + 2;
      c.beginPath();
      c.arc(f.x, f.y, 74, a0, a0 + 1);
      c.stroke();
    } else if (f.type === 'claw') {
      c.strokeStyle = f.color;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(f.x - 16, f.y - 14);
      c.lineTo(f.x + 6, f.y + 12);
      c.moveTo(f.x - 4, f.y - 16);
      c.lineTo(f.x + 16, f.y + 10);
      c.stroke();
    } else if (f.type === 'ring') {
      c.strokeStyle = f.color;
      c.lineWidth = 6 * a + 1;
      c.beginPath();
      c.arc(f.x, f.y, f.r * (0.35 + 0.65 * k), 0, Math.PI * 2);
      c.stroke();
    } else if (f.type === 'beam') {
      c.strokeStyle = f.color;
      c.lineWidth = 22 * a + 4;
      c.beginPath();
      c.moveTo(f.x1, f.y1);
      c.lineTo(f.x2, f.y2);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 6 * a + 1;
      c.beginPath();
      c.moveTo(f.x1, f.y1);
      c.lineTo(f.x2, f.y2);
      c.stroke();
    }
    c.restore();
  }

  function drawBanner() {
    const B = BATTLE, c = C;
    let text = '', color = '#ffd66e', size = 34, y = 96;
    if (B.over) {
      text = B.won ? 'VICTORY' : 'DEFEAT';
      color = B.won ? '#ffd66e' : '#ff6b7f';
      size = 68;
      y = ADV_H * 0.46;
    } else if (B.banner) {
      text = B.banner.text;
    } else if (B.phase === 'break') {
      text = B.wave === 0 ? `Get ready · Wave 1 in ${Math.ceil(B.timer)}` : `Next wave in ${Math.ceil(B.timer)}`;
      color = '#cfeeff';
      size = 22;
      y = 64;
    }
    if (!text) return;
    c.save();
    c.font = `italic 900 ${size}px Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineWidth = 6;
    c.strokeStyle = 'rgba(0,0,0,.75)';
    c.fillStyle = color;
    c.strokeText(text, ADV_W / 2, y);
    c.fillText(text, ADV_W / 2, y);
    c.restore();
  }

  function draw() {
    const B = BATTLE, c = C;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, ADV_W, ADV_H);

    const glow = c.createRadialGradient(ADV_W * 0.45, ADV_H * 0.62, 30, ADV_W * 0.45, ADV_H * 0.62, 520);
    glow.addColorStop(0, 'rgba(90,220,255,.22)');
    glow.addColorStop(1, 'rgba(3,5,18,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, ADV_W, ADV_H);

    c.strokeStyle = 'rgba(90,220,255,.28)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(ADV_W * 0.5, ADV_H * 0.76, 440, 80, 0, 0, Math.PI * 2);
    c.stroke();

    if (B.focus && B.focus.hp > 0) {           // ring sa napiling kalaban
      c.save();
      c.strokeStyle = '#ffd66e';
      c.lineWidth = 2;
      c.setLineDash([6, 5]);
      c.beginPath();
      c.arc(B.focus.x, B.focus.y, B.focus.r + 12, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    [...B.heroes, ...B.foes]
      .sort((a, b) => a.y - b.y)
      .forEach((u) => (u.kind === 'hero' ? drawHero(u) : drawFoe(u)));
    B.proj.forEach(drawProj);
    B.fx.forEach(drawFx);
    drawBanner();
  }

  /* ---------- HUD and controls ---------- */
  function setW(el, pct) {
    const v = `${clampN(pct, 0, 100).toFixed(1)}%`;
    if (el._v !== v) {
      el._v = v;
      el.style.width = v;
    }
  }

  function updateHud() {
    const B = BATTLE, E = EL, sec = Math.floor(B.t);
    if (sec !== B.lastSec) {
      B.lastSec = sec;
      E.time.textContent = mmss(sec);
    }
    E.wave.textContent = `Wave ${Math.max(1, B.wave)}/${WAVES.length}`;
    E.pauseOv.hidden = !B.paused || B.over;
    E.auto.classList.toggle('on', B.auto);
    E.speeds.forEach((b) => b.classList.toggle('on', Number(b.dataset.speed) === B.speed));

    B.heroes.forEach((h, i) => {
      const card = E.cards[i], sk = E.skills[i];
      card.root.classList.toggle('dead', h.dead);
      setW(card.hp, h.dead ? 0 : (h.hp / h.max) * 100);
      setW(card.en, h.energy);
      const note = h.dead ? `Back in ${Math.ceil(h.respawn)}s` : '';
      if (card.rs.textContent !== note) card.rs.textContent = note;

      const ready = !h.dead && h.energy >= 100 && !B.over;
      sk.root.disabled = !ready;
      sk.root.classList.toggle('ready', ready);
      const label = h.dead ? 'DOWN' : ready ? 'READY' : `${Math.floor(h.energy)}%`;
      if (sk.em.textContent !== label) sk.em.textContent = label;
      setW(sk.en, h.energy);
    });
  }

  function castSlot(i) {
    const B = BATTLE, h = B && B.heroes[i];
    if (!h || B.over) return;
    if (B.paused) return toast('Resume the battle first (P).', 'info');
    if (h.dead) return toast(`${h.name} is down. Back in ${Math.ceil(h.respawn)}s.`, 'err');
    if (h.energy < 100) return toast(`${h.name} energy: ${Math.floor(h.energy)}%`, 'info');
    castSkill(h);
  }

  function showHero(name) {
    const h = BATTLE && BATTLE.heroes.find((x) => x.name === name);
    if (!h) return;
    const state = h.dead ? `back in ${Math.ceil(h.respawn)}s` : `HP ${Math.ceil(h.hp)}/${h.max}`;
    toast(`${h.name} · ${FIGHTERS[h.name].attack} · ${state} · Energy ${Math.floor(h.energy)}%`, 'info');
  }

  function toggleAuto() {
    if (!BATTLE || BATTLE.over) return;
    BATTLE.auto = !BATTLE.auto;
    S.adv.auto = BATTLE.auto;
    save();
    toast(`AUTO skill ${BATTLE.auto ? 'ON' : 'OFF'}`, 'info');
  }

  function togglePause() {
    if (BATTLE && !BATTLE.over) BATTLE.paused = !BATTLE.paused;
  }

  function setSpeed(n) {
    if (BATTLE) BATTLE.speed = n;
  }

  // i-tap ang kalaban para i-focus fire ng team; i-tap ang walang laman para i-clear
  function onFieldClick(e) {
    const B = BATTLE;
    if (!B || B.over || B.paused) return;
    const r = EL.canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) * ADV_W) / r.width;
    const y = ((e.clientY - r.top) * ADV_H) / r.height;
    let best = null, bd = 56;
    for (const f of B.foes) {
      const d = Math.hypot(f.x - x, f.y - y) - f.r;
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    if (best) {
      B.focus = best;
      toast(`Focus fire: ${best.name}`, 'info');
    } else if (B.focus) {
      B.focus = null;
      toast('Focus cleared', 'info');
    }
  }

  function onAdvClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    el.blur();
    switch (el.dataset.act) {
      case 'skill': return castSlot(Number(el.dataset.slot));
      case 'auto': return toggleAuto();
      case 'pause': return togglePause();
      case 'speed': return setSpeed(Number(el.dataset.speed));
      case 'card': return showHero(el.dataset.hero);
      case 'leave': return leaveBattle();
      case 'retry': return startBattle();
      case 'home': return closeAdventure();
    }
  }

  function onKey(e) {
    if (!EL || EL.adv.hidden || e.repeat) return;
    const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
    if (k === 'escape') {
      e.preventDefault();
      return leaveBattle();
    }
    if (!BATTLE || BATTLE.over) return;
    if (k === 'space' || k === 'p') {
      e.preventDefault();
      return togglePause();
    }
    if (k === '1' || k === '2' || k === '3') return castSlot(Number(k) - 1);
    if (k === 'a') toggleAuto();
  }

  /* ---------- flow: start, loop, result, close ---------- */
  function leaveBattle() {
    if (BATTLE && !BATTLE.over && !confirm('Leave this battle? You will get no rewards.')) return;
    closeAdventure();
  }

  function startBattle() {
    ensureAdv();
    ensureAdvData();
    cancelAnimationFrame(loopId);
    BATTLE = newBattle();
    EL.stage.textContent = `Adventure ${S.adv.chapter}-${S.adv.stage}`;
    EL.adv.hidden = false;
    EL.battle.hidden = false;
    EL.result.hidden = true;
    lastFrame = performance.now();
    loopId = requestAnimationFrame(frame);
  }

  function closeAdventure() {
    cancelAnimationFrame(loopId);
    loopId = 0;
    BATTLE = null;
    if (EL) EL.adv.hidden = true;
    render();
  }

  function showResult() {
    const B = BATTLE;
    B.reward = B.won ? 150 + B.gold : Math.floor(B.gold / 2);
    S.gold += B.reward;
    S.matches += 1;
    if (B.won) S.wins += 1;
    HERO_ORDER.forEach((n) => {
      if (!S.played.includes(n)) S.played.push(n);
    });
    save();
    EL.resTitle.textContent = B.won ? 'Victory!' : 'Defeat';
    EL.resTitle.className = B.won ? 'win' : 'lose';
    EL.resText.textContent = `Adventure ${S.adv.chapter}-${S.adv.stage} · ${B.kills} kills · ${mmss(B.t)} · +${B.reward} gold`;
    EL.battle.hidden = true;
    EL.result.hidden = false;
    // i-report sa lobby ang resulta (stage progress, quests, stats)
    if (window.onAdventureResult) window.onAdventureResult(B.won, B.kills);
  }

  function frame(now) {
    const B = BATTLE;
    if (!B) return;
    const real = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;

    if (!B.paused && !B.over) {
      const dt = real * B.speed;
      const steps = Math.max(1, Math.ceil(dt * 60));
      for (let i = 0; i < steps && !B.over; i++) simulate(dt / steps);
    }
    if (B.over) {
      B.endT -= real;
      if (B.endT <= 0) return showResult();
    }
    draw();
    updateHud();
    loopId = requestAnimationFrame(frame);
  }

  window.ADV_FIGHTERS = FIGHTERS;   // ginagamit ng lobby.js para sa role at stats
  window.openAdventure = () => startBattle();
})();
