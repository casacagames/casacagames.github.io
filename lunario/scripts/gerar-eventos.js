// Gera dados/eventos.json e os calendários .ics de cada categoria (2026–2036).
// Usa a biblioteca astronomy-engine (Don Cross, licença MIT), precisão de ~1 minuto.
// Uso (dentro de lunario/scripts):  npm install   e depois   node gerar-eventos.js
const fs = require('fs');
const path = require('path');
const A = require('astronomy-engine');

const INICIO = new Date('2026-01-01T03:00:00Z');
const FIM = new Date('2037-01-01T03:00:00Z');
const RAIZ = path.join(__dirname, '..');
const OFF = -3 * 3600e3; // horário de Brasília
const SERRA = new A.Observer(-20.13, -40.3, 0); // referência para "onde olhar"

const CIDADES = [
  ['Manaus', -3.1, -60.0], ['Belém', -1.46, -48.5], ['Fortaleza', -3.73, -38.5], ['Recife', -8.05, -34.9],
  ['Salvador', -12.97, -38.5], ['Brasília', -15.8, -47.9], ['Cuiabá', -15.6, -56.1], ['Vitória', -20.3, -40.3],
  ['Rio de Janeiro', -22.9, -43.2], ['São Paulo', -23.55, -46.63], ['Curitiba', -25.4, -49.3], ['Porto Alegre', -30.03, -51.2],
].map(([n, la, lo]) => ({ n, o: new A.Observer(la, lo, 0) }));

const PLANETAS = { Mercury: 'Mercúrio', Venus: 'Vênus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno' };
const ART = { Mercury: 'o', Venus: 'o', Mars: 'o', Jupiter: 'o', Saturn: 'o' };
const CONST = {
  Ari: 'Áries', Tau: 'Touro', Gem: 'Gêmeos', Cnc: 'Câncer', Leo: 'Leão', Vir: 'Virgem', Lib: 'Libra', Sco: 'Escorpião',
  Oph: 'Ofiúco', Sgr: 'Sagitário', Cap: 'Capricórnio', Aqr: 'Aquário', Psc: 'Peixes', Cet: 'Baleia', Ori: 'Órion',
  Sex: 'Sextante', Crt: 'Taça', Crv: 'Corvo', Lyr: 'Lira', Boo: 'Boieiro', Per: 'Perseu', Aur: 'Cocheiro', Hya: 'Hidra',
  Lup: 'Lobo', Sct: 'Escudo', Ser: 'Serpente', PsA: 'Peixe Austral', Mon: 'Unicórnio', CMi: 'Cão Menor',
};

/* ---------- utilidades ---------- */
const p2 = (n) => String(n).padStart(2, '0');
const L = (d) => new Date(d.getTime() + OFF);
const diaBR = (d) => { const x = L(d); return `${x.getUTCFullYear()}-${p2(x.getUTCMonth() + 1)}-${p2(x.getUTCDate())}`; };
const horaBR = (d) => { const x = L(d); return `${p2(x.getUTCHours())}h${p2(x.getUTCMinutes())}`; };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataExt = (d) => { const x = L(d); return `${x.getUTCDate()} de ${MESES[x.getUTCMonth()]}`; };
const somaDia = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const KM = A.KM_PER_AU;
const rumo = (az) => ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'][Math.round(az / 45) % 8];
const constelacao = (body, t) => {
  const eq = A.Equator(body, t, SERRA, true, true);
  const c = A.Constellation(eq.ra, eq.dec);
  return CONST[c.symbol] || c.name;
};
const ilumLua = (t) => A.Illumination('Moon', t).phase_fraction;

// posição no céu de Serra-ES 1h após o pôr do sol (tarde) ou 1h antes do nascer (manhã)
function ondeOlhar(body, t, periodo) {
  const base = new Date(diaBR(t) + 'T15:00:00Z'); // meio-dia em Brasília do dia do evento
  let ref;
  if (periodo === 'manha') {
    const nasc = A.SearchRiseSet('Sun', SERRA, +1, A.MakeTime(new Date(base - 864e5 * 0.4)), 2);
    ref = nasc ? new Date(nasc.date - 3600e3) : base;
  } else {
    const por = A.SearchRiseSet('Sun', SERRA, -1, A.MakeTime(base), 1);
    ref = por ? new Date(por.date.getTime() + 3600e3) : base;
  }
  const eq = A.Equator(body, ref, SERRA, true, true);
  const hz = A.Horizon(ref, SERRA, eq.ra, eq.dec, 'normal');
  return { alt: Math.round(hz.altitude), dir: rumo(hz.azimuth), hora: horaBR(ref) };
}

