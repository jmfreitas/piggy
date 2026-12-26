# Mealheiro Mágico — desenho do jogo (v0.5)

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
- **Investir**: cria uma ordem que é executada segundo o horário da bolsa (secção 9). O valor em € acompanha a variação percentual do ETF de referência.
- **Resgatar**: vende ¼, ½, tudo ou uma percentagem (nível 3). Antes de confirmar aparece a conta toda: vale agora, puseste, ganho/perda, custo de resgate, imposto e o que vai para a carteira.
- **Cofre**: juro composto diário à taxa definida pelos pais. A taxa fica guardada com histórico, por isso mudá-la não altera juros passados. O imposto aplica-se aos juros quando se resgata.

## 3. Produtos e referências de mercado (v0.3)

Cada cartão mostra a referência de forma discreta (ex.: “ref. **XLK** · Technology Select Sector SPDR”). No ecrã Investir, os produtos aparecem agrupados (as cores dos grupos foram validadas para daltonismo). No fim da página há a lista “Ainda por desbloquear”, com o que cada nível acima traz.

| Nível | Grupo | Produto | Ref. (EUA) | Sugestão UCITS p/ IBKR* | Risco | Prazo |
|---|---|---|---|---|---|---|
| 1 | 🛡️ Seguro | 🐷 Cofre | taxa dos pais | depósito | 0 | Curto |
| 1 | 🌍 Base | 🏙️ As 500 grandes | SPY | CSPX / VUAA | 2 | Longo |
| 1 | 🏘️ Setores | 💻 Tecnologia | **XLK** (antes QQQ) | IUIT | 3 | Longo |
| 1 | 🏘️ Setores | 💊 Saúde | XLV | IUHC | 2 | Longo |
| 1 | 🏘️ Setores | 🛍️ Marcas e lojas | XLY | IUCD (confirmar) | 3 | Longo |
| 1 | 🏘️ Setores | 🛒 Supermercado | XLP | IUCS (confirmar) | 2 | Longo |
| 1 | 🏘️ Setores | 💡 Água e luz | XLU | IUUS (confirmar) | 2 | Longo |
| 2 | 🛡️ Seguro | 📜 Empréstimos ao Estado | SHY | IBTS | 1 | Curto |
| 2 | 🌍 Base | 🌍 O mundo todo | ACWI | SSAC (confirmar) | 2 | Longo |
| 2 | 🏘️ Setores | 🎮 Internet e vídeos | XLC | IUCM | 3 | Longo |
| 2 | 🏘️ Setores | 🏠 Casas e prédios | VNQ | IUSP | 3 | Longo |
| 2 | ⛏️ Metais | 🥇 Ouro | GLD | SGLN / IGLN (ETC) | 2 | Médio |
| 2 | ⛏️ Metais | 🥈 Prata | SLV | PHAG (ETC, confirmar) | 4 | Médio |
| 2 | ⛏️ Metais | ⛏️ Minas | PICK | a definir | 4 | Médio |
| 2 | 🏘️ Setores | 🏦 Bancos | XLF | IUFS (confirmar) | 3 | Longo |
| 3 | 🚀 Futuro | 🛰️ Espaço | UFO | JEDI | 4 | Longo |
| 3 | 🏘️ Setores | ⚡ Energia | XLE | IUES | 3 | Médio |
| 3 | 🏘️ Setores | 🏭 Fábricas e transportes | XLI | IUIS | 2 | Longo |
| 3 | 🚀 Futuro | 🔌 Chips | SMH | SMH / VVSM (confirmar) | 4 | Longo |
| 3 | 🚀 Futuro | 🤖 Inteligência artificial | AIQ | XAIX (confirmar) | 3 | Longo |
| 3 | 🚀 Futuro | ⚛️ Computação quântica | QTUM | QNTM | 4 | Longo |

Painel “O mercado”: **^GSPC** (S&P 500) e **^IXIC** (NASDAQ Composite). O QQQ continua nos dados apenas para a migração da Tecnologia: na primeira abertura da v0.3, as posições antigas em Tecnologia são convertidas de QQQ para XLK sem alterar o valor atual.

\* Quem vive na UE normalmente não consegue comprar ETFs domiciliados nos EUA (falta-lhes o KID exigido pelo PRIIPs). As sugestões marcadas “(confirmar)” não foram verificadas: confirma ticker, bolsa, moeda e custos na IBKR antes de usar. Para mudar a referência de um setor, edita `PRODUCTS` em `js/config.js`. O script de dados lê os tickers desse mesmo ficheiro.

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

