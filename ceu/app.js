// Céu para astrofoto — interface, câmera/sensores e desenho.
const $ = id => document.getElementById(id);
const BASE = 5.5; // RAD e DEG vêm de astro.js
const cv = $('sky'), ctx = cv.getContext('2d');
const LENS = { '85': 85, '12': 12 }; // distância focal nominal (mm)
const SENSOR_W = 36, SENSOR_H = 24; // full frame (mm)
const DEF = { lat: -20.12, lon: -40.31, alt: 30, az: 180, fov: 70, ov: 0.85, red: false, mw: true, lines: true, names: true, grid: true, lens: '', crop: 1, dalt: 0, daz: 0, pday: '', paths: false, land: null };
const S = Object.assign({}, DEF, JSON.parse(localStorage.getItem('ceu2') || '{}'));
let AR = false, OFF = 0, SKY = null, SKYT = 0, SEL = null, BB = null, F = 600, W = 0, H = 0, CX = 0, CY = 0, DPR = 1;
let stream = null, sensorEvt = '';
const sensor = { ok: false, f: null, u: null };

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap180 = x => ((x + 540) % 360 + 360) % 360 - 180;
const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgbStr = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const vecAltAz = v => [Math.asin(clamp(v[2], -1, 1)) * DEG, ((Math.atan2(v[0], v[1]) * DEG) % 360 + 360) % 360];
const pad = n => String(n).padStart(2, '0');
const fmtT = d => d ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—';
function localISO(d) { return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
function now() { return new Date(Date.now() + OFF * 3600e3); }
function save() {
  const { lat, lon, alt, az, fov, ov, red, mw, lines, names, grid, lens, crop, dalt, daz, pday, paths, land } = S;
  localStorage.setItem('ceu2', JSON.stringify({ lat, lon, alt, az, fov, ov, red, mw, lines, names, grid, lens, crop, dalt, daz, pday, paths, land }));
}
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---------- catálogo ----------
const STAR_COL = { Betelgeuse: '#ffb08a', Antares: '#ff9d78', Arcturus: '#ffd9a0', Aldebaran: '#ffc68c', Pollux: '#ffdcb0', Capella: '#fff2d4', Rigel: '#b9d4ff', Sirius: '#dbe9ff', Vega: '#e4eeff', Spica: '#bcd3ff', Canopus: '#f4f8ff', Procyon: '#fff7ea', Regulus: '#e6efff', Mimosa: '#bcd3ff', Acrux: '#bcd3ff', Hadar: '#bcd3ff', Achernar: '#d0e2ff', Fomalhaut: '#fff6e6', Polaris: '#fff4dc', Mirfak: '#fff3e6', Deneb: '#eef4ff', Altair: '#fffdf8', Castor: '#f5f9ff', Mintaka: '#c8dcff', Alnilam: '#c8dcff', Alnitak: '#c8dcff' };
const PLANET_COL = { Mercury: '#cfc8bb', Venus: '#fff3d2', Mars: '#ff8059', Jupiter: '#f4dcb6', Saturn: '#f3e0a4', Uranus: '#a9e7f0', Neptune: '#86a9ff' };
const PLANET_DESC = {
  Mercury: 'Planeta mais próximo do Sol; fica sempre perto dele, visível logo após o pôr ou antes do nascer do Sol.',
  Venus: 'O objeto mais brilhante do céu depois da Lua; aparece ao entardecer ou ao amanhecer.',
  Mars: 'Planeta avermelhado; brilho e tamanho aparente variam bastante conforme a distância da Terra.',
  Jupiter: 'O maior planeta; suas quatro luas maiores podem ser vistas com binóculo.',
  Saturn: 'Famoso pelos anéis, visíveis com telescópio.',
  Uranus: 'No limite da visão a olho nu em céu muito escuro; na prática precisa de binóculo ou telescópio.',
  Neptune: 'Gigante gelado, visível apenas com telescópio.'
};
const DSO_DESC = {
  'M42 Nebulosa de Órion': 'Nebulosa de emissão e berçário de estrelas; alvo clássico de astrofoto.',
  'M31 Andrômeda': 'Grande galáxia espiral, visível a olho nu como uma mancha em céu escuro.',
  'M45 Plêiades': 'Aglomerado aberto jovem, bem visível a olho nu.',
  'M44 Presépio': 'Aglomerado aberto na constelação de Câncer, bonito com binóculo.',
  'M13 Hércules': 'Aglomerado globular brilhante na constelação de Hércules.',
  'M8 Laguna': 'Nebulosa de emissão na região densa da Via Láctea em Sagitário.',
  'M20 Trífida': 'Nebulosa de emissão cortada por faixas escuras de poeira.',
  'M16 Nebulosa da Águia': 'Nebulosa de emissão com os famosos "Pilares da Criação".',
  'M104 Sombrero': 'Galáxia vista de lado, com um anel de poeira bem marcado.',
  'M51': 'Galáxia espiral com companheira próxima, em interação.',
  'M1 Caranguejo': 'Remanescente de supernova observada em 1054.',
  'M57 Anel': 'Nebulosa planetária com forma de anel.',
  'LMC Grande Nuvem': 'Galáxia satélite da Via Láctea, visível no céu do hemisfério sul.',
  'SMC Pequena Nuvem': 'Outra galáxia satélite da Via Láctea, no hemisfério sul.',
  'ω Centauri': 'Um dos maiores aglomerados globulares da Via Láctea.',
  'NGC 3372 Eta Carinae': 'Grande nebulosa de emissão em torno da estrela Eta Carinae.',
  'NGC 869 Duplo Aglomerado': 'Par de aglomerados abertos em Perseu, bonito com binóculo.'
};
const CAT = [];
STARS.forEach(s => CAT.push({ name: s[0], kind: 'star', ra: s[1] * 15, dec: s[2], mag: s[3], col: STAR_COL[s[0]] || '#eef4ff' }));
DSO.forEach(s => CAT.push({ name: s[0], kind: 'dso', ra: s[1] * 15, dec: s[2], mag: s[3], desc: DSO_DESC[s[0]] || 'Objeto de céu profundo.' }));
for (const p in PLANET_MAG) CAT.push({ name: PLANET_PT[p], kind: 'planet', body: p, mag: PLANET_MAG[p], col: PLANET_COL[p], desc: PLANET_DESC[p] });

// Posições de todos os objetos (alt/az verdadeiros, sem calibração).
function sky(t) {
  const lat = S.lat, lst = lstDeg(t, S.lon);
  const sq = bodyEq('Sun', t), mq = bodyEq('Moon', t), ph = phase(t);
  const mh = altaz(mq.ra, mq.dec, lat, lst), sh = altaz(sq.ra, sq.dec, lat, lst);
  const M = { ra: mq.ra, dec: mq.dec, alt: mh.alt, illum: ph.illum };
  const items = CAT.map(c => {
    let ra = c.ra, dec = c.dec, dist = null;
    if (c.body) { const q = bodyEq(c.body, t); ra = q.ra; dec = q.dec; dist = q.r; }
    const h = altaz(ra, dec, lat, lst);
    const eff = c.mag + (c.kind === 'dso' ? 1.5 : 0);
    const lim = limitMag(BASE, M, ra, dec);
    const status = eff <= lim ? 'visível' : (eff <= BASE ? 'ofuscado pela Lua' : 'fraco demais');
    return Object.assign({}, c, { ra, dec, alt: h.alt, az: h.az, dist, status });
  });
  items.push({ name: 'Sol', kind: 'sun', ra: sq.ra, dec: sq.dec, mag: -26.7, alt: sh.alt, az: sh.az, dist: sq.r, status: '', desc: 'Estrela no centro do Sistema Solar. Nunca aponte a lente para o Sol.' });
  items.push({ name: 'Lua', kind: 'moon', ra: mq.ra, dec: mq.dec, mag: -12.7, alt: mh.alt, az: mh.az, dist: mq.r * 6378, illum: ph.illum, status: ph.name, desc: ph.name + ' · ' + Math.round(ph.illum * 100) + '% iluminada' });
  const byName = {};
  items.forEach(o => { byName[o.name] = o; });
  const infl = moonInfluence(t, lat, S.lon).f; // influência da Lua (0 a 1) sobre a Via Láctea
  return { t, lst, items, byName, M, infl, lim0: limitMag(BASE, M, lst, lat) };
}

// Dia do planejador (meia-noite local). Sem escolha, usa hoje.
function planDay() {
  if (S.pday) { const [y, m, d] = S.pday.split('-').map(Number); return new Date(y, m - 1, d); }
  const n = now(); return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
// Trajetórias do Sol, da Lua e do centro galáctico para o dia escolhido (cache).
let PATHS = null;
function pathsFor() {
  if (!S.paths) return null;
  const d = planDay(), key = d.getTime() + '|' + S.lat + '|' + S.lon;
  if (!PATHS || PATHS.key !== key) {
    const e = new Date(d.getTime() + 864e5), st = 10;
    PATHS = { key,
      sun: trajectory(TARGETS.Sol, d, e, st, S.lat, S.lon),
      moon: trajectory(TARGETS.Lua, d, e, st, S.lat, S.lon),
      core: trajectory(TARGETS['Centro da Via Láctea'], d, e, st, S.lat, S.lon) };
  }
  return PATHS;
}

// Nascer e pôr nas próximas ~26 h (amostragem de 10 min).
function riseSet(o, t) {
  let prev = null, rise = null, set = null;
  for (let k = 0; k <= 156; k++) {
    const d = new Date(t.getTime() + k * 600e3);
    const q = o.body ? bodyEq(o.body, d) : (o.kind === 'moon' ? bodyEq('Moon', d) : (o.kind === 'sun' ? bodyEq('Sun', d) : { ra: o.ra, dec: o.dec }));
    const a = altaz(q.ra, q.dec, S.lat, lstDeg(d, S.lon)).alt;
    if (prev !== null) {
      if (prev < 0 && a >= 0 && !rise) rise = d;
      if (prev >= 0 && a < 0 && !set) set = d;
    }
    prev = a;
    if (rise && set) break;
  }
  return { rise, set };
}

// ---------- orientação da câmera ----------
// Base da câmera: f = direção para onde aponta, u = "cima" da imagem, r = "direita" da imagem.
function basis() {
  if (AR && sensor.ok) return { f: sensor.f, u: sensor.u, r: cross(sensor.f, sensor.u) };
  const f = dirOf(S.alt, S.az);
  let u = [0, 0, 1];
  let k = dot(u, f);
  u = [u[0] - k * f[0], u[1] - k * f[1], u[2] - k * f[2]];
  if (Math.hypot(u[0], u[1], u[2]) < 1e-4) {
    u = [0, 1, 0]; k = dot(u, f);
    u = [u[0] - k * f[0], u[1] - k * f[1], u[2] - k * f[2]];
  }
  u = unit(u);
  return { f, u, r: cross(f, u) };
}
// Projeção perspectiva (pinhole) de um vetor da esfera celeste na tela.
function P(v, B) {
  const zc = dot(v, B.f);
  if (zc < 0.02) return null;
  const k = F / zc;
  return [CX + k * dot(v, B.r), CY - k * dot(v, B.u)];
}
// Com calibração do sensor, todos os objetos são deslocados pelo offset (dalt, daz).
const VV = (alt, az) => dirOf(alt + (AR ? S.dalt : 0), az + (AR ? S.daz : 0));
const PP = v => P(v, BB);

// Sensor: matriz do W3C (dispositivo -> terra; terra = leste, norte, zênite).
function onOri(e) {
  if (e.alpha == null || e.beta == null || e.gamma == null) return;
  const a = e.alpha * RAD, b = e.beta * RAD, g = e.gamma * RAD;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const X = [ca * cg - sa * sb * sg, cg * sa + ca * sb * sg, -cb * sg];
  const Y = [-cb * sa, ca * cb, sb];
  const Z = [ca * sg + cg * sa * sb, sa * sg - ca * cg * sb, cb * cg];
  const f = [-Z[0], -Z[1], -Z[2]]; // câmera traseira olha para -Z do aparelho
  const th = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * RAD;
  let u = [Math.cos(th) * Y[0] - Math.sin(th) * X[0], Math.cos(th) * Y[1] - Math.sin(th) * X[1], Math.cos(th) * Y[2] - Math.sin(th) * X[2]];
  u = unit(u);
  if (!sensor.ok) { sensor.f = f; sensor.u = u; sensor.ok = true; }
  else {
    const mix = (p, q) => [p[0] + (q[0] - p[0]) * 0.35, p[1] + (q[1] - p[1]) * 0.35, p[2] + (q[2] - p[2]) * 0.35];
    sensor.f = unit(mix(sensor.f, f));
    sensor.u = unit(mix(sensor.u, u));
  }
  const k = dot(sensor.u, sensor.f);
  sensor.u = unit([sensor.u[0] - k * sensor.f[0], sensor.u[1] - k * sensor.f[1], sensor.u[2] - k * sensor.f[2]]);
}

async function toggleAR() {
  if (AR) return stopAR();
  if (!window.isSecureContext) { toast('Use HTTPS para acessar câmera e sensores'); return; }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') { toast('Permissão de movimento negada'); return; }
    }
  } catch (e) { toast('Sensor de movimento indisponível'); return; }
  sensorEvt = ('ondeviceorientationabsolute' in window) ? 'deviceorientationabsolute' : 'deviceorientation';
  window.addEventListener(sensorEvt, onOri, true);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    $('cam').srcObject = stream; await $('cam').play();
  } catch (e) { toast('Câmera indisponível: mostrando o céu sobre fundo escuro'); }
  AR = true; document.body.classList.add('ar'); syncUI();
  setTimeout(() => { if (AR && !sensor.ok) toast('Sem leitura do sensor de movimento'); }, 2500);
  try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) {}
}
function stopAR() {
  window.removeEventListener(sensorEvt, onOri, true);
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; $('cam').srcObject = null;
  AR = false; sensor.ok = false; document.body.classList.remove('ar'); syncUI();
}

