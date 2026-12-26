// Configuração do jogo: produtos, níveis, conceitos e limiares dos indicadores.
// Tudo o que é "regra do jogo" vive aqui, para ser fácil de afinar.

export const APP_VERSION = '0.5.0';
export const STORAGE_KEY = 'kmg.v1';

// Níveis por idade (definidos pelos pais, não inferidos).
export const LEVELS = {
  1: { id: 1, name: 'Aprendiz', icon: '🪙', ages: '6–7', desc: 'Só ícones, cores e moedas. Leitura em voz alta.' },
  2: { id: 2, name: 'Investidor', icon: '💼', ages: '8–9', desc: 'Mais setores, metais e bancos; frases curtas, tendência e “tempo”.' },
  3: { id: 3, name: 'Analista', icon: '📊', ages: '10–12', desc: 'Percentagens, gráficos, custos e impostos detalhados.' },
};

// Escala de risco (cor + palavra + ícone; nunca só cor).
export const RISK = [
  { lvl: 0, label: 'Sem risco',      short: 'Nenhum', color: '#1f8a4c', dots: 0 },
  { lvl: 1, label: 'Pouco risco',    short: 'Pouco',  color: '#4caf50', dots: 1 },
  { lvl: 2, label: 'Risco médio',    short: 'Médio',  color: '#f2a600', dots: 2 },
  { lvl: 3, label: 'Risco alto',     short: 'Alto',   color: '#f47230', dots: 3 },
  { lvl: 4, label: 'Risco muito alto', short: 'Muito alto', color: '#ec4647', dots: 4 },
];

// Prazo recomendado.
export const HORIZON = {
  curto: { label: 'Curto prazo', kid: 'Pouco tempo', icon: '🌱', hint: 'menos de 1 ano' },
  medio: { label: 'Médio prazo', kid: 'Algum tempo', icon: '🌿', hint: '1 a 5 anos' },
  longo: { label: 'Longo prazo', kid: 'Muito tempo', icon: '🌳', hint: 'mais de 5 anos' },
};

// Grupos (cor = identidade do grupo; ordem validada para daltonismo).
export const GROUPS = [
  { id: 'seguro',  icon: '🛡️', name: 'Guardar com segurança', color: '#008a17' },
  { id: 'base',    icon: '🌍', name: 'Um bocadinho de tudo',  color: '#257de0' },
  { id: 'metais',  icon: '⛏️', name: 'Metais',               color: '#d28e05' },
  { id: 'setores', icon: '🏘️', name: 'Setores',              color: '#6a4ce2' },
  { id: 'futuro',  icon: '🚀', name: 'Futuro',               color: '#ee7fac' },
];
export const group = id => GROUPS.find(g => g.id === id);