function regiao(lat, lon) {
  if (lat < -60) return 'Antártida';
  if (lat > -56 && lat < 13 && lon > -82 && lon < -34) return 'América do Sul';
  if (lat >= 13 && lat < 33 && lon > -118 && lon < -60) return 'América Central, Caribe e México';
  if (lat >= 25 && lat < 72 && lon > -168 && lon < -52) return 'América do Norte';
  if (lat >= 60 && lon > -75 && lon < -10) return 'Groenlândia e Islândia';
  if (lat >= 35 && lat < 72 && lon >= -25 && lon < 45) return 'Europa';
  if (lat > -36 && lat < 37 && lon >= -18 && lon < 52) return 'África';
  if (lat > -48 && lat < -9 && lon > 112 && lon < 180) return 'Austrália e Nova Zelândia';
  if (lat >= -11 && lat < 78 && lon >= 45 && lon < 150) return 'Ásia';
  if (lon >= 20 && lon < 115 && lat < 10) return 'oceano Índico';
  if (lon >= -70 && lon < 20) return 'oceano Atlântico';
  return 'oceano Pacífico';
}


// Em qual dia mandar o aviso (às 7h) para um evento visto ao anoitecer ou antes do amanhecer
const horaLocal = (t) => L(t).getUTCHours();
function avisoTarde(t) { return horaLocal(t) < 6 ? somaDia(diaBR(t), -1) : diaBR(t); } // anoitecer mais próximo
function avisoManha(t) { return somaDia(horaLocal(t) < 12 ? diaBR(t) : somaDia(diaBR(t), 1), -1); } // véspera da madrugada mais próxima

const eventos = [];
let n = 0;
function add(ev) { ev.id = `${ev.cat}-${diaBR(new Date(ev.inicio))}-${n++}`; eventos.push(ev); }

/* ---------- 1. Fases da Lua e 2. Luas especiais ---------- */
const NOMES_FASE = ['Lua Nova', 'Quarto Crescente', 'Lua Cheia', 'Quarto Minguante'];
const EMOJI_FASE = ['🌑', '🌓', '🌕', '🌗'];
const cheiasPorMes = {};
let mq = A.SearchMoonQuarter(INICIO);
const cheias = [];
while (mq.time.date < FIM) {
  const t = mq.time.date, q = mq.quarter;
  const dist = A.GeoMoon(mq.time).Length() * KM;
  add({
    cat: 'lua', tipo: q, titulo: NOMES_FASE[q], inicio: t.toISOString(), hora: true,
    resumo: `${NOMES_FASE[q]} às ${horaBR(t)}, na constelação de ${constelacao('Moon', t)}.`,
    dados: [['Constelação', constelacao('Moon', t)], ['Distância da Terra', `${Math.round(dist).toLocaleString('pt-BR')} km`]],
    alerta: [diaBR(t)], push: [`${EMOJI_FASE[q]} ${NOMES_FASE[q]} hoje`, `A Lua muda de fase às ${horaBR(t)}.`],
  });
  if (q === 2) {
    cheias.push({ t, dist });
    const k = diaBR(t).slice(0, 7); (cheiasPorMes[k] = cheiasPorMes[k] || []).push(t);
  }
  mq = A.NextMoonQuarter(mq);
}
// superlua (Lua Cheia a menos de 360 mil km) e microlua (mais de 405 mil km)
const maisPertoAno = {};
for (const c of cheias) { const a = diaBR(c.t).slice(0, 4); if (!maisPertoAno[a] || c.dist < maisPertoAno[a].dist) maisPertoAno[a] = c; }
for (const c of cheias) {
  const km = Math.round(c.dist).toLocaleString('pt-BR');
  const ano = diaBR(c.t).slice(0, 4);
  if (c.dist < 360000) {
    const maior = maisPertoAno[ano] === c;
    add({
      cat: 'superlua', tipo: 'superlua', titulo: maior ? 'Superlua (a maior do ano)' : 'Superlua',
      inicio: c.t.toISOString(), hora: true,
      resumo: `Lua Cheia bem perto da Terra: ${km} km. Parece até 7% maior e 15% mais brilhante que uma cheia comum.`,
      dados: [['Distância', `${km} km`], ['Lua Cheia', horaBR(c.t)]],
      onde: 'Olhe para o leste logo depois do pôr do sol, quando ela nasce. Perto do horizonte o efeito parece ainda maior (é uma ilusão de óptica).',
      alerta: [diaBR(c.t)], push: ['🌕 Superlua hoje', `Lua Cheia a ${km} km da Terra. Olhe para o leste ao anoitecer.`],
    });
  } else if (c.dist > 405000) {
    add({
      cat: 'superlua', tipo: 'microlua', titulo: 'Microlua', inicio: c.t.toISOString(), hora: true,
      resumo: `Lua Cheia no ponto mais distante: ${km} km. Fica um pouco menor e menos brilhante.`,
      dados: [['Distância', `${km} km`], ['Lua Cheia', horaBR(c.t)]],
      onde: 'Nasce a leste ao anoitecer, como toda Lua Cheia.',
      alerta: [diaBR(c.t)], push: ['🌕 Microlua hoje', `Lua Cheia no ponto mais distante: ${km} km.`],
    });
  }
}
for (const [mes, ts] of Object.entries(cheiasPorMes)) {
  if (ts.length < 2) continue;
  const t = ts[1];
  add({
    cat: 'superlua', tipo: 'azul', titulo: 'Lua Azul', inicio: t.toISOString(), hora: true,
    resumo: 'A segunda Lua Cheia dentro do mesmo mês. Não fica azul: o nome vem da raridade (acontece a cada 2 ou 3 anos).',
    dados: [['Lua Cheia', horaBR(t)]], onde: 'Nasce a leste ao anoitecer.',
    alerta: [diaBR(t)], push: ['🌕 Lua Azul hoje', 'É a segunda Lua Cheia do mês, coisa que só acontece a cada 2 ou 3 anos.'],
  });
}

