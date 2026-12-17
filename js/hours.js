// Horário da bolsa de Nova Iorque (NYSE/NASDAQ): sessão normal 9:30–16:00 ET,
// fins de semana e feriados fechada, alguns dias fecha às 13:00.
// Fonte: calendário oficial NYSE (nyse.com/markets/hours-calendars). Atualizar todos os anos.
const TZ = 'America/New_York';
export const HOLIDAYS = new Set([
  // 2026
  '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19',
  '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
  // 2027
  '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18',
  '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
  // 2028
  '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19', '2028-07-04',
  '2028-09-04', '2028-11-23', '2028-12-25',
]);
export const EARLY_CLOSE = new Set(['2026-11-27', '2026-12-24', '2027-11-26', '2028-07-03', '2028-11-24']);
const OPEN_MIN = 9 * 60 + 30;
const closeMin = ymd => EARLY_CLOSE.has(ymd) ? 13 * 60 : 16 * 60;

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
// Data/hora em Nova Iorque para um instante.
export function etParts(date = new Date()) {
  const p = Object.fromEntries(fmt.formatToParts(date).map(x => [x.type, x.value]));
  return { ymd: `${p.year}-${p.month}-${p.day}`, mins: Number(p.hour) * 60 + Number(p.minute) };
}
const weekday = ymd => new Date(ymd + 'T12:00:00Z').getUTCDay();
export const isTradingDay = ymd => weekday(ymd) % 6 !== 0 && !HOLIDAYS.has(ymd);
const addDay = ymd => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
export function nextTradingDay(ymd) { let d = addDay(ymd); while (!isTradingDay(d)) d = addDay(d); return d; }

// Instante (Date) correspondente a ymd + minutos em Nova Iorque.
export function etToDate(ymd, mins) {
  const [y, m, d] = ymd.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d, Math.floor(mins / 60), mins % 60);
  let t = target;
  for (let i = 0; i < 2; i++) {
    const p = etParts(new Date(t));
    const [py, pm, pd] = p.ymd.split('-').map(Number);
    const seen = Date.UTC(py, pm - 1, pd, Math.floor(p.mins / 60), p.mins % 60);
    t += target - seen;
  }
  return new Date(t);
}

// Estado atual da bolsa.
export function marketStatus(now = new Date()) {
  const { ymd, mins } = etParts(now);
  if (isTradingDay(ymd) && mins >= OPEN_MIN && mins < closeMin(ymd)) {
    return { open: true, closesAt: etToDate(ymd, closeMin(ymd)), early: EARLY_CLOSE.has(ymd) };
  }
  const day = isTradingDay(ymd) && mins < OPEN_MIN ? ymd : nextTradingDay(ymd);
  return { open: false, opensAt: etToDate(day, OPEN_MIN) };
}

// A sessão do dia ymd já fechou (+ margem em minutos)? Evita usar uma barra "a meio do dia".
export function sessionClosed(ymd, now = new Date(), graceMin = 0) {
  const t = etParts(now);
  if (ymd < t.ymd) return true;
  if (ymd > t.ymd) return false;
  return t.mins >= closeMin(ymd) + graceMin;
}
// Última sessão que já fechou há pelo menos graceMin minutos (para saber se os dados estão atrasados).
export function lastClosedSession(now = new Date(), graceMin = 0) {
  let d = etParts(now).ymd;
  const back = ymd => { const x = new Date(ymd + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
  for (let i = 0; i < 15; i++) {
    if (isTradingDay(d)) {
      const close = etToDate(d, closeMin(d));
      if (now.getTime() >= close.getTime() + graceMin * 60000) return d;
    }
    d = back(d);
  }
  return d;
}

// Quando é executada uma ordem dada neste instante:
//  - bolsa aberta → ao preço de FECHO dessa sessão (o jogo só tem preços diários);
//  - antes da abertura de um dia útil → ABERTURA desse dia;
//  - depois do fecho, fim de semana ou feriado → ABERTURA da próxima sessão.
export function executionTarget(now = new Date()) {
  const { ymd, mins } = etParts(now);
  if (isTradingDay(ymd) && mins < OPEN_MIN) return { date: ymd, at: 'open', when: etToDate(ymd, OPEN_MIN).toISOString() };
  if (isTradingDay(ymd) && mins < closeMin(ymd)) return { date: ymd, at: 'close', when: etToDate(ymd, closeMin(ymd)).toISOString() };
  const d = nextTradingDay(ymd);
  return { date: d, at: 'open', when: etToDate(d, OPEN_MIN).toISOString() };
}

// Texto local amigável: "hoje às 14:30", "amanhã às 14:30", "segunda às 14:30".
export function friendlyWhen(date, now = new Date()) {
  const d = new Date(date);
  const time = d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  const day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayD = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((dayD - day0) / 86400000);
  if (diff === 0) return `hoje às ${time}`;
  if (diff === 1) return `amanhã às ${time}`;
  if (diff > 1 && diff < 7) return `${d.toLocaleDateString('pt-PT', { weekday: 'long' })} às ${time}`;
  return `${d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })} às ${time}`;
}
