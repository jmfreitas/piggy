# Mealheiro Mágico — desenho do jogo (v0.1)

Jogo de literacia financeira para crianças dos **6 aos 12 anos**. É um mealheiro digital: quando o dinheiro chega, a criança escolhe **onde ele vai viver**. Cada opção tem risco, prazo e custos diferentes, e o valor acompanha o **mercado real dos EUA** (S&P 500 e NASDAQ).

## 1. Princípios

1. **Explicar, mas aos poucos.** Os cartões *Aprende* aparecem quando o conceito surge no jogo (primeiro depósito, primeiro investimento, primeiro resgate…) e o texto depende do nível da criança.
2. **Funciona sem saber ler.** No nível 1 há ícones grandes, cores com palavra/pontos (a cor nunca aparece sozinha), moedas para escolher valores e 🔊 em todo o lado (voz pt-PT do próprio dispositivo).
3. **Nada de mecânicas de casino.** Não há confetis ao investir, sequências de dias seguidos, rankings por rendimento ou notificações de “o mercado está a mexer”. Há um **tempo de espera** (por defeito 7 dias) antes de voltar a mexer no mesmo investimento. As medalhas premeiam poupar, ter paciência e diversificar.
4. **Mercado real, sem inventar causas.** O “Jornal da semana” só descreve factos dos dados (o que subiu, o que desceu, que setores estão em urso ou tempestade). As explicações sobre notícias reais ficam a cargo dos pais, numa nota.
5. **Consequências reais, escondidas da criança.** Cada decisão gera uma operação no *Espelho IBKR* (área dos pais), para replicar numa conta familiar com valores simbólicos.

## 2. Contas e fluxo do dinheiro

```
Pais ──depósito──▶ 👛 Carteira (conta corrente, 0%)
                       │  investir ▲ │ resgatar (− custo − imposto)
                       ▼            │
             🐷 Cofre · 🛡️ Obrigações · 🏙️ S&P 500 · 💻 Tecnologia · 🏠 Casas · 🥇 Ouro · 💊 Saúde · ⚡ Energia
👛 Carteira ──gastar──▶ fora do jogo (dinheiro “real” entregue pelos pais)
```

- **Carteira**: é onde o dinheiro entra e para onde volta depois de um resgate. Não rende nada.
- **Investir**: compra unidades ao último preço de fecho disponível (valor em € × variação percentual do ETF de referência).
- **Resgatar**: vende ¼, ½, tudo ou uma percentagem (nível 3). Antes de confirmar aparece a conta toda: vale agora, puseste, ganho/perda, custo de resgate, imposto e o que vai para a carteira.
- **Cofre**: juro composto diário à taxa definida pelos pais. A taxa fica guardada com histórico, por isso mudá-la não altera juros passados. O imposto aplica-se aos juros quando se resgata.

## 3. Produtos e referências de mercado

| Produto | Ícone | Ref. de preço (EUA) | Sugestão UCITS p/ IBKR* | Risco | Prazo | Nível |
|---|---|---|---|---|---|---|
| Cofre | 🐷 | taxa fixa (pais) | depósito/conta poupança | 0 Sem risco | Curto | 1 |
| Empréstimos ao Estado | 🛡️ | SHY (Treasuries 1–3a) | IBTS | 1 Pouco | Curto | 2 |
| As 500 grandes | 🏙️ | SPY (S&P 500) | CSPX / VUAA | 2 Médio | Longo | 1 |
| Tecnologia | 💻 | QQQ (NASDAQ-100) | EQQQ / CNDX | 3 Alto | Longo | 1 |
| Casas e prédios | 🏠 | VNQ (REITs EUA) | IUSP | 3 Alto | Longo | 2 |
| Ouro | 🥇 | GLD | SGLN / IGLN | 2 Médio | Médio | 2 |
| Saúde | 💊 | XLV | IUHC | 2 Médio | Longo | 2 |
| Energia | ⚡ | XLE | IUES | 3 Alto | Médio | 3 |

Painel “O mercado”: **^GSPC** (S&P 500) e **^IXIC** (NASDAQ Composite).

\* Quem vive na UE normalmente não consegue comprar ETFs domiciliados nos EUA (falta-lhes o KID exigido pelo PRIIPs). As sugestões UCITS são pontos de partida: confirma ticker, bolsa, moeda e custos na IBKR antes de usar. Para mudar a referência de um setor, edita `ticker`/`ucits` em `js/config.js`. O script de dados lê os tickers desse mesmo ficheiro.

### Porquê setores e não ações individuais
Para crianças desta idade, “Tecnologia” ou “Casas” faz sentido; “NVDA” não. Um ETF por setor também simplifica o espelho na IBKR (uma ordem por decisão) e já traz diversificação. Mais tarde (12+) pode existir um modo “olhar lá para dentro”, que mostra as maiores empresas de cada cesto.

## 4. Indicadores (calculados no browser a partir dos fechos diários)