/* ---------- 3. Eclipses ---------- */
const TIPO_LUNAR = { penumbral: 'penumbral', partial: 'parcial', total: 'total' };
let le = A.SearchLunarEclipse(INICIO);
while (le.peak.date < FIM) {
  const t = le.peak.date;
  const vis = CIDADES.filter((c) => {
    const eq = A.Equator('Moon', le.peak, c.o, true, true);
    return A.Horizon(le.peak, c.o, eq.ra, eq.dec, 'normal').altitude > 0;
  }).map((c) => c.n);
  const tipo = TIPO_LUNAR[le.kind];
  const dur = le.kind === 'total' ? le.sd_total * 2 : le.kind === 'partial' ? le.sd_partial * 2 : le.sd_penum * 2;
  const ini = new Date(t.getTime() - (le.kind === 'penumbral' ? le.sd_penum : le.sd_partial) * 60e3);
  const fim = new Date(t.getTime() + (le.kind === 'penumbral' ? le.sd_penum : le.sd_partial) * 60e3);
  const brasil = vis.length === CIDADES.length ? 'Visível em todo o Brasil.' : vis.length ? `Visível no Brasil em parte: ${vis.join(', ')}.` : 'Não dá para ver do Brasil (a Lua estará abaixo do horizonte).';
  add({
    cat: 'eclipse', tipo: 'lunar-' + le.kind,
    titulo: le.kind === 'total' ? 'Eclipse lunar total (Lua de Sangue)' : `Eclipse lunar ${tipo}`,
    inicio: t.toISOString(), hora: true, brasil: vis.length > 0,
    resumo: `${le.kind === 'total' ? 'A Lua inteira entra na sombra da Terra e fica avermelhada.' : le.kind === 'partial' ? 'Parte da Lua entra na sombra escura da Terra.' : 'A Lua passa só pela penumbra e escurece de leve, difícil de notar.'} ${brasil}`,
    dados: [
      ['Máximo', `${horaBR(t)}`],
      [le.kind === 'penumbral' ? 'Penumbra' : 'Fase com sombra', `${horaBR(ini)} às ${horaBR(fim)}`],
      [le.kind === 'total' ? 'Totalidade' : 'Duração', `${Math.round(dur)} min`],
    ],
    onde: vis.length ? 'Procure a Lua Cheia no céu na hora do máximo. Pode ver a olho nu, sem nenhuma proteção.' : 'Pode ser acompanhado por transmissões ao vivo de observatórios.',
    alerta: horaLocal(t) < 9 ? [somaDia(diaBR(t), -1)] : [somaDia(diaBR(t), -1), diaBR(t)],
    push: [`🌘 Eclipse lunar ${tipo}`, `${horaLocal(t) < 5 ? `Na madrugada de ${dataExt(t)}` : horaLocal(t) < 9 ? `Na manhã de ${dataExt(t)}` : `Em ${dataExt(t)}`}, máximo às ${horaBR(t)}. ${vis.length ? 'Visível do Brasil.' : 'Não visível do Brasil.'}`],
  });
  le = A.NextLunarEclipse(le.peak);
}
const TIPO_SOLAR = { partial: 'parcial', annular: 'anular', total: 'total', hybrid: 'híbrido' };
let ge = A.SearchGlobalSolarEclipse(INICIO);
while (ge.peak.date < FIM) {
  const t = ge.peak.date;
  const locais = [];
  for (const c of CIDADES) {
    const ls = A.SearchLocalSolarEclipse(new Date(t - 864e5), c.o);
    if (Math.abs(ls.peak.time.date - t) < 864e5 && ls.peak.altitude > 0) locais.push({ n: c.n, ob: ls.obscuration, hora: horaBR(ls.peak.time.date), kind: ls.kind });
  }
  const melhor = locais.sort((a, b) => b.ob - a.ob)[0];
  const onde = ge.latitude !== undefined ? regiao(ge.latitude, ge.longitude) : 'regiões polares';
  const tipo = TIPO_SOLAR[ge.kind];
  const tipoBR = locais.some((l) => l.kind !== 'partial') ? TIPO_SOLAR[locais.find((l) => l.kind !== 'partial').kind] : 'parcial';
  const brasil = locais.length
    ? `No Brasil aparece como eclipse ${tipoBR}, com até ${Math.round(melhor.ob * 100)}% do Sol coberto (${melhor.n}).`
    : 'Não é visível do Brasil.';
  add({
    cat: 'eclipse', tipo: 'solar-' + ge.kind, titulo: `Eclipse solar ${tipo}`, inicio: t.toISOString(), hora: true, brasil: locais.length > 0,
    resumo: `${ge.kind === 'total' ? 'A Lua cobre o Sol por completo e o dia vira noite por alguns minutos.' : ge.kind === 'annular' ? 'A Lua passa na frente do Sol, mas sobra um anel de fogo em volta.' : ge.kind === 'hybrid' ? 'Em alguns lugares é total, em outros vira anel.' : 'A Lua cobre só um pedaço do Sol.'} Melhor ponto: ${onde}. ${brasil}`,
    dados: [['Máximo (global)', horaBR(t)], ['Região principal', onde]],
    cidades: locais.map((l) => [l.n, `${Math.round(l.ob * 100)}% coberto às ${l.hora}`]),
    onde: locais.length ? 'NUNCA olhe para o Sol sem proteção: use óculos próprios para eclipse (filtro ISO 12312-2) ou projete a imagem num papel com um furinho (câmara escura). Óculos escuros e radiografia não protegem.' : 'Acompanhe por transmissões ao vivo.',
    alerta: horaLocal(t) < 9 ? [somaDia(diaBR(t), -1)] : [somaDia(diaBR(t), -1), diaBR(t)],
    push: [`🌑 Eclipse solar ${tipo}`, locais.length ? `Visível no Brasil. Use proteção! Máximo por volta de ${melhor.hora}.` : `Melhor visto em: ${onde}. Não visível do Brasil.`],
  });
  ge = A.NextGlobalSolarEclipse(ge.peak);
}