| | 🪙 Aprendiz (6–7) | 💼 Investidor (8–9) | 📊 Analista (10–12) |
|---|---|---|---|
| Produtos | Cofre, S&P 500, Tecnologia, Saúde, Marcas, Supermercado, Água e luz | + Obrigações, Mundo, Internet, Casas, Bancos, Ouro, Prata, Minas | + Energia, Indústria, Espaço, Chips, IA, Quântica |
| Texto | Quase nenhum; 🔊 | Frases curtas | Detalhe, % e termos certos |
| Indicadores | Cor do risco, prazo, 🐂/🐻, ☀️/⛈️ | + palavras, custos por cor, mini-gráfico de 6 meses | + %, volatilidade, máximo de 52 semanas, imposto |
| Resgate | ¼ ½ Tudo; mostra quanto recebe | + custo e imposto | + percentagem livre |
| Resumo | Visão geral + gráfico do património | igual | + lista de movimentos e ganho realizado |
| Jornal | — | Factos simples | Factos com % |

## 6. Ecrãs

- **🏠 Início**: carteira (gastar/investir), os meus investimentos (ganho ▲/▼), meta opcional.
- **🌱 Investir**: cartões por setor com todos os indicadores; ao tocar abre o detalhe, “Pôr dinheiro” com moedas (+1 +2 +5 +10 +20, ½, Tudo) e “Resgatar”.
- **📈 Mercado**: S&P 500 e NASDAQ, tabela por setor, Jornal da semana com a nota dos pais.
- **📊 Resumo**: visão geral (distribuição); gráfico do património (áreas empilhadas: carteira, cofre e investido ao custo, com uma faixa de ganho ▲ ou perda ▼ por cima e a linha do dinheiro que entrou; tem tooltip e tabela); resumo do ano (escolher o ano), resumo desde o início, medalhas, movimentos.
- **💡 Aprender**: os 15 cartões; os de níveis acima aparecem bloqueados.
- **🔒 Pais** (código local): jogadores e níveis, depósitos e levantamentos, Espelho IBKR (pendente/feito, CSV), regras (taxa do cofre, imposto, comissões, dias de espera, voz, nota do jornal, URL dos dados), exportar/importar, apagar.

## 7. Dados e persistência

- O estado fica em `localStorage` (por browser/dispositivo). A fonte de verdade é o **livro de movimentos** de cada criança (`deposit`, `withdraw`, `invest`, `redeem`); posições e resumos calculam-se a partir dele.
- **Exportar/Importar** gera um JSON com tudo (jogadores, movimentos, regras, espelho), para fazer cópias e continuar noutro dispositivo.
- `data/market.json` é atualizado em dias úteis por GitHub Action (`scripts/update_market.py`, fechos ajustados via yfinance). A app usa *network-first* para os dados e *cache-first* para o resto, por isso funciona offline.
- **Robustez dos dados (v0.4.1):** a Action corre três vezes (22:17, 01:47 e 07:17 UTC) e só faz commit quando há dados novos. O script junta os dados novos aos que já existiam (nunca perde dias), ignora a barra do dia enquanto a sessão de Nova Iorque não fechou (evita usar um preço a meio do dia como “fecho”) e deixa um aviso no Actions, com `meta.stale = true`, se faltar a última sessão fechada.
- **Na app:** os preços voltam a ser pedidos quando a app regressa ao ecrã (e a cada 15 min), e as ordens na fila executam-se logo que os dados chegam. Se os dados estiverem atrasados mais de 4 h em relação à última sessão fechada, aparece um aviso no topo. A área dos pais tem **🔄 Atualizar preços agora**. Uma ordem nunca é executada com a barra de um dia cuja sessão ainda não fechou.

## 8. Espelho IBKR — recomendações práticas

- Em valores simbólicos, a **comissão mínima por ordem** pode valer muitos % do montante. Opções: agrupar as operações pendentes e executá-las 1×/mês; ou usar no jogo um “custo de resgate” que reflita esse peso real (é configurável por produto).
- Executar sempre com o equivalente UCITS e registar a nota (preço/quantidade) quando marcares como feito.
- Câmbio EUR/USD, preço de execução e frações de unidades vão afastar o valor real do valor do jogo. É normal e pode até ser uma conversa interessante mais tarde.
- A taxa de imposto por defeito (28%) é apenas uma regra do jogo, configurável. Confirma o tratamento fiscal real com quem te aconselha (não sou consultor fiscal nem financeiro).

## 9. Horário da bolsa e ordens (v0.2)

Investir e resgatar em produtos de bolsa já não acontece no momento: cria uma **ordem** que fica **na fila** até haver preço.

