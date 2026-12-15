# 🐷 Mealheiro Mágico

Jogo/PWA de literacia financeira para crianças dos 6 aos 12 anos: poupar, investir por setores, risco, prazo, custos, resgate, com valores ligados ao mercado real dos EUA (S&P 500 / NASDAQ).

O desenho completo está em [`docs/DESENHO.md`](docs/DESENHO.md).

## Estrutura

```
index.html              app (uma página, sem build)
css/app.css
js/config.js            regras do jogo: produtos, tickers, níveis, cartões, limiares
js/market.js            preços e indicadores (tendência, volatilidade, jornal)
js/state.js             livro de movimentos, posições, resgate, resumos, espelho IBKR, export/import
js/charts.js            gráficos SVG
js/app.js               interface
sw.js, manifest.webmanifest, icons/   PWA
data/market.json        fechos diários (gerado)
scripts/update_market.py   atualiza market.json (yfinance)
scripts/make_demo_data.py  gera dados SIMULADOS para testes
.github/workflows/update-market.yml   atualização diária automática
```

## Publicar no GitHub Pages

1. Cria um repositório (ex.: `piggy`) e faz push destes ficheiros para `main`.
2. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.
3. Se a pasta `.github/workflows/` não existir no teu repositório, copia `docs/update-market.yml` para `.github/workflows/update-market.yml`.
4. **Settings → Actions → General → Workflow permissions → Read and write**.
5. **Actions → “Atualizar dados de mercado” → Run workflow** para substituir os dados de demonstração por preços reais. Depois disso corre sozinho nos dias úteis às 22:17 UTC.
6. Abre `https://<utilizador>.github.io/<repo>/` no telemóvel/tablet e escolhe **Adicionar ao ecrã principal**.

> ⚠️ O `data/market.json` incluído é **simulado** (a app mostra um aviso amarelo) até a Action correr pela primeira vez.

## Testar localmente

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Instalar como app

- **Android / Chrome / Edge:** toca em **Instalar** na barra do topo (ou em 🔒 Pais → “📲 Instalar no ecrã principal”).
- **iPhone / iPad:** no Safari, **Partilhar ⬆️ → Adicionar ao ecrã principal**.
- Num dispositivo novo, a app começa vazia: usa **“⬆️ Já tenho um jogo guardado”** no ecrã de boas-vindas para importar a cópia exportada.
- Quando sai uma versão nova, aparece **“✨ Atualizar”** no topo.

## Primeiros passos no jogo

1. 🔒 **Pais** → escolher código → **Novo jogador** (nome, avatar, nível 🪙 Aprendiz / 💼 Investidor / 📊 Analista, meta opcional).
2. **Depositar na carteira** (semanada, presente, tarefa).
3. A criança vai a 🌱 **Investir**, escolhe onde pôr o dinheiro e pode **Resgatar** de volta para a carteira.
4. Cada decisão aparece no **Espelho IBKR** (área dos pais) para replicares na conta real; marca como feito. Exporta CSV se quiseres.
5. Exporta o jogo (💾) regularmente. O ficheiro JSON serve de cópia de segurança e para continuar noutro dispositivo.

## Mudar setores / tickers

Edita `PRODUCTS` em `js/config.js` (`ticker` = referência de preço; `ucits` = sugestão para a IBKR). O script de dados lê os tickers desse mesmo ficheiro. Volta a correr a Action.

## Notas

- Não há ligação automática à IBKR: as ordens reais são sempre executadas por um adulto.
- O código dos pais só evita toques acidentais; não protege dados.
- Taxas, impostos e comissões são regras do jogo, configuráveis. Não são aconselhamento financeiro nem fiscal.
