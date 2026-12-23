// Validation for miner reports. Rates are stored in H/s (graphs/s for C29).
export const LIMITS = {
  tarirx: [10, 1e6],
  monerorx: [10, 1e6],
  sha3x: [1e6, 1e15],
  c29: [0.1, 1e4],
};
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} .,+()\/-]{2,47}$/u;
const LINK = /www\.|https?|\.(com|net|org|io|xyz|me|ru|cn)\b/i;

const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const nameOk = (v) => NAME.test(v) && !LINK.test(v);

export function readReport(b) {
  if (!b || typeof b !== 'object') return { error: 'body' };
  const range = Object.hasOwn(LIMITS, b.algo) ? LIMITS[b.algo] : null;
  if (!range) return { error: 'algo' };
  const hardware = clean(b.hardware);
  if (!nameOk(hardware)) return { error: 'hardware' };
  const rate = Number(b.rate);
  if (!(rate >= range[0] && rate <= range[1])) return { error: 'rate' };
  const watts = b.watts === null || b.watts === undefined || b.watts === '' ? null : Number(b.watts);
  if (watts !== null && !(watts > 0 && watts <= 20000)) return { error: 'watts' };
  const miner = clean(b.miner) || null;
  if (miner && !nameOk(miner)) return { error: 'miner' };
  return { report: { algo: b.algo, hardware, rate, watts, miner } };
}
