// Estado do jogo: livro de movimentos (fonte de verdade), posições, resumos,
// medalhas, espelho IBKR, exportar/importar.
import { PRODUCTS, DEFAULT_SETTINGS, STORAGE_KEY, APP_VERSION, BADGES, CONCEPTS } from './config.js';
import { priceAt, indicators, barOnOrAfter, lastDate } from './market.js';
import { executionTarget, sessionClosed } from './hours.js';

export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const round2 = x => Math.round(x * 100) / 100;
export const product = id => PRODUCTS.find(p => p.id === id);
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

let S = null;

function blank() {
  return { app: 'kids-money-game', version: 1, appVersion: APP_VERSION, createdAt: today(),
    settings: structuredClone(DEFAULT_SETTINGS), kids: [], activeKidId: null, mirror: [] };
}

export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    S = raw ? JSON.parse(raw) : blank();
  } catch { S = blank(); }
  S.settings = { ...structuredClone(DEFAULT_SETTINGS), ...S.settings };
  return S;
}
export function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (e) { console.warn('Não foi possível guardar', e); }
}
export const state = () => S;
export const settings = () => S.settings;
export const kid = (id = S.activeKidId) => S.kids.find(k => k.id === id) || null;

// ---------- Crianças ----------
export function addKid({ name, avatar = '🦊', level = 1 }) {
  const k = { id: uid(), name, avatar, level: Number(level), createdAt: today(), ledger: [], seen: [], goal: null };
  S.kids.push(k);
  if (!S.activeKidId) S.activeKidId = k.id;
  save();
  return k;
}
export function updateKid(id, patch) { Object.assign(kid(id), patch); save(); }
export function removeKid(id) {
  S.kids = S.kids.filter(k => k.id !== id);
  S.mirror = S.mirror.filter(m => m.kidId !== id);
  if (S.activeKidId === id) S.activeKidId = S.kids[0]?.id || null;
  save();
}
export function setActive(id) { S.activeKidId = id; save(); }

// ---------- Preços dos produtos ----------
// Índice do cofre: capitalização diária com a taxa vigente em cada período.
export function cofreIndex(date) {
  const rates = [...S.settings.cofreRates].sort((a, b) => a.from.localeCompare(b.from));
  const base = rates[0]?.from || '2000-01-01';
  let logv = 0;
  for (let i = 0; i < rates.length; i++) {
    const from = rates[i].from, to = rates[i + 1]?.from || date;
    const end = to < date ? to : date;
    if (end <= from) continue;
    logv += daysBetween(from, end) * Math.log(1 + rates[i].rate) / 365;
  }
  return Math.exp(logv) * (base ? 1 : 1);
}
export function cofreRate() {
  const rates = [...S.settings.cofreRates].sort((a, b) => a.from.localeCompare(b.from));
  return rates[rates.length - 1]?.rate ?? 0;
}
export function priceOf(pid, date = null) {
  const p = product(pid);
  if (pid === 'cofre') return cofreIndex(date || today());
  return priceAt(p.ticker, date);
}
export function feeOf(pid) {
  const o = S.settings.fees?.[pid];
  return (o ?? product(pid).fee) / 100;
}

// ---------- Livro e posições ----------
function replay(k, upTo = null) {
  let cash = 0;
  const pos = {}; // pid → { units, cost, since }
  for (const t of k.ledger) {
    if (upTo && t.date > upTo) continue; // o livro pode não estar ordenado (ordens executadas mais tarde)
    if (t.type === 'deposit') cash += t.amount;
    else if (t.type === 'order' && t.side === 'buy') cash -= t.amount; // dinheiro reservado na fila
    else if (t.type === 'withdraw') cash -= t.amount;
    else if (t.type === 'invest') {
      cash -= t.amount;
      const p = pos[t.pid] ||= { units: 0, cost: 0, since: t.date };
      if (p.units <= 1e-12) p.since = t.date;
      p.units += t.units; p.cost += t.amount;
    } else if (t.type === 'redeem') {
      cash += t.net;
      const p = pos[t.pid];
      p.cost -= t.costBasis; p.units -= t.units;
      if (p.units < 1e-9) { p.units = 0; p.cost = 0; }
    }
  }
  return { cash: round2(cash), pos };
}