| Quando a criança dá a ordem (hora de Nova Iorque) | Preço usado no jogo |
|---|---|
| Dia útil, antes das 9:30 | **Abertura** desse dia |
| Dia útil, 9:30–16:00 (13:00 nos dias curtos) | **Fecho** dessa sessão |
| Depois do fecho, fim de semana ou feriado | **Abertura** da sessão seguinte |

- **Porquê o fecho e não “já”:** o jogo só tem preços diários (abertura e fecho), atualizados à noite pela GitHub Action. Executar ao último preço conhecido seria usar um preço antigo. O fecho da sessão é o primeiro preço honesto depois da ordem. Por isso a ordem resolve-se no dia seguinte, quando a app recebe os dados, e a criança vê “✅ A tua ordem foi executada”.
- O **dinheiro de uma compra fica reservado** enquanto a ordem espera: sai da carteira, aparece em “⏳ Na fila” e conta para o total. Um **resgate** mostra uma estimativa e o valor final só se sabe na execução.
- **Só pode haver uma ordem na fila por produto**, e pode ser **cancelada** enquanto espera.
- O **🐷 Cofre** é um depósito bancário: é sempre imediato, sem horário de bolsa.
- **Calendário:** feriados e dias curtos da NYSE de 2026 a 2028 estão em `js/hours.js`, segundo o calendário oficial. É preciso acrescentar cada ano novo. Se um feriado não previsto aparecer nos dados, a ordem usa a abertura da sessão seguinte.
- **Indicador:** 🌞/🌙 no nível 1; 🟢 “Bolsa aberta · fecha hoje às 21:00” ou 🔴 “Bolsa fechada · abre segunda às 14:30” (hora local) nos outros níveis. Há um cartão Aprende novo, “Horário da bolsa”.
- **Espelho IBKR:** cada ordem indica se o jogo a executa na abertura ou no fecho, e quando. Para o preço real ficar parecido com o do jogo, podem usar-se ordens de leilão (*market-on-open* / *market-on-close*). Atenção: os ETFs UCITS negoceiam em bolsas europeias, com horários e leilões diferentes dos da NYSE, por isso a correspondência nunca vai ser exata.

## 10. Instalação como app (v0.4)

- **Chrome/Edge (Android e computador):** quando o browser indica que a app pode ser instalada, aparece uma barra discreta “📲 Instala o Mealheiro…” com o botão **Instalar** (pode fechar-se com ✖ e não volta a aparecer). O mesmo botão está sempre disponível no cartão “📲 Instalar no ecrã principal” da área dos pais e no ecrã de boas-vindas.
- **iPhone/iPad:** o Safari não tem instalação automática, por isso a app mostra os passos: **Partilhar ⬆️ → Adicionar ao ecrã principal ➕**. Tem ícone próprio (`apple-touch-icon`, 180 px) e abre em ecrã inteiro.
- **Outros browsers:** instruções para usar o menu do browser.
- **Já instalada:** a barra desaparece e o cartão mostra “✅ Já estás a usar a app instalada”.
- **Dispositivo novo:** a app instalada começa vazia, porque os dados ficam no browser. O ecrã de boas-vindas tem **“⬆️ Já tenho um jogo guardado”** para importar a cópia exportada, sem ser preciso criar código primeiro.
- **Versões novas:** o service worker novo fica à espera e a app mostra **“✨ Há uma versão nova do Mealheiro. Atualizar”**. Assim nunca se misturam ficheiros de versões diferentes. A app procura atualizações sempre que volta ao ecrã.
- **Manifesto:** `id`, descrição, categorias, atalhos (Investir, Resumo, Área dos pais, num toque longo no ícone) e capturas de ecrã para a janela de instalação mais completa (Android/Chrome).
- **Nota de transição:** quem tem a v0.3 instalada recebe a v0.4 depois de fechar e voltar a abrir a app uma vez. A partir daí, as atualizações seguintes aparecem com o botão “Atualizar”.

## 11. Preços de mercado e histórico por investimento (v0.5)

