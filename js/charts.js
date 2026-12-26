// Gráficos simples em SVG (sem bibliotecas, funcionam offline).
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Mini-gráfico de 6 meses (linha 2px). Cor pela tendência do período.
// `marks`: [{ date, price, kind: 'in' | 'out', label }] → ● entrada, ○ resgate.
export function sparkline(series, { w = 120, h = 36, marks = [] } = {}) {
  const c = series.c;
  if (!c || c.length < 2) return '';
  const pad = marks.length ? 8 : 3;
  const all = c.concat(marks.filter(m => m.date >= series.d[0]).map(m => m.price));
  const min = Math.min(...all), max = Math.max(...all), r = max - min || 1;
  const X = i => (i / (c.length - 1) * (w - 2 * pad) + pad);
  const Y = v => (h - pad - (v - min) / r * (h - 2 * pad));
  const pts = c.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const up = c[c.length - 1] >= c[0];
  const first = series.d[0], last = series.d[series.d.length - 1];
  const dots = marks.filter(m => m.date >= first && m.date <= last).map(m => {
    let i = series.d.findIndex(d => d >= m.date); if (i < 0) i = c.length - 1;
    return `<circle cx="${X(i).toFixed(1)}" cy="${Y(m.price).toFixed(1)}" r="5" fill="${m.kind === 'in' ? 'var(--text)' : 'var(--surface)'}" stroke="var(--text)" stroke-width="2"><title>${esc(m.label || '')}</title></circle>`;
  }).join('');
  const size = w > 200 ? `style="width:100%;height:auto;max-width:${w}px"` : `width="${w}" height="${h}"`; // gráficos grandes encolhem no telemóvel
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" ${size} role="img" aria-label="Evolução de ${first} a ${last}">
    <title>${first} → ${last}</title>
    <polyline points="${pts}" fill="none" stroke="${up ? 'var(--good)' : 'var(--bad)'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}
  </svg>`;
}

// Barra de distribuição (segmentos com 2px de intervalo) + legenda com ícones.
export function allocationBar(parts, fmt) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  if (total <= 0) return '<p class="muted">Ainda não há dinheiro.</p>';
  const segs = parts.filter(p => p.value > 0).map(p => {
    const pct = p.value / total * 100;
    return `<div class="seg" style="flex:${pct} 0 0;background:${p.color}" title="${esc(p.label)}: ${fmt(p.value)} (${pct.toFixed(0)}%)"></div>`;
  }).join('');
  const legend = parts.filter(p => p.value > 0).map(p =>
    `<li><span class="sw" style="background:${p.color}"></span>${p.icon} ${esc(p.label)} <b>${fmt(p.value)}</b> <span class="muted">${(p.value / total * 100).toFixed(0)}%</span></li>`).join('');
  return `<div class="alloc" role="img" aria-label="Distribuição do dinheiro">${segs}</div><ul class="legend">${legend}</ul>`;
}

// Gráfico de linha: valor total vs dinheiro que entrou. Com cursor e tooltip.
export function valueChart(el, data, fmt) {
  if (!data || data.length < 2) { el.innerHTML = '<p class="muted">O gráfico aparece quando houver pelo menos duas semanas de jogo.</p>'; return; }
  const W = Math.max(300, Math.round(el.clientWidth || 640)), H = 240, L = 52, R = 70, T = 14, B = 26;
  const vals = data.flatMap(d => [d.value, d.contrib]);
  let min = Math.min(0, ...vals), max = Math.max(...vals);
  if (max === min) max = min + 1;
  const raw = (max - min) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(v => v >= raw);
  min = Math.floor(min / step) * step; max = Math.ceil(max * 1.04 / step) * step;
  const x = i => L + i / (data.length - 1) * (W - L - R);
  const y = v => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const path = key => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join('');
  const ticks = Math.round((max - min) / step), grid = [];
  for (let i = 0; i <= ticks; i++) {
    const v = min + (max - min) * i / ticks;
    grid.push(`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" class="axis" text-anchor="end">${fmt(v, true)}</text>`);
  }
  const lastD = data[data.length - 1];
  const xl = [0, Math.floor((data.length - 1) / 2), data.length - 1]
    .map(i => `<text x="${x(i)}" y="${H - 6}" class="axis" text-anchor="middle">${data[i].date.slice(5).split('-').reverse().join('/')}</text>`).join('');
  el.innerHTML = `
  <div class="chart-legend"><span><i class="ln" style="background:var(--series-1)"></i>Valor total</span><span><i class="ln dash"></i>Dinheiro que puseste</span></div>
  <div class="chart-wrap">
  <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Valor total ao longo do tempo comparado com o dinheiro que entrou">
    ${grid.join('')}${xl}
    <path d="${path('contrib')}" fill="none" stroke="var(--text-2)" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="${path('value')}" fill="none" stroke="var(--series-1)" stroke-width="2" stroke-linejoin="round"/>
    <text x="${x(data.length - 1) + 8}" y="${y(lastD.value) + 4}" class="dl">Valor</text>
    <text x="${x(data.length - 1) + 8}" y="${y(lastD.contrib) + (Math.abs(y(lastD.contrib) - y(lastD.value)) < 14 ? 16 : 4)}" class="dl muted">Puseste</text>
    <line class="cross" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"/>
    <circle class="dot" r="5" style="display:none" fill="var(--series-1)" stroke="var(--surface)" stroke-width="2"/>
    <rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent" class="hit"/>
  </svg><div class="tip" style="display:none"></div></div>
  <details class="table-view"><summary>Ver tabela</summary><table><tr><th>Data</th><th>Valor</th><th>Puseste</th></tr>
  ${data.map(d => `<tr><td>${d.date}</td><td>${fmt(d.value)}</td><td>${fmt(d.contrib)}</td></tr>`).join('')}</table></details>`;
  const svg = el.querySelector('svg'), hit = el.querySelector('.hit'), cross = el.querySelector('.cross'), dot = el.querySelector('.dot'), tip = el.querySelector('.tip');
  const move = ev => {
    const pt = svg.createSVGPoint();
    const e = ev.touches ? ev.touches[0] : ev;
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const i = Math.max(0, Math.min(data.length - 1, Math.round((p.x - L) / (W - L - R) * (data.length - 1))));
    const d = data[i];
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.style.display = '';
    dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(d.value)); dot.style.display = '';
    tip.style.display = '';
    tip.innerHTML = `<b>${d.date.split('-').reverse().join('/')}</b><br>Valor: ${fmt(d.value)}<br>Puseste: ${fmt(d.contrib)}`;
    const box = svg.getBoundingClientRect();
    tip.style.left = Math.min(box.width - 150, x(i) / W * box.width + 10) + 'px';
    tip.style.top = '8px';
  };
  const leave = () => { cross.style.display = dot.style.display = tip.style.display = 'none'; };
  hit.addEventListener('pointermove', move); hit.addEventListener('pointerleave', leave);
  hit.addEventListener('touchmove', move, { passive: true });
}

