#!/usr/bin/env python3
"""Atualiza data/market.json com preços diários reais (abertura e fecho) — Yahoo Finance via yfinance.

- Os tickers são lidos de js/config.js (campos `ticker: '...'`), fonte única de verdade.
- Os feriados da NYSE são lidos de js/hours.js, para saber qual é a última sessão fechada.
- Junta (merge) com o ficheiro existente: nunca perde dias que já tinha, mesmo que o Yahoo
  devolva menos dados numa execução.
- Descarta a barra do dia corrente enquanto a sessão de Nova Iorque não fechou (seria um
  preço a meio do dia, não o fecho).
- Se os dados ficarem atrás da última sessão fechada, deixa um aviso no Actions
  (::warning::) e marca meta.stale = true.

Uso:  python scripts/update_market.py [--days 420] [--out data/market.json]
"""
import argparse, json, re, sys, time, datetime as dt
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
ET = ZoneInfo("America/New_York")


def tickers_from_config():
    text = (ROOT / "js" / "config.js").read_text(encoding="utf-8")
    return list(dict.fromkeys(re.findall(r"ticker:\s*'([^']+)'", text)))


def nyse_calendar():
    text = (ROOT / "js" / "hours.js").read_text(encoding="utf-8")
    def grab(name):
        m = re.search(name + r"\s*=\s*new Set\(\[(.*?)\]\)", text, re.S)
        return set(re.findall(r"'(\d{4}-\d{2}-\d{2})'", m.group(1))) if m else set()
    return grab("HOLIDAYS"), grab("EARLY_CLOSE")


HOLIDAYS, EARLY = nyse_calendar()


def is_trading_day(d: dt.date) -> bool:
    return d.weekday() < 5 and d.isoformat() not in HOLIDAYS


def session_closed(d: dt.date, now_et: dt.datetime) -> bool:
    """A sessão do dia d já fechou (com 15 min de margem)?"""
    if d < now_et.date():
        return True
    if d > now_et.date():
        return False
    close = dt.time(13, 15) if d.isoformat() in EARLY else dt.time(16, 15)
    return now_et.time() >= close


def last_closed_session(now_et: dt.datetime) -> dt.date:
    d = now_et.date()
    while not (is_trading_day(d) and session_closed(d, now_et)):
        d -= dt.timedelta(days=1)
    return d


def fetch_one(yf, t, start, end, tries=3):
    last_err = None
    for i in range(tries):
        try:
            df = yf.Ticker(t).history(start=start, end=end, interval="1d", auto_adjust=True, actions=False)
            if df is not None and not df.empty:
                return df
            last_err = "vazio"
        except Exception as e:  # rate limit, rede, etc.
            last_err = repr(e)
        time.sleep(5 * (i + 1) ** 2)
    print(f"::warning::Sem dados para {t} ({last_err})")
    return None


def fetch(tickers, days, now_et):
    import yfinance as yf
    start = (now_et.date() - dt.timedelta(days=int(days * 1.6))).isoformat()
    end = (now_et.date() + dt.timedelta(days=2)).isoformat()  # fim explícito: inclui sempre o último dia
    series = {}
    for t in tickers:
        df = fetch_one(yf, t, start, end)
        if df is None:
            continue
        df = df.dropna(subset=["Close"])
        rows = {}
        for idx, r in df.iterrows():
            d = idx.date() if hasattr(idx, "date") else idx
            if not session_closed(d, now_et):  # barra a meio do dia: ignorar
                continue
            o = r["Open"] if r["Open"] == r["Open"] else r["Close"]
            rows[d.isoformat()] = (round(float(o), 4), round(float(r["Close"]), 4))
        if rows:
            series[t] = rows
            print(f"{t}: {len(rows)} sessões, última {max(rows)}")
        time.sleep(1)  # ser simpático com o Yahoo
    return series


def merge(old_series, new_rows, days):
    """Junta dados antigos (formato d/o/c) com os novos (dict data -> (o, c)); os novos ganham."""
    rows = {}
    if old_series:
        os_ = old_series.get("o") or old_series["c"]
        for d, o, c in zip(old_series["d"], os_, old_series["c"]):
            rows[d] = (o, c)
    rows.update(new_rows or {})
    ds = sorted(rows)[-days:]
    return {"d": ds, "o": [rows[d][0] for d in ds], "c": [rows[d][1] for d in ds]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=420)
    ap.add_argument("--out", default=str(ROOT / "data" / "market.json"))
    a = ap.parse_args()
    now_et = dt.datetime.now(ET)
    tickers = tickers_from_config()
    out = Path(a.out)
    old = {}
    if out.exists():
        try:
            o = json.loads(out.read_text(encoding="utf-8"))  # séries antigas (para juntar e comparar)
            if not o.get("meta", {}).get("demo"):
                old = o.get("series", {})
        except Exception:
            pass
    new = fetch(tickers, a.days, now_et)
    missing = [t for t in tickers if t not in new]
    if len(new) < len(tickers) // 2:
        print(f"::error::Demasiados tickers falharam ({len(missing)}/{len(tickers)}): {missing}. Ficheiro não alterado.")
        sys.exit(1)
    series = {t: merge(old.get(t), new.get(t), a.days) for t in tickers if t in new or t in old}
    expected = last_closed_session(now_et).isoformat()
    updated = max(s["d"][-1] for s in series.values())
    behind = sorted(t for t, s in series.items() if s["d"][-1] < expected)
    stale = updated < expected
    if behind:
        print(f"::warning::Sem a sessão de {expected} para: {', '.join(behind)}")
    if old and all(series.get(t) == old.get(t) for t in set(series) | set(old)):
        print(f"Sem dados novos (até {updated}); ficheiro não alterado.")
        return
    data = {"meta": {"updated": updated, "expected": expected, "stale": stale,
                     "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
                     "demo": False, "source": "Yahoo Finance (yfinance), preços ajustados", "missing": missing, "behind": behind},
            "series": series}
    out.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    print(f"Escrito {out}: {len(series)} séries, até {updated} (esperado {expected}){' — DESATUALIZADO' if stale else ''}")


if __name__ == "__main__":
    main()