// ---------- desenho ----------
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  CX = W / 2; CY = H / 2;
}
function draw() {
  const T = SKY; if (!T) return;
  const B = BB, oa = AR ? S.dalt : 0, oz = AR ? S.daz : 0;
  const V = (alt, az) => dirOf(alt + oa, az + oz);
  const Pv = v => P(v, B);
  const cc = k => (S.red ? PR : PN)[k];
  const col = (k, a) => rgbStr(cc(k), a);
  const stroke = (vs, w, c, dash) => {
    ctx.beginPath(); let pen = false;
    for (const v of vs) {
      const q = v && Pv(v);
      if (!q) { pen = false; continue; }
      if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; }
    }
    ctx.lineWidth = w; ctx.strokeStyle = c; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
  };

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (S.red) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
  else if (!AR) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c1c38'); g.addColorStop(1, '#02050b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = AR ? S.ov : 1; // sobreposição sobre a imagem da câmera

  // Via Láctea (faixa do plano galáctico). A Lua mais influente apaga a faixa em degradê de 9 faixas.
  if (S.mw) {
    const band = b => {
      const vs = [];
      for (let l = 0; l <= 360; l += 3) {
        const e = galToEq(l, b), h = altaz(e.ra, e.dec, S.lat, T.lst);
        vs.push(h.alt >= 0 ? V(h.alt, h.az) : null);
      }
      return vs;
    };
    const b0 = band(0), k = 1 - 0.7 * T.infl;
    stroke(b0, F * 0.55, col('mw', 0.05 * k));
    stroke(b0, F * 0.2, col('mw', 0.07 * k));
    stroke(b0, 1, col('mw', 0.16 * k), [2, 4]);
  }

  // Grade
  if (S.grid) {
    for (const a of [15, 30, 45, 60, 75]) {
      const vs = []; for (let z = 0; z <= 360; z += 3) vs.push(V(a, z));
      stroke(vs, 1, col('grid', 0.22), [3, 5]);
    }
    for (let z = 0; z < 360; z += 30) {
      const vs = []; for (let a = 0; a <= 90; a += 2) vs.push(V(a, z));
      stroke(vs, 1, col('grid', 0.18), [3, 5]);
    }
  }
  // Horizonte
  const hz = []; for (let z = 0; z <= 360; z += 2) hz.push(V(0, z));
  stroke(hz, 1.4, col('hor', 0.7));

  // Trajetórias do dia escolhido (Sol, Lua e centro da Via Láctea)
  const PT = pathsFor();
  if (PT) {
    for (const [pts, key, dash, a] of [[PT.sun, 'sun', [2, 4], 0.9], [PT.moon, 'moon', [6, 5], 0.9], [PT.core, 'mw', [1, 4], 0.7]]) {
      stroke(pts.map(p => V(p.alt, p.az)), 1.2, col(key, a), dash);
    }
  }

  // Linhas de constelação
  if (S.lines) {
    ctx.lineWidth = 1; ctx.strokeStyle = col('line', 0.75); ctx.beginPath();
    for (const [a, b] of LINES) {
      const A = T.byName[a], Bq = T.byName[b];
      if (!A || !Bq || A.alt < 0 || Bq.alt < 0) continue;
      const p = Pv(V(A.alt, A.az)), q = Pv(V(Bq.alt, Bq.az));
      if (p && q) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
    }
    ctx.stroke();
  }
  // Nomes de constelações
  if (S.names) {
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
    ctx.font = '11px -apple-system,system-ui,sans-serif'; ctx.fillStyle = col('line', 0.95);
    for (const [n, anchor] of CONST_LABELS) {
      const o = T.byName[anchor]; if (!o || o.alt < 0) continue;
      const q = Pv(V(o.alt, o.az)); if (q) ctx.fillText(n.toUpperCase(), q[0] + 8, q[1] + 12);
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  // Céu profundo
  for (const o of T.items) {
    if (o.kind !== 'dso' || o.alt < 0) continue;
    const q = Pv(V(o.alt, o.az)); if (!q) continue;
    const a = o.status === 'visível' ? 0.95 : (o.status.startsWith('ofusc') ? 0.35 : 0.12);
    ctx.strokeStyle = col('dso', a); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(5, F * 0.012), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  // Estrelas
  for (const o of T.items) {
    if (o.kind !== 'star' || o.alt < 0) continue;
    const q = Pv(V(o.alt, o.az)); if (!q) continue;
    const a = o.status === 'visível' ? 1 : (o.status.startsWith('ofusc') ? 0.3 : 0.12);
    const c = S.red ? [255, 50, 50] : hexRGB(o.col);
    const r = Math.max(0.8, (3.4 - o.mag) * 0.75 + 0.8) * Math.max(0.6, F / 600);
    ctx.fillStyle = rgbStr(c, a * 0.16); ctx.beginPath(); ctx.arc(q[0], q[1], r * 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgbStr(c, a); ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, Math.PI * 2); ctx.fill();
  }
  // Planetas
  for (const o of T.items) {
    if (o.kind !== 'planet' || o.alt < 0) continue;
    const q = Pv(V(o.alt, o.az)); if (!q) continue;
    const c = S.red ? [255, 50, 50] : hexRGB(o.col);
    const r = Math.max(3, F * 0.0065);
    ctx.fillStyle = rgbStr(c, 0.2); ctx.beginPath(); ctx.arc(q[0], q[1], r * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgbStr(c, 1); ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, Math.PI * 2); ctx.fill();
  }
  // Sol
  const sun = T.byName['Sol'];
  if (sun.alt >= 0) {
    const q = Pv(V(sun.alt, sun.az));
    if (q) {
      const r = Math.max(10, F * 0.025);
      ctx.fillStyle = rgbStr(cc('sun'), 0.22); ctx.beginPath(); ctx.arc(q[0], q[1], r * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgbStr(cc('sun'), 1); ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Ponto marcado na paisagem (mira em terra)
  if (S.land) {
    const lq = Pv(V(S.land.alt, S.land.az));
    if (lq) {
      ctx.strokeStyle = col('acc', 0.95); ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(lq[0] - 9, lq[1]); ctx.lineTo(lq[0] + 9, lq[1]); ctx.moveTo(lq[0], lq[1] - 9); ctx.lineTo(lq[0], lq[1] + 9); ctx.stroke();
      ctx.font = '11px -apple-system,system-ui,sans-serif'; ctx.fillStyle = col('txt', 0.9);
      ctx.fillText('ponto da paisagem', lq[0] + 12, lq[1] + 14);
    }
  }
  // Lua, com a parte iluminada voltada para o Sol
  const mo = T.byName['Lua'];
  if (mo.alt >= 0) {
    const qm = Pv(V(mo.alt, mo.az));
    if (qm) {
      const sp = V(sun.alt, sun.az), mp = V(mo.alt, mo.az);
      const near = unit([mp[0] + 0.02 * (sp[0] - mp[0]), mp[1] + 0.02 * (sp[1] - mp[1]), mp[2] + 0.02 * (sp[2] - mp[2])]);
      const qn = Pv(near) || qm;
      const ang = Math.atan2(qn[1] - qm[1], qn[0] - qm[0]);
      const rM = Math.max(9, F * 0.0045), k = mo.illum;
      ctx.save(); ctx.translate(qm[0], qm[1]); ctx.rotate(ang);
      ctx.fillStyle = S.red ? '#1a0000' : '#0b1220';
      ctx.beginPath(); ctx.arc(0, 0, rM, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col('moon', 0.95); ctx.beginPath();
      if (k < 0.5) {
        ctx.arc(0, 0, rM, -Math.PI / 2, Math.PI / 2); ctx.fill();
        ctx.fillStyle = S.red ? '#1a0000' : '#0b1220';
        ctx.beginPath(); ctx.ellipse(0, 0, rM * (1 - 2 * k), rM, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
      } else {
        ctx.arc(0, 0, rM, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = S.red ? '#1a0000' : '#0b1220';
        ctx.beginPath(); ctx.ellipse(0, 0, rM * (2 - 2 * k), rM, 0, Math.PI / 2, 3 * Math.PI / 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  // Rótulos
  if (S.names) {
    ctx.font = '12px -apple-system,system-ui,sans-serif';
    ctx.lineJoin = 'round';
    for (const o of T.items) {
      if (o.alt < 0) continue;
      const show = o.kind === 'planet' || o.kind === 'sun' || o.kind === 'moon' || (o.kind === 'star' && o.mag < 1.9) || (o.kind === 'dso' && o.status === 'visível' && o.mag < 7);
      if (!show) continue;
      const q = Pv(V(o.alt, o.az)); if (!q) continue;
      if (AR) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(o.name, q[0] + 10, q[1] - 8); }
      ctx.fillStyle = col('txt', (o.status === 'visível' || o.kind !== 'dso') ? 0.92 : 0.4);
      ctx.fillText(o.name, q[0] + 10, q[1] - 8);
    }
  }
  // Seleção
  if (SEL) {
    const o = T.byName[SEL];
    if (o && o.alt >= 0) {
      const q = Pv(V(o.alt, o.az));
      if (q) { ctx.strokeStyle = col('acc', 0.95); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q[0], q[1], 17, 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  ctx.globalAlpha = 1;
  // Mira (modo câmera)
  if (AR) {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(CX - 11, CY); ctx.lineTo(CX + 11, CY); ctx.moveTo(CX, CY - 11); ctx.lineTo(CX, CY + 11); ctx.stroke();
  }
  // Enquadramento da lente
  if (S.lens && LENS[S.lens]) {
    // Meio-campo do sensor usado (com ou sem crop) dividido pela focal: tangente do ângulo de cada lado.
    const fl = LENS[S.lens], tx = (SENSOR_W / 2 / S.crop) / fl, ty = (SENSOR_H / 2 / S.crop) / fl;
    const cs = [[-tx, ty], [tx, ty], [tx, -ty], [-tx, -ty], [-tx, ty]];
    ctx.beginPath(); let first = true;
    for (let k = 0; k < 4; k++) for (let s = 0; s <= 30; s++) {
      const x = cs[k][0] + (cs[k + 1][0] - cs[k][0]) * s / 30, y = cs[k][1] + (cs[k + 1][1] - cs[k][1]) * s / 30;
      const v = unit([B.f[0] + x * B.r[0] + y * B.u[0], B.f[1] + x * B.r[1] + y * B.u[1], B.f[2] + x * B.r[2] + y * B.u[2]]);
      const q = Pv(v);
      if (!q) { first = true; continue; }
      if (first) { ctx.moveTo(q[0], q[1]); first = false; } else ctx.lineTo(q[0], q[1]);
    }
    ctx.strokeStyle = col('txt', 0.7); ctx.setLineDash([6, 5]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
  }
}

// Paleta: normal (azul-noturno) e vermelha (preserva a visão noturna).
const PN = { grid: [110, 140, 200], hor: [140, 180, 255], line: [120, 160, 235], mw: [160, 185, 255], txt: [225, 235, 250], dso: [160, 220, 255], moon: [242, 240, 232], sun: [255, 200, 90], acc: [127, 180, 255] };
const PR = { grid: [110, 18, 18], hor: [220, 40, 40], line: [170, 25, 25], mw: [120, 12, 12], txt: [255, 70, 70], dso: [255, 60, 60], moon: [255, 80, 80], sun: [255, 50, 50], acc: [255, 60, 60] };

// ---------- tela de informações ----------
function hms(deg) {
  const h = deg / 15, H_ = Math.floor(h), m = (h - H_) * 60, M_ = Math.floor(m), s = Math.round((m - M_) * 60);
  return `${pad(H_)}h ${pad(M_)}m ${pad(s)}s`;
}
function dms(deg) {
  const a = Math.abs(deg), d = Math.floor(a), m = Math.round((a - d) * 60);
  return `${deg < 0 ? '−' : '+'}${d}° ${pad(m)}′`;
}
function infoHTML(o) {
  const rs = riseSet(o, now());
  const kind = { star: 'Estrela', dso: 'Céu profundo', planet: 'Planeta', sun: 'Sol', moon: 'Lua' }[o.kind];
  const rows = [['Tipo', kind], ['Magnitude', o.mag.toFixed(1)], ['Altitude', o.alt.toFixed(1) + '°'], ['Azimute', o.az.toFixed(1) + '°']];
  if (o.kind !== 'moon' && o.kind !== 'sun') rows.push(['Nascer', fmtT(rs.rise)], ['Pôr', fmtT(rs.set)]);
  if (o.kind === 'moon') rows.push(['Nascer', fmtT(rs.rise)], ['Pôr', fmtT(rs.set)], ['Iluminação', Math.round(o.illum * 100) + '%']);
  rows.push(['AR', hms(o.ra)], ['Dec', dms(o.dec)]);
  if (o.dist) rows.push(['Distância', o.kind === 'moon' ? Math.round(o.dist).toLocaleString('pt-BR') + ' km' : o.dist.toFixed(2).replace('.', ',') + ' UA']);
  if (o.status && o.kind !== 'sun' && o.kind !== 'moon') rows.push(['Visibilidade', o.status]);
  const action = AR ? `<button class="pill primary" data-do="align" data-name="${o.name}">Alinhar sensor aqui</button>`
                    : `<button class="pill primary" data-do="center" data-name="${o.name}">Centralizar</button>`;
  return `<h2>${o.name}</h2><div class="sub">${o.desc || kind}</div><div class="kv">${rows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div><div class="act">${action}<button class="pill" data-do="close">Fechar</button></div>`;
}
function openSheet(html) {
  $('sheet').innerHTML = '<div class="grab"></div>' + html;
  $('sheet').classList.add('open'); $('scrim').classList.add('open');
}
function closeAll() {
  $('sheet').classList.remove('open'); $('scrim').classList.remove('open'); $('drawer').classList.remove('open');
}
function showInfo(name) {
  const o = SKY.byName[name]; if (!o) return;
  SEL = name; openSheet(infoHTML(o));
}
function centerOn(name) {
  const o = SKY.byName[name]; if (!o) return;
  if (!AR) { S.alt = o.alt; S.az = o.az; save(); }
  SEL = name;
}
function alignTo(name) {
  const o = SKY.byName[name]; if (!o) return;
  if (!AR || !sensor.ok) { toast('Ative a câmera e espere o sensor responder'); return; }
  const [fa, fz] = vecAltAz(sensor.f);
  S.dalt = fa - o.alt; S.daz = wrap180(fz - o.az); save();
  closeAll(); toast('Sensor alinhado com ' + name);
}
function openTime() {
  openSheet(`<h2>Data e hora</h2><div class="sub">O céu segue o relógio. Use para planejar outras noites.</div>
    <input type="datetime-local" id="tdt" value="${localISO(now())}">
    <div class="act"><button class="pill" data-do="shift" data-h="-1">−1 h</button><button class="pill" data-do="shift" data-h="1">+1 h</button><button class="pill primary" data-do="now">Agora</button></div>`);
  $('tdt').onchange = e => { OFF = (new Date(e.target.value) - Date.now()) / 3600e3; SKYT = 0; };
}
function openList() {
  const T = SKY;
  const list = T.items.filter(o => ['star', 'dso', 'planet'].includes(o.kind) && o.alt > 0).sort((a, b) => b.alt - a.alt).slice(0, 60);
  const rows = list.map(o => {
    const rs = riseSet(o, now());
    return `<tr data-do="info" data-name="${o.name}"><td>${o.name}<br><small>${o.status} · ↑ ${fmtT(rs.rise)} ↓ ${fmtT(rs.set)}</small></td><td class="r">${o.alt.toFixed(0)}°<br><small>mag ${o.mag.toFixed(1)}</small></td></tr>`;
  }).join('');
  openSheet(`<h2>Objetos visíveis</h2><div class="sub">Acima do horizonte agora · ${list.length} objetos</div><table>${rows}</table>`);
}
function openMoon() {
  const t = now(), ph = phase(t), rs = riseSet({ kind: 'moon' }, t);
  const rows = [];
  for (let k = 0; k < 30; k++) {
    const d = new Date(t.getTime() + k * 86400e3), p = phase(d);
    rows.push(`<tr><td>${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</td><td>${p.name}</td><td class="r">${Math.round(p.illum * 100)}%</td></tr>`);
  }
  openSheet(`<h2>${ph.name}</h2><div class="sub">${Math.round(ph.illum * 100)}% iluminada · nascer ${fmtT(rs.rise)} · pôr ${fmtT(rs.set)}</div><table>${rows.join('')}</table>`);
}

// ---------- planejador (estilo PhotoPills) ----------
const fmtM = m => m === Infinity ? 'infinito' : (m < 1 ? `${Math.round(m * 100)} cm` : `${m.toFixed(1).replace('.', ',')} m`);
const fmtS = s => s < 60 ? `${s.toFixed(1).replace('.', ',')} s` : `${(s / 60).toFixed(1).replace('.', ',')} min`;
const localDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Escala de 9 faixas da influência da Lua: a faixa atual fica destacada.
function moonDisc(k) {
  const d = 100 - k / 8 * 100; // parte iluminada da Lua, da direita para a esquerda
  return `<i class="md" style="background:linear-gradient(90deg,#0c1628 ${d}%,#e9f0fb ${d}%)"></i>`;
}
function scaleHTML(step) {
  return '<div class="scale">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k =>
    `<div class="${k === step ? 'on' : ''}">${moonDisc(k)}<small>${Math.floor(k * 12.5)}%</small></div>`).join('') + '</div>';
}
// Faixa compacta (para a tela principal).
let PLANC = { key: '', P: null }, PLT = 0;
function todayPlan() {
  const n = now(), key = localDate(n) + '|' + S.lat + '|' + S.lon;
  if (PLANC.key !== key) PLANC = { key, P: dayPlan(new Date(n.getFullYear(), n.getMonth(), n.getDate()), S.lat, S.lon) };
  return PLANC.P;
}
function updatePlanStrip() {
  const t = now(), P = todayPlan(), inf = moonInfluence(t, S.lat, S.lon);
  const cur = P.windows.find(w => w.a <= t && t < w.b), nxt = P.windows.find(w => w.a > t), ev = P.events.find(e => e.t > t);
  const l1 = cur ? `<b>Agora:</b> ${cur.text} até ${fmtT(cur.b)}` : nxt ? `<b>Próxima:</b> ${nxt.text} ${fmtT(nxt.a)}` : 'Sem janela de luz hoje';
  const l2 = ev ? `${ev.text} ${fmtT(ev.t)} · ` : '';
  $('plan').innerHTML = `<div>${l1}</div><div class="pl2">${l2}Lua ${inf.pct}%</div><div class="mrow">${[0,1,2,3,4,5,6,7,8].map(k => `<span class="${k === inf.step ? 'on' : ''}">${moonDisc(k)}</span>`).join('')}</div>`;
}
function openDay() {
  const d = planDay(), P = dayPlan(d, S.lat, S.lon), inf = moonInfluence(now(), S.lat, S.lon);
  const ev = P.events.map(e => `<tr><td>${fmtT(e.t)}</td><td>${e.text}</td></tr>`).join('') || '<tr><td colspan="2">Sem eventos neste dia</td></tr>';
  const wn = P.windows.map(w => `<tr><td>${fmtT(w.a)} – ${fmtT(w.b)}</td><td>${w.text}</td></tr>`).join('') || '<tr><td colspan="2">Nenhuma janela neste dia</td></tr>';
  openSheet(`<h2>Planejador do dia</h2>
    <div class="sub">${d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })} · ${S.lat.toFixed(2)}°, ${S.lon.toFixed(2)}°</div>
    <label>Dia<input type="date" id="pdate" value="${localDate(d)}"></label>
    <h3>Eventos</h3><table>${ev}</table>
    <h3>Janelas de luz</h3><table>${wn}</table>
    <h3>Influência da Lua agora: ${inf.pct}%</h3>${scaleHTML(inf.step)}
    <div class="sub">Quanto mais clara a faixa, menos a Lua atrapalha a Via Láctea. A faixa destacada é a de agora.</div>`);
}
const TGT_NAMES = Object.keys(TARGETS);
function openAlign() {
  const L = S.land || { az: 180, alt: 10 };
  openSheet(`<h2>Alinhamento com a paisagem</h2>
    <div class="sub">Descubra quando o alvo passa sobre um ponto fixo do terreno. Para usar um ponto real, aponte a câmera para ele e toque em "Marcar ponto na paisagem".</div>
    <label>Alvo<select id="aT">${TGT_NAMES.map(n => `<option>${n}</option>`).join('')}</select></label>
    <div class="two"><label>Azimute (°)<input type="number" id="aAz" step="0.1" value="${L.az.toFixed(1)}"></label>
    <label>Altura (°)<input type="number" id="aAlt" step="0.1" value="${L.alt.toFixed(1)}"></label></div>
    <div class="two"><label>Tolerância (°)<input type="number" id="aTol" step="0.1" value="1"></label>
    <label>Período (dias)<input type="number" id="aDays" value="60"></label></div>
    <div class="act"><button class="pill primary" data-do="calc">Calcular</button><button class="pill" data-do="close">Fechar</button></div>
    <div id="aRes"></div>`);
}
function runAlign() {
  const name = $('aT').value, L = { az: +$('aAz').value, alt: +$('aAlt').value };
  const tol = +$('aTol').value || 1, days = Math.min(365, +$('aDays').value || 60);
  const hits = findAlignments(TARGETS[name], L, S.lat, S.lon, now(), days, tol);
  $('aRes').innerHTML = hits.length
    ? `<h3>${hits.length} passagem(ns)</h3><table>${hits.slice(0, 60).map(h => `<tr><td>${h.t.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${fmtT(h.t)}</td><td>${name}<br><small>az ${h.az.toFixed(1)}° · alt ${h.alt.toFixed(1)}° · ${Math.round(h.sep * 60)}′ do ponto</small></td></tr>`).join('')}</table>`
    : '<div class="sub">Nenhum alinhamento dentro da tolerância neste período.</div>';
}
function openDof() {
  openSheet(`<h2>Profundidade de campo e exposição</h2>
    <div class="sub">Valores para planejar o foco e o tempo máximo sem rastro das estrelas.</div>
    <div class="two"><label>Focal (mm)<input type="number" id="dF" value="${S.lens ? LENS[S.lens] : 85}"></label>
    <label>Abertura (f/)<input type="number" id="dN" step="0.1" value="1.8"></label></div>
    <div class="two"><label>Objeto a (m)<input type="number" id="dD" value="20"></label>
    <label>Sensor<select id="dC"><option value="1" ${S.crop == 1 ? 'selected' : ''}>Sem crop (full frame)</option><option value="1.5" ${S.crop == 1.5 ? 'selected' : ''}>Crop APS-C nativo da A7 (1,5×)</option></select></label></div>
    <label>Pixel do sensor (µm)<input type="number" id="dP" step="0.1" value="6"></label>
    <div class="act"><button class="pill primary" data-do="calcDof">Calcular</button></div>
    <div id="dRes"></div>`);
}
function runDof() {
  const f = +$('dF').value, N = +$('dN').value, D = +$('dD').value, crop = +$('dC').value, p = +$('dP').value;
  if (!(f > 0 && N > 0 && D > 0)) { toast('Preencha focal, abertura e distância'); return; }
  const d = dofInfo(f, N, D, crop), e = exposure(f, N, crop, p);
  $('dRes').innerHTML = `<h3>Profundidade de campo</h3><div class="kv">
    <span>Hiperfocal</span><span>${fmtM(d.H)}</span>
    <span>Nítido de</span><span>${fmtM(d.near)}</span>
    <span>Até</span><span>${fmtM(d.far)}</span></div>
    <h3>Exposição máxima sem rastro</h3><div class="kv">
    <span>Regra dos 500</span><span>${fmtS(e.r500)}</span>
    <span>Regra NPF</span><span>${fmtS(e.npf)}</span></div>
    <div class="sub">Para céu com foco no infinito, a hiperfocal dá o melhor equilíbrio. Confirme o foco com a tela ampliada.</div>`;
}
function markLandmark() {
  if (!AR || !sensor.ok) { toast('Ative a câmera e espere o sensor responder'); return; }
  const [fa, fz] = vecAltAz(sensor.f);
  S.land = { alt: fa - S.dalt, az: norm360(fz - S.daz) }; save();
  toast(`Ponto marcado: az ${S.land.az.toFixed(1)}° · alt ${S.land.alt.toFixed(1)}°`);
}

// ---------- busca ----------
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function renderResults(q) {
  const n = norm(q);
  const list = SKY.items.filter(o => norm(o.name).includes(n)).slice(0, 60);
  const kindTxt = { star: 'estrela', dso: 'céu profundo', planet: 'planeta', sun: 'Sol', moon: 'Lua' };
  $('results').innerHTML = list.map(o => `<button class="row" data-name="${o.name}"><span>${o.name}</span><small>${kindTxt[o.kind]} · ${o.alt > 0 ? 'acima' : 'abaixo'} do horizonte</small></button>`).join('');
}

// ---------- controles ----------
function syncUI() {
  document.querySelectorAll('[data-tog]').forEach(b => {
    const k = b.dataset.tog, on = k === 'ar' ? AR : !!S[k];
    b.querySelector('.sw').classList.toggle('on', on);
  });
  document.body.classList.toggle('red', !!S.red);
  document.body.classList.toggle('ar', AR);
  $('arBtn').classList.toggle('on', AR);
  $('lens').value = S.lens || '';
  $('crop').value = String(S.crop);
  $('ov').value = S.ov; $('ov').disabled = !AR;
  $('fov').value = S.fov; $('fovL').textContent = Math.round(S.fov) + '°';
}
function updateHUD() {
  const T = SKY, t = T.t;
  const B = BB;
  const [alt, az] = vecAltAz(B.f);
  $('readout').textContent = `Az ${az.toFixed(0)}° · Alt ${alt.toFixed(0)}° · campo ${Math.round(S.fov)}°${AR ? (sensor.ok ? '' : ' · sem sensor') : ''}`;
  $('clock').innerHTML = `<b>${pad(t.getHours())}:${pad(t.getMinutes())}</b><small>${t.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}${OFF ? ' · ' + (OFF > 0 ? '+' : '') + OFF.toFixed(1) + ' h' : ''}</small>`;
}

// Gestos: arrastar (mapa), pinça (zoom), toque (ficha).
const pts = new Map(); let gesture = null;
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 1) gesture = { x: e.clientX, y: e.clientY, moved: false, t: performance.now() };
  else if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    gesture = { pinch: Math.hypot(a.x - b.x, a.y - b.y), fov: S.fov };
  }
});
cv.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  const prev = pts.get(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2 && gesture && gesture.pinch) {
    const [a, b] = [...pts.values()];
    S.fov = clamp(gesture.fov * gesture.pinch / Math.hypot(a.x - b.x, a.y - b.y), 15, 110);
    gesture.moved = true; syncUI();
  } else if (pts.size === 1 && gesture) {
    if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 8) gesture.moved = true;
    if (!AR && gesture.moved) {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      S.az = (S.az - dx / F * DEG + 360) % 360;
      S.alt = clamp(S.alt + dy / F * DEG, -5, 89.5);
    }
  }
});
function hitTest(x, y) {
  let best = null, bd = 28;
  for (const o of SKY.items) {
    if (o.alt < 0) continue;
    const q = PP(VV(o.alt, o.az)); if (!q) continue;
    const d = Math.hypot(q[0] - x, q[1] - y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
const endGesture = e => {
  const tap = gesture && !gesture.moved && pts.size === 1 && performance.now() - gesture.t < 450;
  pts.delete(e.pointerId);
  if (pts.size === 0) {
    if (tap) { const o = hitTest(e.clientX, e.clientY); if (o) showInfo(o.name); }
    gesture = null; save();
  } else if (pts.size === 1) gesture = null;
};
cv.addEventListener('pointerup', endGesture);
cv.addEventListener('pointercancel', endGesture);
cv.addEventListener('wheel', e => { S.fov = clamp(S.fov * (e.deltaY > 0 ? 1.07 : 0.93), 15, 110); syncUI(); }, { passive: true });

// Eventos de interface
$('menuBtn').onclick = () => { $('drawer').classList.add('open'); $('scrim').classList.add('open'); };
$('clock').onclick = openTime;
$('plan').onclick = openDay;
$('plBtn').onclick = openDay;
$('arBtn').onclick = toggleAR;
$('scrim').onclick = closeAll;
$('searchBtn').onclick = () => { $('search').classList.add('open'); $('q').value = ''; renderResults(''); setTimeout(() => $('q').focus(), 50); };
$('closeSearch').onclick = () => $('search').classList.remove('open');
$('q').oninput = () => renderResults($('q').value);
$('results').onclick = e => {
  const b = e.target.closest('[data-name]'); if (!b) return;
  $('search').classList.remove('open');
  centerOn(b.dataset.name); showInfo(b.dataset.name);
};
document.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => {
  const k = b.dataset.tog;
  if (k === 'ar') { toggleAR(); return; }
  S[k] = !S[k]; save(); syncUI();
});
document.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => {
  $('drawer').classList.remove('open');
  ({ list: openList, moon: openMoon, time: openTime, day: openDay, align: openAlign, dof: openDof })[b.dataset.sheet]();
});
document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
  if (b.dataset.act === 'align') {
    if (!SEL) { toast('Toque em um objeto no céu primeiro'); return; }
    alignTo(SEL);
  } else if (b.dataset.act === 'resetAlign') { S.dalt = 0; S.daz = 0; save(); toast('Alinhamento zerado'); }
  else if (b.dataset.act === 'mark') markLandmark();
  else if (b.dataset.act === 'clearLand') { S.land = null; save(); toast('Ponto removido'); }
});
$('lens').onchange = e => { S.lens = e.target.value; save(); syncUI(); };
$('crop').onchange = e => { S.crop = +e.target.value; PATHS = null; save(); syncUI(); };
$('ov').oninput = e => { S.ov = +e.target.value; save(); };
$('fov').oninput = e => { S.fov = +e.target.value; $('fovL').textContent = Math.round(S.fov) + '°'; save(); };
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b) return;
  const d = b.dataset.do;
  if (d === 'close') closeAll();
  else if (d === 'info' || d === 'tr') showInfo(b.dataset.name);
  else if (d === 'center') { centerOn(b.dataset.name); closeAll(); }
  else if (d === 'align') alignTo(b.dataset.name);
  else if (d === 'shift') { OFF += +b.dataset.h; SKYT = 0; openTime(); }
  else if (d === 'now') { OFF = 0; SKYT = 0; openTime(); }
  else if (d === 'calc') runAlign();
  else if (d === 'calcDof') runDof();
});
$('sheet').addEventListener('change', e => {
  if (e.target.id === 'pdate') { S.pday = e.target.value; PATHS = null; save(); openDay(); }
});
document.addEventListener('click', e => {
  const r = e.target.closest('#sheet tr[data-do="info"]');
  if (r) showInfo(r.dataset.name);
});
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// Laço principal
function loop() {
  requestAnimationFrame(loop);
  F = (Math.max(W, H) / 2) / Math.tan(S.fov * RAD / 2);
  if (!SKY || Date.now() - SKYT > 400) { SKY = sky(now()); SKYT = Date.now(); }
  BB = basis();
  draw();
  updateHUD();
  if (Date.now() - PLT > 1000) { PLT = Date.now(); updatePlanStrip(); }
}
resize();
syncUI();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
loop();
