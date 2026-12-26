// Mealheiro Mágico — interface.
import { PRODUCTS, INDICES, LEVELS, RISK, HORIZON, CONCEPTS, GROUPS, feeColor, APP_VERSION } from './config.js';
import { loadMarket, marketDate, market, indicators, seriesSlice, TREND_INFO, ARROW_INFO, WEATHER_INFO, weeklyNews } from './market.js';
import * as G from './state.js';
import { sparkline, allocationBar, patrimonyChart } from './charts.js';
import { marketStatus, friendlyWhen, lastClosedSession } from './hours.js';
import * as I from './install.js';

const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EUR = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
const EUR0 = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const money = (v, compact) => (compact ? EUR0 : EUR).format(v || 0);
const pctf = (x, d = 1) => x == null ? '—' : (x >= 0 ? '+' : '') + (x * 100).toFixed(d).replace('.', ',') + '%';
const datePT = d => d ? d.split('-').reverse().join('/') : '—';
let parentUnlocked = false;

// ---------- Voz ----------
function speak(text) {
  if (!G.settings().voice || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ''));
  u.lang = 'pt-PT'; u.rate = 0.95;
  const v = speechSynthesis.getVoices().find(v => v.lang === 'pt-PT') || speechSynthesis.getVoices().find(v => v.lang.startsWith('pt'));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const speakBtn = text => `<button class="speak" data-say="${esc(text)}" aria-label="Ouvir">🔊</button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (b) { e.stopPropagation(); speak(b.dataset.say); }
  const c = e.target.closest('[data-concept]');
  if (c) { e.stopPropagation(); showConcept(c.dataset.concept); }
}, true);

// ---------- UI helpers ----------
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }
function modal(html, onReady) {
  const d = $('#modal'); $('#modalBody').innerHTML = html;
  if (!d.open) d.showModal();
  d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close());
  onReady && onReady(d);
  return d;
}
const level = () => G.kid()?.level || 1;

function riskBadge(p, lvl = level()) {
  const r = RISK[p.risk];
  const dots = '●'.repeat(r.dots) + '○'.repeat(4 - r.dots);
  if (lvl === 1) return `<button class="badge l1" data-concept="risco" title="${r.label}"><span class="dot" style="background:${r.color};width:20px;height:20px"></span><span class="risk-dots" style="color:${r.color}">${dots}</span></button>`;
  return `<button class="badge" data-concept="risco"><span class="dot" style="background:${r.color}"></span>${r.label}</button>`;
}
function horizonBadge(p, lvl = level()) {
  const h = HORIZON[p.horizon];
  if (lvl === 1) return `<button class="badge l1" data-concept="prazo" title="${h.kid}">${h.icon}</button>`;
  return `<button class="badge" data-concept="prazo">${h.icon} ${lvl >= 3 ? h.label + ' <span class="muted">(' + h.hint + ')</span>' : h.kid}</button>`;
}
function costBadge(p, lvl = level()) {
  if (lvl === 1) return '';
  const fee = G.feeOf(p.id) * 100, fc = feeColor(fee);
  const tax = (G.settings().taxRate * 100).toFixed(0);
  if (lvl === 2) return `<button class="badge" data-concept="custos"><span class="dot" style="background:${fc.color}"></span>${fc.label}</button>`;
  return `<button class="badge" data-concept="custos"><span class="dot" style="background:${fc.color}"></span>Resgate ${fee.toFixed(2).replace('.', ',')}%</button>
          <button class="badge" data-concept="impostos">🏛️ Imposto ${tax}% do ganho</button>`;
}
function marketBadges(p, lvl = level()) {
  if (!p.ticker) return lvl >= 2 ? `<span class="badge">☀️ Nunca desce · ${(G.cofreRate() * 100).toFixed(2).replace('.', ',')}% ao ano</span>` : '<span class="badge l1">☀️</span>';
  const ind = indicators(p.ticker);
  if (!ind) return '<span class="badge">sem dados</span>';
  const t = TREND_INFO[ind.trend], a = ARROW_INFO[ind.arrow], w = WEATHER_INFO[ind.weather];
  if (lvl === 1) return `<span class="badge l1" title="${t.text}">${t.icon}</span><span class="badge l1" title="${w.label}">${w.icon}</span>`;
  let s = `<button class="badge" data-concept="tendencia">${t.icon} ${t.text}</button><button class="badge" data-concept="volatilidade">${w.icon} ${w.label}</button>`;
  if (lvl >= 3) s += `<span class="badge">${a.icon} 1 mês ${pctf(ind.ret1m)}</span><span class="badge">6 meses ${pctf(ind.ret6m)}</span><span class="badge">Volatilidade ${(ind.vol * 100).toFixed(0)}%</span>`;
  return s;
}
const availableProducts = (lvl = level()) => PRODUCTS.filter(p => p.minLevel <= lvl);
const USD = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'USD' });
const usd = v => v == null ? '—' : USD.format(v);
// Referência + preço atual de mercado (discreto). Nível 1: só a seta do dia.
function quoteHTML(p, lvl = level()) {
  if (!p.ticker) return '';
  const ind = indicators(p.ticker);
  if (!ind) return '';
  const d = ind.ret1d ?? 0, arrow = d > 0.0005 ? '▲' : d < -0.0005 ? '▼' : '•';
  const cls = d > 0.0005 ? 'up' : d < -0.0005 ? 'down' : 'muted';
  if (lvl === 1) return ` <span class="${cls}" title="No último dia">${arrow}</span>`;
  return ` · <button class="qbtn" data-concept="preco"><b>${usd(ind.last)}</b></button> <span class="muted">fecho ${datePT(ind.date).slice(0, 5)}</span> <span class="${cls}">${arrow} ${pctf(d)}</span>`;
}
const refLine = (p, lvl = level()) => `<div class="ref">ref. ${p.ticker ? `<b>${esc(p.ticker)}</b> · ${esc(p.refName)}${quoteHTML(p, lvl)}` : esc(p.refName)}</div>`;
const execLabel = e => e ? (e.at === 'open' ? 'abertura' : 'fecho') : '';
const unlocksHTML = lvl => `<div class="lvl-unlocks">${PRODUCTS.filter(p => p.minLevel === lvl).map(p => `<span>${p.icon} ${esc(p.name)}</span>`).join('')}</div>`;

// ---------- Horário da bolsa e ordens ----------
function marketChip(lvl = level()) {
  const st = marketStatus();
  if (lvl === 1) return st.open
    ? `<button class="badge l1 mkt" data-concept="bolsa" title="Bolsa acordada">🌞 <small>aberta</small></button>`
    : `<button class="badge l1 mkt" data-concept="bolsa" title="Bolsa a dormir">🌙 <small>fechada</small></button>`;
  return st.open
    ? `<button class="badge mkt" data-concept="bolsa">🟢 Bolsa aberta · fecha ${friendlyWhen(st.closesAt)}${st.early ? ' (dia curto)' : ''}</button>`
    : `<button class="badge mkt" data-concept="bolsa">🔴 Bolsa fechada · abre ${friendlyWhen(st.opensAt)}</button>`;
}
function execText(target, lvl = level()) {
  const w = friendlyWhen(target.when);
  if (lvl === 1) return target.at === 'open' ? `🌙 quando a bolsa acordar (${w})` : `🌞 quando a bolsa fechar (${w})`;
  return target.at === 'open' ? `na abertura da bolsa, ${w}` : `ao preço de fecho, ${w}`;
}
function orderLine(k, o, lvl) {
  const p = G.product(o.pid);
  const what = o.side === 'buy' ? `🟢 Pôr ${money(o.amount)}` : `↩️ Resgatar ${o.fraction >= 1 ? 'tudo' : Math.round(o.fraction * 100) + '%'}${lvl >= 2 ? ` (~${money(o.estimate)})` : ''}`;
  const late = new Date(o.target.when) < new Date();
  return `<div class="pos" style="cursor:default"><div class="icon-l">${p.icon}</div><div class="info"><b>${what}</b> · ${esc(p.name)}
    <div class="small muted">⏳ ${late ? `à espera dos preços de ${datePT(o.target.date)}${lvl >= 2 && marketDate() ? ` · os preços mais recentes são de ${datePT(marketDate())}` : ''}` : execText(o.target, lvl)}</div></div>
    <button class="btn secondary" data-cancel="${o.id}">✖ Cancelar</button></div>`;
}
function bindCancel(k) {
  view.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => {
    try { G.cancelOrder(k, b.dataset.cancel); toast('Ordem cancelada'); route(); } catch (e) { toast(e.message); }
  });
}
function orderPlaced(t, lvl) {
  if (t.type !== 'order') return false;
  toast(`⏳ Ordem na fila: ${execText(t.target, lvl)}`);
  learnOn('order');
  return true;
}

// ---------- Cartões Aprende ----------
function conceptHTML(c, lvl) {
  return `<div class="concept"><div class="icon-xl">${c.icon}</div><div><h3>${esc(c.title)}</h3><p>${esc(c.text[lvl - 1])}</p></div></div>`;
}
function showConcept(id) {
  const c = CONCEPTS.find(x => x.id === id), k = G.kid();
  if (!c) return;
  const lvl = Math.max(level(), 1);
  if (k) G.markSeen(k, id);
  modal(`${conceptHTML(c, lvl)}<div class="btn-row">${speakBtn(c.title + '. ' + c.text[lvl - 1])}<button class="btn" data-close>Percebi 👍</button></div>`);
  if (lvl === 1) speak(c.text[0]);
}
// Mostra (uma vez) os cartões ligados a um acontecimento.
function learnOn(trigger) {
  const k = G.kid(); if (!k) return;
  const list = G.conceptsFor(trigger, k);
  if (list.length) setTimeout(() => showConcept(list[0].id), 350);
}

// ---------- Topo ----------
function renderTop() {
  const k = G.kid();
  const lvl = level();
  document.body.className = 'lvl' + lvl;
  $('#kidSwitch').innerHTML = k ? `<span class="av">${k.avatar}</span><span><b>${esc(k.name)}</b><br><small class="muted">${LEVELS[lvl].icon} ${LEVELS[lvl].name}</small></span>` : '<span class="av">👋</span><b>Olá!</b>';
  $('#topTotal').innerHTML = k ? `${money(G.positions(k).total)}<small>tudo o que tens</small>` : '';
  renderBanner();
}
let updateReady = false;
function renderBanner() {
  const m = market();
  const b = $('#banner');
  const parts = [];
  if (updateReady) parts.push(`<div class="bar update">✨ Há uma versão nova do Mealheiro. <button class="btn" id="doUpdate">Atualizar</button></div>`);
  const st = I.installState();
  if (!updateReady && (st === 'prompt' || st === 'ios') && !I.bannerDismissed()) {
    parts.push(`<div class="bar install">📲 ${st === 'prompt' ? 'Instala o Mealheiro no ecrã principal: abre num toque e funciona sem internet.' : 'Põe o Mealheiro no ecrã principal: toca em <b>Partilhar</b> ⬆️ e depois em <b>Adicionar ao ecrã principal</b> ➕.'}
      ${st === 'prompt' ? '<button class="btn" id="doInstall">Instalar</button>' : ''}<button class="x" id="noInstall" aria-label="Fechar">✖</button></div>`);
  }
  if (dataBehind()) parts.push(`<div class="warn">⏳ Os preços mais recentes são de ${datePT(marketDate())}. Ainda não chegou a atualização da última sessão da bolsa (${datePT(lastClosedSession(new Date(), 240))}).</div>`);
  if (m?.meta?.demo) parts.push(`<div class="warn">⚠️ Dados de mercado de demonstração (simulados). Ativa a atualização automática para usar preços reais.</div>`);
  else if (m?.meta?.error) parts.push(`<div class="warn">⚠️ Não foi possível atualizar os preços. A usar os últimos guardados.</div>`);
  b.innerHTML = parts.join('');
  const u = $('#doUpdate'); if (u) u.onclick = () => { u.disabled = true; u.textContent = 'A atualizar…'; I.applyUpdate(); };
  const i = $('#doInstall'); if (i) i.onclick = doInstall;
  const n = $('#noInstall'); if (n) n.onclick = () => I.dismissBanner();
}
// Os dados estão atrasados? (última sessão fechada há mais de 4 h e ainda não está nos dados)
function dataBehind() {
  const d = marketDate();
  return !!d && !market()?.meta?.demo && d < lastClosedSession(new Date(), 240);
}
// Voltar a buscar preços quando a app volta ao ecrã (as apps instaladas ficam dias abertas em segundo plano).
let lastRefresh = Date.now();
async function refreshMarket(force = false) {
  if (!force && Date.now() - lastRefresh < 5 * 60000) return;
  lastRefresh = Date.now();
  const before = marketDate();
  await loadMarket(G.settings().dataUrl);
  const filled = G.settleAll();
  const mine = filled[G.state().activeKidId];
  const dialogOpen = $('#modal').open;
  if (!dialogOpen && (mine || marketDate() !== before)) route(); else renderBanner();
  if (mine) toast(`✅ ${mine.length === 1 ? 'A tua ordem foi executada' : mine.length + ' ordens executadas'}`);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshMarket(); });
setInterval(() => { if (document.visibilityState === 'visible') refreshMarket(); }, 15 * 60000);

async function doInstall() {
  const r = await I.promptInstall();
  if (r === 'accepted') toast('📲 A instalar… procura o 🐷 no ecrã principal');
  else if (r === 'unavailable') installHelp();
}
function installCardHTML() {
  const st = I.installState();
  const body = {
    installed: '<p>✅ Já estás a usar a app instalada.</p>',
    prompt: '<p>Instala para abrir num toque, em ecrã inteiro e sem internet.</p><div class="btn-row"><button class="btn" id="pInstall">📲 Instalar app</button></div>',
    ios: `<ol class="steps"><li>Abre esta página no <b>Safari</b>.</li><li>Toca em <b>Partilhar</b> <span class="kbd">⬆️</span> (em baixo no iPhone, em cima no iPad).</li>
      <li>Escolhe <b>Adicionar ao ecrã principal</b> <span class="kbd">➕</span> e confirma em <b>Adicionar</b>.</li></ol>`,
    manual: `<p>No menu do browser, procura <b>Instalar app</b> ou <b>Adicionar ao ecrã principal</b>.</p>
      <p class="small muted">Chrome e Edge (computador e Android) mostram um botão aqui quando a instalação está disponível. No Firefox para computador não há instalação de apps.</p>`,
  }[st];
  return `<div class="card" id="installCard"><h3>📲 Instalar no ecrã principal</h3>${body}
    ${st !== 'installed' ? '<p class="small muted">Os dados ficam guardados no dispositivo onde jogas. A app instalada pode começar vazia: nesse caso, usa <b>Importar jogo</b> com uma cópia exportada.</p>' : ''}</div>`;
}
function bindInstallCard() { const b = $('#pInstall'); if (b) b.onclick = doInstall; }
function installHelp() {
  modal(`<h2>📲 Instalar o Mealheiro</h2>${installCardHTML().replace('<div class="card" id="installCard">', '<div>')}<div class="btn-row"><button class="btn" data-close>OK</button></div>`);
}
$('#kidSwitch').onclick = () => {
  const S = G.state();
  if (!S.kids.length) { location.hash = '#/pais'; return; }
  modal(`<h2>Quem está a jogar?</h2><div class="grid">${S.kids.map(k => `<button class="btn secondary block" data-kid="${k.id}"><span style="font-size:30px">${k.avatar}</span> ${esc(k.name)}</button>`).join('')}</div>
    <div class="btn-row"><button class="btn ghost" data-close>Fechar</button></div>`, d => {
    d.querySelectorAll('[data-kid]').forEach(b => b.onclick = () => { G.setActive(b.dataset.kid); d.close(); route(); });
  });
};

// ---------- Ecrãs ----------
function needKid() {
  const empty = !G.state().kids.length;
  view.innerHTML = `<div class="card" style="text-align:center"><div class="icon-xl">🐷✨</div><h2>Bem-vindo ao Mealheiro Mágico</h2>
    <p>Um adulto precisa de criar o primeiro jogador e um código secreto.</p>
    <div class="btn-row" style="justify-content:center"><a class="btn" href="#/pais">🔒 Área dos pais</a>
    ${empty ? '<label class="btn secondary">⬆️ Já tenho um jogo guardado<input type="file" id="wImp" accept="application/json,.json" hidden></label>' : ''}</div>
    ${empty ? '<p class="small muted">Instalaste a app num dispositivo novo? Importa a cópia que exportaste na área dos pais.</p>' : ''}</div>
    ${I.installState() !== 'installed' ? installCardHTML() : ''}`;
  bindInstallCard();
  const imp = $('#wImp');
  if (imp) imp.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { G.importJSON(await f.text()); G.settleAll(); toast('Jogo importado ✔'); route(); } catch (err) { toast('Erro: ' + err.message); }
  };
}

function homeView() {
  const k = G.kid(); if (!k) return needKid();
  const lvl = k.level;
  const P = G.positions(k);
  const rows = P.rows.map(r => {
    const cls = r.gain >= 0 ? 'up' : 'down';
    return `<div class="pos" data-go="#/produto/${r.pid}"><div class="icon-l">${r.product.icon}</div>
      <div class="info"><b>${esc(r.product.name)}</b><div class="small muted hide-l1">desde ${datePT(r.since)} · puseste ${money(r.cost)}</div></div>
      <div class="val">${money(r.value)}<div class="small ${cls}">${r.gain >= 0 ? '▲' : '▼'} ${money(Math.abs(r.gain))}${lvl >= 3 ? ' (' + pctf(r.gainPct) + ')' : ''}</div></div></div>`;
  }).join('');
  view.innerHTML = `
    <div class="card"><div class="row between"><div class="row"><div class="icon-xl">👛</div><div><h2>Carteira</h2>
      <div class="small muted hide-l1">Dinheiro pronto a usar. Aqui não cresce.</div></div></div>
      <div class="row">${speakBtn(`Tens ${P.cash.toFixed(2).replace('.', ' euros e ')} cêntimos na carteira.`)}<div class="big-num">${money(P.cash)}</div></div></div>
      <div class="btn-row"><a class="btn" href="#/investir">🌱 Investir</a><button class="btn secondary" id="spend">🛍️ Gastar</button>
      <button class="btn secondary" data-concept="corrente">❓</button></div></div>
    ${P.pending.length ? `<div class="card"><div class="row between"><h2>⏳ Na fila</h2>${marketChip(lvl)}</div>
      <p class="small muted hide-l1">Estas ordens esperam pela bolsa. Ainda as podes cancelar.</p>
      ${P.pending.map(o => orderLine(k, o, lvl)).join('')}</div>` : ''}
    <div class="card"><div class="row between"><h2>🌳 Os meus investimentos</h2><div class="big-num" style="font-size:24px">${money(P.invested)}</div></div>
      ${rows || `<p class="muted">Ainda não investiste. Escolhe onde o teu dinheiro vai crescer! 🌱</p>`}</div>
    ${k.goal ? goalCard(k, P) : ''}`;
  view.querySelectorAll('[data-go]').forEach(el => el.onclick = () => location.hash = el.dataset.go);
  bindCancel(k);
  if (k.ledger.some(t => t.type === 'deposit')) learnOn('deposit');
  $('#spend').onclick = () => amountPicker({ title: '🛍️ Gastar', max: P.cash, cta: 'Gastar', onOk: v => {
    try { G.withdraw(k, v); toast(`Gastaste ${money(v)}`); route(); } catch (e) { toast(e.message); } } });
}
function goalCard(k, P) {
  const pct = Math.min(1, P.total / k.goal.amount);
  return `<div class="card"><div class="row between"><h3>🎯 ${esc(k.goal.name)}</h3><b>${money(P.total)} / ${money(k.goal.amount)}</b></div>
    <div class="alloc"><div class="seg" style="flex:${pct} 0 0;background:var(--good)"></div><div class="seg" style="flex:${1 - pct} 0 0;background:var(--surface-2)"></div></div></div>`;
}

function investView() {
  const k = G.kid(); if (!k) return needKid();
  const lvl = k.level;
  const card = p => {
    const spark = p.ticker && lvl >= 2 ? sparkline(seriesSlice(p.ticker, 126)) : '';
    const say = `${p.name}. ${p.kidText} ${RISK[p.risk].label}. ${HORIZON[p.horizon].kid}.`;
    return `<div class="card prod" style="--pc:${p.color}" data-go="#/produto/${p.id}">
      <div class="prod-head"><div class="icon-xl">${p.icon}</div><div style="flex:1"><div class="name">${esc(p.name)}</div>
      <div class="small muted hide-l1">${esc(lvl >= 3 ? p.full : p.kidText)}</div>${refLine(p, lvl)}</div>${lvl === 1 ? speakBtn(say) : ''}</div>
      <div class="badges">${riskBadge(p, lvl)}${horizonBadge(p, lvl)}${costBadge(p, lvl)}</div>
      <div class="badges">${marketBadges(p, lvl)}</div>${spark ? `<div>${spark} <span class="small muted">6 meses</span></div>` : ''}</div>`;
  };
  const avail = availableProducts(lvl);
  const groups = GROUPS.map(g => {
    const ps = avail.filter(p => p.group === g.id);
    if (!ps.length) return '';
    return `<h3 class="group-h"><span class="sw" style="background:${g.color}"></span>${g.icon} ${esc(g.name)}</h3><div class="grid">${ps.map(card).join('')}</div>`;
  }).join('');
  const next = Object.values(LEVELS).filter(l => l.id > lvl).map(l =>
    `<div class="card locked"><b>🔒 No nível ${l.icon} ${l.name}</b> <span class="small muted">(${l.ages} anos)</span>${unlocksHTML(l.id)}</div>`).join('');
  view.innerHTML = `<div class="row between"><h2>🌱 Onde vai viver o teu dinheiro?</h2>${speakBtn('Onde vai viver o teu dinheiro? Toca num para saber mais.')}</div>
    <div class="badges" style="margin-bottom:10px">${marketChip(lvl)}</div>
    <p class="muted hide-l1">Toca num investimento para ver mais e escolher quanto pôr.</p>${groups}
    ${next ? `<h3 class="group-h">✨ Ainda por desbloquear</h3>${next}` : ''}`;
  view.querySelectorAll('[data-go]').forEach(el => el.onclick = () => location.hash = el.dataset.go);
  if (lvl >= 2) learnOn('level2');
}

function productView(pid) {
  const k = G.kid(); if (!k) return needKid();
  const p = G.product(pid); if (!p) return homeView();
  const lvl = k.level;
  const P = G.positions(k);
  const pos = P.rows.find(r => r.pid === pid);
  const wait = G.waitLeft(k, pid);
  const pend = P.pending.find(o => o.pid === pid);
  const ind = p.ticker ? indicators(p.ticker) : null;
  const H = G.productHistory(k, pid);
  const marks = p.ticker ? [...H.lots.map(l => ({ date: l.date, price: l.price, kind: 'in', label: `Entrada ${datePT(l.date)}: ${money(l.amount)} a ${usd(l.price)}` })),
    ...H.exits.map(x => ({ date: x.date, price: x.price, kind: 'out', label: `Resgate ${datePT(x.date)}: ${money(x.net)} a ${usd(x.price)}` }))] : [];
  const chart = p.ticker && lvl >= 2 ? `<div class="card"><h3>Últimos 12 meses</h3>${sparkline(seriesSlice(p.ticker, 252), { w: 600, h: 130, marks })}
    <div class="small muted">Preço de referência: ${esc(p.ticker)} · último fecho ${datePT(ind?.date)} · ${usd(ind?.last)}${marks.length ? ' · ● entrada ○ resgate' : ''}</div></div>` : '';
  const histHTML = historyCards(p, H, lvl);
  const say = `${p.name}. ${p.kidText}`;
  view.innerHTML = `
    <a href="#/investir" class="small">← voltar</a>
    <div class="card prod" style="--pc:${p.color};cursor:default"><div class="prod-head"><div class="icon-xl">${p.icon}</div>
      <div style="flex:1"><h2>${esc(p.name)}</h2><div class="small muted">${esc(p.full)}</div>${refLine(p, lvl)}</div>${speakBtn(say)}</div>
      <p class="hide-l1">${esc(p.kidText)}</p>
      <div class="badges">${riskBadge(p, lvl)}${horizonBadge(p, lvl)}${costBadge(p, lvl)}</div>
      <div class="badges">${marketBadges(p, lvl)}</div>
      ${lvl >= 3 && ind ? `<p class="small muted">Desde o máximo do último ano: ${pctf(ind.drawdown)} · 1 ano: ${pctf(ind.ret1y)}</p>` : ''}
    </div>
    ${pos ? `<div class="card"><h3>O teu ${p.icon}</h3><div class="kv">
      <div>Vale agora</div><div>${money(pos.value)}</div><div>Puseste</div><div>${money(pos.cost)}</div>
      <div>${pos.gain >= 0 ? 'Ganhaste' : 'Perdeste'}</div><div class="${pos.gain >= 0 ? 'up' : 'down'}">${money(Math.abs(pos.gain))}${lvl >= 3 ? ' (' + pctf(pos.gainPct) + ')' : ''}</div>
      <div class="hide-l1">Desde</div><div class="hide-l1">${datePT(pos.since)}</div></div></div>` : ''}
    ${p.ticker ? `<div class="badges">${marketChip(lvl)}</div>` : ''}
    ${pend ? `<div class="card">${orderLine(k, pend, lvl)}</div>` : wait > 0 ? `<div class="wait">🌱 O dinheiro precisa de tempo para crescer.<br>Podes mexer aqui outra vez daqui a <b>${wait} ${wait === 1 ? 'dia' : 'dias'}</b>.</div>` : `
    <div class="btn-row"><button class="btn" id="inv" ${P.cash <= 0 ? 'disabled' : ''}>➕ Pôr dinheiro</button>
    ${pos ? '<button class="btn secondary" id="red">↩️ Resgatar</button>' : ''}</div>`}
    ${histHTML}${chart}`;
  bindCancel(k);
  const inv = $('#inv'), red = $('#red');
  if (inv) inv.onclick = () => amountPicker({ title: `${p.icon} Pôr em ${p.name}`, max: P.cash, cta: 'Investir', product: p, onOk: v => {
    try { const t = G.invest(k, pid, v); if (!orderPlaced(t, lvl)) toast(`${p.icon} ${money(v)} a crescer!`); route(); learnOn('invest:any'); if (pid === 'cofre') learnOn('invest:cofre');
      if (G.positions(k).rows.length >= 3) learnOn('diversified'); } catch (e) { toast(e.message); } } });
  if (red) red.onclick = () => redeemDialog(k, p);
}

// "As minhas entradas" e "As minhas saídas" de um produto.
function historyCards(p, H, lvl) {
  if (!H.lots.length && !H.exits.length) return '';
  const pr = v => p.ticker && lvl >= 2 ? ` · ${usd(v)}` : '';
  const gainTxt = (g, pctv) => `<span class="${g >= 0 ? 'up' : 'down'}">${g >= 0 ? '▲' : '▼'} ${money(Math.abs(g))}${lvl >= 3 && pctv != null ? ` (${pctf(pctv)})` : ''}</span>`;
  const lots = H.lots.map(l => {
    const gone = l.left < 0.999;
    return `<div class="pos" style="cursor:default"><div class="icon-l">${gone && l.left < 0.001 ? '↩️' : '🌱'}</div>
      <div class="info"><b>${money(l.amount)}</b> <span class="small muted">em ${datePT(l.date)}${lvl >= 3 && l.exec ? ` (${execLabel(l.exec)})` : ''}${pr(l.price)}</span>
        ${gone ? `<div class="small muted">${l.left < 0.001 ? 'já resgatada' : `restam ${Math.round(l.left * 100)}% (o resto foi resgatado)`}</div>` : ''}</div>
      ${l.left >= 0.001 ? `<div class="val">${money(l.value)}<div class="small">${gainTxt(l.gain, l.gainPct)}</div></div>` : ''}</div>`;
  }).join('');
  const exits = H.exits.map(x => `<details class="exit"><summary class="pos" style="cursor:pointer"><div class="icon-l">↩️</div>
      <div class="info"><b>${money(x.net)}</b> <span class="small muted">para a carteira · ${datePT(x.date)}${pr(x.price)}</span>
        <div class="small muted">${x.fraction >= 0.999 ? 'tudo' : Math.round(x.fraction * 100) + '%'} · ${lvl >= 2 ? 'toca para ver a conta' : ''}</div></div>
      <div class="val"><div class="small">${gainTxt(x.gain, x.costBasis ? x.gain / x.costBasis : null)}</div></div></summary>
      <div class="kv small" style="padding:0 0 10px 46px">
        <div>Valia</div><div>${money(x.gross)}</div><div>Tinhas posto</div><div>${money(x.costBasis)}</div>
        <div>${x.gain >= 0 ? 'Ganho' : 'Perda'}</div><div class="${x.gain >= 0 ? 'up' : 'down'}">${money(Math.abs(x.gain))}</div>
        ${lvl >= 2 ? `<div>🧾 Custo de resgate</div><div class="down">− ${money(x.fee)}</div><div>🏛️ Imposto</div><div class="down">− ${money(x.tax)}</div>` : ''}
        <div><b>👛 Foi para a carteira</b></div><div>${money(x.net)}</div>
        ${p.ticker ? `<div>Preço ${esc(p.ticker)}</div><div>${usd(x.price)}${lvl >= 3 && x.exec ? ` (${execLabel(x.exec)})` : ''}</div>` : ''}
      </div></details>`).join('');
  return `${lots ? `<div class="card"><h3>🌱 As minhas entradas</h3>${lots}</div>` : ''}${exits ? `<div class="card"><h3>↩️ As minhas saídas</h3>${exits}</div>` : ''}`;
}

// Seletor de valor com moedas (funciona sem saber ler).
function amountPicker({ title, max, cta, onOk, product }) {
  let v = 0;
  const coins = [1, 2, 5, 10, 20];
  const d = modal(`<h2>${title}</h2><p class="muted small">Tens ${money(max)} na carteira</p>
    <div class="amount" id="amt">${money(0)}</div>
    <div class="coins">${coins.map(c => `<button class="coin" data-c="${c}">+${c}<small>€</small></button>`).join('')}</div>
    <div class="btn-row" style="justify-content:center"><button class="btn secondary" id="half">½ Metade</button><button class="btn secondary" id="all">Tudo</button><button class="btn secondary" id="zero">↺ Limpar</button></div>
    ${product && product.risk >= 3 && level() >= 2 ? `<p class="small">⚠️ Este investimento tem <b>${RISK[product.risk].label.toLowerCase()}</b>: pode descer bastante. É para ${HORIZON[product.horizon].kid.toLowerCase()}.</p>` : ''}
    <div class="btn-row"><button class="btn block" id="ok" disabled>${cta}</button><button class="btn ghost block" data-close>Cancelar</button></div>`, dd => {
    const upd = () => { dd.querySelector('#amt').textContent = money(v); dd.querySelector('#ok').disabled = !(v > 0); };
    dd.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { v = Math.min(max, Math.round((v + Number(b.dataset.c)) * 100) / 100); upd(); });
    dd.querySelector('#half').onclick = () => { v = Math.floor(max * 50) / 100; upd(); };
    dd.querySelector('#all').onclick = () => { v = max; upd(); };
    dd.querySelector('#zero').onclick = () => { v = 0; upd(); };
    dd.querySelector('#ok').onclick = () => { dd.close(); onOk(v); };
  });
  return d;
}

function redeemDialog(k, p) {
  const lvl = k.level;
  let frac = 1;
  const body = () => {
    const q = G.quoteRedeem(k, p.id, frac);
    const gainCls = q.gain >= 0 ? 'up' : 'down';
    return `<div class="breakdown"><div class="kv">
      <div>Vale agora</div><div>${money(q.gross)}</div>
      <div>Puseste</div><div>${money(q.costBasis)}</div>
      <div>${q.gain >= 0 ? 'Ganho' : 'Perda'}</div><div class="${gainCls}">${money(Math.abs(q.gain))}</div>
      ${lvl >= 2 ? `<div>🧾 Custo de resgate</div><div class="down">− ${money(q.fee)}</div>` : ''}
      ${lvl >= 2 ? `<div>🏛️ Imposto${lvl >= 3 ? ' (' + (G.settings().taxRate * 100).toFixed(0) + '% do ganho)' : ''}</div><div class="down">− ${money(q.tax)}</div>` : ''}
      <div><b>👛 Vai para a carteira</b></div><div style="font-size:22px">${money(q.net)}</div></div>
      ${lvl === 1 && (q.fee + q.tax) > 0 ? `<p class="small muted">Já com custos e impostos descontados (${money(q.fee + q.tax)}).</p>` : ''}
      ${p.ticker ? `<p class="small muted">⏳ Valores estimados com o último preço. O resgate é feito ${execText(G.executionPreview(), lvl)}, por isso o valor final pode mudar um pouco.</p>` : ''}
      ${q.gain < 0 ? '<p class="small">💭 Está abaixo do que puseste. Se resgatares agora, a perda fica a sério. Com tempo pode recuperar — ou não.</p>' : ''}</div>`;
  };
  modal(`<h2>↩️ Resgatar ${p.icon} ${esc(p.name)}</h2>
    <div class="btn-row"><button class="btn secondary" data-f="0.25">¼</button><button class="btn secondary" data-f="0.5">½ Metade</button><button class="btn" data-f="1">Tudo</button></div>
    ${lvl >= 3 ? '<label class="f">Percentagem: <span id="fl">100%</span></label><input type="range" min="5" max="100" step="5" value="100" id="fr" class="f">' : ''}
    <div id="qb">${body()}</div>
    <div class="btn-row"><button class="btn block" id="ok">Resgatar</button><button class="btn ghost block" data-close>Cancelar</button>${speakBtn('Resgatar é tirar o dinheiro do investimento e pô-lo na carteira.')}</div>`, d => {
    const upd = () => { d.querySelector('#qb').innerHTML = body(); const fl = d.querySelector('#fl'); if (fl) fl.textContent = Math.round(frac * 100) + '%'; };
    d.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { frac = Number(b.dataset.f); const fr = d.querySelector('#fr'); if (fr) fr.value = frac * 100; d.querySelectorAll('[data-f]').forEach(x => x.className = 'btn ' + (x === b ? '' : 'secondary')); upd(); });
    const fr = d.querySelector('#fr'); if (fr) fr.oninput = () => { frac = fr.value / 100; upd(); };
    d.querySelector('#ok').onclick = () => {
      try { const t = G.redeem(k, p.id, frac); d.close(); if (!orderPlaced(t, lvl)) toast(`👛 ${money(t.net)} voltaram para a carteira`); route();
        learnOn('redeem'); if (t.gain > 0) learnOn('redeem-gain'); } catch (e) { toast(e.message); }
    };
  });
}

function marketView() {
  const k = G.kid(); if (!k) return needKid();
  const lvl = k.level;
  const idx = INDICES.map(i => {
    const ind = indicators(i.ticker);
    if (!ind) return `<div class="card"><h3>${i.icon} ${i.name}</h3><p class="muted">Sem dados.</p></div>`;
    const t = TREND_INFO[ind.trend], w = WEATHER_INFO[ind.weather];
    return `<div class="card"><div class="row between"><h3>${i.icon} ${i.name}</h3><div class="icon-l">${t.icon}${w.icon}</div></div>
      <div class="badges"><button class="badge" data-concept="tendencia">${t.icon} ${t.text}</button><button class="badge" data-concept="volatilidade">${w.icon} ${w.label}</button></div>
      ${lvl >= 2 ? sparkline(seriesSlice(i.ticker, 126), { w: 300, h: 60 }) : ''}
      <div class="small only-l3">Semana ${pctf(ind.ret1w)} · Mês ${pctf(ind.ret1m)} · 6 meses ${pctf(ind.ret6m)} · Volatilidade ${(ind.vol * 100).toFixed(0)}%</div></div>`;
  }).join('');
  const prods = availableProducts(lvl).filter(p => p.ticker);
  const table = `<div class="card only-l23"><h3>Por setor</h3><div class="table-scroll"><table class="data"><tr><th>Setor</th><th>Tendência</th><th>Tempo</th>
    <th class="n only-l3">1 mês</th><th class="n only-l3">6 meses</th><th class="n only-l3">Volat.</th></tr>
    ${prods.map(p => { const ind = indicators(p.ticker); if (!ind) return ''; const t = TREND_INFO[ind.trend], w = WEATHER_INFO[ind.weather];
      return `<tr><td>${p.icon} ${esc(p.name)}</td><td>${t.icon} ${t.text}</td><td>${w.icon} ${w.label}</td>
      <td class="n only-l3 ${ind.ret1m >= 0 ? 'up' : 'down'}">${pctf(ind.ret1m)}</td><td class="n only-l3 ${ind.ret6m >= 0 ? 'up' : 'down'}">${pctf(ind.ret6m)}</td><td class="n only-l3">${(ind.vol * 100).toFixed(0)}%</td></tr>`; }).join('')}
    </table></div></div>`;
  const news = weeklyNews(lvl);
  const note = G.settings().journalNote;
  const journal = lvl >= 2 ? `<div class="card"><h3>📰 Jornal da semana</h3>
    ${note ? `<div class="news"><div class="icon-l">👪</div><div><b>Nota dos pais</b><p>${esc(note)}</p></div></div>` : ''}
    ${news.map(n => `<div class="news"><div class="icon-l">${n.icon}</div><div><b>${esc(n.title)}</b><p class="small">${esc(n.body)}</p></div></div>`).join('') || '<p class="muted">Sem novidades.</p>'}</div>` : '';
  view.innerHTML = `<div class="row between"><h2>📈 Como está o mercado?</h2>${speakBtn(marketSpeech())}</div>
    <div class="badges">${marketChip(lvl)}</div>
    <p class="small muted">Últimos preços: ${datePT(marketDate())} (bolsa de Nova Iorque)</p><div class="grid">${idx}</div>${journal}${table}`;
  learnOn(lvl >= 2 ? 'level2' : 'none');
}
function marketSpeech() {
  const ind = indicators('^GSPC');
  if (!ind) return 'Ainda não há dados do mercado.';
  const t = { bull: 'o touro está a ganhar: o mercado está a subir', bear: 'o urso está a ganhar: o mercado está a descer', neutral: 'o mercado não está a subir nem a descer muito' }[ind.trend];
  const w = { sun: 'Está calmo.', cloud: 'Está um pouco agitado.', storm: 'Está uma tempestade: sobe e desce muito.' }[ind.weather];
  return `Hoje, ${t}. ${w}`;
}

function summaryView() {
  const k = G.kid(); if (!k) return needKid();
  const lvl = k.level;
  const P = G.positions(k);
  const parts = [{ label: 'Carteira', icon: '👛', value: P.cash, color: '#9c9c9c' }, ...P.rows.map(r => ({ label: r.product.name, icon: r.product.icon, value: r.value, color: r.product.color }))];
  const ys = G.years(k);
  const yr = summaryView.year && ys.includes(summaryView.year) ? summaryView.year : ys[0];
  const sY = G.summary(k, `${yr}-01-01`, `${yr}-12-31` < G.today() ? `${yr}-12-31` : G.today());
  const sT = G.summary(k);
  const kv = (s, title) => `<div class="card"><h3>${title}</h3><div class="kv">
    <div>➕ Dinheiro que entrou</div><div>${money(s.deposits)}</div>
    <div>🛍️ Gastaste</div><div>${money(s.withdrawals)}</div>
    <div class="hide-l1">🌱 Investiste</div><div class="hide-l1">${money(s.invested)}</div>
    <div class="hide-l1">↩️ Resgataste</div><div class="hide-l1">${money(s.redeemedNet)}</div>
    <div class="only-l23">🧾 Custos de resgate</div><div class="only-l23">${money(s.fees)}</div>
    <div class="only-l23">🏛️ Impostos</div><div class="only-l23">${money(s.taxes)}</div>
    <div class="only-l3">Ganho já realizado (antes de custos)</div><div class="only-l3">${money(s.realizedGain)}</div>
    <div class="only-l3">Valor no início</div><div class="only-l3">${money(s.startValue)}</div>
    <div>Valor no fim</div><div>${money(s.endValue)}</div>
    <div><b>${s.result >= 0 ? '📈 O dinheiro cresceu' : '📉 O dinheiro encolheu'}</b></div><div class="${s.result >= 0 ? 'up' : 'down'}" style="font-size:20px">${money(Math.abs(s.result))}</div>
  </div><p class="small muted only-l3">“Cresceu/encolheu” = valor no fim − valor no início − (entradas − gastos). Já inclui juros, subidas, descidas, custos e impostos.</p></div>`;
  const medals = G.badges(k).map(b => `<div class="medal ${b.got ? '' : 'off'}"><div class="i">${b.icon}</div><b>${b.name}</b><div class="small muted">${b.desc}</div></div>`).join('');
  view.innerHTML = `<h2>📊 Resumo</h2>
    <div class="card"><h3>Visão geral</h3><div class="big-num">${money(P.total)}</div>${allocationBar(parts, v => money(v))}</div>
    <div class="card"><h3>📈 Evolução do património</h3><p class="small muted hide-l1">Carteira, cofre e investimentos, com o ganho ou a perda por cima. A linha tracejada é o dinheiro que puseste.</p><div id="vc"></div></div>
    <div class="row wrap"><label class="f" for="yr">Ano:</label><select id="yr" class="f" style="width:auto">${ys.map(y => `<option ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
    ${kv(sY, `📅 Resumo de ${yr}`)}${kv(sT, '🏁 Desde o início')}
    <div class="card"><h3>🏅 Medalhas</h3><div class="badges-grid">${medals}</div><p class="small muted hide-l1">As medalhas premeiam poupar, ter paciência e diversificar — nunca mexer muito.</p></div>
    <div class="card only-l3"><h3>Movimentos</h3><div class="table-scroll"><table class="data"><tr><th>Data</th><th>Movimento</th><th class="n">Valor</th></tr>
      ${[...k.ledger].reverse().slice(0, 60).map(t => `<tr><td>${datePT(t.date)}</td><td>${txLabel(t)}</td><td class="n">${money(t.amount ?? t.net)}</td></tr>`).join('')}</table></div></div>`;
  patrimonyChart($('#vc'), G.history(k), money);
  $('#yr').onchange = e => { summaryView.year = e.target.value; summaryView(); };
  if (lvl >= 3) learnOn('level3');
}
function txLabel(t) {
  const p = t.pid ? G.product(t.pid) : null;
  return { deposit: `➕ Entrada (${esc(t.note)})`, withdraw: `🛍️ Gasto (${esc(t.note)})`, invest: `🌱 Investir em ${p?.icon} ${esc(p?.name)}${p?.ticker && t.price ? ` <span class="muted">a ${usd(t.price)}</span>` : ''}`,
    redeem: `↩️ Resgate de ${p?.icon} ${esc(p?.name)}${p?.ticker && t.price ? ` <span class="muted">a ${usd(t.price)}</span>` : ''} <span class="${t.gain >= 0 ? 'up' : 'down'}">${t.gain >= 0 ? '▲' : '▼'} ${money(Math.abs(t.gain || 0))}</span>`,
    order: `⏳ Ordem na fila: ${p?.icon} ${esc(p?.name)}`, cancelled: `✖ Ordem sem efeito: ${p?.icon} ${esc(p?.name)}` }[t.type] || t.type;
}

function learnView() {
  const k = G.kid(); if (!k) return needKid();
  const lvl = k.level, seen = new Set(k.seen || []);
  view.innerHTML = `<h2>💡 Aprender</h2><p class="muted hide-l1">Os cartões aparecem à medida que vais jogando. Toca para abrir.</p>
    <div class="grid">${CONCEPTS.map(c => {
      const open = c.minLevel <= lvl;
      return `<div class="card concept ${open ? '' : 'locked'}" ${open ? `data-concept="${c.id}" style="cursor:pointer"` : ''}><div class="icon-xl">${open ? c.icon : '🔒'}</div>
        <div><h3>${esc(c.title)} ${seen.has(c.id) ? '✅' : ''}</h3><p class="small muted">${open ? esc(c.text[lvl - 1]) : 'Desbloqueia num nível mais alto.'}</p></div></div>`;
    }).join('')}</div>`;
}

// ---------- Área dos pais ----------
const AVATARS = ['🦊', '🐼', '🐯', '🦁', '🐸', '🐵', '🦄', '🐙', '🐨', '🐰', '🐶', '🐱'];
function parentGate() {
  const s = G.settings();
  if (!s.pin) {
    view.innerHTML = `<div class="card"><h2>🔒 Área dos pais</h2><p>Escolhe um código de 4 dígitos para proteger esta área (fica só neste dispositivo; não é uma proteção forte).</p>
      <input class="f" id="p1" inputmode="numeric" maxlength="8" placeholder="Código"><div class="btn-row"><button class="btn" id="ok">Guardar código</button></div></div>`;
    $('#ok').onclick = () => { const v = $('#p1').value.trim(); if (v.length < 4) return toast('Mínimo 4 dígitos'); G.updateSettings({ pin: v }); parentUnlocked = true; route(); };
    return;
  }
  view.innerHTML = `<div class="card"><h2>🔒 Área dos pais</h2><input class="f" id="p1" type="password" inputmode="numeric" placeholder="Código">
    <div class="btn-row"><button class="btn" id="ok">Entrar</button></div></div>`;
  const go = () => { if ($('#p1').value === s.pin) { parentUnlocked = true; route(); } else toast('Código errado'); };
  $('#ok').onclick = go; $('#p1').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}

function parentView() {
  if (!parentUnlocked) return parentGate();
  const S = G.state(), s = S.settings;
  const kidsHTML = S.kids.map(k => `<div class="pos"><div class="icon-l">${k.avatar}</div><div class="info"><b>${esc(k.name)}</b>
      <div class="small muted">${LEVELS[k.level].icon} ${LEVELS[k.level].name} (${LEVELS[k.level].ages}) · ${money(G.positions(k).total)}${LEVELS[k.level + 1] ? ` · próximo nível desbloqueia ${PRODUCTS.filter(p => p.minLevel === k.level + 1).map(p => p.icon).join(' ')}` : ''}</div></div>
      <button class="btn secondary" data-edit="${k.id}">Editar</button></div>`).join('') || '<p class="muted">Ainda não há jogadores.</p>';
  const pend = S.mirror.filter(m => m.status === 'pendente').length; // canceladas não contam
  view.innerHTML = `<div class="row between"><h2>👪 Área dos pais</h2><button class="btn ghost" id="lock">🔒 Sair</button></div>
    <div class="card"><h3>Jogadores</h3>${kidsHTML}<div class="btn-row"><button class="btn" id="addKid">➕ Novo jogador</button></div></div>
    ${S.kids.length ? `<div class="card"><h3>💶 Dar dinheiro / levantar</h3>
      <label class="f">Jogador</label><select class="f" id="dk">${S.kids.map(k => `<option value="${k.id}" ${k.id === S.activeKidId ? 'selected' : ''}>${k.avatar} ${esc(k.name)}</option>`).join('')}</select>
      <label class="f">Valor (€)</label><input class="f" id="da" type="number" step="0.01" min="0" inputmode="decimal">
      <label class="f">Motivo</label><select class="f" id="dn"><option>Semanada</option><option>Presente</option><option>Tarefa</option><option>Outro</option></select>
      <div class="btn-row"><button class="btn" id="dep">➕ Depositar na carteira</button><button class="btn secondary" id="wd">🛍️ Levantar da carteira</button></div></div>` : ''}
    <div class="card"><h3>🪞 Espelho IBKR ${pend ? `<span class="pill pend">${pend} pendente(s)</span>` : ''}</h3>
      <p class="small muted">Cada decisão das crianças gera aqui uma operação para replicares na conta real. Os preços do jogo usam o ticker de referência (EUA); na conta IBKR deves usar o equivalente UCITS (confirma ticker, bolsa e moeda). Diferenças de câmbio, preço de execução e comissões reais farão o valor real afastar-se ligeiramente do jogo.</p>
      ${[...S.mirror].reverse().map(m => `<div class="pos" style="cursor:default"><div class="icon-l">${G.product(m.pid).icon}</div>
        <div class="info"><b>${m.type === 'comprar' ? '🟢 Comprar' : '🔴 Vender'} ${money(m.amount)}</b> · ${esc(G.product(m.pid).name)}
        <div class="small muted">${datePT(m.date)} · ${esc(m.kidName)} · ref. ${esc(m.ticker)} → IBKR: ${esc(m.ucits)}${m.exec ? ` · jogo executa ${m.exec.at === 'open' ? 'na abertura' : 'no fecho'} de ${datePT(m.exec.date)}` : ''}${m.estimate ? ' · valor estimado' : ''}</div></div>
        ${m.status === 'cancelada' ? '<span class="pill">✖ cancelada</span>' : `<button class="pill ${m.status === 'feito' ? 'done' : 'pend'}" data-mir="${m.id}">${m.status === 'feito' ? '✔ feito' : '⏳ pendente'}</button>`}</div>`).join('') || '<p class="muted">Sem operações.</p>'}
      <div class="btn-row"><button class="btn secondary" id="csv">⬇️ Exportar CSV</button></div></div>
    <div class="card"><h3>⚙️ Regras do jogo</h3>
      <label class="f">Taxa anual do 🐷 Cofre (%)</label><input class="f" id="cr" type="number" step="0.05" value="${(G.cofreRate() * 100).toFixed(2)}">
      <label class="f">Imposto sobre ganhos e juros (%)</label><input class="f" id="tx" type="number" step="0.5" value="${(s.taxRate * 100).toFixed(1)}">
      <label class="f">Dias de espera entre mexidas no mesmo investimento</label><input class="f" id="wdays" type="number" min="0" value="${s.waitDays}">
      <label class="f">Custo de resgate por produto (%)</label>
      <div class="grid">${PRODUCTS.filter(p => p.ticker).map(p => `<div><span class="small">${p.icon} ${esc(p.name)}</span><input class="f" data-fee="${p.id}" type="number" step="0.05" min="0" value="${(G.feeOf(p.id) * 100).toFixed(2)}"></div>`).join('')}</div>
      <label class="f">📰 Nota dos pais no jornal (opcional — explica uma notícia real)</label><textarea class="f" id="jn" rows="2">${esc(s.journalNote)}</textarea>
      <label class="f"><input type="checkbox" id="voice" ${s.voice ? 'checked' : ''}> Leitura em voz alta</label>
      <label class="f">Endereço dos dados de mercado</label><input class="f" id="du" value="${esc(s.dataUrl)}">
      <div class="btn-row"><button class="btn" id="saveSet">Guardar regras</button></div></div>
    ${installCardHTML()}
    <div class="card"><h3>💾 Guardar e continuar noutro dispositivo</h3>
      <p class="small muted">O jogo fica guardado neste browser. Exporta regularmente uma cópia (inclui todos os jogadores, movimentos e o espelho IBKR).</p>
      <div class="btn-row"><button class="btn" id="exp">⬇️ Exportar jogo</button><label class="btn secondary">⬆️ Importar jogo<input type="file" id="imp" accept="application/json,.json" hidden></label></div>
      <div class="btn-row"><button class="btn secondary" id="pin">🔑 Mudar código</button><button class="btn danger" id="reset">🗑️ Apagar tudo</button></div>
      <p class="small muted">Versão ${APP_VERSION} · dados de mercado: até ${datePT(marketDate())}${market()?.meta?.generatedAt ? ` (gerados ${new Date(market().meta.generatedAt).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })})` : ''}${market()?.meta?.demo ? ' (demonstração)' : ''}${dataBehind() ? ' · ⚠️ atrasados: verifica a GitHub Action' : ''}</p>
      <div class="btn-row"><button class="btn secondary" id="refreshData">🔄 Atualizar preços agora</button></div></div>`;

  $('#lock').onclick = () => { parentUnlocked = false; location.hash = '#/'; };
  $('#addKid').onclick = () => kidEditor();
  view.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => kidEditor(G.kid(b.dataset.edit)));
  if ($('#dep')) {
    const getK = () => G.kid($('#dk').value);
    $('#dep').onclick = () => { try { G.deposit(getK(), $('#da').value, $('#dn').value); toast('Depositado ✔'); G.setActive(getK().id); renderTop(); parentView(); } catch (e) { toast(e.message); } };
    $('#wd').onclick = () => { try { G.withdraw(getK(), $('#da').value, $('#dn').value); toast('Levantado ✔'); renderTop(); parentView(); } catch (e) { toast(e.message); } };
  }
  view.querySelectorAll('[data-mir]').forEach(b => b.onclick = () => {
    const m = S.mirror.find(x => x.id === b.dataset.mir); G.setMirrorStatus(m.id, m.status === 'feito' ? 'pendente' : 'feito'); parentView(); });
  $('#csv').onclick = () => download(`espelho-ibkr-${G.today()}.csv`, '﻿' + G.mirrorCSV(), 'text/csv');
  $('#saveSet').onclick = () => {
    const fees = {}; view.querySelectorAll('[data-fee]').forEach(i => fees[i.dataset.fee] = Number(i.value));
    const cr = Number($('#cr').value) / 100;
    if (Math.abs(cr - G.cofreRate()) > 1e-9) G.setCofreRate(cr);
    G.updateSettings({ taxRate: Number($('#tx').value) / 100, waitDays: Number($('#wdays').value), fees, journalNote: $('#jn').value.trim(), voice: $('#voice').checked, dataUrl: $('#du').value.trim() || 'data/market.json' });
    toast('Regras guardadas ✔');
  };
  bindInstallCard();
  $('#refreshData').onclick = async () => { await refreshMarket(true); toast(`Preços até ${datePT(marketDate())}`); if (location.hash.startsWith('#/pais')) parentView(); };
  $('#exp').onclick = () => download(`mealheiro-${G.today()}.json`, G.exportJSON(), 'application/json');
  $('#imp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Importar substitui o jogo atual neste dispositivo. Continuar?')) return;
    try { G.importJSON(await f.text()); toast('Jogo importado ✔'); renderTop(); parentView(); } catch (err) { toast('Erro: ' + err.message); }
  };
  $('#pin').onclick = () => { const v = prompt('Novo código (mín. 4 dígitos)'); if (v && v.length >= 4) { G.updateSettings({ pin: v }); toast('Código mudado'); } };
  $('#reset').onclick = () => { if (confirm('Apagar TODOS os dados deste dispositivo? Exporta primeiro se quiseres guardar.') && confirm('Tens a certeza? Não dá para desfazer.')) { G.resetAll(); parentUnlocked = false; route(); } };
}

