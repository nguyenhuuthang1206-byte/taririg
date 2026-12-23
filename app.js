import { ALGOS, PREFIX, readNetwork, estimate } from './engine.js';
import { TEXT } from './text.js';
import { API, REFERENCE, rowsFor } from './rigs.js';

const $ = (id) => document.getElementById(id);
const fields = ['algo', 'rate', 'prefix', 'watts', 'kwh', 'fee', 'price', 'lang'];
let reports = [], net = null, stamp = '', failed = false, touched = false, wattsTouched = false; // the visitor typed these values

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
  drawBoard();
  $('status').textContent = failed ? t('failed') : net ? `${t('live')} ${num(net.height, 0)} · ${stamp}` : t('loading');
  if (!net) return;
  const a = ALGOS[$('algo').value], n = net.algos[$('algo').value];
  const r = estimate({
    hashrate: Number($('rate').value) * PREFIX[$('prefix').value], network: n.hashrate,
    blocksPerDay: net.blocksPerDay, reward: net.reward,
    price: Number($('price').value), watts: Number($('watts').value), kwhPrice: Number($('kwh').value), fee: Number($('fee').value),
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

const perDay = (algo, hashrate) => (net ? estimate({ hashrate, network: net.algos[algo].hashrate, blocksPerDay: net.blocksPerDay, reward: net.reward })?.xtmPerDay ?? null : null);
function drawBoard() {
  const algo = $('algo').value, unit = ALGOS[algo].unit, rows = rowsFor(algo, reports);
  $('rows').replaceChildren(...rows.map((r) => {
    const xtm = perDay(algo, r.rate);
    const tr = document.createElement('tr');
    const cell = (text, cls) => { const td = tr.insertCell(); td.textContent = text; if (cls) td.className = cls; return td; };
    const source = document.createElement('span');
    source.className = 'src';
    source.textContent = r.reference ? `${t('fromRef')} ${r.reference}` : [t('fromMiner'), r.miner, r.day].filter(Boolean).join(' · ');
    cell(r.hardware).append(source);
    cell(si(r.rate, unit), 'n');
    cell(r.watts ? `${num(r.watts, 0)} W` : '–', 'n w');
    cell(xtm === null ? '–' : num(xtm), 'n');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'use'; b.textContent = t('use'); b.setAttribute('aria-label', `${t('use')}: ${r.hardware}`);
    b.addEventListener('click', () => {
      const [p, m] = Object.entries(PREFIX).reverse().find(([, x]) => r.rate >= x) || ['', 1];
      $('prefix').value = p; $('rate').value = +(r.rate / m).toPrecision(6);
      if (r.watts) $('watts').value = r.watts;
      touched = wattsTouched = false; // someone else's figures cannot be sent as yours
      count('estimate'); draw(); $('rate').focus();
    });
    cell('', 'n').append(b);
    return tr;
  }));
  $('table').hidden = !rows.length;
  // One card on both GPU algorithms, at the current network hashrate.
  const card = 'GeForce RTX 4070', on = (a) => num(perDay(a, REFERENCE.find((r) => r.algo === a && r.hardware === card).rate) ?? 0);
  $('lanes').textContent = net ? t('lanes').replace('{card}', card).replace('{c29}', on('c29')).replace('{sha3x}', on('sha3x')) : '';
  const mine = rows.filter((r) => !r.reference).length;
  $('empty').textContent = mine ? '' : t('none');
  const rate = Number($('rate').value);
  $('sending').textContent = `${ALGOS[algo].name} · ${$('rate').value || '–'} ${$('prefix').value}${unit}${measuredWatts() ? ` · ${measuredWatts()} W` : ''}`;
  $('send').disabled = !(rate > 0) || !touched;
}

const measuredWatts = () => (wattsTouched && Number($('watts').value) > 0 ? Number($('watts').value) : null);
const post = (path, body) => fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
// Anonymous daily totals: at most one "open" and one "estimate" per browser per day, no identifier sent.
function count(what) {
  if (navigator.webdriver || params.has('nocount')) return;
  const key = `taririg-${what}`, day = new Date().toISOString().slice(0, 10);
  try { if (localStorage[key] === day) return; localStorage[key] = day; } catch { return; }
  post('/count', { what }).catch(() => {});
}
async function loadBoard() {
  try { reports = (await json(API + '/rigs')).rigs; draw(); } catch { /* reference figures stay visible */ }
}
$('report').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('send').disabled = true;
  let key = 'sendFailed';
  try {
    const r = await post('/rigs', {
      algo: $('algo').value, hardware: $('hardware').value, miner: $('miner').value,
      rate: Number($('rate').value) * PREFIX[$('prefix').value], watts: measuredWatts(),
    });
    if (r.ok) { key = 'sent'; await loadBoard(); }
    else key = r.status === 429 ? 'sendLimit' : r.status === 400 ? 'sendBad' : key;
  } catch { /* keep sendFailed */ }
  $('result').textContent = t(key);
  $('send').disabled = false;
});

$('algo').addEventListener('change', units);
$('watts').addEventListener('input', () => { wattsTouched = true; });
$('rate').addEventListener('input', () => { touched = true; count('estimate'); });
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
loadBoard();
count('open');
setInterval(load, 120000);
// Price is optional: the field stays editable if CoinGecko is unavailable.
json('https://api.coingecko.com/api/v3/simple/price?ids=minotari&vs_currencies=usd')
  .then((d) => { if (!$('price').value && d.minotari) { $('price').value = d.minotari.usd; draw(); } })
  .catch(() => {});