/* ---------- 4. Chuvas de meteoros (noite de pico para as Américas, segundo a American Meteor Society; pode variar ±1 dia) ---------- */
const CHUVAS = [
  ['Quadrântidas', 1, 3, 110, 'Boieiro', 49, '2003 EH1 (asteroide)', 41, 'Forte no hemisfério norte; do Brasil, o radiante fica muito baixo e se veem poucos meteoros, só antes do amanhecer.'],
  ['Líridas', 4, 21, 18, 'Lira', 34, 'cometa Thatcher (C/1861 G1)', 49, 'Melhor entre 3h e o amanhecer, olhando para o norte/nordeste.'],
  ['Eta Aquáridas', 5, 5, 50, 'Aquário', -1, 'cometa Halley', 66, 'Uma das melhores do ano para o Brasil! De 3h até o amanhecer, olhando para o leste.'],
  ['Delta Aquáridas do Sul', 7, 30, 25, 'Aquário', -16, 'cometa 96P/Machholz', 41, 'Ótima no hemisfério sul. A noite toda, melhor por volta das 2h, olhando para o alto, a leste.'],
  ['Alfa Capricornídeas', 7, 30, 5, 'Capricórnio', -10, 'cometa 169P/NEAT', 23, 'Poucos meteoros, mas lentos e muito brilhantes (bólidos). Boa depois das 22h.'],
  ['Perseidas', 8, 12, 100, 'Perseu', 58, 'cometa Swift-Tuttle', 59, 'A mais famosa do mundo, mas no Brasil o radiante mal sobe no horizonte norte: veja só antes do amanhecer, com poucos meteoros.'],
  ['Oriônidas', 10, 21, 20, 'Órion', 16, 'cometa Halley', 66, 'Boa no Brasil. Depois da meia-noite até o amanhecer, olhando para o leste/nordeste.'],
  ['Táuridas do Norte', 11, 11, 5, 'Touro', 22, 'cometa Encke', 29, 'Poucos meteoros, mas lentos e com bólidos. A noite toda.'],
  ['Leônidas', 11, 16, 15, 'Leão', 22, 'cometa Tempel-Tuttle', 71, 'Os meteoros mais rápidos. Depois das 2h, olhando para o nordeste.'],
  ['Gemínidas', 12, 13, 150, 'Gêmeos', 32, '3200 Faetonte (asteroide)', 35, 'A mais intensa do ano. No Brasil vê-se uma parte dela: da meia-noite às 3h, olhando para o norte.'],
];
for (let ano = 2026; ano <= 2036; ano++) {
  for (const [nome, mes, dia, thz, radiante, dec, origem, vel, dica] of CHUVAS) {
    const noite = `${ano}-${p2(mes)}-${p2(dia)}`;
    const t = new Date(`${somaDia(noite, 1)}T05:00:00Z`); // madrugada seguinte, 2h em Brasília
    const lua = ilumLua(t);
    const altRad = Math.max(0, Math.round(90 - Math.abs(-20 - dec)));
    const cond = lua < 0.3 ? 'Lua quase sem atrapalhar: ótima noite' : lua < 0.65 ? 'Lua atrapalha um pouco' : 'Lua forte atrapalha bastante';
    add({
      cat: 'meteoros', tipo: nome, titulo: `Chuva de meteoros ${nome}`, inicio: new Date(`${noite}T23:00:00Z`).toISOString(), hora: false,
      noite: `noite de ${dataExt(new Date(noite + 'T15:00:00Z'))} para ${dataExt(new Date(somaDia(noite, 1) + 'T15:00:00Z'))}`,
      resumo: `Pico com até ${thz} meteoros por hora em céu ideal. ${cond}.`,
      dados: [
        ['Radiante', `constelação de ${radiante} (sobe até ${altRad}° no céu do Sudeste)`],
        ['Taxa máxima (céu ideal)', `${thz} por hora`], ['Velocidade', `${vel} km/s`],
        ['Origem', origem], ['Lua no pico', `${Math.round(lua * 100)}% iluminada · ${cond}`],
      ],
      onde: `${dica} Fuja das luzes da cidade, deite de costas e deixe os olhos se acostumarem ao escuro por 20 minutos. Não precisa de telescópio.`,
      alerta: [noite], push: [`☄️ ${nome} hoje à noite`, `Pico da chuva de meteoros. ${cond}.`],
    });
  }
}

