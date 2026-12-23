// Third-party figures, read 24 December 2026. SHA-3x: whattomine.com. C29: kryptex.com hardware pages (no power given there).
const SHA3X = [
  ['Radeon RX 6600', 200, 70], ['GeForce RTX 3070', 260, 70], ['GeForce RTX 4060', 280, 70], ['GeForce RTX 4060 Ti', 400, 80],
  ['GeForce RTX 4070', 560, 110], ['GeForce RTX 4070 Super', 680, 150], ['GeForce RTX 4070 Ti', 730, 170],
  ['GeForce RTX 4070 Ti Super', 800, 170], ['GeForce RTX 4080', 900, 190], ['GeForce RTX 4080 Super', 970, 190],
  ['GeForce RTX 5080', 1070, 160], ['GeForce RTX 4090', 1500, 260],
];
const C29 = [
  ['Radeon RX 6600', 3.6], ['GeForce RTX 3060', 4], ['GeForce RTX 4060', 4], ['GeForce RTX 3070', 6.3], ['GeForce RTX 4070', 7.5],
  ['Radeon RX 6800 XT', 8.4], ['GeForce RTX 3080', 9.3], ['GeForce RTX 4090', 16.6],
];
export const REFERENCE = [
  ...SHA3X.map(([hardware, mh, watts]) => ({ algo: 'sha3x', hardware, rate: mh * 1e6, watts, reference: 'WhatToMine' })),
  ...C29.map(([hardware, rate]) => ({ algo: 'c29', hardware, rate, watts: null, reference: 'Kryptex' })),
];

export const API = 'https://taririg-board.pulse-x402-gateway.workers.dev';

// Miner reports first (newest first), then reference figures.
export const rowsFor = (algo, reports) => [
  ...reports.filter((r) => r.algo === algo),
  ...REFERENCE.filter((r) => r.algo === algo),
];
