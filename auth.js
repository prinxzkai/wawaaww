/* =========================================================
   LEGACY OF LEGEND · auth.js
   · Login page: Sign In, Create Account, at Forgot password (hint)
   · Dashboard: notifications (bell), settings (gear), at banner slides
   Kailangan: script.js (nauna) at auth.css.
   Bawat account ay may sariling laro. Naka-save ito sa browser na ito.
   ========================================================= */
(() => {
  'use strict';

  const USERS_KEY = 'legacy-users';     // mga nagawang account
  const OWNER_KEY = 'legacy-owner';     // kaninong laro ang nasa 'legacy-account' ngayon
  const READ_KEY = 'legacy-read';       // mga notification na nabasa na
  const DATA_KEY = ACCOUNT_KEY;         // galing sa script.js ('legacy-account')

  const newId = () => String(100000000 + Math.floor(Math.random() * 899999999));
  const currentUser = () => sessionStorage.getItem(SESSION_KEY) || '';
  const getUsers = () => {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch (e) { return []; }
  };
  const saveUsers = (list) => localStorage.setItem(USERS_KEY, JSON.stringify(list));
  const isBuiltIn = (name) => name.toLowerCase() === LOGIN_USER.toLowerCase();
  const findUser = (name) => getUsers().find((u) => u.user.toLowerCase() === name.toLowerCase());
  const isTaken = (name) => isBuiltIn(name) || !!findUser(name);

  // SHA-256 ng password kung kaya ng browser. Kung hindi, simpleng fallback.
  async function hashPass(text) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* gamitin ang fallback sa ibaba */ }
    let h = 7;
    for (const ch of text) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
    return 'h' + (h >>> 0).toString(16);
  }

  async function checkLogin(name, pass) {
    if (isBuiltIn(name) && pass === LOGIN_PASS) return LOGIN_USER;
    const rec = findUser(name);
    if (rec && rec.pass === (await hashPass(pass))) return rec.user;
    return null;
  }

  // Ilipat ang tamang laro sa 'legacy-account' bago pumasok sa dashboard
  function startSession(user) {
    const owner = localStorage.getItem(OWNER_KEY) || LOGIN_USER;   // laro bago ang update ay sa built-in account
    if (owner !== user) {
      const cur = localStorage.getItem(DATA_KEY);
      if (cur) localStorage.setItem(DATA_KEY + ':' + owner, cur);  // i-save ang laro ng dating account
      const saved = localStorage.getItem(DATA_KEY + ':' + user);
      if (saved) localStorage.setItem(DATA_KEY, saved);           // ibalik ang laro ng account na ito
      else localStorage.setItem(DATA_KEY, JSON.stringify({ name: user, id: newId() })); // bagong account
    }
    localStorage.setItem(OWNER_KEY, user);
    sessionStorage.setItem(SESSION_KEY, user);
  }

  /* ================= LOGIN PAGE ================= */
  function initLogin() {
    const card = document.getElementById('login-card');
    const signin = document.getElementById('login-form');
    const signup = document.getElementById('signup-form');
    const msg = document.getElementById('message');
    const suMsg = document.getElementById('su-message');
    const userIn = document.getElementById('username');
    const passIn = document.getElementById('password');
    const btn = document.getElementById('sign-in');
    const fpModal = document.getElementById('forgot-modal');
    const fpUser = document.getElementById('fp-user');
    const fpOut = document.getElementById('fp-result');

    const shake = () => { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); };
    const say = (box, text, kind = 'error') => {
      box.textContent = text;
      box.className = `message ${kind}`;
      box.hidden = false;
      if (kind === 'error') shake();
    };
    const flag = (input) => { input.closest('.field').classList.add('invalid'); input.focus(); };

    function showTab(tab) {
      const up = tab === 'signup';
      signin.hidden = up;
      signup.hidden = !up;
      document.querySelectorAll('.auth-tab').forEach((b) => {
        const on = b.dataset.tab === tab;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      msg.hidden = true;
      suMsg.hidden = true;
      (up ? document.getElementById('su-user') : userIn).focus();
    }

    function openForgot() {
      fpUser.value = userIn.value.trim();
      fpOut.textContent = '';
      fpModal.hidden = false;
      fpUser.focus();
    }
    const closeForgot = () => { fpModal.hidden = true; };

    function showHint() {
      const name = fpUser.value.trim();
      if (!name) { fpOut.textContent = 'Ilagay muna ang username.'; return; }
      if (isBuiltIn(name)) { fpOut.textContent = 'Walang naka-save na hint para sa account na ito.'; return; }
      const rec = findUser(name);
      if (!rec) { fpOut.textContent = 'Walang account na may ganyang username.'; return; }
      fpOut.textContent = rec.hint ? `Hint: ${rec.hint}` : 'Walang hint na nilagay noong ginawa ang account.';
    }

    async function signIn() {
      const name = userIn.value.trim(), pass = passIn.value;
      if (!name) { say(msg, 'Please enter your username.'); return flag(userIn); }
      if (!pass) { say(msg, 'Please enter your password.'); return flag(passIn); }
      const user = await checkLogin(name, pass);
      if (!user) {
        passIn.value = '';
        say(msg, 'Access denied. Wrong username or password.');
        return flag(passIn);
      }
      startSession(user);
      btn.disabled = true;
      btn.classList.add('loading');
      btn.textContent = 'Signing in…';
      setTimeout(() => { location.href = 'dashboard.html'; }, 600);
    }

    async function createAccount() {
      const name = document.getElementById('su-user').value.trim();
      const p1 = document.getElementById('su-pass').value;
      const p2 = document.getElementById('su-pass2').value;
      const hint = document.getElementById('su-hint').value.trim();
      if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return say(suMsg, 'Username: 3 to 16 characters, letters, numbers, or _.');
      if (isTaken(name)) return say(suMsg, 'Taken na ang username na iyan. Pumili ng iba.');
      if (p1.length < 6) return say(suMsg, 'Password: at least 6 characters.');
      if (p1 !== p2) return say(suMsg, 'Hindi magkapareho ang password.');
      const pass = await hashPass(p1);
      saveUsers([...getUsers(), { user: name, pass, hint: hint.slice(0, 40), created: Date.now() }]);
      signup.reset();
      showTab('signin');
      userIn.value = name;
      passIn.value = '';
      say(msg, `Ready na ang account na "${name}". Mag-sign in ka na.`, 'info');
      passIn.focus();
    }

    // Mga klik ng tab, Register!, at Forgot password. Nauuna ang mga ito sa script.js
    document.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-tab]');
      if (tab) { e.stopPropagation(); return showTab(tab.dataset.tab); }
      if (e.target.closest('#forgot')) { e.stopPropagation(); return openForgot(); }
    }, true);

    // Ipakita o itago ang password sa Create Account
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-eye]');
      if (!b) return;
      const input = document.getElementById(b.dataset.eye);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.classList.toggle('on', show);
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });

    // Submit: ang sign-in at create account natin ang masusunod
    document.addEventListener('submit', (e) => {
      if (e.target === signin) { e.preventDefault(); e.stopPropagation(); signIn(); }
      else if (e.target === signup) { e.preventDefault(); e.stopPropagation(); createAccount(); }
    }, true);

    document.getElementById('fp-check').addEventListener('click', showHint);
    fpUser.addEventListener('keydown', (e) => { if (e.key === 'Enter') showHint(); });
    fpModal.addEventListener('click', (e) => {
      if (e.target === fpModal || e.target.closest('[data-close]')) closeForgot();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fpModal.hidden) closeForgot(); });
  }

  /* ================= MODAL (para sa dashboard) ================= */
  function ensureModal() {
    let ov = document.getElementById('ax-modal');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'ax-modal';
    ov.className = 'auth-modal';
    const box = document.createElement('div');
    box.className = 'auth-box';
    const head = document.createElement('div');
    head.className = 'auth-head';
    const title = document.createElement('h2');
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'x';
    x.dataset.close = '';
    x.textContent = '✕';
    const body = document.createElement('div');
    body.className = 'ax-body';
    head.appendChild(title);
    head.appendChild(x);
    box.appendChild(head);
    box.appendChild(body);
    ov.appendChild(box);
    ov.hidden = true;
    ov._title = title;
    ov._body = body;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => {
      if (e.target === ov || e.target.closest('[data-close]')) return closeModal();
      const b = e.target.closest('[data-ax]');
      if (b && ov._onAct) ov._onAct(b.dataset.ax, b);
    });
    return ov;
  }

  function openModal(title, html, onAct) {
    const ov = ensureModal();
    ov._title.textContent = title;
    ov._body.innerHTML = html;
    ov._onAct = onAct;
    ov.hidden = false;
  }

  function closeModal() {
    const ov = document.getElementById('ax-modal');
    if (ov) ov.hidden = true;
  }

  /* ================= DASHBOARD ================= */
  function initDashboard() {
    if (!currentUser()) return;
    const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);   // oras sa PH
    const readSet = () => {
      try { return new Set(JSON.parse(localStorage.getItem(READ_KEY)) || []); } catch (e) { return new Set(); }
    };

    /* ----- notifications (bell) ----- */
    function notifications() {
      const list = [];
      if (S.dailyDay !== today()) {
        list.push({ id: 'daily-' + today(), text: 'Your daily gift is ready to claim.', go: 'home', btn: 'Go' });
      }
      for (const m of MISSIONS) {
        if (!S.claimed.includes(m.id) && m.now() >= m.goal) {
          list.push({ id: 'mission-' + m.id, text: `Mission complete: ${m.title}.`, go: 'missions', btn: 'Claim' });
        }
      }
      if (S.lobby && !S.lobby.mailClaimed) {
        list.push({ id: 'mail-welcome', text: 'New mail: Welcome, Adventurer!', lobby: true, btn: 'Open' });
      }
      for (const f of FRIENDS) {
        if (f.status !== 'In game') list.push({ id: 'friend-' + f.id, text: `${f.name} is ${f.status.toLowerCase()}.`, go: 'home', btn: 'View' });
      }
      return list;
    }

    function updateDot() {
      const read = readSet();
      const unread = notifications().filter((n) => !read.has(n.id)).length;
      const dot = document.querySelector('[data-act="notify"] .dot');
      if (dot) dot.style.display = unread ? '' : 'none';
    }

    function openNotify() {
      const read = readSet();
      const list = notifications();
      const rows = list.length
        ? list.map((n) => `<div class="ax-row${read.has(n.id) ? '' : ' unread'}"><div class="ax-main"><b>${esc(n.text)}</b></div><button type="button" class="btn btn-mini" data-ax="${n.lobby ? 'lobby' : 'go'}" data-go="${n.go || ''}">${esc(n.btn)}</button></div>`).join('')
        : '<p class="muted">No new notifications.</p>';
      openModal('Notifications',
        `<div class="ax-list">${rows}</div><div class="info-row"><button type="button" class="btn" data-ax="read">Mark all as read</button></div>`,
        (act, el) => {
          if (act === 'read') {
            localStorage.setItem(READ_KEY, JSON.stringify(notifications().map((n) => n.id)));
            updateDot();
            toast('All notifications marked as read.', 'info');
            return openNotify();
          }
          if (act === 'lobby') {
            closeModal();
            if (window.openLobby) window.openLobby();
            return;
          }
          if (act === 'go') {
            closeModal();
            location.hash = '#' + el.dataset.go;
          }
        });
    }

    /* ----- settings (gear) ----- */
    function openSettings() {
      const adv = S.adv || { chapter: 1, stage: 1, auto: false };
      const html = `
        <div class="ax-list">
          <div class="ax-row"><div class="ax-main"><b>Display name</b><small>${esc(S.name)}</small></div><button type="button" class="btn btn-mini" data-ax="rename">Change</button></div>
          <div class="ax-row"><div class="ax-main"><b>AUTO skills</b><small>Skills fire on their own when energy is full.</small></div><button type="button" class="btn btn-mini${adv.auto ? ' btn-gold' : ''}" data-ax="auto">${adv.auto ? 'On' : 'Off'}</button></div>
          <div class="ax-row"><div class="ax-main"><b>Adventure progress</b><small>Now at ${adv.chapter}-${adv.stage}. Hero levels are kept.</small></div><button type="button" class="btn btn-mini" data-ax="reset">Reset</button></div>
          <div class="ax-row"><div class="ax-main"><b>Account</b><small>Signed in as ${esc(currentUser())}</small></div><button type="button" class="btn btn-mini" data-ax="logout">Log out</button></div>
        </div>
        <p class="muted small">LEGACY OF LEGEND · demo</p>`;
      openModal('Settings', html, (act) => {
        if (act === 'rename') { rename(); return openSettings(); }
        if (act === 'auto') {
          S.adv = { ...adv, auto: !adv.auto };
          save();
          toast(`AUTO skills ${S.adv.auto ? 'ON' : 'OFF'}.`, 'info');
          return openSettings();
        }
        if (act === 'reset') {
          if (!confirm('Reset adventure progress to 1-1? Hero levels are kept.')) return;
          S.adv = { chapter: 1, stage: 1, auto: !!adv.auto };
          if (S.lobby) S.lobby.cleared = [];
          save();
          toast('Adventure progress reset to 1-1.', 'info');
          return openSettings();
        }
        if (act === 'logout') {
          sessionStorage.removeItem(SESSION_KEY);
          location.replace('index.html');
        }
      });
    }

    /* ----- banner slides (mga tuldok) ----- */
    const SLIDES = [
      { tag: 'Live now', title: 'Arena Showdown', text: 'Lead Arlott, Thamuz or Layla through the waves and clear every stage.', btn: '▶ Play now', act: 'play' },
      { tag: 'Hero spotlight', title: 'Thamuz · Lava Tank', text: 'Thamuz holds the front line with his scythe and lava. Upgrade him in the lobby to make him stronger.', btn: 'See heroes', act: 'go', go: 'heroes' },
      { tag: 'Events', title: 'Esports Watch Party', text: 'Watch the finals live with other players. Join from the Events page.', btn: 'Open events', act: 'go', go: 'events' },
    ];
    let slide = 0, timer = 0;

    function showSlide(i) {
      slide = (i + SLIDES.length) % SLIDES.length;
      const b = document.querySelector('.banner');
      if (!b) return;
      const s = SLIDES[slide];
      b.querySelector('.live').textContent = s.tag;
      b.querySelector('.banner-title').textContent = s.title;
      b.querySelector('.banner-text').textContent = s.text;
      const btn = b.querySelector('.btn');
      btn.textContent = s.btn;
      btn.dataset.act = s.act;
      if (s.go) btn.dataset.go = s.go;
      else delete btn.dataset.go;
      b.querySelectorAll('.dot-btn').forEach((d, k) => d.classList.toggle('on', k === slide));
      b.dataset.slide = String(slide);
    }

    const restartTimer = () => {
      clearInterval(timer);
      timer = setInterval(() => showSlide(slide + 1), 7000);
    };

    /* ----- mga click: bell, gear, at tuldok ----- */
    // nauuna sa script.js (capture) para ang mga ito ang tatakbo
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-act="notify"]')) { e.stopPropagation(); openNotify(); }
      else if (e.target.closest('[data-act="settings"]')) { e.stopPropagation(); openSettings(); }
    }, true);

    document.addEventListener('click', (e) => {
      const d = e.target.closest('.dot-btn');
      if (!d || !d.parentElement || !d.parentElement.classList.contains('dots')) return;
      const list = [...d.parentElement.querySelectorAll('.dot-btn')];
      showSlide(list.indexOf(d));
      restartTimer();
    });

    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    // kapag na-render ulit ang home, ibalik ang napiling slide
    const main = document.getElementById('main');
    if (main) {
      new MutationObserver(() => {
        const b = document.querySelector('.banner');
        if (b && b.dataset.slide !== String(slide)) showSlide(slide);
      }).observe(main, { childList: true, subtree: true });
    }

    showSlide(0);
    restartTimer();
    updateDot();
    setInterval(updateDot, 20000);
  }

  const page = document.body.dataset.page;
  if (page === 'login') initLogin();
  if (page === 'dashboard') initDashboard();
})();