// Património ao longo do tempo: áreas empilhadas (carteira, cofre, investido ao custo) +
// faixa de valorização (ganho ▲ verde por cima / perda ▼ vermelha por dentro) + linha do total
// + linha tracejada do dinheiro que entrou. Com cursor, tooltip e tabela.
export const PATRIMONY_COLORS = { cash: '#9c9c9c', cofre: '#f47230', inv: '#257de0', gain: '#008a17', loss: '#d63a3b' };
export function patrimonyChart(el, data, fmt) {
  if (!data || data.length < 2) { el.innerHTML = '<p class="muted">O gráfico aparece quando houver pelo menos duas semanas de jogo.</p>'; return; }
  const C = PATRIMONY_COLORS;
  const W = Math.max(300, Math.round(el.clientWidth || 640)), H = 260, L = 52, R = 16, T = 12, B = 26;
  const rows = data.map(d => {
    const c1 = d.cash, c2 = c1 + d.cofre, c3 = c2 + d.invCost, g = d.invValue - d.invCost;
    return { ...d, c1, c2, c3, top: c3 + g, g };
  });
  let max = Math.max(...rows.map(r => Math.max(r.c3, r.top, r.contrib)));
  if (max <= 0) max = 1;
  const raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(v => v >= raw);
  max = Math.ceil(max * 1.04 / step) * step;
  const x = i => L + i / (rows.length - 1) * (W - L - R);
  const y = v => T + (1 - v / max) * (H - T - B);
  const band = (lo, hi, color, op = 1) => {
    const up = rows.map((r, i) => `${x(i).toFixed(1)},${y(hi(r)).toFixed(1)}`);
    const dn = rows.map((r, i) => `${x(i).toFixed(1)},${y(lo(r)).toFixed(1)}`).reverse();
    return `<polygon points="${up.concat(dn).join(' ')}" fill="${color}" fill-opacity="${op}" stroke="var(--surface)" stroke-width="1"/>`;
  };
  const line = (f, attrs) => `<path d="${rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(f(r)).toFixed(1)}`).join('')}" fill="none" ${attrs}/>`;
  const grid = [];
  for (let v = 0; v <= max + 1e-9; v += step) grid.push(`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" class="axis" text-anchor="end">${fmt(v, true)}</text>`);
  const xl = [0, Math.floor((rows.length - 1) / 2), rows.length - 1]
    .map((i, j) => `<text x="${x(i)}" y="${H - 6}" class="axis" text-anchor="${['start', 'middle', 'end'][j]}">${rows[i].date.slice(5).split('-').reverse().join('/')}</text>`).join('');
  const anyGain = rows.some(r => r.g > 0.005), anyLoss = rows.some(r => r.g < -0.005), anyCofre = rows.some(r => r.cofre > 0);
  const leg = [['Carteira', C.cash], anyCofre && ['Cofre', C.cofre], ['Investido', C.inv], anyGain && ['▲ Ganho', C.gain], anyLoss && ['▼ Perda', C.loss]].filter(Boolean)
    .map(([n, c]) => `<span><i class="sq" style="background:${c}"></i>${n}</span>`).join('') + '<span><i class="ln dash"></i>Dinheiro que puseste</span>';
  el.innerHTML = `<div class="chart-legend wrap">${leg}</div><div class="chart-wrap">
  <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Evolução do património: carteira, cofre, investido e valorização">
    ${grid.join('')}${xl}
    ${band(r => 0, r => r.c1, C.cash)}${band(r => r.c1, r => r.c2, C.cofre)}${band(r => r.c2, r => r.c3, C.inv)}
    ${band(r => r.c3, r => r.c3 + Math.max(r.g, 0), C.gain)}${band(r => r.c3 + Math.min(r.g, 0), r => r.c3, C.loss, 0.75)}
    ${line(r => r.contrib, 'stroke="var(--text)" stroke-width="2" stroke-dasharray="5 4" opacity=".7"')}
    ${line(r => r.top, 'stroke="var(--text)" stroke-width="2"')}
    <line class="cross" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"/>
    <rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent" class="hit"/>
  </svg><div class="tip" style="display:none"></div></div>
  <details class="table-view"><summary>Ver tabela</summary><div class="table-scroll"><table class="data"><tr><th>Data</th><th class="n">Carteira</th><th class="n">Cofre</th><th class="n">Investido</th><th class="n">Ganho/perda</th><th class="n">Total</th><th class="n">Puseste</th></tr>
  ${rows.map(r => `<tr><td>${r.date.split('-').reverse().join('/')}</td><td class="n">${fmt(r.cash)}</td><td class="n">${fmt(r.cofre)}</td><td class="n">${fmt(r.invCost)}</td><td class="n ${r.g >= 0 ? 'up' : 'down'}">${fmt(r.g)}</td><td class="n">${fmt(r.value)}</td><td class="n">${fmt(r.contrib)}</td></tr>`).join('')}</table></div></details>`;
  const svg = el.querySelector('svg'), hit = el.querySelector('.hit'), cross = el.querySelector('.cross'), tip = el.querySelector('.tip');
  const move = ev => {
    const e = ev.touches ? ev.touches[0] : ev;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const i = Math.max(0, Math.min(rows.length - 1, Math.round((p.x - L) / (W - L - R) * (rows.length - 1))));
    const r = rows[i];
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.style.display = '';
    tip.style.display = '';
    tip.innerHTML = `<b>${r.date.split('-').reverse().join('/')}</b><br>Total: <b>${fmt(r.value)}</b><br>
      👛 Carteira: ${fmt(r.cash)}<br>🐷 Cofre: ${fmt(r.cofre)}<br>🌳 Investido: ${fmt(r.invCost)}<br>
      ${r.g >= 0 ? '▲ Ganho' : '▼ Perda'}: ${fmt(Math.abs(r.g))}<br><span class="muted">Puseste: ${fmt(r.contrib)}</span>`;
    const box = svg.getBoundingClientRect();
    const px = x(i) / W * box.width;
    tip.style.left = (px > box.width / 2 ? px - 170 : px + 10) + 'px';
    tip.style.top = '8px';
  };
  const leave = () => { cross.style.display = tip.style.display = 'none'; };
  hit.addEventListener('pointermove', move); hit.addEventListener('pointerleave', leave);
  hit.addEventListener('touchmove', move, { passive: true });
}
