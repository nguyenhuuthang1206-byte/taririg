import { ALGOS, PREFIX, readNetwork, estimate } from './engine.js';
import { TEXT } from './text.js';

const $ = (id) => document.getElementById(id);
const fields = ['algo', 'rate', 'prefix', 'watts', 'kwh', 'price', 'lang'];
let net = null, stamp = '', failed = false;

for (const [id, a] of Object.entries(ALGOS)) $('algo').add(new Option(`${a.name} · ${a.hint}`, id));
const params = new URLSearchParams(location.search);
$('lang').value = (navigator.language || 'en').slice(0, 2);
if (!$('lang').value) $('lang').value = 'en';

function units() {
  const unit = ALGOS[$('algo').value].unit, keep = $('prefix').value;
  $('prefix').replaceChildren(...Object.keys(PREFIX).map((p) => new Option(p + unit, p)));
  $('prefix').value = keep;
}
units();
$('prefix').value = 'k';
for (const f of fields) if (params.has(f)) { $(f).value = params.get(f); if (f === 'algo') units(); }

const t = (k) => TEXT[$('lang').value][k];
const num = (v, digits = 2) => new Intl.NumberFormat($('lang').value, { maximumFractionDigits: digits }).format(v);
const usd = (v) => (v < 0 ? '−' : '') + '$' + num(Math.abs(v), Math.abs(v) < 1 ? 4 : 2);
const si = (v, unit) => {
  const [p, m] = Object.entries(PREFIX).reverse().find(([, m]) => v >= m) || ['', 1];
  return `${num(v / m)} ${p}${unit}`;
};

function draw() {
  document.documentElement.lang = $('lang').value;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  $('status').textContent = failed ? t('failed') : net ? `${t('live')} ${num(net.height, 0)} · ${stamp}` : t('loading');
  if (!net) return;
  const a = ALGOS[$('algo').value], n = net.algos[$('algo').value];
  const r = estimate({
    hashrate: Number($('rate').value) * PREFIX[$('prefix').value], network: n.hashrate,
    blocksPerDay: net.blocksPerDay, reward: net.reward,
    price: Number($('price').value), watts: Number($('watts').value), kwhPrice: Number($('kwh').value),
  });
  const priced = Number($('price').value) > 0;
  $('xtm').textContent = r ? `${num(r.xtmPerDay)} XTM` : '–';
  $('rev').textContent = r && priced ? usd(r.revenuePerDay) : '–';
  $('pow').textContent = r ? usd(r.powerPerDay) : '–';
  $('net').textContent = r && priced ? usd(r.netPerDay) : '–';
  $('share').textContent = r ? `${num(r.share * 100, 6)} %` : '–';
  $('solo').textContent = r ? `${num(r.daysPerBlock, 1)} ${t('days')}` : '–';
  $('chance').textContent = r ? `${num(r.chance30d * 100, 2)} %` : '–';

  const s = n.series.filter(Number.isFinite);
  if (s.length > 1) {
    const lo = Math.min(...s), hi = Math.max(...s), span = hi - lo || 1;
    const pts = s.map((v, i) => `${(i / (s.length - 1)) * 600},${148 - ((v - lo) / span) * 136}`).join(' ');
    $('chart').innerHTML = `<polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    $('range').textContent = `${t('low')} ${si(lo, a.unit)} · ${t('high')} ${si(hi, a.unit)} · ${t('now')} ${si(n.hashrate, a.unit)}`;
    $('chart').setAttribute('aria-label', $('range').textContent);
  }
}

$('algo').addEventListener('change', units);
for (const f of fields) $(f).addEventListener('input', draw);
$('copy').addEventListener('click', async () => {
  const q = new URLSearchParams(fields.filter((f) => f !== 'price').map((f) => [f, $(f).value]));
  const link = `${location.origin}${location.pathname}?${q}`;
  history.replaceState(null, '', link);
  try { await navigator.clipboard.writeText(link); $('copy').textContent = t('copied'); } catch { prompt(t('copy'), link); }
});

async function json(url) {
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
async function load() {
  try {
    net = readNetwork(await json('https://textexplore.tari.com/?json'));
    stamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    failed = false;
  } catch { failed = true; }
  draw();
}
draw();
load();
setInterval(load, 120000);
// Price is optional: the field stays editable if CoinGecko is unavailable.
json('https://api.coingecko.com/api/v3/simple/price?ids=minotari&vs_currencies=usd')
  .then((d) => { if (!$('price').value && d.minotari) { $('price').value = d.minotari.usd; draw(); } })
  .catch(() => {});