/* ---------- 5, 6 e 7. Planetas ---------- */
const nomes = Object.keys(PLANETAS);
// oposições (Marte, Júpiter, Saturno)
for (const b of ['Mars', 'Jupiter', 'Saturn']) {
  let t = INICIO;
  for (;;) {
    const r = A.SearchRelativeLongitude(b, 0, t);
    if (!r || r.date >= FIM) break;
    const d = r.date;
    const dist = A.GeoVector(b, r, true).Length() * KM;
    const mag = A.Illumination(b, r).mag;
    add({
      cat: 'planetas', tipo: 'oposicao', titulo: `${PLANETAS[b]} em oposição`, inicio: d.toISOString(), hora: false,
      resumo: `${PLANETAS[b]} fica do lado oposto ao Sol: nasce quando o Sol se põe, passa a noite inteira no céu e está no seu brilho máximo do ano.`,
      dados: [['Constelação', constelacao(b, r)], ['Brilho (magnitude)', mag.toFixed(1).replace('.', ',')], ['Distância', `${(dist / 1e6).toFixed(0)} milhões de km`]],
      onde: `Ao anoitecer, olhe para o leste: é o "astro" que não pisca, na constelação de ${constelacao(b, r)}. ${b === 'Saturn' ? 'Com um telescópio pequeno já se veem os anéis.' : b === 'Jupiter' ? 'Com binóculo dá para ver até 4 luas dele (as luas de Galileu).' : 'Marte aparece alaranjado e bem brilhante.'}`,
      alerta: [diaBR(d)], push: [`🪐 ${PLANETAS[b]} em oposição`, `Melhor época do ano para ver ${PLANETAS[b]}: nasce a leste ao anoitecer.`],
    });
    t = new Date(d.getTime() + 200 * 864e5);
  }
}
// maior afastamento de Mercúrio e Vênus
for (const b of ['Mercury', 'Venus']) {
  let t = INICIO;
  for (;;) {
    const e = A.SearchMaxElongation(b, t);
    if (e.time.date >= FIM) break;
    const d = e.time.date, tarde = e.visibility === 'evening';
    const pos = ondeOlhar(b, d, tarde ? 'tarde' : 'manha');
    add({
      cat: 'planetas', tipo: 'elongacao', titulo: `${PLANETAS[b]} no maior afastamento ${tarde ? 'da tarde' : 'da manhã'}`, inicio: d.toISOString(), hora: false,
      resumo: `${PLANETAS[b]} fica o mais longe possível do Sol no céu (${e.elongation.toFixed(0)}°). É a melhor época para ver ${b === 'Venus' ? 'a "Estrela d\'Alva"' : 'Mercúrio, que quase sempre se esconde no brilho do Sol'}.`,
      dados: [['Afastamento do Sol', `${e.elongation.toFixed(1).replace('.', ',')}°`], ['Quando ver', tarde ? 'logo depois do pôr do sol' : 'antes do nascer do sol'], ['Altura (Sudeste)', `${pos.alt}° às ${pos.hora}`]],
      onde: `${tarde ? 'Depois do pôr do sol' : 'Antes do amanhecer'}, olhe para o ${pos.dir}, a uns ${pos.alt}° do horizonte (um punho fechado com o braço esticado mede ~10°).`,
      alerta: [tarde ? avisoTarde(d) : avisoManha(d)], push: [`✨ ${PLANETAS[b]} em destaque`, `${tarde ? 'Hoje e nos próximos dias, ao anoitecer' : 'Amanhã e nos próximos dias, antes do amanhecer'}, olhe para o ${pos.dir}.`],
    });
    t = new Date(d.getTime() + 20 * 864e5);
  }
}
// conjunções entre planetas e da Lua com planetas
const sep = (a, b, t) => A.AngleBetween(A.GeoVector(a, t, true), A.GeoVector(b, t, true));
function minimos(f, passoH, limite) {
  const out = []; let t0 = INICIO.getTime(), v0 = f(new Date(t0)), t1 = t0 + passoH * 3600e3, v1 = f(new Date(t1));
  for (let t2 = t1 + passoH * 3600e3; t2 < FIM.getTime(); t2 += passoH * 3600e3) {
    const v2 = f(new Date(t2));
    if (v1 < v0 && v1 <= v2 && v1 < limite + 1) {
      let a = t0, b = t2; // refina (busca ternária)
      for (let i = 0; i < 40; i++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (f(new Date(m1)) < f(new Date(m2))) b = m2; else a = m1; }
      const tm = new Date((a + b) / 2), vm = f(tm);
      if (vm < limite) out.push({ t: tm, v: vm });
    }
    t0 = t1; v0 = v1; t1 = t2; v1 = v2;
  }
  return out;
}
const visivel = (b, t) => A.Elongation(b, t).elongation > 15;
for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) {
  const a = nomes[i], b = nomes[j];
  for (const m of minimos((t) => sep(a, b, t), 24, 2)) {
    if (!visivel(a, m.t) || !visivel(b, m.t)) continue;
    const tarde = A.Elongation(a, m.t).visibility === 'evening';
    const pos = ondeOlhar(a, m.t, tarde ? 'tarde' : 'manha');
    const graus = m.v.toFixed(1).replace('.', ',');
    add({
      cat: 'conjuncao', tipo: 'planetas', titulo: `Encontro de ${PLANETAS[a]} e ${PLANETAS[b]}`, inicio: m.t.toISOString(), hora: false,
      resumo: `Os dois planetas aparecem colados no céu, a só ${graus}° de distância${m.v < 0.6 ? ' (cabem juntos num binóculo!)' : ''}. Estão longe um do outro de verdade; é só o alinhamento visto da Terra.`,
      dados: [['Separação', `${graus}°`], ['Constelação', constelacao(a, m.t)], ['Quando ver', tarde ? 'depois do pôr do sol' : 'antes do nascer do sol']],
      onde: `${tarde ? 'Depois do pôr do sol' : 'Antes do amanhecer'}, olhe para o ${pos.dir}, a uns ${pos.alt}° de altura.`,
      alerta: [tarde ? avisoTarde(m.t) : avisoManha(m.t)], push: [`✨ ${PLANETAS[a]} e ${PLANETAS[b]} juntinhos`, `${tarde ? 'Hoje ao anoitecer' : 'Amanhã antes do amanhecer'}, olhe para o ${pos.dir}.`],
    });
  }
}
for (const b of nomes) {
  for (const m of minimos((t) => sep('Moon', b, t), 3, 3)) {
    if (!visivel(b, m.t)) continue;
    const el = A.Elongation(b, m.t);
    const pos = ondeOlhar(b, m.t, el.visibility === 'evening' ? 'tarde' : 'manha');
    const graus = m.v.toFixed(1).replace('.', ',');
    const ocult = m.v < 0.6;
    add({
      cat: 'conjuncao', tipo: 'lua', titulo: ocult ? `A Lua passa na frente de ${PLANETAS[b]}?` : `Lua e ${PLANETAS[b]} juntos`, inicio: m.t.toISOString(), hora: false,
      resumo: ocult ? `A Lua chega a ${graus}° de ${PLANETAS[b]}. Em alguns lugares do mundo ela esconde o planeta (ocultação).` : `A Lua passa a ${graus}° de ${PLANETAS[b]}. Fica bonito a olho nu e em fotos.`,
      dados: [['Separação', `${graus}°`], ['Lua', `${Math.round(ilumLua(m.t) * 100)}% iluminada`], ['Hora mais próxima', horaBR(m.t)]],
      onde: `${el.visibility === 'evening' ? 'Ao anoitecer' : 'Antes do amanhecer'}, olhe para o ${pos.dir}: ${PLANETAS[b]} é o ponto brilhante perto da Lua.`,
      alerta: [el.visibility === 'evening' ? avisoTarde(m.t) : avisoManha(m.t)], push: [`🌙 Lua e ${PLANETAS[b]}`, `${el.visibility === 'evening' ? 'Hoje ao anoitecer' : 'Amanhã antes do amanhecer'} a Lua fica pertinho de ${PLANETAS[b]}. Olhe para o ${pos.dir}.`],
    });
  }
}
// desfile de planetas: 4 ou 5 planetas visíveis no mesmo período da noite
{
  let atual = null;
  const fechar = () => {
    if (atual && atual.dias >= 3) {
      const nomesP = atual.max.map((b) => PLANETAS[b]);
      add({
        cat: 'alinhamento', tipo: atual.max.length, titulo: `Desfile de ${atual.max.length} planetas`, inicio: atual.ini.toISOString(),
        fim: atual.fimD.toISOString(), hora: false,
        resumo: `${nomesP.slice(0, -1).join(', ')} e ${nomesP.at(-1)} aparecem juntos no céu ${atual.vis === 'evening' ? 'do anoitecer' : 'da madrugada'}, enfileirados ao longo da mesma linha (a eclíptica). Dura ${atual.dias} dias.`,
        dados: [['Período', `${dataExt(atual.ini)} a ${dataExt(atual.fimD)}`], ['Planetas', nomesP.join(', ')], ['Quando ver', atual.vis === 'evening' ? 'depois do pôr do sol' : 'antes do nascer do sol']],
        onde: `${atual.vis === 'evening' ? 'Depois do pôr do sol, comece pelo oeste' : 'Antes do amanhecer, comece pelo leste'} e vá subindo pelo céu: os planetas formam uma linha curva. ${atual.max.includes('Mercury') ? 'Mercúrio fica bem baixo, perto do horizonte.' : ''}`,
        alerta: [diaBR(atual.ini)], push: [`🪐 Desfile de ${atual.max.length} planetas`, `A partir de ${atual.vis === 'evening' ? 'hoje ao anoitecer' : 'amanhã antes do amanhecer'}: ${nomesP.join(', ')}.`],
      });
    }
    atual = null;
  };
  for (let t = new Date(INICIO); t < FIM; t = new Date(t.getTime() + 864e5)) {
    const grupos = { evening: [], morning: [] };
    for (const b of nomes) { const e = A.Elongation(b, t); if (e.elongation > (b === 'Mercury' ? 17 : 15)) grupos[e.visibility].push(b); }
    const g = ['evening', 'morning'].map((v) => [v, grupos[v]]).find(([, l]) => l.length >= 4);
    if (g && atual && atual.vis === g[0]) { atual.dias++; atual.fimD = t; if (g[1].length > atual.max.length) atual.max = g[1]; }
    else { fechar(); if (g) atual = { vis: g[0], ini: t, fimD: t, dias: 1, max: g[1] }; }
  }
  fechar();
}