- **Preço atual em cada ETF:** junto à linha da referência aparece o último fecho do ETF, a data e a variação do dia (ex.: “ref. **XLK** · … · **167,56 US$** fecho 24/12 ▲ +0,4%”). No nível 1 só a seta ▲/▼. Tocar no preço abre o cartão Aprende **“O preço de uma unidade”** (o preço é de uma unidade, em dólares; no jogo o valor em € segue a variação percentual).
- **🌱 As minhas entradas** (detalhe do produto): cada compra com valor posto, data, abertura/fecho (nível 3), preço do ETF na entrada (nível 2+), quanto vale hoje e o ganho/perda (com % no nível 3). Os resgates usam custo médio, por isso cada entrada mostra “restam X%” quando parte foi resgatada; a soma das entradas é igual ao valor da posição.
- **↩️ As minhas saídas:** cada resgate com o que foi para a carteira, data, preço do ETF e ganho; ao tocar abre a conta completa (valia, tinhas posto, ganho, custo de resgate, imposto, preço e abertura/fecho).
- **Gráfico de 12 meses** com ● nas entradas e ○ nos resgates; agora encolhe para caber no telemóvel.
- **Movimentos** (Resumo, nível 3): investimentos e resgates mostram o preço do ETF e, nos resgates, o ganho/perda.
- **Dados:** a Action só faz commit quando entram sessões novas (antes fazia três commits por dia mesmo sem dados novos).

## 12. Backlog

### B1 — Progressão entre níveis (a definir)
> Nota v0.3: o catálogo atual por nível está na secção 3. A proposta de 5 degraus abaixo redistribui-o (por exemplo, Metais no degrau 3, Espaço, Chips, IA e Quântica no degrau 4 ou 5).

Hoje há 3 níveis escolhidos pelos pais com base na idade. Proposta: passar a **5 degraus**. A idade dá o mínimo e a criança sobe ao **demonstrar que percebeu**, nunca por ter ganho dinheiro. A subida é aprovada pelos pais (pode ser um pequeno momento de celebração).

| Degrau | Idade mín. | O que desbloqueia | Critérios para subir (proposta) |
|---|---|---|---|
| 1 🪙 Aprendiz | 6 | Carteira, 🐷 Cofre, metas, gastar | 4 semanas a jogar · 1 meta atingida ou 5 depósitos · 3 cartões vistos |
| 2 💼 Investidor | 7 | + S&P 500 e Tecnologia · risco e prazo · horário da bolsa | 8 semanas · ter mantido um investimento durante uma descida (🧘) · quiz 3/4 sobre risco e prazo |
| 3 📊 Analista | 8 | Todos os setores · 🐂/🐻 e ☀️/⛈️ · custos por cor · Jornal | Diversificar em 3 setores · quiz sobre diversificação e tendência |
| 4 🧭 Estratega | 10 | % e volatilidade · impostos · resgate em % livre · resumos detalhados e gráficos | 6 meses de jogo · quiz sobre custos e impostos · explicar o resumo anual aos pais |
| 5 🏆 Mestre investidor | 11–12 | Ordens agendadas/condicionais (B2) · rebalanceamento · ver as empresas de cada setor · máquina do tempo (B3) | — |

- Mini-quiz por degrau, feito a partir dos cartões Aprende (3–4 perguntas com ícones; voz no degrau 1).
- Migração dos níveis atuais: 1 → 1, 2 → 3, 3 → 4.
- Decisões em aberto: critérios exatos, se se pode descer de degrau, se os pais podem saltar degraus.

### B2 — Ordens agendadas / condicionais (degrau 5)
- **Tipos:** “comprar quando descer até X” (limite de compra), “vender quando chegar a X” (objetivo) e, talvez, “vender se descer até X” (stop de proteção). A criança define o valor na própria escala do gráfico.
- **Execução com dados diários:** a condição verifica-se no **fecho**, e a ordem executa na **abertura** seguinte. Se guardarmos máximos e mínimos diários, pode verificar-se no intradiário, mas isso complica a explicação.
- **Guarda-corpos:** validade máxima de 30 dias; no máximo 2 ordens condicionais ativas; obrigatório escrever ou escolher “porquê” (reflexão); nada de stops apertados (mínimo de −10%), para não ensinar a sair à primeira oscilação.
- Didática: disciplina e plano versus emoções; cartão Aprende sobre “o preço pode nunca lá chegar”.
- Espelho IBKR: gerar a ordem equivalente (LMT/STP com validade GTD) para os pais.

### B3 — Outras ideias
1. Teste com as crianças: o nível 1 percebe-se só com ícones e voz?
2. Modo “máquina do tempo” (rejogar 2008/2020 com dados históricos) como mini-jogo à parte, sem tocar no saldo real.
3. Ver as maiores empresas dentro de cada setor.
4. Sincronização opcional entre dispositivos (ex.: ficheiro num gist privado) em vez de exportar/importar à mão.
5. Inflação visível: mostrar o “poder de compra” da carteira parada.
6. Atualizar o calendário da NYSE todos os anos (ou ir buscá-lo automaticamente na GitHub Action).