// Produtos. `ticker` = ETF de referência (EUA) usado para os preços do jogo; `refName` = nome
// do índice/fundo, mostrado de forma discreta para transparência.
// `ucits` = sugestão de equivalente UCITS para a conta IBKR (investidores na UE normalmente não
// conseguem comprar ETFs dos EUA por falta de KID/PRIIPs). “(confirmar)” = não verificado.
// `minLevel` = a partir de que nível o produto aparece.
const P = (o) => ({ fee: 0.5, ...o, color: group(o.group).color });
export const PRODUCTS = [
  // ---- Nível 1
  P({ id: 'cofre', group: 'seguro', icon: '🐷', name: 'Cofre', full: 'Depósito (taxa fixa)',
    kidText: 'Guarda o dinheiro e ganha um bocadinho todos os dias. Nunca desce.',
    ticker: null, refName: 'Taxa definida pelos pais', ucits: 'Depósito/conta poupança', risk: 0, horizon: 'curto', fee: 0, minLevel: 1 }),
  P({ id: 'sp500', group: 'base', icon: '🏙️', name: 'As 500 grandes', full: 'S&P 500 — 500 maiores empresas dos EUA',
    kidText: 'Um bocadinho de 500 empresas grandes ao mesmo tempo.',
    ticker: 'SPY', refName: 'SPDR S&P 500', ucits: 'CSPX / VUAA', risk: 2, horizon: 'longo', minLevel: 1 }),
  P({ id: 'tecnologia', group: 'setores', icon: '💻', name: 'Tecnologia', full: 'Setor da tecnologia (S&P 500 Information Technology)',
    kidText: 'Empresas de computadores, telemóveis e programas. Pode subir e descer muito.',
    ticker: 'XLK', refName: 'Technology Select Sector SPDR', ucits: 'IUIT', risk: 3, horizon: 'longo', minLevel: 1 }),
  P({ id: 'saude', group: 'setores', icon: '💊', name: 'Saúde', full: 'Setor da saúde (S&P 500 Health Care)',
    kidText: 'Empresas de medicamentos, hospitais e aparelhos médicos.',
    ticker: 'XLV', refName: 'Health Care Select Sector SPDR', ucits: 'IUHC', risk: 2, horizon: 'longo', minLevel: 1 }),
  // ---- Nível 2
  P({ id: 'obrigacoes', group: 'seguro', icon: '📜', name: 'Empréstimos ao Estado', full: 'Obrigações do Tesouro EUA 1–3 anos',
    kidText: 'Emprestas dinheiro a um país e ele devolve com juros. Mexe pouco.',
    ticker: 'SHY', refName: 'iShares 1-3 Year Treasury Bond', ucits: 'IBTS', risk: 1, horizon: 'curto', minLevel: 2 }),
  P({ id: 'mundo', group: 'base', icon: '🌍', name: 'O mundo todo', full: 'Ações de todo o mundo (MSCI ACWI)',
    kidText: 'Milhares de empresas de muitos países. Não é só a América!',
    ticker: 'ACWI', refName: 'iShares MSCI ACWI', ucits: 'SSAC (confirmar)', risk: 2, horizon: 'longo', minLevel: 2 }),
  P({ id: 'marcas', group: 'setores', icon: '🛍️', name: 'Marcas e lojas', full: 'Consumo (S&P 500 Consumer Discretionary)',
    kidText: 'Lojas online, carros, restaurantes e marcas que conheces.',
    ticker: 'XLY', refName: 'Consumer Discretionary Select Sector SPDR', ucits: 'IUCD (confirmar)', risk: 3, horizon: 'longo', minLevel: 1 }),
  P({ id: 'supermercado', group: 'setores', icon: '🛒', name: 'Supermercado', full: 'Bens essenciais (S&P 500 Consumer Staples)',
    kidText: 'Comida, bebidas e coisas de casa. As pessoas compram sempre, até em crise.',
    ticker: 'XLP', refName: 'Consumer Staples Select Sector SPDR', ucits: 'IUCS (confirmar)', risk: 2, horizon: 'longo', minLevel: 1 }),
  P({ id: 'internet', group: 'setores', icon: '🎮', name: 'Internet e vídeos', full: 'Comunicações (S&P 500 Communication Services)',
    kidText: 'Vídeos, redes sociais, jogos e telecomunicações.',
    ticker: 'XLC', refName: 'Communication Services Select Sector SPDR', ucits: 'IUCM', risk: 3, horizon: 'longo', minLevel: 2 }),
  P({ id: 'casas', group: 'setores', icon: '🏠', name: 'Casas e prédios', full: 'Imobiliário (REITs EUA)',
    kidText: 'Empresas donas de casas, escritórios e armazéns que recebem rendas.',
    ticker: 'VNQ', refName: 'Vanguard Real Estate', ucits: 'IUSP', risk: 3, horizon: 'longo', minLevel: 2 }),
  P({ id: 'ouro', group: 'metais', icon: '🥇', name: 'Ouro', full: 'Ouro físico',
    kidText: 'Ouro guardado num cofre. Muitas vezes sobe quando as pessoas têm medo.',
    ticker: 'GLD', refName: 'SPDR Gold Shares', ucits: 'SGLN / IGLN (ETC)', risk: 2, horizon: 'medio', minLevel: 2 }),
  P({ id: 'prata', group: 'metais', icon: '🥈', name: 'Prata', full: 'Prata física',
    kidText: 'Prata guardada num cofre. Usa-se em joias e em painéis solares. Salta muito!',
    ticker: 'SLV', refName: 'iShares Silver Trust', ucits: 'PHAG (ETC, confirmar)', risk: 4, horizon: 'medio', minLevel: 2 }),
  P({ id: 'mineracao', group: 'metais', icon: '⛏️', name: 'Minas', full: 'Empresas de mineração (cobre, ferro, alumínio…)',
    kidText: 'Empresas que tiram metais da terra: cobre, ferro, lítio para baterias.',
    ticker: 'PICK', refName: 'iShares MSCI Global Metals & Mining Producers', ucits: 'a definir (confirmar)', risk: 4, horizon: 'medio', minLevel: 2 }),
  P({ id: 'espaco', group: 'futuro', icon: '🛰️', name: 'Espaço', full: 'Economia do espaço (satélites, foguetões)',
    kidText: 'Satélites, foguetões e viagens ao espaço. Muito novo, muito incerto.',
    ticker: 'UFO', refName: 'Procure Space ETF', ucits: 'JEDI (VanEck Space Innovators)', risk: 4, horizon: 'longo', minLevel: 3 }),
  // ---- Nível 3
  P({ id: 'energia', group: 'setores', icon: '⚡', name: 'Energia', full: 'Setor da energia (S&P 500 Energy)',
    kidText: 'Petróleo, gás e eletricidade. O preço muda com o que se passa no mundo.',
    ticker: 'XLE', refName: 'Energy Select Sector SPDR', ucits: 'IUES', risk: 3, horizon: 'medio', minLevel: 3 }),
  P({ id: 'bancos', group: 'setores', icon: '🏦', name: 'Bancos', full: 'Setor financeiro (S&P 500 Financials)',
    kidText: 'Bancos e seguradoras. Usam o dinheiro dos depósitos para emprestar.',
    ticker: 'XLF', refName: 'Financial Select Sector SPDR', ucits: 'IUFS (confirmar)', risk: 3, horizon: 'longo', minLevel: 2 }),
  P({ id: 'agualuz', group: 'setores', icon: '💡', name: 'Água e luz', full: 'Serviços públicos (S&P 500 Utilities)',
    kidText: 'Empresas que levam água e eletricidade às casas. Costumam ser calmas.',
    ticker: 'XLU', refName: 'Utilities Select Sector SPDR', ucits: 'IUUS (confirmar)', risk: 2, horizon: 'longo', minLevel: 1 }),
  P({ id: 'industria', group: 'setores', icon: '🏭', name: 'Fábricas e transportes', full: 'Indústria (S&P 500 Industrials)',
    kidText: 'Aviões, comboios, máquinas e fábricas.',
    ticker: 'XLI', refName: 'Industrial Select Sector SPDR', ucits: 'IUIS', risk: 2, horizon: 'longo', minLevel: 3 }),
  P({ id: 'chips', group: 'futuro', icon: '🔌', name: 'Chips', full: 'Semicondutores',
    kidText: 'Os chips que fazem funcionar computadores, telemóveis e a inteligência artificial.',
    ticker: 'SMH', refName: 'VanEck Semiconductor ETF', ucits: 'SMH / VVSM (confirmar)', risk: 4, horizon: 'longo', minLevel: 3 }),
  P({ id: 'ia', group: 'futuro', icon: '🤖', name: 'Inteligência artificial', full: 'Inteligência artificial e big data',
    kidText: 'Empresas que criam e usam inteligência artificial: assistentes, robôs, carros que conduzem sozinhos.',
    ticker: 'AIQ', refName: 'Global X Artificial Intelligence & Technology', ucits: 'XAIX (Xtrackers AI & Big Data, confirmar)', risk: 3, horizon: 'longo', minLevel: 3 }),
  P({ id: 'quantica', group: 'futuro', icon: '⚛️', name: 'Computação quântica', full: 'Computação quântica e tecnologias de fronteira',
    kidText: 'Computadores de um tipo novo, ainda em invenção. Pode dar muito ou nada.',
    ticker: 'QTUM', refName: 'Defiance Quantum ETF', ucits: 'QNTM (VanEck Quantum Computing)', risk: 4, horizon: 'longo', minLevel: 3 }),
];

