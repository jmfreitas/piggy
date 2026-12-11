// Gráficos simples em SVG (sem bibliotecas, funcionam offline).
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Mini-gráfico de 6 meses (linha 2px). Cor pela tendência do período.
export function sparkline(series, { w = 120, h = 36 } = {}) {
  const c = series.c;
  if (!c || c.length < 2) return '';
  const min = Math.min(...c), max = Math.max(...c), r = max - min || 1;
  const pts = c.map((v, i) => `${(i / (c.length - 1) * (w - 4) + 2).toFixed(1)},${(h - 3 - (v - min) / r * (h - 6)).toFixed(1)}`).join(' ');
  const up = c[c.length - 1] >= c[0];
  const first = series.d[0], last = series.d[series.d.length - 1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Evolução de ${first} a ${last}">
    <title>${first} → ${last}</title>
    <polyline points="${pts}" fill="none" stroke="${up ? 'var(--good)' : 'var(--bad)'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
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
