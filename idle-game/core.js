/* PIXEL TYCOON — core game logic (no DOM). Loaded by the browser and by node tests. */
(function (root) {
  'use strict';

  // ---------- Content ----------
  // cost: price of the first unit; k: cost growth per unit; rev: payout per unit per cycle; t: cycle seconds
  const BUSINESSES = [
    { id: 'gum',   name: 'Gumball Machine',  cost: 4,      k: 1.07, rev: 1,      t: 1     },
    { id: 'vhs',   name: 'Video Rental',     cost: 60,     k: 1.15, rev: 40,     t: 3     },
    { id: 'arc',   name: 'Arcade Cabinet',   cost: 720,    k: 1.14, rev: 400,    t: 7     },
    { id: 'piz',   name: 'Pizza Parlor',     cost: 9e3,    k: 1.13, rev: 3.6e3,  t: 15    },
    { id: 'cas',   name: 'Cassette Factory', cost: 1.1e5,  k: 1.12, rev: 4.2e4,  t: 40    },
    { id: 'flp',   name: 'Floppy Disk Plant',cost: 1.3e6,  k: 1.11, rev: 5.5e5,  t: 110   },
    { id: 'crt',   name: 'Cartridge Studio', cost: 1.6e7,  k: 1.10, rev: 7e6,    t: 400   },
    { id: 'sat',   name: 'Satellite TV',     cost: 2e8,    k: 1.09, rev: 9e7,    t: 1500  },
    { id: 'mfr',   name: 'Mainframe Corp',   cost: 2.4e9,  k: 1.08, rev: 1.2e9,  t: 6000  },
    { id: 'moon',  name: 'Moon Base',        cost: 3e10,   k: 1.07, rev: 3e10,   t: 30000 },
  ];

  // Unit-count milestones. Up to 400: cycle speed x2. Beyond: profit multiplier.
  const MILESTONES = [10, 25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
  const SPEED_MILESTONE_CAP = 400;
  const PROFIT_MILESTONE_MULT = 2;
  // "Combo": when EVERY business is at or above N, all profit x2.
  const COMBO_MILESTONES = [25, 50, 100, 200, 300, 400, 500];

  const MIN_VISIBLE_CYCLE = 0.25; // below this, bar is shown "maxed" and income is paid continuously

  const MANAGERS = BUSINESSES.map((b, i) => ({
    biz: i,
    name: ['Gus', 'Val', 'Ace', 'Pepper', 'Tape', 'Flo', 'Cart', 'Sally', 'Max', 'Luna'][i],
    cost: b.cost * [250, 250, 150, 60, 15, 10, 8, 5, 4, 4][i],
  }));

  // Cash upgrades: generated tiers. Each multiplies one business (or all) by `mult`.
  const UPGRADES = (function () {
    const list = [];
    const tierMult = [3, 3, 3, 3, 3, 3, 5];
    for (let tier = 0; tier < tierMult.length; tier++) {
      BUSINESSES.forEach((b, i) => {
        list.push({
          id: 'u' + tier + '_' + b.id,
          biz: i,
          mult: tierMult[tier],
          cost: b.cost * Math.pow(10, 3.5 + tier * 3.6) / (1 + i),
        });
      });
      // An "all businesses" upgrade after each tier
      list.push({ id: 'uall' + tier, biz: -1, mult: 3, cost: 5e7 * Math.pow(10, tier * 4.6) });
    }
    list.sort((a, b) => a.cost - b.cost);
    return list;
  })();

  // Prestige: "Quarters" (insert coin to continue). Earned from all-time earnings.
  const QUARTER_K = 150;
  const QUARTER_DIV = 1e13;
  const QUARTER_BONUS = 0.02; // +2% profit per unspent quarter

  // Permanent perks bought with quarters (spending them removes their 2% bonus: a real choice).
  const PERKS = [
    { id: 'seed',    name: 'Seed Money',     desc: 'Start each run with $5,000',            cost: 25 },
    { id: 'keepmgr', name: 'Loyal Staff',    desc: 'Managers stay hired after prestige',     cost: 150 },
    { id: 'tok',     name: 'Lucky Tokens',   desc: 'Bonus tokens appear twice as often',     cost: 300 },
    { id: 'gumx',    name: 'Sugar Rush',     desc: 'Gumball Machines earn x10',              cost: 600 },
    { id: 'off',     name: 'Night Shift',    desc: 'Offline earnings x2',                    cost: 1500 },
    { id: 'allx',    name: 'Golden Joystick',desc: 'All profit x3',                          cost: 5000 },
  ];

  // ---------- Helpers ----------
  function costOf(i, owned, n) {
    const b = BUSINESSES[i];
    if (n <= 0) return 0;
    return b.cost * Math.pow(b.k, owned) * (Math.pow(b.k, n) - 1) / (b.k - 1);
  }

  function maxAffordable(i, owned, cash) {
    const b = BUSINESSES[i];
    const first = b.cost * Math.pow(b.k, owned);
    if (cash < first) return 0;
    return Math.floor(Math.log(cash * (b.k - 1) / first + 1) / Math.log(b.k));
  }

  function nextMilestone(owned) {
    for (const m of MILESTONES) if (owned < m) return m;
    return Math.ceil((owned + 1) / 100) * 100;
  }

  function prevMilestone(owned) {
    let p = 0;
    for (const m of MILESTONES) if (owned >= m) p = m;
    if (owned >= 1000) p = Math.floor(owned / 100) * 100;
    return p;
  }

  function milestoneEffects(owned) {
    let speed = 1, profit = 1;
    for (const m of MILESTONES) {
      if (owned < m) break;
      if (m <= SPEED_MILESTONE_CAP) speed *= 2; else profit *= PROFIT_MILESTONE_MULT;
    }
    // no effects past 1000: keeps late-game growth from compounding with prestige
    return { speed, profit };
  }

  function comboLevel(state) {
    const minOwned = Math.min(...state.biz.map(b => b.owned));
    let lvl = 0;
    for (const m of COMBO_MILESTONES) if (minOwned >= m) lvl++;
    return lvl;
  }

  // ---------- State ----------
  function newState(now) {
    return {
      v: 1,
      cash: 0,
      runEarnings: 0,      // this run
      allTimeEarnings: 0,  // across all runs, drives quarter count
      quartersClaimed: 0,  // total quarters ever earned
      quartersSpent: 0,
      perks: {},
      upgrades: {},
      biz: BUSINESSES.map((_, i) => ({ owned: i === 0 ? 1 : 0, progress: 0, running: false, managed: false })),
      boost: { mult: 1, until: 0 },
      stats: { clicks: 0, tokens: 0, prestiges: 0, startedAt: now, runStartedAt: now },
      lastTick: now,
      settings: { sound: true, buyMode: '1' },
    };
  }

  function quartersAvailable(state) { return state.quartersClaimed - state.quartersSpent; }

  function quartersOnPrestige(state) {
    const total = Math.floor(QUARTER_K * Math.cbrt(state.allTimeEarnings / QUARTER_DIV));
    return Math.max(0, total - state.quartersClaimed);
  }

  function globalMult(state, now) {
    let m = 1 + QUARTER_BONUS * quartersAvailable(state);
    m *= Math.pow(2, comboLevel(state));
    for (const u of UPGRADES) if (u.biz === -1 && state.upgrades[u.id]) m *= u.mult;
    if (state.perks.allx) m *= 3;
    if (state.boost.until > now) m *= state.boost.mult;
    return m;
  }

  function bizMult(state, i) {
    let m = 1;
    for (const u of UPGRADES) if (u.biz === i && state.upgrades[u.id]) m *= u.mult;
    if (i === 0 && state.perks.gumx) m *= 10;
    return m;
  }

  function cycleTime(state, i) {
    return BUSINESSES[i].t / milestoneEffects(state.biz[i].owned).speed;
  }

  function revenuePerCycle(state, i, now) {
    const b = state.biz[i];
    if (b.owned === 0) return 0;
    return BUSINESSES[i].rev * b.owned * milestoneEffects(b.owned).profit * bizMult(state, i) * globalMult(state, now);
  }

  function revenuePerSec(state, i, now) {
    return revenuePerCycle(state, i, now) / cycleTime(state, i);
  }

  function incomePerSec(state, now) {
    let s = 0;
    state.biz.forEach((b, i) => { if (b.managed && b.owned > 0) s += revenuePerSec(state, i, now); });
    return s;
  }

  function earn(state, amt) {
    state.cash += amt;
    state.runEarnings += amt;
    state.allTimeEarnings += amt;
  }

  // ---------- Actions ----------
  function startCycle(state, i) {
    const b = state.biz[i];
    if (b.owned === 0 || b.running) return false;
    b.running = true;
    state.stats.clicks++;
    return true;
  }

  function buyAmount(state, i, mode) {
    const owned = state.biz[i].owned;
    if (mode === 'max') return Math.max(1, maxAffordable(i, owned, state.cash));
    if (mode === 'next') return nextMilestone(owned) - owned;
    return parseInt(mode, 10) || 1;
  }

  function buyBusiness(state, i, n) {
    const b = state.biz[i];
    const c = costOf(i, b.owned, n);
    if (n <= 0 || c > state.cash) return false;
    state.cash -= c;
    b.owned += n;
    return true;
  }

  function hireManager(state, i) {
    const m = MANAGERS[i];
    const b = state.biz[i];
    if (b.managed || b.owned === 0 || state.cash < m.cost) return false;
    state.cash -= m.cost;
    b.managed = true;
    return true;
  }

  function buyUpgrade(state, id) {
    const u = UPGRADES.find(x => x.id === id);
    if (!u || state.upgrades[id] || state.cash < u.cost) return false;
    state.cash -= u.cost;
    state.upgrades[id] = true;
    return true;
  }

  function buyPerk(state, id) {
    const p = PERKS.find(x => x.id === id);
    if (!p || state.perks[id] || quartersAvailable(state) < p.cost) return false;
    state.quartersSpent += p.cost;
    state.perks[id] = true;
    return true;
  }

  function prestige(state, now) {
    const gain = quartersOnPrestige(state);
    if (gain <= 0) return 0;
    state.quartersClaimed += gain;
    const keep = !!state.perks.keepmgr;
    const managed = state.biz.map(b => b.managed);
    state.cash = state.perks.seed ? 5000 : 0;
    state.runEarnings = 0;
    state.upgrades = {};
    state.biz = BUSINESSES.map((_, i) => ({
      owned: i === 0 ? 1 : 0, progress: 0, running: false, managed: keep ? managed[i] : false,
    }));
    state.boost = { mult: 1, until: 0 };
    state.stats.prestiges++;
    state.stats.runStartedAt = now;
    return gain;
  }

  // Advance the simulation by dt seconds. Returns cash earned.
  function tick(state, dt, now) {
    let earned = 0;
    state.biz.forEach((b, i) => {
      if (b.owned === 0) return;
      if (!b.running && !b.managed) return;
      const t = cycleTime(state, i);
      const rev = revenuePerCycle(state, i, now);
      if (b.managed) {
        if (t < MIN_VISIBLE_CYCLE) {
          earned += rev / t * dt;
          b.progress = 0;
        } else {
          b.progress += dt / t;
          const cycles = Math.floor(b.progress);
          if (cycles > 0) { earned += rev * cycles; b.progress -= cycles; }
        }
        b.running = true;
      } else {
        b.progress += dt / t;
        if (b.progress >= 1) { earned += rev; b.progress = 0; b.running = false; }
      }
    });
    if (earned > 0) earn(state, earned);
    state.lastTick = now;
    return earned;
  }

  // Offline: managed businesses keep running; an unmanaged in-progress cycle completes once.
  function applyOffline(state, now) {
    const secs = Math.max(0, (now - state.lastTick) / 1000);
    if (secs < 5) { state.lastTick = now; return { secs, earned: 0 }; }
    state.boost.until = 0; // boosts don't apply offline
    let earned = 0;
    const mult = state.perks.off ? 2 : 1;
    state.biz.forEach((b, i) => {
      if (b.owned === 0) return;
      if (b.managed) {
        earned += revenuePerSec(state, i, now) * secs * mult;
      } else if (b.running) {
        const remaining = (1 - b.progress) * cycleTime(state, i);
        if (secs >= remaining) { earned += revenuePerCycle(state, i, now); b.progress = 0; b.running = false; }
        else b.progress += secs / cycleTime(state, i);
      }
    });
    earn(state, earned);
    state.lastTick = now;
    return { secs, earned };
  }

  // ---------- Number formatting ----------
  const NAMES = ['Million', 'Billion', 'Trillion', 'Quadrillion', 'Quintillion', 'Sextillion', 'Septillion',
    'Octillion', 'Nonillion', 'Decillion', 'Undecillion', 'Duodecillion', 'Tredecillion', 'Quattuordecillion',
    'Quindecillion', 'Sexdecillion', 'Septendecillion', 'Octodecillion', 'Novemdecillion', 'Vigintillion'];

  function fmt(n, opts) {
    opts = opts || {};
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + fmt(-n, opts);
    if (n < 1e6) {
      if (n < 100 && opts.cents) return n.toFixed(2);
      return Math.floor(n).toLocaleString('en-US');
    }
    const e = Math.floor(Math.log10(n) / 3) * 3;
    const idx = e / 3 - 2;
    const mant = (n / Math.pow(10, e)).toFixed(3);
    if (idx < NAMES.length) return mant + ' ' + (opts.short ? NAMES[idx].slice(0, 3) + '.' : NAMES[idx]);
    return n.toExponential(3).replace('+', '');
  }

  function fmtTime(s) {
    if (s < 1) return s.toFixed(2) + 's';
    s = Math.ceil(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm';
    if (m > 0) return m + 'm ' + String(sec).padStart(2, '0') + 's';
    return sec + 's';
  }

  // ---------- Save / load ----------
  function serialize(state) { return btoa(unescape(encodeURIComponent(JSON.stringify(state)))); }

  function deserialize(str, now) {
    const raw = JSON.parse(decodeURIComponent(escape(atob(str.trim()))));
    const base = newState(now);
    const s = Object.assign(base, raw);
    s.stats = Object.assign(newState(now).stats, raw.stats || {});
    s.settings = Object.assign(newState(now).settings, raw.settings || {});
    s.biz = BUSINESSES.map((_, i) => Object.assign({ owned: 0, progress: 0, running: false, managed: false }, (raw.biz || [])[i] || {}));
    return s;
  }

  const api = {
    BUSINESSES, MILESTONES, COMBO_MILESTONES, MANAGERS, UPGRADES, PERKS, MIN_VISIBLE_CYCLE, QUARTER_BONUS,
    costOf, maxAffordable, nextMilestone, prevMilestone, milestoneEffects, comboLevel,
    newState, quartersAvailable, quartersOnPrestige, globalMult, bizMult, cycleTime,
    revenuePerCycle, revenuePerSec, incomePerSec,
    startCycle, buyAmount, buyBusiness, hireManager, buyUpgrade, buyPerk, prestige, tick, applyOffline,
    fmt, fmtTime, serialize, deserialize,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