// Tickers só usados para migrações (ex.: Tecnologia era QQQ até à v0.3).
export const EXTRA_TICKERS = [{ ticker: 'QQQ' }];

// Índices de referência para o painel "O mercado".
export const INDICES = [
  { id: 'gspc', ticker: '^GSPC', name: 'S&P 500', icon: '🏙️' },
  { id: 'ixic', ticker: '^IXIC', name: 'NASDAQ', icon: '💻' },
];

// Limiares dos indicadores (anualizados / sobre preços de fecho diários).
export const THRESHOLDS = {
  volCalm: 0.15,     // < 15% ao ano → calmo
  volStorm: 0.25,    // > 25% ao ano → muito instável
  bearDrawdown: -0.20, // -20% desde o máximo de 52 semanas → urso
  trendMove: 0.05,   // ±5% em 6 meses para touro/urso (com média de 200 dias)
  arrowMove: 0.02,   // ±2% num mês para a seta
};

// Cor dos custos (comissão de resgate %).
export function feeColor(pct) {
  if (pct <= 0.001) return { color: '#1f8a4c', label: 'Sem custos' };
  if (pct <= 0.5) return { color: '#f2a600', label: 'Custos baixos' };
  return { color: '#ec4647', label: 'Custos altos' };
}

export const DEFAULT_SETTINGS = {
  pin: null,
  taxRate: 0.28,            // imposto sobre ganhos (mais-valias e juros) — configurável
  cofreRates: [{ from: '2000-01-01', rate: 0.02 }], // taxa anual do cofre (histórico)
  waitDays: 7,              // dias de espera entre mexidas no mesmo produto
  dataUrl: 'data/market.json',
  fees: {},                 // overrides por produto: { tecnologia: 0.5 }
  voice: true,
  journalNote: '',
};