function kidEditor(k = null) {
  let av = k?.avatar || AVATARS[0];
  modal(`<h2>${k ? 'Editar' : 'Novo'} jogador</h2>
    <label class="f">Nome</label><input class="f" id="kn" value="${esc(k?.name || '')}">
    <label class="f">Avatar</label><div class="avatars">${AVATARS.map(a => `<button data-av="${a}" class="${a === av ? 'on' : ''}">${a}</button>`).join('')}</div>
    <label class="f">Nível</label><select class="f" id="kl">${Object.values(LEVELS).map(l => `<option value="${l.id}" ${(k?.level || 1) === l.id ? 'selected' : ''}>${l.icon} ${l.name} — ${l.ages} anos</option>`).join('')}</select>
    <div id="klInfo" class="small"></div>
    <label class="f">🎯 Meta (opcional)</label><div class="row"><input class="f" id="gn" placeholder="ex.: Bicicleta" value="${esc(k?.goal?.name || '')}"><input class="f" id="ga" type="number" placeholder="€" style="max-width:110px" value="${k?.goal?.amount || ''}"></div>
    <div class="btn-row"><button class="btn" id="ok">Guardar</button>${k ? '<button class="btn danger" id="del">Apagar</button>' : ''}<button class="btn ghost" data-close>Cancelar</button></div>`, d => {
    d.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { av = b.dataset.av; d.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b)); });
    const kl = d.querySelector('#kl'), info = d.querySelector('#klInfo');
    const showLvl = () => { const n = Number(kl.value);
      info.innerHTML = `<p class="muted">${esc(LEVELS[n].desc)}</p>` + Object.values(LEVELS).filter(l => l.id <= n).map(l => `<div><b>${l.icon} ${l.name}:</b>${unlocksHTML(l.id)}</div>`).join(''); };
    kl.onchange = showLvl; showLvl();
    d.querySelector('#ok').onclick = () => {
      const name = d.querySelector('#kn').value.trim(); if (!name) return toast('Falta o nome');
      const goal = d.querySelector('#gn').value.trim() && Number(d.querySelector('#ga').value) > 0 ? { name: d.querySelector('#gn').value.trim(), amount: Number(d.querySelector('#ga').value) } : null;
      const level = Number(d.querySelector('#kl').value);
      if (k) G.updateKid(k.id, { name, avatar: av, level, goal }); else { const nk = G.addKid({ name, avatar: av, level }); G.updateKid(nk.id, { goal }); }
      d.close(); renderTop(); parentView();
    };
    const del = d.querySelector('#del');
    if (del) del.onclick = () => { if (confirm(`Apagar ${k.name} e todos os seus movimentos?`)) { G.removeKid(k.id); d.close(); renderTop(); parentView(); } };
  });
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Router ----------
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [r, arg] = h.split('/');
  renderTop();
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.r === (r || 'home') || (r === 'produto' && a.dataset.r === 'investir')));
  ({ '': homeView, investir: investView, produto: () => productView(arg), mercado: marketView, resumo: summaryView, aprender: learnView, pais: parentView }[r] || homeView)();
  view.focus({ preventScroll: true });
}
window.addEventListener('hashchange', () => { window.scrollTo(0, 0); route(); });

// ---------- Arranque ----------
(async function start() {
  G.load();
  view.innerHTML = '<p class="muted">A carregar…</p>';
  await loadMarket(G.settings().dataUrl);
  if (G.migrate()) console.info('Migração Tecnologia QQQ → XLK aplicada');
  const filled = G.settleAll();
  route();
  const mine = filled[G.state().activeKidId];
  if (mine) toast(`✅ ${mine.length === 1 ? 'A tua ordem foi executada' : mine.length + ' ordens executadas'}`);
  I.onUpdateReady(() => { updateReady = true; renderBanner(); });
  I.onInstallChange(() => {
    renderBanner();
    const card = $('#installCard');
    if (card) { card.outerHTML = installCardHTML(); bindInstallCard(); }
  });
  window.addEventListener('appinstalled', () => toast('📲 Instalado! Procura o 🐷 no ecrã principal'));
  await I.registerSW();
})();