/* ---------- 8. Equinócios e solstícios (nomes do hemisfério sul) ---------- */
for (let ano = 2026; ano <= 2036; ano++) {
  const s = A.Seasons(ano);
  const lista = [
    [s.mar_equinox, 'Equinócio de outono', 'Começa o outono no hemisfério sul. Dia e noite têm quase a mesma duração.', '🍂'],
    [s.jun_solstice, 'Solstício de inverno', 'Começa o inverno no hemisfério sul. É a noite mais longa do ano.', '❄️'],
    [s.sep_equinox, 'Equinócio de primavera', 'Começa a primavera no hemisfério sul. Dia e noite quase iguais.', '🌸'],
    [s.dec_solstice, 'Solstício de verão', 'Começa o verão no hemisfério sul. É o dia mais longo do ano.', '☀️'],
  ];
  for (const [t, titulo, txt, em] of lista) {
    add({
      cat: 'estacoes', tipo: titulo, titulo, inicio: t.date.toISOString(), hora: true, resumo: txt,
      dados: [['Momento exato', `${horaBR(t.date)} (horário de Brasília)`]],
      onde: titulo.startsWith('Equin') ? 'Nesse dia o Sol nasce exatamente no leste e se põe exatamente no oeste: ótimo para descobrir os pontos cardeais da sua casa.' : titulo.includes('verão') ? 'Ao meio-dia o Sol passa no ponto mais alto do ano; no Trópico de Capricórnio (ex.: perto de São Paulo) ele fica a pino.' : 'Ao meio-dia o Sol fica no ponto mais baixo do ano e as sombras ficam compridas.',
      alerta: [diaBR(t.date)], push: [`${em} ${titulo}`, `${txt.split('.')[0]} às ${horaBR(t.date)}.`],
    });
  }
}