export function positions(k = kid(), date = null) {
  const { cash, pos } = replay(k, date);
  const rows = [];
  for (const [pid, p] of Object.entries(pos)) {
    if (p.units <= 0) continue;
    const price = priceOf(pid, date);
    const value = price ? p.units * price : p.cost;
    rows.push({ pid, product: product(pid), units: p.units, cost: p.cost, value, gain: value - p.cost,
      gainPct: p.cost ? value / p.cost - 1 : 0, since: p.since });
  }
  rows.sort((a, b) => b.value - a.value);
  const invested = rows.reduce((a, r) => a + r.value, 0);
  const pending = pendingOrders(k).filter(o => !date || o.date <= date);
  const queued = round2(pending.filter(o => o.side === 'buy').reduce((a, o) => a + o.amount, 0));
  return { cash, rows, invested, queued, pending, total: cash + invested + queued };
}

export function lastChange(k, pid) {
  for (let i = k.ledger.length - 1; i >= 0; i--) {
    const t = k.ledger[i];
    if (t.pid === pid && (t.type === 'invest' || t.type === 'redeem' || t.type === 'order')) return t.placedDate || t.date;
  }
  return null;
}
export function waitLeft(k, pid) {
  const lc = lastChange(k, pid);
  if (!lc) return 0;
  return Math.max(0, S.settings.waitDays - daysBetween(lc, today()));
}

function push(k, t) { k.ledger.push({ id: uid(), date: today(), ...t }); save(); return k.ledger[k.ledger.length - 1]; }

function mirror(k, type, pid, amount, extra = {}) {
  const p = product(pid);
  S.mirror.push({ id: uid(), kidId: k.id, kidName: k.name, date: today(), type, pid, amount: round2(amount),
    ticker: p.ticker || '—', ucits: p.ucits, status: 'pendente', note: '', ...extra });
  save();
}

export function deposit(k, amount, note = 'Semanada') {
  amount = round2(Number(amount));
  if (!(amount > 0)) throw new Error('Valor inválido');
  return push(k, { type: 'deposit', amount, note });
}
export function withdraw(k, amount, note = 'Gastar') {
  amount = round2(Number(amount));
  const { cash } = positions(k);
  if (!(amount > 0) || amount > cash + 1e-9) throw new Error('Não há dinheiro suficiente na carteira');
  return push(k, { type: 'withdraw', amount, note });
}
export function invest(k, pid, amount, { force = false } = {}) {
  amount = round2(Number(amount));
  const { cash } = positions(k);
  if (!(amount > 0)) throw new Error('Valor inválido');
  if (amount > cash + 1e-9) throw new Error('Não há dinheiro suficiente na carteira');
  if (!force && waitLeft(k, pid) > 0) throw new Error('Ainda é cedo para mexer neste investimento');
  if (hasPending(k, pid)) throw new Error('Já tens uma ordem na fila para este investimento');
  if (pid === 'cofre') { // depósito bancário: imediato, sem horário de bolsa
    const price = priceOf(pid);
    const t = push(k, { type: 'invest', pid, amount, price, units: amount / price });
    mirror(k, 'comprar', pid, amount);
    return t;
  }
  if (!priceOf(pid)) throw new Error('Sem preço disponível para este produto');
  const target = executionTarget();
  const t = push(k, { type: 'order', side: 'buy', pid, amount, placedAt: new Date().toISOString(), placedDate: today(), target });
  mirror(k, 'comprar', pid, amount, { orderId: t.id, exec: target });
  settleOrders(k);
  return t;
}
// Simula um resgate (fração 0–1 das unidades) sem gravar.
export function quoteRedeem(k, pid, fraction, atPrice = null) {
  const { pos } = replay(k);
  const p = pos[pid];
  if (!p || p.units <= 0) return null;
  const units = p.units * Math.min(1, Math.max(0, fraction));
  const price = atPrice ?? priceOf(pid);
  const gross = units * price;
  const costBasis = p.cost * (units / p.units);
  const gain = gross - costBasis;
  const fee = gross * feeOf(pid);
  const tax = Math.max(0, gain - fee) * S.settings.taxRate;
  const net = gross - fee - tax;
  return { units, price, gross: round2(gross), costBasis: round2(costBasis), gain: round2(gain),
    fee: round2(fee), tax: round2(tax), net: round2(net) };
}
export function redeem(k, pid, fraction, { force = false } = {}) {
  if (!force && waitLeft(k, pid) > 0) throw new Error('Ainda é cedo para mexer neste investimento');
  if (hasPending(k, pid)) throw new Error('Já tens uma ordem na fila para este investimento');
  const q = quoteRedeem(k, pid, fraction);
  if (!q || q.units <= 0) throw new Error('Nada para resgatar');
  if (pid === 'cofre') {
    const t = push(k, { type: 'redeem', pid, ...q });
    mirror(k, 'vender', pid, q.gross);
    return t;
  }
  const target = executionTarget();
  const t = push(k, { type: 'order', side: 'sell', pid, fraction, estimate: q.gross, placedAt: new Date().toISOString(), placedDate: today(), target });
  mirror(k, 'vender', pid, q.gross, { orderId: t.id, exec: target, estimate: true });
  settleOrders(k);
  return t;
}

