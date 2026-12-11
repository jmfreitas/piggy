// Estado do jogo: livro de movimentos (fonte de verdade), posições, resumos,
// medalhas, espelho IBKR, exportar/importar.
import { PRODUCTS, DEFAULT_SETTINGS, STORAGE_KEY, APP_VERSION, BADGES, CONCEPTS } from './config.js';
import { priceAt, indicators } from './market.js';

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
    if (upTo && t.date > upTo) break;
    if (t.type === 'deposit') cash += t.amount;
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
  return { cash, rows, invested, total: cash + invested };
}

export function lastChange(k, pid) {
  for (let i = k.ledger.length - 1; i >= 0; i--) {
    const t = k.ledger[i];
    if (t.pid === pid && (t.type === 'invest' || t.type === 'redeem')) return t.date;
  }
  return null;
}
export function waitLeft(k, pid) {
  const lc = lastChange(k, pid);
  if (!lc) return 0;
  return Math.max(0, S.settings.waitDays - daysBetween(lc, today()));
}

function push(k, t) { k.ledger.push({ id: uid(), date: today(), ...t }); save(); return k.ledger[k.ledger.length - 1]; }

function mirror(k, type, pid, amount) {
  const p = product(pid);
  S.mirror.push({ id: uid(), kidId: k.id, kidName: k.name, date: today(), type, pid, amount: round2(amount),
    ticker: p.ticker || '—', ucits: p.ucits, status: 'pendente', note: '' });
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
  const price = priceOf(pid);
  if (!price) throw new Error('Sem preço disponível para este produto');
  const t = push(k, { type: 'invest', pid, amount, price, units: amount / price });
  mirror(k, 'comprar', pid, amount);
  return t;
}
// Simula um resgate (fração 0–1 das unidades) sem gravar.
export function quoteRedeem(k, pid, fraction) {
  const { pos } = replay(k);
  const p = pos[pid];
  if (!p || p.units <= 0) return null;
  const units = p.units * Math.min(1, Math.max(0, fraction));
  const price = priceOf(pid);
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
  const q = quoteRedeem(k, pid, fraction);
  if (!q || q.units <= 0) throw new Error('Nada para resgatar');
  const t = push(k, { type: 'redeem', pid, ...q });
  mirror(k, 'vender', pid, q.gross);
  return t;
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

// Série semanal: valor total vs dinheiro que entrou (para o gráfico).
export function history(k) {
  if (!k.ledger.length) return [];
  const start = k.ledger[0].date, end = today();
  const out = [];
  const d = new Date(start);
  while (true) {
    const iso = d.toISOString().slice(0, 10);
    const last = iso >= end;
    const date = last ? end : iso;
    let contrib = 0;
    for (const t of k.ledger) {
      if (t.date > date) break;
      if (t.type === 'deposit') contrib += t.amount;
      if (t.type === 'withdraw') contrib -= t.amount;
    }
    out.push({ date, value: round2(totalAt(k, date)), contrib: round2(contrib) });
    if (last) break;
    d.setDate(d.getDate() + 7);
  }
  return out;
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
