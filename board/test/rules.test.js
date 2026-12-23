import test from 'node:test';
import assert from 'node:assert/strict';
import { readReport } from '../rules.js';

const ok = { algo: 'sha3x', hardware: ' RTX  3060 (laptop) ', rate: 33.1e6 };
test('a plain report passes and is tidied', () => {
  assert.deepEqual(readReport(ok).report, { algo: 'sha3x', hardware: 'RTX 3060 (laptop)', rate: 33.1e6, watts: null, miner: null });
});
test('links, markup and odd names are refused', () => {
  for (const hardware of ['visit www.spam', 'http://a.b', 'spam.com rig', '<b>x</b>', 'ab', 'x'.repeat(60), null])
    assert.equal(readReport({ ...ok, hardware }).error, 'hardware', String(hardware));
});
test('impossible numbers are refused', () => {
  for (const rate of [0, -5, NaN, 'abc', 1e20, null]) assert.equal(readReport({ ...ok, rate }).error, 'rate');
  assert.equal(readReport({ ...ok, watts: -1 }).error, 'watts');
  assert.equal(readReport({ ...ok, algo: 'toString' }).error, 'algo');
  assert.equal(readReport(null).error, 'body');
});
test('Chinese and Vietnamese names are allowed', () => {
  assert.ok(readReport({ ...ok, hardware: '笔记本 3060' }).report);
  assert.ok(readReport({ ...ok, hardware: 'Máy bàn 4070' }).report);
});