// ---------- Ordens (fila até a bolsa executar) ----------
export const executionPreview = () => executionTarget();
export function pendingOrders(k = kid()) { return k.ledger.filter(t => t.type === 'order'); }
export function hasPending(k, pid) { return k.ledger.some(t => t.type === 'order' && t.pid === pid); }

// Executa as ordens cujo preço já existe nos dados. Devolve as ordens executadas.
export function settleOrders(k) {
  const done = [];
  for (const t of k.ledger) {
    if (t.type !== 'order') continue;
    const p = product(t.pid);
    const bar = barOnOrAfter(p.ticker, t.target.date);
    if (!bar) continue; // ainda sem preço: fica na fila
    if (!sessionClosed(bar.d)) continue; // barra de hoje com a bolsa aberta: o fecho ainda não é final
    // Se a sessão alvo não existiu (feriado não previsto), usa a abertura da seguinte.
    const at = bar.d === t.target.date ? t.target.at : 'open';
    const price = at === 'open' ? bar.o : bar.c;
    const base = { id: t.id, date: bar.d, pid: t.pid, placedAt: t.placedAt, placedDate: t.placedDate, exec: { date: bar.d, at } };
    let filled;
    if (t.side === 'buy') {
      filled = { ...base, type: 'invest', amount: t.amount, price, units: t.amount / price };
    } else {
      t.type = 'hold'; // fora da conta enquanto se calcula
      const q = quoteRedeem(k, t.pid, t.fraction, price);
      filled = q && q.units > 0 ? { ...base, type: 'redeem', ...q } : { ...base, type: 'cancelled', note: 'Nada para vender' };
    }
    Object.keys(t).forEach(key => delete t[key]);
    Object.assign(t, filled);
    const m = S.mirror.find(x => x.orderId === t.id);
    if (m) { m.exec = filled.exec; if (filled.type === 'redeem') { m.amount = filled.gross; m.estimate = false; } }
    done.push(t);
  }
  if (done.length) save();
  return done;
}
export function settleAll() {
  const out = {};
  for (const k of S.kids) { const d = settleOrders(k); if (d.length) out[k.id] = d; }
  return out;
}
export function cancelOrder(k, id) {
  const i = k.ledger.findIndex(t => t.id === id && t.type === 'order');
  if (i < 0) throw new Error('Ordem já executada');
  k.ledger.splice(i, 1);
  const m = S.mirror.find(x => x.orderId === id);
  if (m) m.status = 'cancelada';
  save();
}

