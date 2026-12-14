/* =========================================================
   LEGACY OF LEGEND · script.js
   Part 1 → shared helpers + STEP 1 (login). Susunod na parts idudugtong sa dulo.
   ========================================================= */

/* ---------- shared helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = (n) => String(n).padStart(2, '0');

const LOGIN_USER = 'kaizengwapo';
const LOGIN_PASS = 'cutesirussel';
const SESSION_KEY = 'legacy-session';
const ACCOUNT_KEY = 'legacy-account';

function toast(text, kind = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = text;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), 3200);
}

/* ============ STEP 1 · LOGIN PAGE ============ */
function initLogin() {
  if (sessionStorage.getItem(SESSION_KEY)) return location.replace('dashboard.html');

  const form = $('#login-form'), user = $('#username'), pass = $('#password');
  const card = $('#login-card'), msg = $('#message'), btn = $('#sign-in');
  const eye = $('#toggle-pass'), caps = $('#caps');

  // floating gold sparks in the background
  $('#sparks').innerHTML = Array.from({ length: 26 }, () =>
    `<i style="left:${Math.random() * 100}%;animation-delay:${-Math.random() * 14}s;animation-duration:${10 + Math.random() * 10}s;--s:${2 + Math.random() * 3}px"></i>`
  ).join('');

  // the card tilts toward the mouse
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
    card.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
  });
  card.addEventListener('pointerleave', () => {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  });

  const say = (text, kind = 'error', field = null) => {
    msg.textContent = text;
    msg.className = `message ${kind}`;
    msg.hidden = false;
    if (kind !== 'error') return;
    card.classList.remove('shake');
    void card.offsetWidth;                  // restart the shake animation
    card.classList.add('shake');
    if (field) {
      field.closest('.field').classList.add('invalid');
      field.focus();
    }
  };

  eye.addEventListener('click', () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    eye.classList.toggle('on', show);
    eye.setAttribute('aria-pressed', String(show));
    eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    pass.focus();
  });

  // Caps Lock warning
  const checkCaps = (e) => { caps.hidden = !e.getModifierState('CapsLock'); };
  pass.addEventListener('keydown', checkCaps);
  pass.addEventListener('keyup', checkCaps);
  pass.addEventListener('blur', () => { caps.hidden = true; });

  [user, pass].forEach((input) => input.addEventListener('input', () => {
    msg.hidden = true;
    input.closest('.field').classList.remove('invalid');
  }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = user.value.trim();
    if (!name) return say('Please enter your username.', 'error', user);
    if (!pass.value) return say('Please enter your password.', 'error', pass);
    if (name.toLowerCase() !== LOGIN_USER || pass.value !== LOGIN_PASS) {
      pass.value = '';
      return say('Access denied. Wrong username or password.', 'error', pass);
    }
    sessionStorage.setItem(SESSION_KEY, LOGIN_USER);
    btn.disabled = true;
    btn.classList.add('loading');
    btn.textContent = 'Signing in…';
    setTimeout(() => { location.href = 'dashboard.html'; }, 600);
  });

  $('#register-btn').addEventListener('click', () => say('Sign-ups are closed in this demo.', 'info'));
  $('#forgot').addEventListener('click', () => say('Ask the account owner for the current password.', 'info'));
  $$('.social-btn').forEach((b) => b.addEventListener('click', () => say('Social sign-in is not connected in this demo.', 'info')));
  user.focus();
}

/* the login page starts here (the dashboard startup is added in the last part) */
if (document.body.dataset.page === 'login') initLogin();
/* =========================================================
   STEP 2 · DASHBOARD JS (Part 3)
   Idugtong sa DULO ng script.js, pagkatapos ng login code.
   ========================================================= */

