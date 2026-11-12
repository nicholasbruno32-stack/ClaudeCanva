// Core logic tests. Run: node idle-game/tools/test.js
const assert = require('assert');
const C = require('../core.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('bulk cost equals sum of single costs', () => {
  let sum = 0; for (let k = 0; k < 10; k++) sum += C.costOf(1, 5 + k, 1);
  assert(Math.abs(C.costOf(1, 5, 10) - sum) / sum < 1e-9);
});
t('maxAffordable never overspends', () => {
  for (const cash of [3, 4, 100, 1e6, 1e15]) {
    const m = C.maxAffordable(0, 1, cash);
    assert(C.costOf(0, 1, m) <= cash && C.costOf(0, 1, m + 1) > cash);
  }
});
t('milestones: 25 units = x4 speed', () => assert.strictEqual(C.milestoneEffects(25).speed, 4));
t('milestones stop at 1000', () => assert.deepStrictEqual(C.milestoneEffects(1000), C.milestoneEffects(5000)));
t('unmanaged business pays once then stops', () => {
  const s = C.newState(0); C.startCycle(s, 0); C.tick(s, 10, 0);
  assert.strictEqual(s.cash, 1); assert.strictEqual(s.biz[0].running, false);
});
t('managed business pays every cycle', () => {
  const s = C.newState(0); s.biz[0].managed = true; C.tick(s, 10, 0);
  assert.strictEqual(s.cash, 10);
});
t('offline earnings for managed businesses', () => {
  const s = C.newState(0); s.biz[0].managed = true; s.lastTick = 0;
  const r = C.applyOffline(s, 100e3); assert.strictEqual(Math.round(r.earned), 100);
});
t('prestige resets run and grants quarters', () => {
  const s = C.newState(0); s.allTimeEarnings = 1e13; s.cash = 5; s.biz[2].owned = 9;
  assert.strictEqual(C.quartersOnPrestige(s), 150);
  C.prestige(s, 1); assert.strictEqual(s.cash, 0); assert.strictEqual(s.biz[2].owned, 0);
  assert.strictEqual(C.quartersAvailable(s), 150); assert.strictEqual(C.quartersOnPrestige(s), 0);
  assert(Math.abs(C.globalMult(s, 1) - 4) < 1e-9);
});
t('spending quarters on perks lowers bonus', () => {
  const s = C.newState(0); s.quartersClaimed = 30;
  assert(C.buyPerk(s, 'seed')); assert.strictEqual(C.quartersAvailable(s), 5);
  assert(!C.buyPerk(s, 'seed'));
});
t('save round-trips', () => {
  const s = C.newState(0); s.cash = 1234.5; s.biz[3].owned = 7; s.upgrades.u0_gum = true;
  const r = C.deserialize(C.serialize(s), 0);
  assert.strictEqual(r.cash, 1234.5); assert.strictEqual(r.biz[3].owned, 7); assert(r.upgrades.u0_gum);
});
t('number formatting', () => {
  assert.strictEqual(C.fmt(999999), '999,999');
  assert.strictEqual(C.fmt(1.5e9), '1.500 Billion');
  assert.strictEqual(C.fmt(2e12, { short: true }), '2.000 Tri.');
});
console.log(n + ' tests passed');
