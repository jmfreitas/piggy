#!/usr/bin/env python3
"""Gera data/market.json SIMULADO (marcado demo:true) para testar a app sem rede.
Não são preços reais."""
import json, math, random, re, datetime as dt
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
text = (ROOT / "js" / "config.js").read_text(encoding="utf-8")
tickers = list(dict.fromkeys(re.findall(r"ticker:\s*'([^']+)'", text)))
# (preço inicial, retorno anual, volatilidade anual) — valores ilustrativos
params = {"SHY": (82, .03, .02), "SPY": (560, .09, .16), "QQQ": (480, .12, .23), "VNQ": (88, .04, .20),
          "GLD": (240, .10, .15), "XLV": (140, .05, .14), "XLE": (90, .02, .26),
          "^GSPC": (5600, .09, .16), "^IXIC": (17500, .12, .23),
          "XLK": (230, .13, .24), "ACWI": (120, .08, .15), "XLY": (200, .08, .22), "XLP": (80, .05, .13),
          "XLC": (95, .10, .21), "SLV": (28, .08, .32), "PICK": (40, .06, .28), "UFO": (30, .07, .35),
          "XLF": (48, .08, .19), "XLU": (75, .06, .16), "XLI": (135, .08, .18), "SMH": (250, .15, .38),
          "QTUM": (85, .14, .40), "AIQ": (45, .12, .27)}
random.seed(42)
end = dt.date.today() - dt.timedelta(days=1)
days = []
d = end - dt.timedelta(days=600)
while d <= end:
    if d.weekday() < 5: days.append(d.isoformat())
    d += dt.timedelta(days=1)
days = days[-420:]
market_shock = [random.gauss(0, 1) for _ in days]
series = {}
for t in tickers:
    p0, mu, sig = params.get(t, (100, .06, .18))
    beta = 0 if t in ("SHY", "GLD", "SLV") else 0.7
    p, cs, os_ = p0, [], []
    for i, _ in enumerate(days):
        z = beta * market_shock[i] + math.sqrt(1 - beta ** 2) * random.gauss(0, 1)
        gap = sig / math.sqrt(252) * 0.3 * random.gauss(0, 1)
        os_.append(round(p * math.exp(gap), 4))
        p *= math.exp((mu - sig ** 2 / 2) / 252 + sig / math.sqrt(252) * z)
        cs.append(round(p, 4))
    series[t] = {"d": days, "o": os_, "c": cs}
data = {"meta": {"updated": days[-1], "demo": True, "source": "SIMULADO — não são preços reais"}, "series": series}
(ROOT / "data" / "market.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
print("demo escrito:", tickers, days[0], "→", days[-1])