// ---------- Entradas e saídas de um produto ----------
// Cada compra é uma "entrada". Os resgates usam o custo médio: tiram a mesma fração de todas
// as entradas que existiam nessa altura. Devolve as entradas (com o que resta de cada uma),
// as saídas (resgates) e as ordens ainda na fila.
export function productHistory(k, pid) {
  const txs = k.ledger.filter(t => t.pid === pid && (t.type === 'invest' || t.type === 'redeem'))
    .map((t, i) => ({ t, i })).sort((a, b) => a.t.date.localeCompare(b.t.date) || a.i - b.i).map(x => x.t);
  const lots = [], exits = [];
  let units = 0;
  for (const t of txs) {
    if (t.type === 'invest') {
      lots.push({ id: t.id, date: t.date, placedDate: t.placedDate || t.date, exec: t.exec || null, amount: t.amount, price: t.price, units: t.units, left: 1 });
      units += t.units;
    } else {
      const f = units > 0 ? Math.min(1, t.units / units) : 1;
      for (const l of lots) l.left *= (1 - f);
      units -= t.units; if (units < 1e-9) units = 0;
      exits.push({ id: t.id, date: t.date, placedDate: t.placedDate || t.date, exec: t.exec || null, price: t.price, fraction: f,
        gross: t.gross, costBasis: t.costBasis, gain: t.gain, fee: t.fee, tax: t.tax, net: t.net });
    }
  }
  const now = priceOf(pid);
  for (const l of lots) {
    l.cost = l.amount * l.left;
    l.value = now ? l.units * l.left * now : l.cost;
    l.gain = l.value - l.cost;
    l.gainPct = l.price && now ? now / l.price - 1 : 0;
  }
  return { lots: lots.reverse(), exits: exits.reverse(), pending: k.ledger.filter(t => t.type === 'order' && t.pid === pid) };
}

// ---------- Resumos ----------
export function totalAt(k, date) { return positions(k, date).total; }

export function summary(k, from = null, to = null) {
  to = to || today();
  const startValue = from ? totalAt(k, prevDay(from)) : 0;
  const endValue = totalAt(k, to);
  const s = { deposits: 0, withdrawals: 0, invested: 0, redeemedGross: 0, redeemedNet: 0, fees: 0, taxes: 0,
    realizedGain: 0, ops: 0, startValue, endValue };
  for (const t of k.ledger) {
    if ((from && t.date < from) || t.date > to) continue;
    if (t.type === 'deposit') s.deposits += t.amount;
    if (t.type === 'withdraw') s.withdrawals += t.amount;
    if (t.type === 'invest') { s.invested += t.amount; s.ops++; }
    if (t.type === 'redeem') { s.redeemedGross += t.gross; s.redeemedNet += t.net; s.fees += t.fee; s.taxes += t.tax; s.realizedGain += t.gain; s.ops++; }
  }
  s.result = endValue - startValue - (s.deposits - s.withdrawals); // ganho/perda total no período (já líquido de custos e impostos)
  for (const key of Object.keys(s)) s[key] = round2(s[key]);
  return s;
}
function prevDay(d) { const x = new Date(d); x.setDate(x.getDate() - 1); return x.toISOString().slice(0, 10); }

export function years(k) {
  const ys = new Set(k.ledger.map(t => t.date.slice(0, 4)));
  ys.add(today().slice(0, 4));
  return [...ys].sort().reverse();
}

