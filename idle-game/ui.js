/* PIXEL TYCOON — browser UI. Depends on Core (core.js) and Sprites (sprites.js). */
(function () {
  'use strict';
  const C = window.Core, S = window.Sprites;
  const SAVE_KEY = 'pixeltycoon.save.v1';
  const $ = (id) => document.getElementById(id);
  const MODES = ['1', '10', '100', 'next', 'max'];

  // ---------- Save / load ----------
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return C.deserialize(raw, Date.now());
    } catch (e) { console.warn('Save could not be read, starting fresh', e); }
    return C.newState(Date.now());
  }
  function save() {
    try { state.lastTick = Date.now(); localStorage.setItem(SAVE_KEY, C.serialize(state)); return true; }
    catch (e) { return false; }
  }

  let state = load();

  // ---------- Sound (tiny square-wave synth) ----------
  let actx = null;
  function beep(freq, dur, type, vol, slide) {
    if (!state.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, actx.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, actx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.04, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* audio unavailable */ }
  }
  const sfx = {
    click: () => beep(440, 0.06, 'square', 0.03),
    buy: () => { beep(660, 0.05); setTimeout(() => beep(990, 0.07), 50); },
    coin: () => { beep(988, 0.06, 'square', 0.04); setTimeout(() => beep(1319, 0.18, 'square', 0.04), 60); },
    milestone: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.09), i * 70)),
    deny: () => beep(140, 0.12, 'square', 0.04, 90),
    prestige: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'triangle', 0.06), i * 90)),
  };

  // ---------- Toasts / floating numbers / modal ----------
  function toast(msg, cls) {
    const t = document.createElement('div');
    t.className = 'toast ' + (cls || '');
    t.textContent = msg;
    $('toasts').appendChild(t);
    setTimeout(() => t.remove(), 3000);
  }
  function floatNum(el, text) {
    if (document.hidden) return;
    const r = el.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'float-num';
    f.textContent = text;
    f.style.left = (r.left + r.width / 2 - 20) + 'px';
    f.style.top = (r.top) + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1000);
  }
  function modal(title, bodyHTML, actions) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = bodyHTML;
    const box = $('modalActions');
    box.innerHTML = '';
    actions.forEach(a => {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.cls || '');
      b.textContent = a.label;
      b.onclick = () => { if (a.onClick && a.onClick() === false) return; closeModal(); };
      box.appendChild(b);
    });
    $('modal').classList.remove('hidden');
    const first = box.querySelector('button');
    if (first) first.focus();
  }
  function closeModal() { $('modal').classList.add('hidden'); }

  // ---------- Business rows ----------
  const rows = [];
  function buildBusinesses() {
    const list = $('bizList');
    list.innerHTML = '';
    C.BUSINESSES.forEach((def, i) => {
      const row = document.createElement('div');
      row.className = 'biz';
      row.innerHTML = `
        <button class="biz-icon" aria-label="Run ${def.name}">
          <span class="spr"></span>
          <span class="owned">0</span>
          <span class="mgr-badge hidden"></span>
        </button>
        <div class="biz-main">
          <div class="biz-name"><span>${def.name.toUpperCase()}</span><span class="ms-label"></span></div>
          <div class="ms-bar" title="Progress to next milestone"><div class="ms-fill"></div></div>
          <div class="bar"><div class="bar-fill"></div><div class="bar-text"></div></div>
          <div class="biz-actions">
            <button class="btn btn-buy"><span class="buy-label">BUY x1</span><span class="cost-line">$0</span></button>
            <span class="timer">--</span>
          </div>
        </div>`;
      const icon = row.querySelector('.biz-icon');
      icon.querySelector('.spr').appendChild(S.el(def.id, 48));
      row.querySelector('.mgr-badge').appendChild(S.el('mgr', 22));
      icon.addEventListener('click', () => runBiz(i));
      row.querySelector('.btn-buy').addEventListener('click', () => buy(i));
      list.appendChild(row);

      // locked placeholder
      const lock = document.createElement('div');
      lock.className = 'biz locked';
      lock.innerHTML = `
        <div class="biz-icon" aria-hidden="true"><span class="spr"></span><span class="owned">???</span></div>
        <div class="biz-main">
          <div class="biz-name"><span>${def.name.toUpperCase()}</span></div>
          <button class="btn btn-buy"><span class="buy-label">UNLOCK</span><span class="cost-line">$${C.fmt(def.cost)}</span></button>
        </div>`;
      lock.querySelector('.spr').appendChild(S.el(def.id, 48, { mono: '#3a4466' }));
      lock.querySelector('.btn-buy').addEventListener('click', () => buy(i, 1));
      list.appendChild(lock);

      rows.push({
        row, lock, icon,
        owned: row.querySelector('.owned'),
        mgr: row.querySelector('.mgr-badge'),
        msLabel: row.querySelector('.ms-label'),
        msFill: row.querySelector('.ms-fill'),
        bar: row.querySelector('.bar'),
        fill: row.querySelector('.bar-fill'),
        text: row.querySelector('.bar-text'),
        buy: row.querySelector('.btn-buy'),
        buyLabel: row.querySelector('.buy-label'),
        cost: row.querySelector('.cost-line'),
        lockBuy: lock.querySelector('.btn-buy'),
        timer: row.querySelector('.timer'),
        last: {},
      });
    });
  }

  function setText(el, cache, key, v) { if (cache[key] !== v) { cache[key] = v; el.textContent = v; } }

  function updateBusinesses(now) {
    let revealedNext = false;
    C.BUSINESSES.forEach((def, i) => {
      const b = state.biz[i], r = rows[i];
      if (b.owned === 0) {
        r.row.classList.add('hidden');
        // show only the next locked business, so the screen grows with the player
        r.lock.classList.toggle('hidden', revealedNext);
        revealedNext = true;
        r.lockBuy.disabled = state.cash < def.cost;
        r.lockBuy.classList.toggle('can', state.cash >= def.cost);
        return;
      }
      r.row.classList.remove('hidden');
      r.lock.classList.add('hidden');
      setText(r.owned, r.last, 'owned', String(b.owned));
      r.mgr.classList.toggle('hidden', !b.managed);
      r.icon.classList.toggle('idle', !b.managed && !b.running);

      const next = C.nextMilestone(b.owned), prev = C.prevMilestone(b.owned);
      r.msFill.style.width = Math.min(100, (b.owned - prev) / (next - prev) * 100) + '%';
      setText(r.msLabel, r.last, 'ms', b.owned + '/' + next);

      const t = C.cycleTime(state, i);
      const fast = t < C.MIN_VISIBLE_CYCLE && (b.managed || b.running);
      r.bar.classList.toggle('fast', fast);
      const rev = C.revenuePerCycle(state, i, now);
      if (fast) {
        setText(r.text, r.last, 'text', '$' + C.fmt(rev / t, { short: true }) + ' /sec');
        setText(r.timer, r.last, 'timer', 'MAX');
      } else {
        r.fill.style.width = (b.progress * 100) + '%';
        setText(r.text, r.last, 'text', '$' + C.fmt(rev, { short: true }));
        const left = (b.running || b.managed) ? (1 - b.progress) * t : t;
        setText(r.timer, r.last, 'timer', C.fmtTime(left));
      }

      const n = C.buyAmount(state, i, state.settings.buyMode);
      const cost = C.costOf(i, b.owned, n);
      const can = state.cash >= cost;
      setText(r.buyLabel, r.last, 'bl', 'BUY x' + n);
      setText(r.cost, r.last, 'cost', '$' + C.fmt(cost, { short: true }));
      r.buy.disabled = !can;
      r.buy.classList.toggle('can', can);
    });
  }

  // ---------- Cards ----------
  function card(spriteName, title, desc, btnLabel, onClick, opts) {
    opts = opts || {};
    const c = document.createElement('div');
    c.className = 'card' + (opts.owned ? ' owned' : '');
    const spr = S.el(spriteName, 40, opts.mono ? { mono: opts.mono } : undefined);
    const body = document.createElement('div');
    body.className = 'card-body';
    body.innerHTML = `<h4></h4><p></p>`;
    body.querySelector('h4').textContent = title;
    body.querySelector('p').textContent = desc;
    const btn = document.createElement('button');
    btn.className = 'btn btn-buy';
    btn.textContent = btnLabel;
    btn.disabled = !!opts.disabled;
    if (opts.can) btn.classList.add('can');
    if (onClick) btn.addEventListener('click', onClick);
    c.append(spr, body, btn);
    return { el: c, btn };
  }

  const dyn = { mgr: [], upg: [], perk: [] }; // [{btn, check}] for affordability refresh

  function renderManagers() {
    const list = $('mgrList'); list.innerHTML = ''; dyn.mgr = [];
    C.MANAGERS.forEach((m, i) => {
      const b = state.biz[i], def = C.BUSINESSES[i];
      if (b.owned === 0) {
        list.appendChild(card('mgr', '???', 'Unlock ' + def.name + ' first', 'LOCKED', null, { disabled: true, mono: '#3a4466' }).el);
        return;
      }
      if (b.managed) {
        list.appendChild(card('mgr', m.name.toUpperCase(), 'Runs ' + def.name, 'HIRED', null, { owned: true, disabled: true }).el);
        return;
      }
      const c = card('mgr', m.name.toUpperCase(), 'Runs ' + def.name + ' automatically', '$' + C.fmt(m.cost, { short: true }), () => {
        if (C.hireManager(state, i)) { sfx.buy(); toast(m.name + ' now runs ' + def.name + '!', 'cyan'); renderManagers(); }
        else sfx.deny();
      });
      dyn.mgr.push({ btn: c.btn, check: () => state.cash >= m.cost });
      list.appendChild(c.el);
    });
  }

  function upgradeTitle(u) {
    return (u.biz === -1 ? 'ALL BUSINESSES' : C.BUSINESSES[u.biz].name.toUpperCase()) + ' x' + u.mult;
  }

  function renderUpgrades() {
    const list = $('upgList'); list.innerHTML = ''; dyn.upg = [];
    const open = C.UPGRADES.filter(u => !state.upgrades[u.id]);
    const bought = C.UPGRADES.length - open.length;
    // Show the next few so the list is a short menu of choices, not a wall.
    open.slice(0, 8).forEach(u => {
      const sprite = u.biz === -1 ? 'coin' : C.BUSINESSES[u.biz].id;
      const owns = u.biz === -1 || state.biz[u.biz].owned > 0;
      const c = card(sprite, upgradeTitle(u), 'Profit x' + u.mult + (owns ? '' : ' (you don’t own this yet)'), '$' + C.fmt(u.cost, { short: true }), () => {
        if (C.buyUpgrade(state, u.id)) { sfx.buy(); toast(upgradeTitle(u) + '!'); renderUpgrades(); }
        else sfx.deny();
      });
      dyn.upg.push({ btn: c.btn, check: () => state.cash >= u.cost });
      list.appendChild(c.el);
    });
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = open.length ? `${bought}/${C.UPGRADES.length} bought` : 'All upgrades bought. Time to CONTINUE?';
    list.appendChild(p);
  }

  function renderPerks() {
    const list = $('perkList'); list.innerHTML = ''; dyn.perk = [];
    C.PERKS.forEach(p => {
      const owned = !!state.perks[p.id];
      const c = card('coin', p.name.toUpperCase(), p.desc, owned ? 'OWNED' : p.cost + ' Q', owned ? null : () => {
        modal('BUY ' + p.name.toUpperCase() + '?', `<p>Spend <b>${p.cost} quarters</b>? You lose their +${(p.cost * 2)}% profit bonus.</p>`, [
          { label: 'BUY', cls: 'btn-danger', onClick: () => { if (C.buyPerk(state, p.id)) { sfx.coin(); toast(p.name + ' unlocked!'); renderPerks(); } else sfx.deny(); } },
          { label: 'CANCEL' },
        ]);
      }, { owned, disabled: owned });
      if (!owned) dyn.perk.push({ btn: c.btn, check: () => C.quartersAvailable(state) >= p.cost });
      list.appendChild(c.el);
    });
  }

  function refreshDyn() {
    for (const k of ['mgr', 'upg', 'perk']) for (const d of dyn[k]) {
      const ok = d.check();
      d.btn.disabled = !ok;
      d.btn.classList.toggle('can', ok);
    }
  }

  // ---------- Prestige panel / HUD / stats ----------
  function updatePrestige() {
    const have = C.quartersAvailable(state), gain = C.quartersOnPrestige(state);
    $('qHave').textContent = C.fmt(have);
    $('qBonus').textContent = '+' + C.fmt(have * 2) + '%';
    $('qGain').textContent = '+' + C.fmt(gain);
    $('prestigeBtn').disabled = gain < 1;
    let hint;
    if (gain < 1) hint = 'Earn more to collect your first quarter.';
    else if (have === 0) hint = `Resetting now makes everything ${(1 + gain * C.QUARTER_BONUS).toFixed(2)}x faster.`;
    else {
      const ratio = (1 + (have + gain) * C.QUARTER_BONUS) / (1 + have * C.QUARTER_BONUS);
      hint = `Resetting now: profit x${ratio.toFixed(2)}. ` + (ratio < 1.5 ? 'Most players wait for about x2.' : 'Looks worth it!');
    }
    $('qHint').textContent = hint;
  }

  function updateHUD(now) {
    $('cash').textContent = C.fmt(state.cash, { cents: true });
    $('ips').textContent = '$' + C.fmt(C.incomePerSec(state, now), { short: true }) + ' /sec';
    const q = C.quartersAvailable(state);
    $('qTag').textContent = q > 0 ? C.fmt(q) + ' Q (+' + C.fmt(q * 2) + '%)' : '';
    const boosting = state.boost.until > now;
    $('boostTag').classList.toggle('hidden', !boosting);
    if (boosting) $('boostTag').textContent = 'x' + state.boost.mult + ' ' + Math.ceil((state.boost.until - now) / 1000) + 's';
    $('buyMode').textContent = 'BUY ' + ({ next: 'NEXT', max: 'MAX' }[state.settings.buyMode] || 'x' + state.settings.buyMode);

    $('dotMgr').classList.toggle('hidden', !C.MANAGERS.some((m, i) => state.biz[i].owned > 0 && !state.biz[i].managed && state.cash >= m.cost));
    $('dotUpg').classList.toggle('hidden', !C.UPGRADES.some(u => !state.upgrades[u.id] && state.cash >= u.cost));
    const gain = C.quartersOnPrestige(state);
    $('dotPre').classList.toggle('hidden', !(gain >= 10 && gain >= q));
  }

  function renderStats(now) {
    const rows = [
      ['This run', C.fmtTime((now - state.stats.runStartedAt) / 1000)],
      ['Total play', C.fmtTime((now - state.stats.startedAt) / 1000)],
      ['Earned this run', '$' + C.fmt(state.runEarnings)],
      ['Earned all-time', '$' + C.fmt(state.allTimeEarnings)],
      ['Profit multiplier', 'x' + C.fmt(C.globalMult(state, now), { cents: true })],
      ['Combo level', C.comboLevel(state) + ' (x' + Math.pow(2, C.comboLevel(state)) + ')'],
      ['Prestiges', state.stats.prestiges],
      ['Quarters earned', C.fmt(state.quartersClaimed)],
      ['Tokens caught', state.stats.tokens],
      ['Clicks', state.stats.clicks],
    ];
    $('stats').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  }

  // ---------- Actions ----------
  function runBiz(i) {
    if (C.startCycle(state, i)) sfx.click();
  }

  function buy(i, forceN) {
    const before = state.biz[i].owned;
    const n = forceN || C.buyAmount(state, i, state.settings.buyMode);
    const combo = C.comboLevel(state);
    if (!C.buyBusiness(state, i, n)) { sfx.deny(); return; }
    const after = state.biz[i].owned;
    const def = C.BUSINESSES[i];
    if (before === 0) { toast(def.name + ' unlocked!', 'cyan'); sfx.milestone(); renderManagers(); return; }
    if (C.prevMilestone(after) > C.prevMilestone(before)) {
      const m = C.prevMilestone(after);
      toast(`${def.name} x${m}! ${m <= 400 ? 'Speed x2' : 'Profit x2'}`);
      sfx.milestone();
    } else sfx.buy();
    if (C.comboLevel(state) > combo) toast('COMBO! Every business at ' + C.COMBO_MILESTONES[C.comboLevel(state) - 1] + ': ALL profit x2', 'cyan');
  }

  function doPrestige() {
    const gain = C.quartersOnPrestige(state);
    if (gain < 1) return;
    modal('CONTINUE?', `<p>Reset businesses, cash, managers${state.perks.keepmgr ? ' (kept: Loyal Staff)' : ''} and upgrades.</p><p>You get <b>+${C.fmt(gain)} quarters</b>.</p>`, [
      { label: 'INSERT COIN', cls: 'btn-danger', onClick: () => {
        C.prestige(state, Date.now());
        sfx.prestige();
        toast('+' + C.fmt(gain) + ' quarters! Profit now x' + (1 + C.quartersAvailable(state) * C.QUARTER_BONUS).toFixed(2), 'cyan');
        renderAll(); save(); switchTab('biz');
      } },
      { label: 'NOT YET' },
    ]);
  }

  // ---------- Bonus token (short-session reward) ----------
  let tokenAt = Date.now() + randDelay(), tokenUntil = 0;
  function randDelay() { return (60 + Math.random() * 120) * 1000 / (state && state.perks.tok ? 2 : 1); }
  function updateToken(now) {
    const el = $('bonusToken');
    if (tokenUntil && now > tokenUntil) { el.classList.add('hidden'); tokenUntil = 0; tokenAt = now + randDelay(); }
    if (!tokenUntil && now > tokenAt && !document.hidden && state.biz.some(b => b.owned > 0)) {
      tokenUntil = now + 12000;
      el.style.left = (10 + Math.random() * 75) + 'vw';
      el.style.top = (30 + Math.random() * 45) + 'vh';
      el.classList.remove('hidden');
    }
  }
  function catchToken() {
    const now = Date.now();
    const el = $('bonusToken');
    el.classList.add('hidden'); tokenUntil = 0; tokenAt = now + randDelay();
    state.stats.tokens++;
    sfx.coin();
    if (Math.random() < 0.5) {
      state.boost = { mult: 7, until: now + 30000 };
      toast('FRENZY! Profit x7 for 30s', 'cyan');
    } else {
      let ips = 0;
      state.biz.forEach((b, i) => { if (b.owned) ips += C.revenuePerSec(state, i, now); });
      const lump = Math.max(50, Math.min(state.cash * 0.25, ips * 900), ips * 60);
      state.cash += lump; state.runEarnings += lump; state.allTimeEarnings += lump;
      toast('LUCKY! +$' + C.fmt(lump));
      floatNum(el, '+$' + C.fmt(lump, { short: true }));
    }
  }

  // ---------- Tabs ----------
  function switchTab(name) {
    document.querySelectorAll('.tabbtn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
    if (name === 'mgr') renderManagers();
    if (name === 'upg') renderUpgrades();
    if (name === 'pre') renderPerks();
    if (name === 'menu') renderStats(Date.now());
    window.scrollTo(0, 0);
  }

  function renderAll() { renderManagers(); renderUpgrades(); renderPerks(); }

  function applySettings() {
    document.body.classList.toggle('no-crt', state.settings.crt === false);
    $('optSound').textContent = state.settings.sound ? 'ON' : 'OFF';
    $('optCrt').textContent = state.settings.crt === false ? 'OFF' : 'ON';
  }

  // ---------- Main loop ----------
  let last = performance.now(), slow = 0, statsT = 0;
  function frame(t) {
    const now = Date.now();
    const dt = Math.min((t - last) / 1000, 3600);
    last = t;

    // remember which unmanaged/slow businesses were mid-cycle to show payout pops
    const before = state.biz.map(b => b.progress);
    const runningBefore = state.biz.map(b => b.running);
    const revs = state.biz.map((_, i) => C.revenuePerCycle(state, i, now));
    C.tick(state, dt, now);
    state.biz.forEach((b, i) => {
      const t = C.cycleTime(state, i);
      const paid = (runningBefore[i] && !b.managed && !b.running) || (b.managed && t >= 1 && b.progress < before[i]);
      if (paid && b.owned) floatNum(rows[i].icon, '+$' + C.fmt(revs[i], { short: true }));
    });

    updateBusinesses(now);
    slow += dt; statsT += dt;
    if (slow > 0.25) { slow = 0; updateHUD(now); updatePrestige(); refreshDyn(); updateToken(now); }
    if (statsT > 1 && $('tab-menu').classList.contains('active')) { statsT = 0; renderStats(now); }
    requestAnimationFrame(frame);
  }

  // ---------- Wire up ----------
  function init() {
    buildBusinesses();
    $('ppIcon').appendChild(S.el('coin', 56));
    $('bonusToken').style.backgroundImage = `url(${S.dataURL('token')})`;
    $('bonusToken').addEventListener('click', catchToken);
    $('buyMode').addEventListener('click', cycleMode);
    $('prestigeBtn').addEventListener('click', doPrestige);
    document.querySelectorAll('.tabbtn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

    $('optSound').onclick = () => { state.settings.sound = !state.settings.sound; applySettings(); sfx.click(); };
    $('optCrt').onclick = () => { state.settings.crt = state.settings.crt === false; applySettings(); };
    $('optSave').onclick = () => toast(save() ? 'Game saved.' : 'Could not save (storage blocked).');
    $('optExport').onclick = () => {
      save();
      modal('EXPORT SAVE', '<p>Copy this text somewhere safe.</p><textarea readonly id="exportBox"></textarea>', [{ label: 'DONE' }]);
      const box = $('exportBox'); box.value = C.serialize(state); box.select();
    };
    $('optImport').onclick = () => {
      modal('IMPORT SAVE', '<p>Paste a save. This replaces your current game.</p><textarea id="importBox"></textarea>', [
        { label: 'LOAD', cls: 'btn-danger', onClick: () => {
          try { state = C.deserialize($('importBox').value, Date.now()); state.lastTick = Date.now(); save(); renderAll(); applySettings(); toast('Save loaded!'); }
          catch (e) { toast('That save looks broken.'); return false; }
        } },
        { label: 'CANCEL' },
      ]);
    };
    $('optReset').onclick = () => modal('WIPE SAVE?', '<p>Everything, including quarters and perks, will be deleted. This cannot be undone.</p>', [
      { label: 'WIPE', cls: 'btn-danger', onClick: () => { state = C.newState(Date.now()); save(); renderAll(); applySettings(); switchTab('biz'); toast('Fresh start.'); } },
      { label: 'CANCEL' },
    ]);

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape') closeModal();
      if (!$('modal').classList.contains('hidden')) return;
      if (e.key === 'b' || e.key === 'B') cycleMode();
      const n = '1234567890'.indexOf(e.key);
      if (n >= 0) runBiz(n);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.addEventListener('pagehide', save);
    setInterval(save, 5000);

    // Offline earnings report
    const off = C.applyOffline(state, Date.now());
    if (off.earned > 0 && off.secs > 30) {
      modal('WELCOME BACK!', `<p>You were away for <b>${C.fmtTime(off.secs)}</b>.</p><p>Your managers earned</p><p style="font-size:14px;color:#63c74d">$${C.fmt(off.earned)}</p>`, [{ label: 'COLLECT' }]);
    }

    applySettings();
    renderAll();
    updateHUD(Date.now());
    requestAnimationFrame((t) => { last = t; frame(t); });
  }

  function cycleMode() {
    const i = MODES.indexOf(state.settings.buyMode);
    state.settings.buyMode = MODES[(i + 1) % MODES.length];
    sfx.click();
    updateHUD(Date.now());
  }

  init();
})();