| Indicador | Como se calcula | Como a criança o vê |
|---|---|---|
| **Risco** | Fixo por produto (0–4) | Cor + pontos ●●○○ + palavra |
| **Prazo** | Fixo por produto | 🌱 curto (<1a) · 🌿 médio (1–5a) · 🌳 longo (>5a) |
| **Custos** | Comissão de resgate % (configurável) + imposto % sobre o ganho | Ponto verde/amarelo/vermelho; % no nível 3 |
| **Tendência** | 🐻 urso se cair ≥20% desde o máximo de 52 semanas, ou se estiver abaixo da média de 200 dias com 6 meses < −5%. 🐂 touro se estiver acima da média de 200 dias com 6 meses > +5%. Caso contrário ➡️ | 🐂 A valorizar · 🐻 A desvalorizar · ➡️ Sem direção |
| **Seta do mês** | Retorno de 21 sessões, ±2% | ↗️ ↘️ ➡️ (nível 3) |
| **“Tempo” (volatilidade)** | Desvio-padrão anualizado das variações diárias de 6 meses | ☀️ <15% · ⛅ 15–25% · ⛈️ >25% |

Os limiares estão em `THRESHOLDS` (`js/config.js`).

## 5. Níveis (escolhidos pelos pais)

| | 🌱 Semente (6–7) | 🌿 Rebento (8–9) | 🌳 Árvore (10–12) |
|---|---|---|---|
| Produtos | Cofre, S&P 500, Tecnologia | + Obrigações, Casas, Ouro, Saúde | + Energia |
| Texto | Quase nenhum; 🔊 | Frases curtas | Detalhe, % e termos certos |
| Indicadores | Cor do risco, prazo, 🐂/🐻, ☀️/⛈️ | + palavras, custos por cor, mini-gráfico de 6 meses | + %, volatilidade, máximo de 52 semanas, imposto |
| Resgate | ¼ ½ Tudo; mostra quanto recebe | + custo e imposto | + percentagem livre |
| Resumo | Visão geral | + gráfico de evolução | + lista de movimentos e ganho realizado |
| Jornal | — | Factos simples | Factos com % |

## 6. Ecrãs

- **🏠 Início**: carteira (gastar/investir), os meus investimentos (ganho ▲/▼), meta opcional.
- **🌱 Investir**: cartões por setor com todos os indicadores; ao tocar abre o detalhe, “Pôr dinheiro” com moedas (+1 +2 +5 +10 +20, ½, Tudo) e “Resgatar”.
- **📈 Mercado**: S&P 500 e NASDAQ, tabela por setor, Jornal da semana com a nota dos pais.
- **📊 Resumo**: visão geral (distribuição), evolução (valor vs. dinheiro que entrou), resumo do ano (escolher o ano), resumo desde o início, medalhas, movimentos.
- **💡 Aprender**: os 13 cartões; os de níveis acima aparecem bloqueados.
- **🔒 Pais** (código local): jogadores e níveis, depósitos e levantamentos, Espelho IBKR (pendente/feito, CSV), regras (taxa do cofre, imposto, comissões, dias de espera, voz, nota do jornal, URL dos dados), exportar/importar, apagar.

## 7. Dados e persistência

- O estado fica em `localStorage` (por browser/dispositivo). A fonte de verdade é o **livro de movimentos** de cada criança (`deposit`, `withdraw`, `invest`, `redeem`); posições e resumos calculam-se a partir dele.
- **Exportar/Importar** gera um JSON com tudo (jogadores, movimentos, regras, espelho), para fazer cópias e continuar noutro dispositivo.
- `data/market.json` é atualizado em dias úteis por GitHub Action (`scripts/update_market.py`, fechos ajustados via yfinance). A app usa *network-first* para os dados e *cache-first* para o resto, por isso funciona offline.

## 8. Espelho IBKR — recomendações práticas

- Em valores simbólicos, a **comissão mínima por ordem** pode valer muitos % do montante. Opções: agrupar as operações pendentes e executá-las 1×/mês; ou usar no jogo um “custo de resgate” que reflita esse peso real (é configurável por produto).
- Executar sempre com o equivalente UCITS e registar a nota (preço/quantidade) quando marcares como feito.
- Câmbio EUR/USD, preço de execução e frações de unidades vão afastar o valor real do valor do jogo. É normal e pode até ser uma conversa interessante mais tarde.
- A taxa de imposto por defeito (28%) é apenas uma regra do jogo, configurável. Confirma o tratamento fiscal real com quem te aconselha (não sou consultor fiscal nem financeiro).

## 9. Próximas iterações sugeridas

1. Teste com as crianças: o nível 1 percebe-se só com ícones e voz?
2. Modo “máquina do tempo” (rejogar 2008/2020 com dados históricos) como mini-jogo à parte, sem tocar no saldo real.
3. Ver as maiores empresas dentro de cada setor (nível 3).
4. Sincronização opcional entre dispositivos (ex.: ficheiro num gist privado) em vez de exportar/importar à mão.
5. Inflação visível: mostrar o “poder de compra” da carteira parada.