/* ---------- data ---------- */
const HEROES = [
  { id: 'Arlott', role: 'Fighter', power: 6792, win: 54.5, color: '#b48cff', dark: '#2a1466', img: 'arlott.jpg', hp: 620, dmg: 26, range: 70, speed: 170, rate: 0.7, skills: ['Phantom Slash', 'Spirit Dash', 'Soul Reaper'] },
  { id: 'Thamuz', role: 'Tank', power: 4271, win: 53, color: '#ff8c4a', dark: '#6b1d12', img: 'thamuz.jpg', hp: 820, dmg: 20, range: 65, speed: 140, rate: 1, skills: ['Lava Breath', 'Magma Slam', 'Inferno Wrath'] },
  { id: 'Layla', role: 'Marksman', power: 3900, win: 51.3, color: '#7fd0ff', dark: '#103a78', img: 'layla.jpg', hp: 460, dmg: 18, range: 170, speed: 190, rate: 0.6, skills: ['Rapid Shot', 'Frost Trap', 'Ion Barrage'] },
];
const ITEMS = [
  { id: 'arlott-prime', type: 'skin', hero: 'Arlott', title: 'Arlott Prime', desc: 'Outfit for Arlott.', price: 500 },
  { id: 'thamuz-inferno', type: 'skin', hero: 'Thamuz', title: 'Thamuz Inferno', desc: 'Outfit for Thamuz.', price: 700 },
  { id: 'layla-storm', type: 'skin', hero: 'Layla', title: 'Layla Storm', desc: 'Outfit for Layla.', price: 450 },
  { id: 'starlight', type: 'shop', title: 'Starlight Pass', desc: 'Bonus missions for one month.', price: 800 },
  { id: 'emotes', type: 'shop', title: 'Emote Pack', desc: 'Five celebration emotes for the lobby.', price: 300 },
  { id: 'gold-name', type: 'shop', title: 'Gold Name Effect', desc: 'Make your name shine in the lobby.', price: 250 },
];
const EVENTS = [
  { id: 'next-star', title: 'Next Star Season', desc: 'Climb the ladder and earn the Next Star frame.' },
  { id: 'double-xp', title: 'Double XP Weekend', desc: 'Earn double experience in every match this weekend.' },
  { id: 'esports', title: 'Esports Watch Party', desc: 'Watch the finals live with other players.' },
];
const FRIENDS = [
  { id: 'f1', name: 'raian kure', status: 'In game' },
  { id: 'f2', name: 'silsueseo baewosse', status: 'In lobby' },
  { id: 'f3', name: 'lasmo cis', status: 'Online' },
];
const MISSIONS = [
  { id: 'wins', title: 'Win 3 arena matches', goal: 3, reward: 150, now: () => S.wins },
  { id: 'heroes', title: 'Play with all 3 heroes', goal: 3, reward: 100, now: () => S.played.length },
  { id: 'likes', title: 'Give 10 likes to players', goal: 10, reward: 80, now: () => S.likes },
];
const ICONS = {
  play: '<path d="M7 4l13 8-13 8z"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
};

/* ---------- account (naka-save sa localStorage) ---------- */
const defaultAccount = () => ({
  name: '愛|kaizen•', id: '7876856913', zone: '110498', gold: 1000000, likes: 6769, wins: 898, matches: 898,
  dailyDay: '', favs: HEROES.map((h) => h.id), played: [], owned: [], joined: [], invited: [], claimed: [], avatar: '',
});
const loadAccount = () => {
  try { return { ...defaultAccount(), ...JSON.parse(localStorage.getItem(ACCOUNT_KEY)) }; }
  catch { return defaultAccount(); }
};
let S = loadAccount();
const save = () => localStorage.setItem(ACCOUNT_KEY, JSON.stringify(S));

