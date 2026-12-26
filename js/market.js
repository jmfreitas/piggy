// Dados de mercado: carregar, obter preços e calcular indicadores.
import { PRODUCTS, THRESHOLDS } from './config.js';

let MARKET = null;

export async function loadMarket(url) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    MARKET = await res.json();
  } catch (e) {
    console.warn('Falha a carregar dados de mercado', e);
    MARKET = MARKET || { meta: { updated: null, demo: true, error: String(e) }, series: {} };
  }
  return MARKET;
}

export function market() { return MARKET; }
export function marketDate() { return MARKET?.meta?.updated || null; }

function series(ticker) { return MARKET?.series?.[ticker] || null; }

// Último fecho com data <= date (date 'YYYY-MM-DD'). Sem date → último disponível.
export function priceAt(ticker, date) {
  const s = series(ticker);
  if (!s || !s.d.length) return null;
  if (!date) return s.c[s.c.length - 1];
  let lo = 0, hi = s.d.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (s.d[mid] <= date) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans < 0 ? s.c[0] : s.c[ans];
}

// Primeira sessão com data >= date: { d, o, c } (o = abertura; se não houver, usa o fecho anterior/fecho).
export function barOnOrAfter(ticker, date) {
  const s = series(ticker);
  if (!s) return null;
  const i = s.d.findIndex(d => d >= date);
  if (i < 0) return null;
  const o = s.o?.[i] ?? (i > 0 ? s.c[i - 1] : s.c[i]);
  return { d: s.d[i], o, c: s.c[i] };
}

export function lastDate(ticker) {
  const s = series(ticker);
  return s && s.d.length ? s.d[s.d.length - 1] : null;
}

export function seriesSlice(ticker, days) {
  const s = series(ticker);
  if (!s) return { d: [], c: [] };
  const n = s.d.length;
  const from = Math.max(0, n - days);
  return { d: s.d.slice(from), c: s.c.slice(from) };
}

export function allDates(ticker) { return series(ticker)?.d || []; }

function pct(a, b) { return (a && b) ? a / b - 1 : null; }

// Indicadores de um ticker.
export function indicators(ticker) {
  const s = series(ticker);
  if (!s || s.c.length < 30) return null;
  const c = s.c, n = c.length, last = c[n - 1];
  const back = k => c[Math.max(0, n - 1 - k)];
  const ret1w = pct(last, back(5));
  const ret1m = pct(last, back(21));
  const ret6m = pct(last, back(126));
  const ret1y = pct(last, back(252));
  // Volatilidade anualizada dos últimos ~6 meses (126 sessões).
  const w = c.slice(Math.max(1, n - 127));
  const rets = [];
  for (let i = 1; i < w.length; i++) rets.push(Math.log(w[i] / w[i - 1]));
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, rets.length - 1);
  const vol = Math.sqrt(variance) * Math.sqrt(252);
  // Média de 200 sessões e máximo de 52 semanas.
  const ma200Arr = c.slice(Math.max(0, n - 200));
  const ma200 = ma200Arr.reduce((a, b) => a + b, 0) / ma200Arr.length;
  const hi52 = Math.max(...c.slice(Math.max(0, n - 252)));
  const drawdown = last / hi52 - 1;

  let trend = 'neutral';
  if (drawdown <= THRESHOLDS.bearDrawdown || (last < ma200 && ret6m < -THRESHOLDS.trendMove)) trend = 'bear';
  else if (last > ma200 && ret6m > THRESHOLDS.trendMove) trend = 'bull';

  let arrow = 'flat';
  if (ret1m > THRESHOLDS.arrowMove) arrow = 'up';
  else if (ret1m < -THRESHOLDS.arrowMove) arrow = 'down';

  let weather = 'cloud';
  if (vol < THRESHOLDS.volCalm) weather = 'sun';
  else if (vol > THRESHOLDS.volStorm) weather = 'storm';

  const ret1d = pct(last, back(1));
  return { last, date: s.d[n - 1], ret1d, ret1w, ret1m, ret6m, ret1y, vol, ma200, hi52, drawdown, trend, arrow, weather };
}

export const TREND_INFO = {
  bull: { icon: '🐂', label: 'Touro', text: 'A valorizar' },
  bear: { icon: '🐻', label: 'Urso', text: 'A desvalorizar' },
  neutral: { icon: '➡️', label: 'Sem direção', text: 'Nem sobe nem desce muito' },
};
export const ARROW_INFO = {
  up: { icon: '↗️', text: 'subiu no último mês' },
  down: { icon: '↘️', text: 'desceu no último mês' },
  flat: { icon: '➡️', text: 'quase igual no último mês' },
};
export const WEATHER_INFO = {
  sun: { icon: '☀️', label: 'Calmo', text: 'Pouco variável nos últimos 6 meses' },
  cloud: { icon: '⛅', label: 'Variável', text: 'Algo variável nos últimos 6 meses' },
  storm: { icon: '⛈️', label: 'Muito instável', text: 'Sobe e desce muito nos últimos 6 meses' },
};

// "Jornal da semana": factos gerados a partir dos dados (sem inventar causas).
export function weeklyNews(level) {
  const rows = PRODUCTS.filter(p => p.ticker && p.minLevel <= level)
    .map(p => ({ p, ind: indicators(p.ticker) }))
    .filter(r => r.ind && r.ind.ret1w != null);
  if (!rows.length) return [];
  rows.sort((a, b) => b.ind.ret1w - a.ind.ret1w);
  const best = rows[0], worst = rows[rows.length - 1];
  const fmt = x => (x >= 0 ? '+' : '') + (x * 100).toFixed(1).replace('.', ',') + '%';
  const news = [];
  if (best.ind.ret1w > 0) news.push({ icon: best.p.icon, title: `${best.p.name} foi o que mais subiu esta semana`,
    body: level >= 3 ? `Variação de ${fmt(best.ind.ret1w)} em 5 sessões. Quando há mais pessoas a querer comprar do que a vender, o preço sobe.`
                     : 'Quando muitas pessoas querem comprar, o preço sobe.' });
  if (worst.ind.ret1w < 0) news.push({ icon: worst.p.icon, title: `${worst.p.name} foi o que mais desceu esta semana`,
    body: level >= 3 ? `Variação de ${fmt(worst.ind.ret1w)} em 5 sessões. Descidas fazem parte: o importante é o prazo do investimento.`
                     : 'Quando muitas pessoas querem vender, o preço desce. Descer faz parte.' });
  const bears = rows.filter(r => r.ind.trend === 'bear');
  if (bears.length) news.push({ icon: '🐻', title: `Urso em: ${bears.map(r => r.p.name).join(', ')}`,
    body: 'Estes estão bem abaixo do valor máximo do último ano. Para quem investe a longo prazo, isto acontece de vez em quando.' });
  const storms = rows.filter(r => r.ind.weather === 'storm');
  if (storms.length && level >= 2) news.push({ icon: '⛈️', title: `Tempestade em: ${storms.map(r => r.p.name).join(', ')}`,
    body: 'O preço tem saltado muito nos últimos meses.' });
  return news;
}
