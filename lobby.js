/* =========================================================
   LEGACY OF LEGEND · lobby.js
   Adventure lobby: top bar, hero stage, quests, bag, settings, at mail.
   Ilagay sa same folder ng dashboard.html, pagkatapos ng arena.js.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- settings ---------- */
  const HERO_NAMES = ['Arlott', 'Thamuz', 'Layla'];   // pareho ang order sa lobby at sa battle
  const LB_MAX = 10;                                  // pinakamataas na level ng hero
  const LV_STEP = 0.12;                               // +12% HP at damage kada level (pareho sa arena.js)
  const MAX_CH = 3, PER_CH = 5;                       // 3 chapter, 5 stage bawat chapter
  const EX = { crystal: 25, gems: 10 };               // ilang currency para sa 1 upgrade stone
  const MAIL = { gold: 500, stones: 5 };              // welcome mail

  /* ---------- stylesheet (automatic) ---------- */
  if (!document.querySelector('link[href="lobby.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'lobby.css';
    document.head.append(link);
  }

  /* ---------- icons ---------- */
  const LI = {
    back: '<path d="M19 12H6M11 6l-6 6 6 6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    stats: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    team: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.8-3.3 3.1-5 6-5s5.2 1.7 6 5M15 15c2.5-.3 4.6 1.1 5.5 4"/>',
    bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
    swords: '<path d="M4 4l12 12M20 4L8 16M14.2 17.8l3.6-3.6M6.2 14.2l3.6 3.6M16 16l3 3M8 16l-3 3"/>',
    arrow: '<path d="M5 19L19 5M19 5h-6M19 5v6"/>',
  };

  /* ---------- helpers ---------- */
  const icon = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const F = (n) => window.ADV_FIGHTERS[n];                // role, kulay, at stats (galing sa arena.js)
  const heroRef = (n) => HEROES.find((h) => h.id === n);  // power (galing sa script.js)
  const lvMult = (lv) => 1 + LV_STEP * (lv - 1);
  const heroStat = (n, key) => Math.round(F(n)[key] * lvMult(S.lobby.lv[n]));
  const heroPower = (n) => Math.round(heroRef(n).power * lvMult(S.lobby.lv[n]));
  const teamPower = () => HERO_NAMES.reduce((sum, n) => sum + heroPower(n), 0);
  const upCost = (lv) => ({ gold: 150 * lv, stones: lv });
  const stageKey = () => `${S.adv.chapter}-${S.adv.stage}`;
  const finished = () => S.lobby.cleared.includes(`${MAX_CH}-${PER_CH}`);
  const questText = () => (finished() ? 'All adventures cleared' : `Clear Adventure ${stageKey()}`);

  function advance() {                                    // true kung may susunod pang stage
    const { chapter, stage } = S.adv;
    if (stage < PER_CH) S.adv.stage = stage + 1;
    else if (chapter < MAX_CH) Object.assign(S.adv, { chapter: chapter + 1, stage: 1 });
    else return false;
    return true;
  }

  /* ---------- data ng lobby (naka-save sa S.lobby) ---------- */
  const freshLobby = () => ({
    lv: { Arlott: 1, Thamuz: 1, Layla: 1 },
    crystal: 12340, gems: 1250, stones: 5,
    won: 0, lost: 0, kills: 0,
    cleared: [], claimed: [], mailClaimed: false, pick: 'Arlott',
  });

  function ensureData() {
    S.adv = { chapter: 1, stage: 1, auto: false, ...(S.adv || {}) };
    const base = freshLobby(), L = S.lobby || {};
    S.lobby = {
      ...base, ...L,
      lv: { ...base.lv, ...(L.lv || {}) },
      cleared: L.cleared || [],
      claimed: L.claimed || [],
    };
  }

  /* ---------- quests at rewards ---------- */
  const QUESTS = [
    { id: 'clear1', title: 'Clear Adventure 1-1', desc: 'Win the first stage.', reward: { gold: 200 },
      goal: 1, now: () => (S.lobby.cleared.includes('1-1') ? 1 : 0) },
    { id: 'clear3', title: 'Clear 3 stages', desc: 'Win any 3 adventure stages.', reward: { crystal: 150, stones: 2 },
      goal: 3, now: () => S.lobby.cleared.length },
    { id: 'win5', title: 'Win 5 adventure battles', desc: 'Win battles in the Adventure.', reward: { gold: 300 },
      goal: 5, now: () => S.lobby.won },
    { id: 'lv3', title: 'Upgrade a hero to Lv. 3', desc: 'Level any hero up to Lv. 3.', reward: { stones: 3 },
      goal: 3, now: () => Math.max(...Object.values(S.lobby.lv)) },
    { id: 'power', title: 'Reach 18,000 team power', desc: 'Upgrade heroes to raise team power.', reward: { gold: 500 },
      goal: 18000, now: () => teamPower() },
  ];

  const rewardText = (r) => [
    r.gold && `${fmt(r.gold)} gold`,
    r.crystal && `${fmt(r.crystal)} crystal`,
    r.stones && `${r.stones} stone${r.stones > 1 ? 's' : ''}`,
  ].filter(Boolean).join(' · ');

  // lahat ng pagbabago ay sine-save at agad na ina-update ang screen
  function commit(msg, kind = 'ok') {
    save();
    paintLobby();
    if (msg) toast(msg, kind);
  }

  /* =========================================================
     MARKUP · top bar, hero stage, at mga panel
     ========================================================= */

  let lobbyEl = null, panelEl = null, OPEN = null;   // OPEN = aling panel ang nakabukas ngayon

  /* ---------- markup ---------- */
  const ROLE_ICON = { Fighter: LI.swords, Tank: LI.shield, Marksman: LI.arrow };

  const SIDE = [
    ['heroes', 'Heroes', LI.shield],
    ['team', 'Team', LI.team],
    ['bag', 'Bag', LI.bag],
    ['quests', 'Quests', LI.clip],
    ['settings', 'Settings', LI.gear],
  ];

  // maliit na badge sa name plate: kulay ng hero, icon ayon sa role
  const badge = (n) => {
    const f = F(n);
    return `<i style="display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:50%;color:#fff;background:${f.color};border:2px solid #fff;box-shadow:0 0 10px ${f.color}">${icon(ROLE_ICON[f.role])}</i>`;
  };

  const heroStage = (n) => {
    const f = F(n);
    return `
      <button class="lb-hero" data-lb="hero" data-hero="${n}" style="--c:${f.color}" aria-label="${n}, ${f.role}">
        <span class="lb-art"><img src="${f.img}" alt="" onerror="this.hidden=true"></span>
        <span class="plate">
          <span style="display:flex;align-items:center;gap:8px">${badge(n)}<b>${n}</b></span>
          <small data-lv="${n}"></small>
          <span class="stars">★★★★★</span>
        </span>
      </button>`;
  };

  const cur = (kind, iconHtml, key, label) => `
    <span class="cur${kind === 'gold' ? '' : ' stone'}">
      ${iconHtml}<b data-cur="${kind}">0</b>
      <button class="plus" data-lb="panel" data-key="${key}" aria-label="${label}">+</button>
    </span>`;

  function buildHtml() {
    const gemIcon = '<i class="lb-gem" style="background:linear-gradient(135deg,#f3d9ff,#8a4dff);box-shadow:0 0 8px rgba(160,100,255,.7)"></i>';
    return `
      <section class="lobby">
        <header class="lb-top">
          <button class="lb-ic" data-lb="back" aria-label="Back to dashboard">${icon(LI.back)}</button>
          <h2>Adventure</h2>
          <button class="lb-ic" data-lb="panel" data-key="help" aria-label="How to play">${icon(LI.help)}</button>
          <div class="lb-right">
            ${cur('crystal', '<i class="lb-gem"></i>', 'bag', 'Get crystal')}
            ${cur('gold', '<i class="lb-coin"></i>', 'quests', 'Get gold')}
            ${cur('gems', gemIcon, 'bag', 'Get gems')}
            <button class="lb-ic" data-lb="panel" data-key="mail" aria-label="Mail">${icon(LI.mail)}</button>
            <button class="lb-ic" data-lb="panel" data-key="stats" aria-label="Stats">${icon(LI.stats)}</button>
            <button class="lb-ic" data-lb="panel" data-key="settings" aria-label="Settings">${icon(LI.gear)}</button>
          </div>
        </header>

        <nav class="lb-side" aria-label="Adventure menu">
          ${SIDE.map(([key, label, p]) => `
            <button data-lb="panel" data-key="${key}">${icon(p)}<span>${label}</span></button>`).join('')}
        </nav>

        <aside class="lb-quest">
          <span>Main Quest</span>
          <p data-quest></p>
          <button class="btn btn-gold btn-mini" data-lb="start">Go »</button>
        </aside>

        <main class="lb-stage">${HERO_NAMES.map(heroStage).join('')}</main>

        <button class="lb-power" data-lb="panel" data-key="team">
          <span>Team Power</span>
          <b data-power>0</b>
        </button>

        <button class="lb-start" data-lb="start">${icon(LI.swords)}<span>Start Adventure</span></button>

        <section id="lb-panel" class="lb-info wide" hidden>
          <div class="lb-info-head">
            <h3></h3>
            <button class="btn btn-mini" data-lb="close" aria-label="Close">✕</button>
          </div>
          <div class="lb-info-body"></div>
        </section>
      </section>`;
  }

  /* ---------- paint: ina-update ang numero at teksto ---------- */
  function paintLobby() {
    if (!lobbyEl) return;
    const L = S.lobby;
    const put = (sel, text) => {
      const el = lobbyEl.querySelector(sel);
      if (el) el.textContent = text;
    };
    put('[data-cur="crystal"]', fmt(L.crystal));
    put('[data-cur="gold"]', fmt(S.gold));
    put('[data-cur="gems"]', fmt(L.gems));
    HERO_NAMES.forEach((n) => put(`[data-lv="${n}"]`, `${F(n).role} · Lv. ${L.lv[n]}`));
    put('[data-quest]', questText());
    put('[data-power]', fmt(teamPower()));
    refreshPanel();
  }

  /* ---------- panel: buksan, isara, at i-highlight sa sidebar ---------- */
  function refreshPanel() {
    if (!OPEN || !panelEl) return;
    panelEl.querySelector('.lb-info-body').innerHTML = PANELS[OPEN].body();
  }

  function showPanel(key) {
    OPEN = key;
    panelEl.querySelector('h3').textContent = PANELS[key].title;
    panelEl.hidden = false;
    refreshPanel();
    panelEl.querySelector('.lb-info-body').scrollTop = 0;
    markSide();
  }

  function hidePanel() {
    OPEN = null;
    if (panelEl) panelEl.hidden = true;
    markSide();
  }

  function togglePanel(key) {
    if (OPEN === key) hidePanel();
    else showPanel(key);
  }

  function markSide() {
    if (!lobbyEl) return;
    lobbyEl.querySelectorAll('.lb-side button').forEach((b) => b.classList.toggle('on', b.dataset.key === OPEN));
  }

  /* ---------- isi ng bawat panel ---------- */
  const heroRow = (n) => {
    const f = F(n), lv = S.lobby.lv[n], picked = S.lobby.pick === n, c = upCost(lv);
    const btn = lv >= LB_MAX
      ? '<button class="btn btn-mini" disabled>Max level</button>'
      : `<button class="btn btn-gold btn-mini" data-lb="up" data-hero="${n}">Upgrade<small>${fmt(c.gold)} gold · ${c.stones} stone${c.stones > 1 ? 's' : ''}</small></button>`;
    return `
      <div class="lb-row" style="--c:${f.color};${picked ? 'border-color:var(--gold)' : ''}">
        <span class="lb-face"><img src="${f.img}" alt="" onerror="this.hidden=true"></span>
        <div class="lb-row-main">
          <b>${n} · ${f.role}</b>
          <small>Lv. ${lv} · HP ${heroStat(n, 'hp')} · DMG ${heroStat(n, 'dmg')}</small>
          <small>${f.attack} · Skill: ${f.skill}</small>
        </div>
        <span class="lb-pow">${fmt(heroPower(n))}</span>
        ${btn}
      </div>`;
  };

  const heroesHtml = () => `
    <p class="lb-note">Upgrade heroes with gold and upgrade stones. Each level adds ${Math.round(LV_STEP * 100)}% HP and damage in battle.</p>
    ${HERO_NAMES.map(heroRow).join('')}`;

  const teamHtml = () => {
    const totalHp = HERO_NAMES.reduce((s, n) => s + heroStat(n, 'hp'), 0);
    const totalDmg = HERO_NAMES.reduce((s, n) => s + heroStat(n, 'dmg'), 0);
    return `
      <div class="lb-stats">
        <div><span>Team power</span><b>${fmt(teamPower())}</b></div>
        <div><span>Total HP</span><b>${fmt(totalHp)}</b></div>
        <div><span>Total damage</span><b>${fmt(totalDmg)}</b></div>
        <div><span>AUTO skills</span><b>${S.adv.auto ? 'On' : 'Off'}</b></div>
      </div>
      ${HERO_NAMES.map((n) => `
        <div class="lb-row" style="--c:${F(n).color}">
          <span class="lb-face"><img src="${F(n).img}" alt="" onerror="this.hidden=true"></span>
          <div class="lb-row-main">
            <b>${n} · ${F(n).role}</b>
            <small>${F(n).attack} · Skill: ${F(n).skill}</small>
          </div>
          <span class="lb-pow">${fmt(heroPower(n))}</span>
        </div>`).join('')}
      <p class="lb-note">Team power grows when you upgrade heroes. A skill is used when its hero's energy reaches 100%.</p>
      <div class="info-row">
        <button class="btn" data-lb="auto">${S.adv.auto ? 'Turn AUTO off' : 'Turn AUTO on'}</button>
      </div>`;
  };

  const bagHtml = () => {
    const L = S.lobby, skins = ITEMS.filter((i) => i.type === 'skin' && S.owned.includes(i.id));
    const exRow = (kind, title, desc, cost) => `
      <div class="lb-row">
        <div class="lb-row-main"><b>${title}</b><small>${desc}</small></div>
        <button class="btn btn-mini" data-lb="ex" data-kind="${kind}" data-n="1">+1 · ${fmt(cost)}</button>
        <button class="btn btn-mini" data-lb="ex" data-kind="${kind}" data-n="10">+10 · ${fmt(cost * 10)}</button>
      </div>`;
    return `
      <div class="lb-stats">
        <div><span>Upgrade stones</span><b>${L.stones}</b></div>
        <div><span>Crystal</span><b>${fmt(L.crystal)}</b></div>
        <div><span>Gems</span><b>${fmt(L.gems)}</b></div>
        <div><span>Skins owned</span><b>${skins.length}</b></div>
      </div>
      ${exRow('crystal', 'Exchange crystal', `${EX.crystal} crystal = 1 upgrade stone`, EX.crystal)}
      ${exRow('gems', 'Exchange gems', `${EX.gems} gems = 1 upgrade stone`, EX.gems)}
      <div class="lb-row">
        <div class="lb-row-main">
          <b>Skins</b>
          <small>${skins.length ? skins.map((i) => esc(i.title)).join(', ') : 'No skins yet. Buy them in the Shop.'}</small>
        </div>
        <button class="btn btn-mini" data-lb="goto" data-go="skins">Open</button>
      </div>`;
  };

  const qBar = (pct) => `
    <span style="display:block;height:7px;margin:4px 0;border-radius:99px;background:rgba(60,72,140,.6);overflow:hidden">
      <i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#3f7bff,#5adcff)"></i>
    </span>`;

  const questRow = (q) => {
    const got = S.lobby.claimed.includes(q.id), now = Math.min(q.goal, q.now()), done = now >= q.goal;
    return `
      <div class="lb-row">
        <div class="lb-row-main">
          <b>${q.title}</b>
          <small>${q.desc} Reward: ${rewardText(q.reward)}.</small>
          ${qBar((now / q.goal) * 100)}
          <small>${fmt(now)} / ${fmt(q.goal)}</small>
        </div>
        <button class="btn btn-mini ${done && !got ? 'btn-gold' : ''}" data-lb="claim" data-id="${q.id}" ${done && !got ? '' : 'disabled'}>${got ? 'Claimed' : done ? 'Claim' : 'In progress'}</button>
      </div>`;
  };

  const questsHtml = () => `
    <p class="lb-note">Finish quests to earn gold, crystal, and upgrade stones.</p>
    ${QUESTS.map(questRow).join('')}`;

  const settingsHtml = () => `
    <div class="lb-row">
      <div class="lb-row-main"><b>AUTO skills</b><small>Skills fire on their own when energy is full.</small></div>
      <button class="btn btn-mini ${S.adv.auto ? 'btn-gold' : ''}" data-lb="auto">${S.adv.auto ? 'On' : 'Off'}</button>
    </div>
    <div class="lb-row">
      <div class="lb-row-main"><b>Adventure progress</b><small>Now at ${stageKey()}. Hero levels and currency are kept.</small></div>
      <button class="btn btn-mini" data-lb="reset">Reset</button>
    </div>
    <div class="lb-row">
      <div class="lb-row-main"><b>Battle controls</b><small>Tap an enemy to focus fire · 1 2 3 skills · A auto · P pause · Esc leave</small></div>
    </div>`;

  const mailHtml = () => {
    const got = S.lobby.mailClaimed;
    return `
      <div class="lb-row">
        <span class="lb-face" style="display:grid;place-items:center;font-size:22px">✉</span>
        <div class="lb-row-main"><b>Welcome, Adventurer!</b><small>Starter gift: ${rewardText(MAIL)}.</small></div>
        <button class="btn btn-mini ${got ? '' : 'btn-gold'}" data-lb="mail" ${got ? 'disabled' : ''}>${got ? 'Claimed' : 'Claim'}</button>
      </div>
      <p class="lb-note">No other mail yet.</p>`;
  };

  const statsHtml = () => {
    const L = S.lobby, rate = S.matches ? Math.round((S.wins / S.matches) * 100) : 0;
    return `
      <div class="lb-stats">
        <div><span>Current stage</span><b>${stageKey()}</b></div>
        <div><span>Stages cleared</span><b>${L.cleared.length}</b></div>
        <div><span>Adventure wins</span><b>${L.won}</b></div>
        <div><span>Adventure losses</span><b>${L.lost}</b></div>
        <div><span>Enemies defeated</span><b>${fmt(L.kills)}</b></div>
        <div><span>Battle win rate</span><b>${rate}%</b></div>
      </div>`;
  };

  const helpHtml = () => `
    <p>Pick your heroes, then press <b>Start Adventure</b>. Arlott, Thamuz and Layla fight on their own while waves of enemies come closer.</p>
    <p>Energy fills up during the fight. When a hero's energy reaches 100%, the skill is <b>READY</b>. Use it from the battle bar or with keys 1, 2, and 3.</p>
    <p>Tap an enemy to focus your heroes on it. Clear every wave to win the stage, and the next stage unlocks.</p>
    <p>Upgrade heroes with gold and upgrade stones to make them stronger in battle.</p>`;

  const PANELS = {
    heroes: { title: 'Heroes', body: () => heroesHtml() },
    team: { title: 'Team power', body: () => teamHtml() },
    bag: { title: 'Bag', body: () => bagHtml() },
    quests: { title: 'Quests', body: () => questsHtml() },
    settings: { title: 'Settings', body: () => settingsHtml() },
    mail: { title: 'Mail', body: () => mailHtml() },
    stats: { title: 'Adventure stats', body: () => statsHtml() },
    help: { title: 'How to play', body: () => helpHtml() },
  };

  /* =========================================================
     AKSYON · upgrade, exchange, quests, at koneksyon sa battle
     ========================================================= */

  /* ---------- hero, upgrade, at exchange ---------- */
  function openHero(n) {
    S.lobby.pick = n;
    save();
    showPanel('heroes');
  }

  function levelUp(n) {
    const L = S.lobby, lv = L.lv[n];
    if (lv >= LB_MAX) return toast(`${n} is already at max level.`, 'info');
    const need = upCost(lv);
    if (S.gold < need.gold) return toast(`You need ${fmt(need.gold - S.gold)} more gold.`, 'err');
    const missing = need.stones - L.stones;
    if (missing > 0) return toast(`You need ${missing} more upgrade stone${missing > 1 ? 's' : ''}.`, 'err');
    S.gold -= need.gold;
    L.stones -= need.stones;
    L.lv[n] = lv + 1;
    commit(`${n} reached Lv. ${lv + 1}!`);
  }

  function exchange(kind, n) {
    const L = S.lobby, cost = EX[kind] * n;
    const have = kind === 'crystal' ? L.crystal : L.gems;
    if (have < cost) return toast(`Not enough ${kind}. You need ${fmt(cost - have)} more.`, 'err');
    if (kind === 'crystal') L.crystal -= cost;
    else L.gems -= cost;
    L.stones += n;
    commit(`+${n} upgrade stone${n > 1 ? 's' : ''}.`);
  }

  /* ---------- quests, mail, at settings ---------- */
  function claimQuest(id) {
    const q = QUESTS.find((x) => x.id === id), L = S.lobby;
    if (!q || L.claimed.includes(id) || q.now() < q.goal) return;
    const r = q.reward;
    S.gold += r.gold || 0;
    L.crystal += r.crystal || 0;
    L.stones += r.stones || 0;
    L.claimed.push(id);
    commit(`Quest complete! +${rewardText(r)}`);
  }

  function claimMail() {
    const L = S.lobby;
    if (L.mailClaimed) return;
    S.gold += MAIL.gold;
    L.stones += MAIL.stones;
    L.mailClaimed = true;
    commit(`Mail claimed! +${rewardText(MAIL)}`);
  }

  function toggleAuto() {
    S.adv.auto = !S.adv.auto;
    commit(`AUTO skills ${S.adv.auto ? 'ON' : 'OFF'}.`, 'info');
  }

  function resetProgress() {
    if (!confirm('Reset adventure progress to 1-1? Hero levels and currency are kept.')) return;
    Object.assign(S.adv, { chapter: 1, stage: 1 });
    S.lobby.cleared = [];
    commit('Adventure progress reset to 1-1.', 'info');
  }

  /* ---------- lobby: buksan, isara, at simulan ang stage ---------- */
  function openLobby() {
    ensureData();
    paintLobby();
    lobbyEl.hidden = false;
    lobbyEl.scrollTop = 0;
  }

  function closeLobby() {
    hidePanel();
    lobbyEl.hidden = true;
    render();
  }

  function startStage() {
    ensureData();
    hidePanel();
    lobbyEl.hidden = true;
    window.openAdventure();
  }

  /* ---------- tawag mula sa arena.js pagkatapos ng laban ---------- */
  window.onAdventureResult = (won, kills = 0) => {
    ensureData();
    const L = S.lobby, key = stageKey();
    L.kills += kills;
    if (!won) {
      L.lost += 1;
      return commit('Stage failed. Upgrade your heroes, then try again.', 'err');
    }
    L.won += 1;
    let msg = `Adventure ${key} cleared!`;
    if (!L.cleared.includes(key)) {
      L.cleared.push(key);
      L.crystal += 100;
      msg += ' First clear: +100 crystal.';
    }
    msg += advance() ? ` Next: ${stageKey()}.` : ' You cleared every adventure!';
    commit(msg);
  };

  /* ---------- klik at keyboard ---------- */
  function onLobbyClick(e) {
    const el = e.target.closest('[data-lb]');
    if (!el || el.disabled) return;
    const d = el.dataset;
    switch (d.lb) {
      case 'back': return closeLobby();
      case 'close': return hidePanel();
      case 'start': return startStage();
      case 'panel': return togglePanel(d.key);
      case 'hero': return openHero(d.hero);
      case 'up': return levelUp(d.hero);
      case 'ex': return exchange(d.kind, Number(d.n));
      case 'claim': return claimQuest(d.id);
      case 'mail': return claimMail();
      case 'auto': return toggleAuto();
      case 'reset': return resetProgress();
      case 'goto':
        closeLobby();
        location.hash = `#${d.go}`;
        return;
    }
  }

  function onKey(e) {
    if (!lobbyEl || lobbyEl.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (OPEN) hidePanel();
      else closeLobby();
    }
  }

  /* ---------- startup ---------- */
  if (!window.ADV_FIGHTERS || !window.openAdventure) {
    console.error('LEGACY: kulang ang arena.js. I-replace ng bagong arena.js bago gamitin ang lobby.');
    return;
  }

  ensureData();
  lobbyEl = document.createElement('div');
  lobbyEl.id = 'lobby';
  lobbyEl.className = 'adv';
  lobbyEl.hidden = true;
  lobbyEl.innerHTML = buildHtml();
  document.body.append(lobbyEl);
  panelEl = lobbyEl.querySelector('#lb-panel');
  lobbyEl.addEventListener('click', onLobbyClick);
  document.addEventListener('keydown', onKey);
  window.openLobby = openLobby;
  paintLobby();
})();