/* ---------- saída ---------- */
eventos.sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
fs.mkdirSync(path.join(RAIZ, 'dados'), { recursive: true });
const porAno = {};
for (const e of eventos) { const a = diaBR(new Date(e.inicio)).slice(0, 4); (porAno[a] = porAno[a] || []).push(e); }
for (const [a, lista] of Object.entries(porAno)) fs.writeFileSync(path.join(RAIZ, 'dados', `${a}.json`), JSON.stringify(lista));

// calendários .ics por categoria (alerta às 8h do dia; eclipses também na véspera)
const CATS = { lua: 'Fases da Lua', superlua: 'Superluas e luas especiais', eclipse: 'Eclipses', meteoros: 'Chuvas de meteoros', alinhamento: 'Desfiles de planetas', conjuncao: 'Encontros no céu', planetas: 'Planetas em destaque', estacoes: 'Equinócios e solstícios' };
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const dobrar = (l) => { const out = []; let buf = Buffer.from(l, 'utf8'); while (buf.length > 75) { let k = 75; while ((buf[k] & 0xc0) === 0x80) k--; out.push(buf.slice(0, k).toString('utf8')); buf = Buffer.concat([Buffer.from(' '), buf.slice(k)]); } out.push(buf.toString('utf8')); return out.join('\r\n'); };
function ics(lista, nome) {
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Marcella Barreto//Lunario//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(nome)}`, 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:P7D', 'X-PUBLISHED-TTL:P7D'];
  for (const e of lista) {
    const d0 = diaBR(new Date(e.inicio)).replace(/-/g, '');
    const dfim = somaDia(e.fim ? diaBR(new Date(e.fim)) : diaBR(new Date(e.inicio)), 1).replace(/-/g, '');
    const desc = [e.resumo, e.hora ? `Horário: ${horaBR(new Date(e.inicio))} (Brasília).` : '', e.onde || ''].filter(Boolean).join('\n\n');
    l.push('BEGIN:VEVENT', `UID:${e.id}@lunario`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d0}`, `DTEND;VALUE=DATE:${dfim}`,
      `SUMMARY:${esc(e.titulo)}`, `DESCRIPTION:${esc(desc)}`, 'TRANSP:TRANSPARENT');
    // um alarme às 8h em cada dia de aviso (o mesmo dia em que chega o push)
    const ini = new Date(diaBR(new Date(e.inicio)) + 'T12:00:00Z');
    for (const a of e.alerta) {
      const h = 8 + Math.round((new Date(a + 'T12:00:00Z') - ini) / 864e5) * 24;
      l.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.push[0] + ' — ' + e.push[1])}`, `TRIGGER:${h < 0 ? '-' : ''}PT${Math.abs(h)}H`, 'END:VALARM');
    }
    l.push('END:VEVENT');
  }
  l.push('END:VCALENDAR');
  return l.map(dobrar).join('\r\n') + '\r\n';
}
fs.mkdirSync(path.join(RAIZ, 'calendarios'), { recursive: true });
for (const [c, nome] of Object.entries(CATS)) fs.writeFileSync(path.join(RAIZ, 'calendarios', `${c}.ics`), ics(eventos.filter((e) => e.cat === c), `${nome} · Lunário`));
fs.writeFileSync(path.join(RAIZ, 'calendarios', 'tudo.ics'), ics(eventos, 'Céu do Lunário (tudo)'));
const cont = {}; for (const e of eventos) cont[e.cat] = (cont[e.cat] || 0) + 1;
console.log(eventos.length, 'eventos', cont);
