#!/usr/bin/env python3
"""Atualiza data/market.json com fechos diários reais (Yahoo Finance via yfinance).

Os tickers são lidos de js/config.js (campos `ticker: '...'`), para haver uma
única fonte de verdade. Corre diariamente via GitHub Actions.

Uso:  python scripts/update_market.py [--days 420] [--out data/market.json]
"""
import argparse, json, re, sys, datetime as dt
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def tickers_from_config():
    text = (ROOT / "js" / "config.js").read_text(encoding="utf-8")
    found = re.findall(r"ticker:\s*'([^']+)'", text)
    seen, out = set(), []
    for t in found:
        if t not in seen:
            seen.add(t); out.append(t)
    return out


def fetch(tickers, days):
    import yfinance as yf  # import aqui para o script de teste não precisar dele
    start = (dt.date.today() - dt.timedelta(days=int(days * 1.6))).isoformat()
    series = {}
    for t in tickers:
        df = yf.download(t, start=start, interval="1d", auto_adjust=True, progress=False, threads=False)
        if df is None or df.empty:
            print(f"AVISO: sem dados para {t}", file=sys.stderr)
            continue
        close, opn = df["Close"], df["Open"]
        if hasattr(close, "columns"):  # yfinance recente devolve MultiIndex
            close, opn = close.iloc[:, 0], opn.iloc[:, 0]
        close = close.dropna().tail(days)
        opn = opn.reindex(close.index).fillna(close)
        series[t] = {"d": [i.strftime("%Y-%m-%d") for i in close.index],
                     "o": [round(float(v), 4) for v in opn.values],
                     "c": [round(float(v), 4) for v in close.values]}
        print(f"{t}: {len(close)} fechos até {series[t]['d'][-1]}")
    return series


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=420)
    ap.add_argument("--out", default=str(ROOT / "data" / "market.json"))
    a = ap.parse_args()
    tickers = tickers_from_config()
    series = fetch(tickers, a.days)
    missing = [t for t in tickers if t not in series]
    if len(series) < len(tickers) // 2:
        sys.exit(f"Demasiados tickers falharam ({missing}); ficheiro não alterado.")
    out = Path(a.out)
    # Mantém dados antigos de tickers que falharam hoje.
    if out.exists() and missing:
        old = json.loads(out.read_text(encoding="utf-8"))
        if not old.get("meta", {}).get("demo"):
            for t in missing:
                if t in old.get("series", {}):
                    series[t] = old["series"][t]
    updated = max(s["d"][-1] for s in series.values())
    data = {"meta": {"updated": updated, "generatedAt": dt.datetime.utcnow().isoformat(timespec="seconds") + "Z",
                     "demo": False, "source": "Yahoo Finance (yfinance), fechos ajustados", "missing": missing},
            "series": series}
    out.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    print(f"Escrito {out} ({len(series)} séries, até {updated})")


if __name__ == "__main__":
    main()
