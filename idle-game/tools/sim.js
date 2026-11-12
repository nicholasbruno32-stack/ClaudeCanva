// Greedy-bot balance simulator. Usage: node idle-game/tools/sim.js [hours] [prestigeAtQuarters]
// The bot: clicks every unmanaged business, then repeatedly buys the purchase with the best payback time.
const C = require('../core.js');

const hours = parseFloat(process.argv[2] || '6');
const prestigeRatio = parseFloat(process.argv[3] || '0'); // prestige when gain >= ratio * current quarters (0 = never)

const s = C.newState(0);
let t = 0;
const dt = 0.5;
const events = [];
const mark = (label) => events.push([t, label]);

function incomeIfManaged(state, i) { return C.revenuePerSec(state, i, t); }

function botIncome() { let x = 0; s.biz.forEach((b, i) => { if (b.owned) x += C.revenuePerSec(s, i, t); }); return x; }
function bestPurchase() {
  const opts = [];
  const totalNow = botIncome() + 1e-9;
  s.biz.forEach((b, i) => {
    // business: one unit, or up to next milestone
    for (const n of [1, C.nextMilestone(b.owned) - b.owned]) {
      const cost = C.costOf(i, b.owned, n);
      const before = C.revenuePerSec(s, i, t);
      b.owned += n;
      const after = C.revenuePerSec(s, i, t);
      const comboAfter = botIncome();
      b.owned -= n;
      const gain = Math.max(after - before, comboAfter - totalNow);
      opts.push({ kind: 'biz', i, n, cost, gain });
    }
    if (!b.managed && b.owned > 0) {
      const m = C.MANAGERS[i];
      opts.push({ kind: 'mgr', i, cost: m.cost, gain: totalNow * 0.05 + 1 });
    }
  });
  let seenU = 0;
  for (const u of C.UPGRADES) {
    if (s.upgrades[u.id]) continue;
    if (++seenU > 25) break;
    s.upgrades[u.id] = true;
    const after = botIncome();
    delete s.upgrades[u.id];
    opts.push({ kind: 'upg', id: u.id, cost: u.cost, gain: after - totalNow });
  }
  // first business is always worth buying early; bias unowned businesses
  let best = null, bestScore = Infinity;
  for (const o of opts) {
    if (o.gain <= 0 && !(o.kind === 'biz' && s.biz[o.i].owned === 0)) continue;
    const wait = Math.max(0, (o.cost - s.cash) / totalNow);
    const payback = o.gain > 0 ? o.cost / o.gain : o.cost / (totalNow * 0.2 + 1);
    const score = wait + payback;
    if (score < bestScore) { bestScore = score; best = o; }
  }
  return best;
}

const seen = {};
let lastLog = 0;
while (t < hours * 3600) {
  s.biz.forEach((b, i) => { if (!b.managed && b.owned > 0 && !b.running) C.startCycle(s, i); });
  C.tick(s, dt, t);
  for (let guard = 0; guard < 50; guard++) {
    const p = bestPurchase();
    if (!p || p.cost > s.cash) break;
    if (p.kind === 'biz') C.buyBusiness(s, p.i, p.n);
    if (p.kind === 'mgr') { C.hireManager(s, p.i); mark('manager ' + C.BUSINESSES[p.i].name); }
    if (p.kind === 'upg') C.buyUpgrade(s, p.id);
  }
  s.biz.forEach((b, i) => { if (b.owned > 0 && !seen[i]) { seen[i] = 1; mark('first ' + C.BUSINESSES[i].name); } });
  const q = C.quartersOnPrestige(s);
  if (q >= 1 && !seen.q1) { seen.q1 = 1; mark('prestige available: 1 quarter'); }
  if (q >= 50 && !seen.q50) { seen.q50 = 1; mark('prestige worth 50 quarters'); }
  if (prestigeRatio > 0 && q >= 10 && q >= prestigeRatio * Math.max(10, C.quartersAvailable(s))) {
    mark('PRESTIGE +' + q + ' (had ' + C.quartersAvailable(s) + ')');
    C.prestige(s, t);
    Object.keys(seen).forEach(k => delete seen[k]);
  }
  if (t - lastLog >= 1800) {
    lastLog = t;
    mark(`[status] cash ${C.fmt(s.cash)}  income/s ${C.fmt(C.incomePerSec(s, t))}  owned ${s.biz.map(b => b.owned).join(',')}  upgrades ${Object.keys(s.upgrades).length}  pendingQ ${q}`);
  }
  t += dt;
}
for (const [tt, l] of events) console.log(C.fmtTime(tt).padStart(9), l);
