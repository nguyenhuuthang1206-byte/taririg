// Pure mining math for Tari (XTM). Used by the page and by the tests.
export const ALGOS = {
  tarirx: { name: 'RandomX (Tari)', key: 'TariRandomx', series: 'tariRandomxHashRates', unit: 'H/s', hint: 'CPU' },
  monerorx: { name: 'RandomX (merge-mined with Monero)', key: 'MoneroRandomx', series: 'moneroRandomxHashRates', unit: 'H/s', hint: 'CPU' },
  sha3x: { name: 'SHA-3x', key: 'Sha3x', series: 'sha3xHashRates', unit: 'H/s', hint: 'GPU / ASIC' },
  c29: { name: 'Cuckaroo 29', key: 'Cuckaroo', series: 'cuckarooHashRates', unit: 'g/s', hint: 'GPU' },
};
export const PREFIX = { '': 1, k: 1e3, M: 1e6, G: 1e9, T: 1e12 };

export const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Turns the explorer response into the few numbers the calculator needs.
export function readNetwork(d) {
  const rewards = d.stats.map((b) => Number(String(b.totalCoinbaseXtm).replace(/,/g, ''))).filter((n) => n > 0);
  if (!rewards.length) throw new Error('no block rewards in response');
  const algos = {};
  for (const [id, a] of Object.entries(ALGOS)) {
    algos[id] = { hashrate: Number(d[`current${a.key}HashRate`]), series: (d[a.series] || []).map(Number) };
  }
  return {
    height: Number(d.tipInfo.metadata.best_block_height),
    reward: median(rewards),
    blocksPerDay: 1440 / Number(d.algoTargetTime), // per algorithm
    algos,
  };
}

// Expected values. `hashrate` and `network` share one unit; `network` already includes existing miners.
export function estimate({ hashrate, network, blocksPerDay, reward, price = 0, watts = 0, kwhPrice = 0, fee = 0 }) {
  if (!(hashrate > 0) || !(network > 0)) return null;
  const share = Math.min(hashrate / (network + hashrate), 1); // your rig also raises the network total
  const blocks = share * blocksPerDay;
  const xtm = blocks * reward * (1 - Math.min(Math.max(fee, 0), 100) / 100); // pool fee in percent
  const revenue = xtm * price;
  const power = (watts / 1000) * 24 * kwhPrice;
  return {
    share, blocksPerDay: blocks, xtmPerDay: xtm,
    daysPerBlock: 1 / blocks,
    chance30d: 1 - Math.exp(-blocks * 30), // Poisson: at least one solo block
    revenuePerDay: revenue, powerPerDay: power, netPerDay: revenue - power,
  };
}