/* ---------- PH time (UTC+8, walang DST) ---------- */
const phNow = () => new Date(Date.now() + 8 * 3600e3);
const phDay = () => phNow().toISOString().slice(0, 10);
const claimable = () => S.dailyDay !== phDay();
const secsToMidnight = () => {
  const d = phNow();
  return 86400 - (d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds());
};
const hms = (sec) => [sec / 3600, (sec % 3600) / 60, sec % 60].map((n) => pad(Math.floor(n))).join(':');
const h12 = (d) => {
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${pad(d.getUTCMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
};

/* ---------- helpers para sa markup ---------- */
const ic = (name) => `<svg class="ic" viewBox="0 0 24 24">${ICONS[name]}</svg>`;
const findHero = (id) => HEROES.find((h) => h.id === id);
const pageHead = (title, sub = '') => `<div class="page-head"><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div>`;
const portrait = (size, src, letter) => `<span class="portrait" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;background:radial-gradient(circle at 35% 30%,#3f7bff,#15224e)">${src ? `<img src="${src}" alt="">` : esc(letter || 'K')}</span>`;
const bar = (pct) => `<div style="height:8px;border-radius:99px;background:rgba(60,72,140,.6);overflow:hidden"><i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#3f7bff,#5adcff)"></i></div>`;

/* ---------- cards ---------- */
const heroCard = (h) => `
  <article class="hero" style="--c:${h.color};--dark:${h.dark}">
    <div class="hero-art"><img src="${h.img}" alt="" onerror="this.remove()"></div>
    <div class="hero-top">
      <span class="hero-tag">${h.role}</span>
      <button class="star${S.favs.includes(h.id) ? ' on' : ''}" data-act="fav" data-id="${h.id}" aria-label="Favorite ${h.id}">★</button>
    </div>
    <div class="hero-info">
      <div><h3>${h.id}</h3><p>Win ${h.win}% · Power ${h.power}</p></div>
      <button class="hero-go" data-act="play" data-hero="${h.id}" aria-label="Play ${h.id}">${ic('play')}</button>
    </div>
  </article>`;

const skinCard = (i) => {
  const h = findHero(i.hero), owned = S.owned.includes(i.id);
  return `
    <article class="hero" style="--c:${h.color};--dark:${h.dark}">
      <div class="hero-art"><img src="${h.img}" alt="" onerror="this.remove()"></div>
      <div class="hero-top"><span class="hero-tag">${i.price} gold</span></div>
      <div class="hero-info">
        <div><h3>${esc(i.title)}</h3><p>${esc(i.desc)}</p></div>
        <button class="btn btn-gold btn-mini" data-act="buy" data-id="${i.id}" ${owned ? 'disabled' : ''}>${owned ? 'Owned' : 'Buy'}</button>
      </div>
    </article>`;
};

const bannerCard = () => `
  <section class="banner">
    <div class="banner-copy">
      <span class="live">Live now</span>
      <h2 class="banner-title">Arena Showdown</h2>
      <p class="banner-text">Lead Arlott, Thamuz or Layla down the lane and take down the Nexus.</p>
      <button class="btn btn-blue btn-pill" data-act="play">▶ Play now</button>
    </div>
    <div class="dots"><span class="dot-btn on"></span><span class="dot-btn"></span><span class="dot-btn"></span></div>
  </section>`;

const quickTiles = () => `
  <div class="quick">
    <button class="tile" data-act="play">${ic('play')}Arena</button>
    <a class="tile" href="#heroes">${ic('shield')}Heroes</a>
    <a class="tile" href="#missions">${ic('clip')}Missions</a>
    <a class="tile" href="#shop">${ic('bag')}Shop</a>
  </div>`;

const profileCard = () => `
  <section class="panel">
    <div class="row">
      ${portrait(78, S.avatar, S.name.trim().charAt(0))}
      <div><h3>${esc(S.name)}</h3><p class="muted small">ID ${S.id} (${S.zone})</p></div>
    </div>
  </section>`;

const dailyCard = () => `
  <section class="panel">
    <h3>Daily reward</h3>
    <p class="muted">${claimable() ? 'Log in daily to claim your gift!' : 'Claimed today. Come back after midnight PHT.'}</p>
    <button class="btn btn-gold btn-wide" data-act="claim" ${claimable() ? '' : 'disabled'}>Claim 100 gold</button>
    <p class="muted small" id="countdown"></p>
  </section>`;

const friendsCard = () => `
  <section class="panel">
    <h3>Friends online (${FRIENDS.length})</h3>
    ${FRIENDS.map((f) => `
      <div class="row">
        <div><b>${esc(f.name)}</b><div class="muted small">${f.status}</div></div>
        <div class="row" style="justify-content:flex-end">
          <button class="btn btn-mini" data-act="like" aria-label="Like ${esc(f.name)}">♥</button>
          <button class="btn btn-mini" data-act="invite" data-id="${f.id}" ${S.invited.includes(f.id) ? 'disabled' : ''}>${S.invited.includes(f.id) ? 'Invited' : 'Invite'}</button>
        </div>
      </div>`).join('')}
  </section>`;

/* ---------- pages ---------- */
const VIEWS = {
  home: () => `
    <div class="home">
      <div class="col">
        ${bannerCard()}
        ${quickTiles()}
        <div class="sec-title"><span>Recommended heroes</span><a class="see-all" href="#heroes">See all</a></div>
        <div class="hero-grid">${HEROES.map(heroCard).join('')}</div>
      </div>
      <aside class="col">
        ${profileCard()}
        ${dailyCard()}
        ${friendsCard()}
      </aside>
    </div>`,

  heroes: () => `
    ${pageHead('Heroes', 'Star your favorites to pin them on the home page.')}
    <div class="hero-grid">${HEROES.map(heroCard).join('')}</div>`,

  skins: () => `
    ${pageHead('Skins', `Your gold: <b class="gold">${S.gold}</b>`)}
    <div class="hero-grid">${ITEMS.filter((i) => i.type === 'skin').map(skinCard).join('')}</div>`,

  missions: () => `
    ${pageHead('Missions', 'Finish missions to earn gold.')}
    <div class="hero-grid">${MISSIONS.map((m) => {
      const p = Math.min(m.goal, m.now()), done = p >= m.goal, got = S.claimed.includes(m.id);
      return `
        <article class="panel">
          <h3>${m.title}</h3>
          <p class="muted">Reward ${m.reward} gold</p>
          ${bar((p / m.goal) * 100)}
          <p class="muted small">${p} of ${m.goal}</p>
          <button class="btn btn-mini ${done && !got ? 'btn-gold' : ''}" data-act="mission" data-id="${m.id}" ${done && !got ? '' : 'disabled'}>${got ? 'Claimed' : done ? 'Claim' : 'In progress'}</button>
        </article>`;
    }).join('')}</div>`,

  shop: () => `
    ${pageHead('Shop', `Your gold: <b class="gold">${S.gold}</b>`)}
    <div class="hero-grid">${ITEMS.filter((i) => i.type === 'shop').map((i) => `
      <article class="panel">
        <h3>${esc(i.title)}</h3>
        <p class="muted">${esc(i.desc)}</p>
        <div class="row"><b class="gold">${i.price} gold</b>
          <button class="btn btn-gold btn-mini" data-act="buy" data-id="${i.id}" ${S.owned.includes(i.id) ? 'disabled' : ''}>${S.owned.includes(i.id) ? 'Owned' : 'Buy'}</button>
        </div>
      </article>`).join('')}</div>`,

  events: () => `
    ${pageHead('Events', 'Join events to earn rewards.')}
    <div class="hero-grid">${EVENTS.map((e) => `
      <article class="panel">
        <h3>${e.title}</h3>
        <p class="muted">${e.desc}</p>
        <div class="row"><span class="muted small">${S.joined.includes(e.id) ? 'You are in' : 'Open to all'}</span>
          <button class="btn btn-mini ${S.joined.includes(e.id) ? '' : 'btn-gold'}" data-act="join" data-id="${e.id}">${S.joined.includes(e.id) ? 'Leave' : 'Join'}</button>
        </div>
      </article>`).join('')}</div>`,

  profile: () => `
    ${pageHead('Profile')}
    <section class="panel" style="max-width:560px">
      <div class="row">
        ${portrait(96, S.avatar, S.name.trim().charAt(0))}
        <div><h2>${esc(S.name)}</h2><p class="muted">ID ${S.id} (${S.zone}) · Guild ACES19</p></div>
      </div>
      <p class="muted">Arena matches: <b>${S.matches}</b></p>
      <p class="muted">Arena wins: <b>${S.wins}</b></p>
      <p class="muted">Heroes played: <b>${S.played.length} / 3</b></p>
      <p class="muted">Likes: <b>${S.likes}</b></p>
      <div class="row" style="margin-top:12px;justify-content:flex-start">
        <button class="btn" data-act="avatar">Change photo</button>
        <button class="btn" data-act="rename">Edit name</button>
        <button class="btn" data-act="logout">Log out</button>
      </div>
    </section>`,
};

/* ---------- search (Step 3) ---------- */
const searchIndex = () => [
  { t: 'Home', s: 'Dashboard', go: '#home' },
  { t: 'Heroes', s: 'Pick your champion', go: '#heroes' },
  { t: 'Skins', s: 'Hero skins', go: '#skins' },
  { t: 'Missions', s: 'Earn gold', go: '#missions' },
  { t: 'Shop', s: 'Items and passes', go: '#shop' },
  { t: 'Events', s: 'Live events', go: '#events' },
  { t: 'Profile', s: 'Your account', go: '#profile' },
  { t: 'Arena Showdown', s: 'Play a match', act: 'play' },
  ...HEROES.map((h) => ({ t: h.id, s: `${h.role} hero`, go: '#heroes' })),
  ...ITEMS.map((i) => ({ t: i.title, s: `${i.type === 'skin' ? 'Skin' : 'Shop'} · ${i.price} gold`, go: i.type === 'skin' ? '#skins' : '#shop' })),
  ...EVENTS.map((e) => ({ t: e.title, s: 'Event', go: '#events' })),
  ...MISSIONS.map((m) => ({ t: m.title, s: `Mission · ${m.reward} gold`, go: '#missions' })),
];

function runSearch(q) {
  if (!q) return closeSearch();
  const box = $('#search-results');
  const hits = searchIndex().filter((x) => `${x.t} ${x.s}`.toLowerCase().includes(q)).slice(0, 8);
  box.innerHTML = hits.length
    ? hits.map((x) => `
        <button class="sr-item" data-act="${x.act || 'go'}" data-go="${x.go || ''}">
          <span class="sr-ic"><b>${esc(x.t[0])}</b></span>
          <span class="sr-text"><span class="sr-title">${esc(x.t)}</span><span class="sr-sub">${esc(x.s)}</span></span>
        </button>`).join('')
    : `<p class="sr-empty">No results for "${esc(q)}"</p>`;
  box.hidden = false;
}

const closeSearch = () => {
  const box = $('#search-results');
  box.hidden = true;
  box.innerHTML = '';
};

/* ---------- actions ---------- */
function buy(id) {
  const item = ITEMS.find((i) => i.id === id);
  if (S.gold < item.price) return toast(`Not enough gold. You need ${item.price - S.gold} more.`, 'err');
  S.gold -= item.price;
  S.owned.push(id);
  save(); render();
  toast(`Purchased ${item.title}!`);
}

function claimMission(id) {
  const m = MISSIONS.find((x) => x.id === id);
  if (S.claimed.includes(id) || m.now() < m.goal) return;
  S.claimed.push(id);
  S.gold += m.reward;
  save(); render();
  toast(`Mission complete! +${m.reward} gold.`);
}

function rename() {
  const name = prompt('New display name (2 to 20 characters):', S.name);
  if (name === null) return;
  const clean = name.trim();
  if (clean.length < 2 || clean.length > 20) return toast('Names need 2 to 20 characters.', 'err');
  S.name = clean;
  save(); render();
  toast('Name updated.');
}

function setAvatar(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = 160;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 160, 160);
      try {
        S.avatar = c.toDataURL('image/jpeg', 0.85);
        save();
        toast('Profile picture updated!');
      } catch {
        toast('Hindi na-save ang litrato.', 'err');
      }
      render();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function paintAvatar() {
  const img = $('#avatar-img'), init = $('#avatar-init');
  if (S.avatar) img.src = S.avatar;
  img.hidden = !S.avatar;
  init.hidden = !!S.avatar;
  init.textContent = S.name.trim().charAt(0) || 'K';
}

function onClick(e) {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const { act, id, go } = el.dataset;
  if (el.classList.contains('sr-item')) { $('#search').value = ''; closeSearch(); }
  switch (act) {
    case 'go': return (location.hash = go);
    case 'play': return openLobby();
    case 'notify': return toast('No new notifications.', 'info');
    case 'settings': return toast('Settings are coming soon.', 'info');
    case 'fav':
      S.favs = S.favs.includes(id) ? S.favs.filter((x) => x !== id) : [...S.favs, id];
      save(); return render();
    case 'claim':
      if (!claimable()) return;
      S.dailyDay = phDay();
      S.gold += 100;
      save(); render();
      return toast('Daily gift claimed: +100 gold.');
    case 'like':
      S.likes++;
      save(); render();
      return toast('You gave a like ♥');
    case 'invite':
      if (!S.invited.includes(id)) S.invited.push(id);
      save(); render();
      return toast('Invite sent!');
    case 'join':
      S.joined = S.joined.includes(id) ? S.joined.filter((x) => x !== id) : [...S.joined, id];
      save(); return render();
    case 'buy': return buy(id);
    case 'mission': return claimMission(id);
    case 'avatar': return $('#avatar-input').click();
    case 'rename': return rename();
    case 'logout':
      sessionStorage.removeItem(SESSION_KEY);
      return location.replace('index.html');
  }
}

/* ---------- render (router) ---------- */
function render() {
  const page = location.hash.slice(1);
  const view = Object.hasOwn(VIEWS, page) ? page : 'home';
  $$('.sidebar a').forEach((a) => a.classList.toggle('active', a.dataset.view === view));
  $('#main').innerHTML = VIEWS[view]();
  $('#gold').textContent = S.gold;
  paintAvatar();
  paintClock();
}

function paintClock() {
  $('#clock').innerHTML = `${h12(phNow())} <span class="zone">PHT</span>`;
  const cd = $('#countdown');
  if (cd) cd.textContent = claimable() ? 'Your gift is ready!' : `Next gift in ${hms(secsToMidnight())}`;
}

let shownDay = phDay();
function tick() {
  if (phDay() !== shownDay) { shownDay = phDay(); return render(); } // lumipas na ang PH midnight
  paintClock();
}

/* ---------- startup ---------- */
function initDashboard() {
  if (!sessionStorage.getItem(SESSION_KEY)) return location.replace('index.html');

  const search = $('#search');
  document.addEventListener('click', onClick);
  document.addEventListener('click', (e) => { if (!e.target.closest('.search-wrap')) closeSearch(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); search.focus(); }
  });
  search.addEventListener('input', () => runSearch(search.value.trim().toLowerCase()));
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('#search-results .sr-item')?.click();
    if (e.key === 'Escape') { search.value = ''; closeSearch(); search.blur(); }
  });
  $('#avatar-btn').addEventListener('click', () => $('#avatar-input').click());
  $('#avatar-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) setAvatar(file);
  });
  window.addEventListener('hashchange', render);
  setInterval(tick, 1000);
  render();
}

if (document.body.dataset.page === 'dashboard') initDashboard();