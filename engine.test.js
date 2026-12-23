import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate, readNetwork, median } from './engine.js';

const base = { network: 999, hashrate: 1, blocksPerDay: 180, reward: 10000 };

test('share counts your own hashrate in the network total', () => {
  const r = estimate(base);
  assert.equal(r.share, 0.001);
  assert.equal(r.xtmPerDay, 0.001 * 180 * 10000);
});
test('solo chance follows Poisson and stays in [0,1]', () => {
  const r = estimate(base);
  assert.ok(Math.abs(r.chance30d - (1 - Math.exp(-5.4))) < 1e-12);
  assert.ok(estimate({ ...base, hashrate: 1e18 }).chance30d <= 1);
});
test('power cost is subtracted', () => {
  const r = estimate({ ...base, price: 0.001, watts: 1000, kwhPrice: 0.1 });
  assert.ok(Math.abs(r.netPerDay - (1.8 - 2.4)) < 1e-9);
});
test('pool fee lowers XTM but not the block odds', () => {
  const a = estimate(base), b = estimate({ ...base, fee: 2 });
  assert.ok(Math.abs(b.xtmPerDay - a.xtmPerDay * 0.98) < 1e-9);
  assert.equal(a.chance30d, b.chance30d);
});
test('empty or negative input gives no result', () => {
  assert.equal(estimate({ ...base, hashrate: 0 }), null);
  assert.equal(estimate({ ...base, network: NaN }), null);
});
test('network reader uses the median reward and 180 blocks per algo', () => {
  const n = readNetwork({
    stats: [{ totalCoinbaseXtm: '9,000.0' }, { totalCoinbaseXtm: '10,000.0' }, { totalCoinbaseXtm: '50,000.0' }],
    tipInfo: { metadata: { best_block_height: 5 } }, algoTargetTime: 8, currentSha3xHashRate: 7, sha3xHashRates: [1, 7],
  });
  assert.equal(n.reward, 10000);
  assert.equal(n.blocksPerDay, 180);
  assert.equal(n.algos.sha3x.hashrate, 7);
  assert.equal(median([4, 1, 3, 2]), 2.5);
});