// Cartões "Aprende" — texto por nível (1 frase, 2 frases, detalhe).
export const CONCEPTS = [
  { id: 'poupar', icon: '🐷', title: 'Poupar', minLevel: 1, trigger: 'deposit',
    text: ['Poupar é guardar dinheiro para mais tarde.',
           'Poupar é guardar uma parte do dinheiro em vez de o gastar logo. Assim consegues comprar coisas maiores.',
           'Poupar é adiar um gasto. Se definires uma meta e guardares um pouco de cada vez, chegas lá — e o dinheiro guardado pode render enquanto esperas.'] },
  { id: 'corrente', icon: '👛', title: 'Carteira', minLevel: 1, trigger: 'deposit',
    text: ['A carteira é onde o teu dinheiro fica quando chega.',
           'A carteira (conta corrente) recebe o dinheiro e é para onde ele volta quando o tiras de um investimento. Aqui não cresce.',
           'A conta corrente é dinheiro disponível já: serve para gastar ou investir. Não rende juros, por isso dinheiro parado aqui muito tempo perde para a inflação.'] },
  { id: 'juros', icon: '🌱', title: 'Juros', minLevel: 1, trigger: 'invest:cofre',
    text: ['No cofre o dinheiro cresce um bocadinho todos os dias.',
           'Juros são um prémio por guardares o dinheiro. Quanto mais tempo, mais crescem — e os juros também ganham juros!',
           'Juros compostos: os juros de hoje somam-se ao dinheiro e amanhã também rendem. Com tempo, a diferença fica enorme. A taxa do cofre é definida pelos pais e pode mudar.'] },
  { id: 'risco', icon: '🎢', title: 'Risco', minLevel: 1, trigger: 'invest:any',
    text: ['Mais risco: pode crescer muito, mas também pode encolher.',
           'Risco é a hipótese de o valor descer. Investimentos com mais risco costumam crescer mais com o tempo, mas há dias, meses ou anos maus.',
           'Risco não é só perder: é a incerteza. Produtos com risco alto (🟠🔴) variam muito; com o tempo tendem a compensar, mas sem garantias. Nunca investas dinheiro de que vais precisar em breve num produto de risco alto.'] },
  { id: 'prazo', icon: '🌳', title: 'Tempo (prazo)', minLevel: 1, trigger: 'invest:any',
    text: ['Algumas plantas crescem depressa, outras precisam de muito tempo.',
           'Cada investimento tem um tempo certo. 🌱 pouco tempo, 🌿 alguns anos, 🌳 muitos anos.',
           'Prazo recomendado: curto (<1 ano), médio (1–5 anos), longo (>5 anos). Num prazo longo, as descidas costumam ter tempo de recuperar; num prazo curto não.'] },
  { id: 'bolsa', icon: '🕘', title: 'Horário da bolsa', minLevel: 1, trigger: 'order',
    text: ['A bolsa tem horário. Quando está a dormir 🌙, o teu pedido espera na fila até ela acordar.',
           'A bolsa de Nova Iorque abre de segunda a sexta, normalmente das 14:30 às 21:00 em Lisboa. Fora desse horário, a tua ordem espera na fila e é feita quando a bolsa abrir.',
           'Uma ordem é um pedido para comprar ou vender. No jogo, uma ordem dada com a bolsa aberta é feita ao preço de fecho dessa sessão; com a bolsa fechada, ao preço de abertura da sessão seguinte. Fins de semana e feriados dos EUA não há sessão. Enquanto a ordem está na fila, podes cancelá-la. O 🐷 Cofre é um depósito no banco: não depende da bolsa.'] },
  { id: 'preco', icon: '🏷️', title: 'O preço de uma unidade', minLevel: 2, trigger: 'level2',
    text: ['Cada investimento tem um preço.',
           'O número em dólares ($) é o preço de uma unidade do fundo na bolsa dos EUA. O teu dinheiro sobe ou desce na mesma percentagem que esse preço.',
           'O preço em $ é o último fecho de uma unidade do ETF de referência. No jogo não compras unidades inteiras: o teu valor em € acompanha a variação percentual do preço (se sobe 2%, o teu investimento sobe 2%). Na vida real ainda há o câmbio euro/dólar.'] },
  { id: 'resgate', icon: '↩️', title: 'Resgatar', minLevel: 1, trigger: 'redeem',
    text: ['Resgatar é tirar o dinheiro do investimento e pô-lo na carteira.',
           'Quando resgatas, vendes o investimento ao preço de hoje. O dinheiro volta para a carteira, menos os custos.',
           'Resgate = venda. Recebes o valor atual, menos a comissão de resgate e o imposto sobre o ganho (se houver ganho). Se o valor estiver abaixo do que puseste, a perda fica real.'] },
  { id: 'setores', icon: '🏘️', title: 'Setores', minLevel: 2, trigger: 'level2',
    text: ['Há empresas de vários tipos.',
           'Um setor é um grupo de empresas que fazem coisas parecidas: tecnologia, saúde, energia, casas…',
           'Os setores reagem de forma diferente ao que acontece no mundo. Juros altos costumam pesar no imobiliário; medo costuma ajudar o ouro; inovação puxa a tecnologia.'] },
  { id: 'diversificar', icon: '🧺', title: 'Diversificar', minLevel: 2, trigger: 'diversified',
    text: ['Não ponhas todos os ovos no mesmo cesto.',
           'Diversificar é espalhar o dinheiro por vários investimentos. Se um descer, os outros podem segurar.',
           'Diversificar reduz o risco sem reduzir muito o ganho esperado. “As 500 grandes” já é diversificado: são 500 empresas num só produto.'] },
  { id: 'tendencia', icon: '🐂', title: 'Touro e Urso', minLevel: 2, trigger: 'level2',
    text: ['🐂 a subir, 🐻 a descer.',
           'O touro ataca de baixo para cima: mercado a valorizar. O urso ataca de cima para baixo: mercado a desvalorizar.',
           'Mercado “bull” (touro): preços acima da média dos últimos 200 dias e a subir nos últimos 6 meses. “Bear” (urso): queda de 20% ou mais desde o máximo do último ano. Tendências mudam — não preveem o futuro.'] },
  { id: 'volatilidade', icon: '⛈️', title: 'Tempo do mercado', minLevel: 2, trigger: 'level2',
    text: ['☀️ calmo, ⛅ muda, ⛈️ tempestade.',
           'O “tempo” mostra quanto o preço saltou nos últimos 6 meses. Tempestade = sobe e desce muito.',
           'Volatilidade: desvio-padrão anualizado das variações diárias dos últimos 6 meses. ☀️ <15%, ⛅ 15–25%, ⛈️ >25%. Alta volatilidade = maior risco no curto prazo.'] },
  { id: 'custos', icon: '🧾', title: 'Custos', minLevel: 2, trigger: 'redeem',
    text: ['Tirar dinheiro pode custar um bocadinho.',
           'Para comprar ou vender um investimento paga-se uma comissão. Por isso mexer muitas vezes sai caro.',
           'Comissões reais (corretora) e impostos reduzem o ganho. Num valor pequeno, uma comissão mínima pesa muito em %. Menos mexidas = menos custos.'] },
  { id: 'impostos', icon: '🏛️', title: 'Impostos', minLevel: 3, trigger: 'redeem-gain',
    text: ['Quando ganhas, uma parte vai para o país.',
           'Quando tens ganho num investimento, paga-se imposto sobre esse ganho. Serve para pagar escolas, hospitais e estradas.',
           'Em Portugal os ganhos e juros pagam, em regra, uma taxa de 28% (o jogo usa a taxa definida pelos pais). Só se paga sobre o ganho, não sobre o dinheiro que puseste.'] },
  { id: 'inflacao', icon: '🎈', title: 'Inflação', minLevel: 3, trigger: 'level3',
    text: ['As coisas ficam mais caras com o tempo.',
           'Inflação é os preços subirem. Dinheiro parado compra menos coisas no futuro.',
           'Se a inflação for 2% ao ano, 100 € parados compram o equivalente a ~82 € daqui a 10 anos. Investir serve, antes de mais, para não perder poder de compra.'] },
];

// Medalhas — só para comportamentos saudáveis (nunca por rentabilidade ou nº de operações).
export const BADGES = [
  { id: 'poupador', icon: '🐷', name: 'Poupador', desc: '5 depósitos feitos' },
  { id: 'diversificado', icon: '🧺', name: 'Cesto variado', desc: '3 ou mais investimentos ao mesmo tempo' },
  { id: 'paciente', icon: '🐢', name: 'Paciente', desc: 'Um investimento guardado 90 dias' },
  { id: 'arvore', icon: '🌳', name: 'Árvore grande', desc: 'Um investimento guardado 1 ano' },
  { id: 'curioso', icon: '🧠', name: 'Curioso', desc: 'Leu 5 cartões Aprende' },
  { id: 'calmo', icon: '🧘', name: 'Cabeça fria', desc: 'Manteve um investimento durante uma descida de 10%' },
];