// Série semanal do património (para o gráfico): carteira, cofre, investimentos (custo e valor)
// e dinheiro que entrou. O último ponto é sempre hoje.
export function history(k) {
  if (!k.ledger.length) return [];
  const start = k.ledger.reduce((m, t) => t.date < m ? t.date : m, k.ledger[0].date), end = today();
  const out = [];
  const d = new Date(start + 'T12:00:00Z');
  while (true) {
    const iso = d.toISOString().slice(0, 10);
    const date = iso >= end ? end : iso;
    const P = positions(k, date);
    let contrib = 0;
    for (const t of k.ledger) {
      if (t.date > date) continue;
      if (t.type === 'deposit') contrib += t.amount;
      if (t.type === 'withdraw') contrib -= t.amount;
    }
    const cofre = P.rows.find(r => r.pid === 'cofre');
    const inv = P.rows.filter(r => r.pid !== 'cofre');
    const invCost = inv.reduce((a, r) => a + r.cost, 0), invValue = inv.reduce((a, r) => a + r.value, 0);
    out.push({ date, cash: round2(P.cash + P.queued), cofre: round2(cofre?.value || 0), invCost: round2(invCost),
      invValue: round2(invValue), value: round2(P.total), contrib: round2(contrib) });
    if (date === end) break;
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return out;
}

// ---------- Migrações ----------
// v0.3: Tecnologia passou de QQQ para XLK. Ajusta as unidades para manter o valor atual.
export function migrate() {
  S.migrations ||= {};
  if (S.migrations.techXLK) return false;
  const has = S.kids.some(k => k.ledger.some(t => t.pid === 'tecnologia' && t.units));
  if (!has) { S.migrations.techXLK = today(); save(); return false; }
  const d = lastDate('XLK');
  const q = d && priceAt('QQQ', d), x = d && priceAt('XLK', d); // mesma data para os dois
  if (!q || !x) return false; // espera até haver dados dos dois
  const f = q / x;
  for (const k of S.kids) for (const t of k.ledger) {
    if (t.pid !== 'tecnologia' || !t.units) continue;
    t.units *= f; if (t.price) t.price /= f;
  }
  S.migrations.techXLK = today();
  save();
  return true;
}

// ---------- Medalhas ----------
export function badges(k) {
  const got = new Set();
  if (k.ledger.filter(t => t.type === 'deposit').length >= 5) got.add('poupador');
  const { rows } = positions(k);
  if (rows.length >= 3) got.add('diversificado');
  const t0 = today();
  if (rows.some(r => daysBetween(r.since, t0) >= 90)) got.add('paciente');
  if (rows.some(r => daysBetween(r.since, t0) >= 365)) got.add('arvore');
  if ((k.seen || []).length >= 5) got.add('curioso');
  // Cabeça fria: manteve posição que chegou a estar ≥10% abaixo do custo e não resgatou nessa altura.
  for (const r of rows) {
    if (!r.product.ticker) continue;
    const ind = indicators(r.product.ticker);
    if (ind && r.gainPct <= -0.10) { got.add('calmo'); break; }
    const minPrice = minSince(r.product.ticker, r.since);
    if (minPrice && r.units * minPrice <= r.cost * 0.9) { got.add('calmo'); break; }
  }
  return BADGES.map(b => ({ ...b, got: got.has(b.id) }));
}
function minSince(ticker, since) {
  let m = Infinity, d = new Date(since);
  const end = new Date(today());
  while (d <= end) { const p = priceAt(ticker, d.toISOString().slice(0, 10)); if (p && p < m) m = p; d.setDate(d.getDate() + 7); }
  return isFinite(m) ? m : null;
}

// ---------- Cartões Aprende ----------
export function markSeen(k, id) { k.seen ||= []; if (!k.seen.includes(id)) { k.seen.push(id); save(); return true; } return false; }
export function conceptsFor(trigger, k) {
  return CONCEPTS.filter(c => c.trigger === trigger && c.minLevel <= k.level && !(k.seen || []).includes(c.id));
}

// ---------- Espelho IBKR ----------
export function setMirrorStatus(id, status, note) {
  const m = S.mirror.find(x => x.id === id);
  if (m) { m.status = status; if (note != null) m.note = note; save(); }
}
export function mirrorCSV() {
  const head = ['data', 'crianca', 'operacao', 'produto', 'ticker_ref', 'sugestao_ucits', 'valor', 'estado', 'nota'];
  const rows = S.mirror.map(m => [m.date, m.kidName, m.type, product(m.pid).name, m.ticker, m.ucits, m.amount, m.status, m.note]);
  return [head, ...rows].map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
}

// ---------- Definições ----------
export function updateSettings(patch) { Object.assign(S.settings, patch); save(); }
export function setCofreRate(rate) {
  const t = today();
  const rates = S.settings.cofreRates.filter(r => r.from !== t);
  rates.push({ from: t, rate });
  S.settings.cofreRates = rates;
  save();
}

// ---------- Exportar / importar ----------
export function exportJSON() {
  return JSON.stringify({ ...S, exportedAt: new Date().toISOString(), appVersion: APP_VERSION }, null, 2);
}
export function importJSON(text) {
  const data = JSON.parse(text);
  if (data.app !== 'kids-money-game' || !Array.isArray(data.kids)) throw new Error('Ficheiro não reconhecido');
  S = { ...blank(), ...data, settings: { ...structuredClone(DEFAULT_SETTINGS), ...data.settings } };
  save();
  return S;
}
export function resetAll() { S = blank(); save(); }
