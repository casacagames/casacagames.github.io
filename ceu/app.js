// Céu para astrofoto. Interface, câmera e desenho do céu. produzido por Jonathan Janjacomo
const $ = id => document.getElementById(id);
const PADRAO = { lat: -20.12, lon: -40.31, local: 'Serra, ES', alt: 25, az: 180, fov: 75, camG: 68, yaw: 0, ov: 1, red: false, mw: true, lines: true, names: true, grid: false, ecl: false, paths: true, lente: '', focal: 50, crop: 1, retrato: false, N: 1.8, land: null, tgt: 'Centro da Via Láctea' };
let S = Object.assign({}, PADRAO);
try { S = Object.assign(S, JSON.parse(localStorage.getItem('ceu7') || '{}')); } catch (e) {}
S.yaw = 0; delete S.cfov; // a bússola muda a cada uso: o ajuste vale só enquanto a câmera está ligada
const salva = () => { try { localStorage.setItem('ceu7', JSON.stringify(S)); } catch (e) {} };
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), v360 = x => (x % 360 + 360) % 360, dd = n => String(n).padStart(2, '0');
const br = (x, n = 0) => x.toLocaleString('pt-BR', { minimumFractionDigits: n, maximumFractionDigits: n });
const hm = t => { if (!t) return 'não ocorre'; const d = new Date(t); return dd(d.getHours()) + ':' + dd(d.getMinutes()); };
const dia = (t, o) => new Date(t).toLocaleDateString('pt-BR', o || { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, '');
const ROSA = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'], rumo = az => ROSA[Math.round(az / 45) % 8];
let OFF = 0, AR = false, SEL = null, sujo = true, W = 0, H = 0, DPR = 1, F = 600, CX = 0, CY = 0, B = null, fluxo = null, evt = '';
const agora = () => Date.now() + OFF;
function irPara(t) { OFF = Math.abs(t - Date.now()) < 30e3 ? 0 : t - Date.now(); sujo = true; }
function avisa(m) { const e = $('toast'); e.textContent = m; e.classList.add('show'); clearTimeout(avisa.t); avisa.t = setTimeout(() => e.classList.remove('show'), 3200); }

// ---------- objetos ----------
const CORES = { 'Mercúrio': '#b9b2a6', 'Vênus': '#f3e8cc', Marte: '#d98a68', 'Júpiter': '#e2cda8', Saturno: '#e4d3a2', Urano: '#b4d8dc', Netuno: '#8fa9d8' };
const MAGP = { 'Mercúrio': 0, 'Vênus': -4, Marte: 0.8, 'Júpiter': -2.3, Saturno: 0.7, Urano: 5.7, Netuno: 7.9 };
const OBJ = [O_VL, { nome: 'Sol', tipo: 'sol', corpo: 'Sun', mag: -26.7, tam: 0.53 }, { nome: 'Lua', tipo: 'lua', corpo: 'Moon', mag: -12, tam: 0.52 }];
for (const n in MAGP) OBJ.push({ nome: n, tipo: 'planeta', corpo: CORPO[n], mag: MAGP[n], cor: CORES[n], tam: 0.01 });
DSO.forEach(d => OBJ.push({ nome: d[0], tipo: d[5], v: vEq(d[1] * 15, d[2]), mag: d[3], tam: d[4] }));
STARS.forEach(s => OBJ.push({ nome: s[0], tipo: 'estrela', v: vEq(s[1] * 15, s[2]), mag: s[3], tam: 0 }));
const POR = {}; OBJ.forEach(o => { POR[o.nome] = o; });
const TIPO = { vl: 'Núcleo da galáxia', sol: 'Estrela', lua: 'Satélite', planeta: 'Planeta', n: 'Nebulosa', g: 'Galáxia', a: 'Aglomerado', estrela: 'Estrela' };
const alvo = () => POR[S.tgt] || O_VL;
const NE = CEU.stars.length / 4, EV = new Float32Array(NE * 3), EM = new Float32Array(NE), EC = new Uint8Array(NE);
const CORE = ['#c3d3ff', '#e3eaff', '#fff8ee', '#ffe4c0', '#ffcb9a'];
for (let i = 0; i < NE; i++) { const v = vEq(CEU.stars[4 * i] / 100, CEU.stars[4 * i + 1] / 100); EV.set(v, 3 * i); EM[i] = CEU.stars[4 * i + 2] / 10; const b = CEU.stars[4 * i + 3] / 10; EC[i] = b < -0.05 ? 0 : b < 0.3 ? 1 : b < 0.7 ? 2 : b < 1.2 ? 3 : 4; }
const LIN = CEU.lines.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(vEq(l[i], l[i + 1])); return o; });
const NOM = CEU.names.map(n => [n[0], vEq(n[1], n[2])]);
let sem = 11; const ale = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
const NB = CEU.mw.length / 3, BL = []; for (let i = 0; i < NB; i++) { const v = vEq(CEU.mw[3 * i] / 10, CEU.mw[3 * i + 1] / 10); BL.push({ v, n: CEU.mw[3 * i + 2], q: Math.max(0, 1 - sepV(v, O_VL.v) / 55), r: 0.95 + ale() * 0.2 }); }
// suaviza os degraus do contorno e espalha estrelas fracas na faixa
{ const c = Math.cos(4.2 * SR), nv = BL.map(b => { let t = 0, w = 0; for (const o of BL) { const d = esc(b.v, o.v); if (d > c) { const k = 1 - (1 - d) / (1 - c) * .8; t += o.n * k; w += k; } } return [t / w, w]; }), mw = Math.max(...nv.map(x => x[1])); BL.forEach((b, i) => { b.a = Math.pow(nv[i][0], 1.35) * .024 * Math.min(1, .15 + nv[i][1] / mw); }); }
const PO = []; BL.forEach(b => { for (let k = 0; k < b.n * 1.6; k++) { const q = uni(b.v.map(x => x + (ale() - .5) * .055)); PO.push(q[0], q[1], q[2]); } });

// ---------- figuras ----------
function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
function mancha(cor) { const c = tela(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.25, .72], [.5, .32], [.75, .08], [1, 0]].forEach(p => g.addColorStop(p[0], `rgba(${cor},${p[1]})`)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }
const M_FRIA = mancha('150,166,205'), M_QUENTE = mancha('226,196,160'), M_ROSA = mancha('206,122,128'), M_AZUL = mancha('126,160,190'), M_BRANCA = mancha('255,255,255'), M_SOL = mancha('255,222,170');
const FIG = {};
function figura(o) { // desenho de cada objeto num quadro de 128 px
  if (FIG[o.nome]) return FIG[o.nome];
  const c = tela(128), x = c.getContext('2d'); sem = 7 + o.nome.length * 131 + o.nome.charCodeAt(0);
  const bola = (r, cor, dentro) => {
    x.save(); x.beginPath(); x.arc(64, 64, r, 0, 7); x.fillStyle = cor; x.fill(); x.clip(); if (dentro) dentro(r);
    const g = x.createRadialGradient(64 - r * .4, 64 - r * .4, r * .2, 64, 64, r * 1.15); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.restore();
  };
  const faixas = l => r => l.forEach(([y, h, k]) => { x.fillStyle = k; x.beginPath(); x.ellipse(64, 64 + y * r, r * 1.1, h * r, 0, 0, 7); x.fill(); });
  const borroes = (n, cor, a, b) => r => { for (let i = 0; i < n; i++) { x.fillStyle = cor; x.globalAlpha = .15 + ale() * .3; x.beginPath(); x.ellipse(64 + (ale() - .5) * 2 * r, 64 + (ale() - .5) * 2 * r, r * (a + ale() * b), r * (a + ale() * b) * .7, ale() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
  if (o.nome === 'Júpiter') bola(52, '#dcc6a0', faixas([[-.62, .1, '#c2a27c'], [-.27, .12, '#a87f5e'], [.02, .06, '#ece0c6'], [.28, .13, '#ab8364'], [.62, .09, '#c4a681']]));
  else if (o.nome === 'Saturno') {
    const anel = (a, b) => { x.save(); x.translate(64, 64); x.rotate(-.28); [[56, 7, '#bba982'], [46, 7, '#d9c79c'], [38, 3, '#8d8068']].forEach(([r, w, k]) => { x.beginPath(); x.ellipse(0, 0, r, r * .3, 0, a, b); x.lineWidth = w; x.strokeStyle = k; x.stroke(); }); x.restore(); };
    anel(Math.PI, 2 * Math.PI); bola(29, '#dfcb99', faixas([[-.4, .1, '#cbb583'], [.2, .12, '#cdb888']])); anel(0, Math.PI);
  } else if (o.nome === 'Marte') bola(52, '#c57b59', r => { borroes(9, '#7d4633', .12, .3)(r); x.fillStyle = '#efe6dc'; x.beginPath(); x.ellipse(64, 64 - r * .97, r * .32, r * .12, 0, 0, 7); x.fill(); });
  else if (o.nome === 'Vênus') bola(52, '#eadfc4', borroes(8, '#cdb98f', .2, .5));
  else if (o.nome === 'Mercúrio') bola(52, '#a39c92', borroes(26, '#655f58', .04, .12));
  else if (o.nome === 'Urano') bola(52, '#afd2d6'); else if (o.nome === 'Netuno') bola(52, '#7f9acd', borroes(4, '#5c78b0', .1, .4));
  else if (o.tipo === 'lua') bola(62, '#d9d6cf', r => { [[-.32, -.38, .3, .26], [.2, -.4, .21, .19], [.42, -.12, .23, .2], [.62, .16, .13, .17], [-.52, .05, .25, .4], [-.18, .3, .2, .15], [.66, -.36, .11, .09]].forEach(m => { x.fillStyle = 'rgba(112,112,118,.6)'; x.beginPath(); x.ellipse(64 + m[0] * r, 64 + m[1] * r, m[2] * r, m[3] * r, .3, 0, 7); x.fill(); }); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(245,243,238,.35)'; x.beginPath(); x.arc(64 + (ale() - .5) * 110, 64 + (.1 + ale() * .8) * 60, 1 + ale() * 2.5, 0, 7); x.fill(); } });
  else if (o.tipo === 'sol') { x.drawImage(M_SOL, 0, 0, 128, 128); x.fillStyle = '#fff3d8'; x.beginPath(); x.arc(64, 64, 22, 0, 7); x.fill(); }
  else if (o.tipo === 'g') {
    const inc = { 'Andrômeda · M31': .3, 'Escultor · NGC 253': .26, 'Sombrero · M104': .3, M81: .55, 'Triângulo · M33': .65 }[o.nome] || .9;
    x.translate(64, 64); x.rotate(-.6); x.scale(1, inc); x.globalAlpha = .55; x.drawImage(M_AZUL, -60, -60, 120, 120); x.globalAlpha = .6;
    for (let b = 0; b < 2; b++) for (let k = 0; k < 70; k++) { const a = k / 70 * 5.2 + b * Math.PI, r = 7 + k * .68, s = 9 - k * .06; x.globalAlpha = .34 - k * .003; x.drawImage(M_FRIA, r * Math.cos(a) - s, r * Math.sin(a) - s, 2 * s, 2 * s); }
    x.globalAlpha = .95; x.drawImage(M_QUENTE, -17, -17, 34, 34);
  } else if (o.tipo === 'n' || o.tipo === 'vl') {
    const q = o.tipo === 'vl' ? M_QUENTE : M_ROSA; x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const a = ale() * 6.3, r = Math.pow(ale(), .8) * 36, s = 12 + ale() * 20; x.globalAlpha = .1 + ale() * .16; x.drawImage(i % 3 ? q : M_AZUL, 64 + r * Math.cos(a) - s, 64 + r * .72 * Math.sin(a) - s, 2 * s, 2 * s); }
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { const a = ale() * 6.3, r = 8 + ale() * 26, s = 6 + ale() * 11; x.globalAlpha = .4; x.drawImage(M_BRANCA, 64 + r * Math.cos(a) - s, 64 + r * Math.sin(a) - s * .5, 2 * s, s); }
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(255,248,238,.85)'; x.beginPath(); x.arc(64 + (ale() - .5) * 74, 64 + (ale() - .5) * 60, .6 + ale() * 1.1, 0, 7); x.fill(); }
  } else if (o.tipo === 'a') { const denso = /Cen|Tuc|M13|M22|M4$/.test(o.nome); if (denso) { x.globalAlpha = .7; x.drawImage(M_QUENTE, 24, 24, 80, 80); x.globalAlpha = 1; } for (let i = 0; i < (denso ? 150 : 34); i++) { const a = ale() * 6.3, r = Math.pow(ale(), denso ? 1.7 : .8) * 50; x.fillStyle = CORE[i % 4]; x.beginPath(); x.arc(64 + r * Math.cos(a), 64 + r * Math.sin(a), denso ? .9 : 1 + ale() * 1.9, 0, 7); x.fill(); } }
  else { x.drawImage(M_FRIA, 14, 14, 100, 100); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 9, 0, 7); x.fill(); }
  return (FIG[o.nome] = c);
}
// Lua com a fase certa. Lado claro para a direita; quem chama gira.
function luaFase(x, cx, cy, r, k, ang) {
  x.save(); x.translate(cx, cy); x.rotate(ang);
  const f = figura(POR.Lua), e = r * 128 / 124; x.save(); x.rotate(-ang); x.drawImage(f, -e, -e, 2 * e, 2 * e); x.restore();
  x.fillStyle = 'rgba(12,15,22,.9)'; x.beginPath(); x.arc(0, 0, r + .4, Math.PI / 2, 3 * Math.PI / 2);
  x.ellipse(0, 0, r * Math.abs(1 - 2 * k), r + .4, 0, 3 * Math.PI / 2, Math.PI / 2, k > .5); x.fill(); x.restore();
}

// ---------- câmera e sensores ----------
const sen = { ok: false, f: null, u: null, iosA: null, nB: 0 }; let DECL = 0;
function atualizaDecl() { DECL = declinacao(S.lat, S.lon, CEU.decl); }
function gira(v, g) { const c = Math.cos(g * SR), s = Math.sin(g * SR); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; } // soma g ao azimute
function sensor(e) {
  if (e.beta == null || e.alpha == null) return;
  let al = e.alpha;
  if (e.webkitCompassHeading != null) { // iPhone: o giroscópio dá o movimento e a bússola só a direção inicial
    const bom = Math.abs(e.beta) < 70 && !(e.webkitCompassAccuracy < 0), m = v360(360 - e.webkitCompassHeading - al);
    if (sen.iosA === null) { sen.iosA = m; sen.nB = bom ? 1 : 0; }
    else if (bom && !AJ.feito) { sen.nB = Math.min(sen.nB + 1, 90); sen.iosA = v360(sen.iosA + (((m - sen.iosA + 540) % 360) - 180) / sen.nB); }
    al += sen.iosA;
  }
  const a = al * SR, b = e.beta * SR, g = e.gamma * SR, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const X = [ca * cg - sa * sb * sg, cg * sa + ca * sb * sg, -cb * sg], Y = [-cb * sa, ca * cb, sb], Z = [ca * sg + cg * sa * sb, sa * sg - ca * cg * sb, cb * cg];
  const th = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * SR, c = Math.cos(th), s = Math.sin(th);
  const f = gira([-Z[0], -Z[1], -Z[2]], DECL), u = gira([c * Y[0] - s * X[0], c * Y[1] - s * X[1], c * Y[2] - s * X[2]], DECL); // bússola -> norte verdadeiro
  if (!sen.ok) { sen.f = f; sen.u = u; sen.ok = true; } else { const m = (p, q) => uni([0, 1, 2].map(i => p[i] + (q[i] - p[i]) * .25)); sen.f = m(sen.f, f); sen.u = m(sen.u, u); }
  sujo = true;
}
async function camera() {
  if (AR) { window.removeEventListener(evt, sensor, true); if (fluxo) fluxo.getTracks().forEach(t => t.stop()); fluxo = null; $('cam').srcObject = null; if (sen.ok) { const h = deHz(gira(sen.f, S.yaw)); S.alt = lim(h.alt, -20, 89); S.az = h.az; } AR = sen.ok = false; sen.iosA = null; AJ.on = AJ.feito = false; S.yaw = 0; ui(); return; }
  if (!window.isSecureContext) return avisa('A câmera só funciona pelo endereço https do site.');
  try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return avisa('Libere o sensor de movimento nas permissões do navegador.'); } catch (e) { return avisa('Libere o sensor de movimento nas permissões do navegador.'); }
  evt = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation'; window.addEventListener(evt, sensor, true);
  AR = true; ZC = 1; S.yaw = 0; AJ.on = AJ.feito = false; ui();
  try { fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); if (!AR) { fluxo.getTracks().forEach(t => t.stop()); return; } $('cam').srcObject = fluxo; await $('cam').play(); } catch (e) { avisa('Sem acesso à câmera. O céu ainda segue o movimento do celular.'); }
  setTimeout(() => { if (AR) sen.ok ? ui() : avisa('Este aparelho não está enviando a direção.'); }, 2200);
  try { await navigator.wakeLock.request('screen'); } catch (e) {}
}
// Focal em pixels da tela, tirada do tamanho real da imagem da câmera. camG = campo do lado maior.
let ZC = 1; const AJ = { on: false, feito: false, o: null };
const focalCam = g => { const v = $('cam'), a = v.videoWidth || 1080, b = v.videoHeight || 1920; return Math.max(W / a, H / b) * Math.max(a, b) / 2 / Math.tan(g * SR / 2) * ZC; };
const raio = (x, y, f, b) => { const X = (x - W / 2) / f, Y = (H / 2 - y) / f; return uni([0, 1, 2].map(i => b.f[i] + X * b.r[i] + Y * b.u[i])); };
// Procura a mancha brilhante mais perto do toque (Lua, planeta ou estrela) na imagem da câmera.
function brilho(x, y) {
  const v = $('cam'); if (!fluxo || !v.videoWidth) return null; const N = 64, R_ = 26, k = Math.max(W / v.videoWidth, H / v.videoHeight) * ZC, c = tela(N), q = c.getContext('2d');
  try { q.drawImage(v, v.videoWidth / 2 + (x - R_ - W / 2) / k, v.videoHeight / 2 + (y - R_ - H / 2) / k, 2 * R_ / k, 2 * R_ / k, 0, 0, N, N); } catch (e) { return null; }
  const d = q.getImageData(0, 0, N, N).data, L = new Float32Array(N * N); let mx_ = 0, md = 0; for (let i = 0; i < N * N; i++) { L[i] = .3 * d[4 * i] + .59 * d[4 * i + 1] + .11 * d[4 * i + 2]; mx_ = Math.max(mx_, L[i]); md += L[i] / N / N; }
  if (mx_ < 70 || mx_ - md < 35) return null; const lm = md + (mx_ - md) * .6; let s0 = -1, dm = 1e9;
  for (let i = 0; i < N * N; i++) if (L[i] > lm) { const e = Math.hypot(i % N - N / 2, (i / N | 0) - N / 2); if (e < dm) { dm = e; s0 = i; } }
  const visto = new Uint8Array(N * N), f = [s0]; visto[s0] = 1; let n = 0, sx = 0, sy = 0, borda = 0;
  while (f.length) { const i = f.pop(), a = i % N, b = i / N | 0; n++; sx += a + .5; sy += b + .5; if (!a || !b || a === N - 1 || b === N - 1) borda++; for (const [m, o] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + m, B_ = b + o, j = B_ * N + A; if (A >= 0 && B_ >= 0 && A < N && B_ < N && !visto[j] && L[j] > lm) { visto[j] = 1; f.push(j); } } }
  if (n > N * N * .35 || borda > 4) return null; return [x + (sx / n - N / 2) * 2 * R_ / N, y + (sy / n - N / 2) * 2 * R_ / N];
}
// O toque diz onde o astro está na imagem. O sensor já sabe a altura (gravidade); sobra corrigir a direção.
function ajusta(x, y) {
  if (!sen.ok) return avisa('O celular ainda não enviou a direção.');
  const p = brilho(x, y) || [x, y], h = deHz(dir(AJ.o, agora(), S.lat, S.lon)), k = esc(sen.u, sen.f), u = uni(sen.u.map((v, i) => v - k * sen.f[i])), b = { f: sen.f, u, r: vet(sen.f, u) };
  const em = g => deHz(raio(p[0], p[1], focalCam(g), b)); let g = S.camG, a = em(g);
  if (Math.abs(a.alt - h.alt) > 1.5) { let m = Math.abs(a.alt - h.alt); for (let q = 50; q <= 90; q += .25) { const e = Math.abs(em(q).alt - h.alt); if (e < m - .05) { m = e; g = q; } } a = em(g); } // outro aparelho: a lente é diferente
  if (Math.abs(a.alt - h.alt) > 3) return avisa(`${curto(AJ.o)} está a ${br(h.alt)}° de altura e você tocou a ${br(a.alt)}°. Confira se é esse mesmo.`);
  S.camG = g; S.yaw = ((h.az - a.az + 540) % 360) - 180; AJ.on = false; AJ.feito = true; salva(); ui(); avisa(`Pronto, ajustado por ${curto(AJ.o)}`);
}
const curto = o => o.nome.split(' · ')[0];
const refs = () => OBJ.filter(o => (o.corpo && o.mag < 2 || o.tipo === 'estrela' && o.mag < 1.3) && alturaDe(o, agora(), S.lat, S.lon) > 4 && (o.corpo === 'Moon' || o.corpo === 'Sun' || alturaDe(O_SOL, agora(), S.lat, S.lon) < -4)).sort((a, b) => a.mag - b.mag);
function barraAj() {
  const e = $('aj'); e.classList.toggle('v', AR && sen.ok); e.classList.toggle('m', AJ.on); if (!AR) return; const l = refs(); if (!l.length) { e.classList.remove('v'); return; }
  if (AJ.on && AJ.o && !l.includes(AJ.o)) l.unshift(AJ.o); if (!AJ.o || !l.includes(AJ.o)) AJ.o = l[0];
  e.innerHTML = AJ.on ? `<p>Segure firme e toque neste astro <b>na imagem da câmera</b></p><div><select id="ajS" aria-label="Astro para ajustar">${l.map(o => `<option ${o === AJ.o ? 'selected' : ''}>${o.nome}</option>`).join('')}</select><button id="ajC">Cancelar</button></div>` : `<button id="ajB">${AJ.feito ? 'Ajustar de novo' : 'Ajustar por ' + curto(AJ.o)}</button>`;
  if (AJ.on) { $('ajS').onchange = ev => { AJ.o = POR[ev.target.value]; }; $('ajC').onclick = () => { AJ.on = false; ui(); }; } else $('ajB').onclick = () => { if (OFF) irPara(Date.now()); AJ.on = true; ui(); };
}
function base() {
  let f, u; if (AR && sen.ok) { f = gira(sen.f, S.yaw); u = gira(sen.u, S.yaw); } else { f = vHz(S.alt, S.az); u = vHz(S.alt + 90, S.az); }
  const k = esc(u, f); u = uni([u[0] - k * f[0], u[1] - k * f[1], u[2] - k * f[2]]); return { f, u, r: vet(f, u) };
}

// ---------- desenho ----------
const sky = $('sky'), cx = sky.getContext('2d'), mwC = tela(8), mx = mwC.getContext('2d');
let ALT_BASE = 190, QUADRO = null, CAM = null;
function medidas() {
  DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  // App instalado no iPhone: o Safari informa a altura sem a barra de status e sobra uma tira vazia embaixo.
  if (navigator.standalone && H > W && screen.height > H && screen.height - H < 80) H = screen.height;
  document.documentElement.style.setProperty('--h', H + 'px'); ALT_BASE = $('base').offsetHeight;
  sky.width = W * DPR; sky.height = H * DPR; sky.style.width = W + 'px'; sky.style.height = H + 'px'; CX = W / 2;
  mwC.width = Math.ceil(W / 3); mwC.height = Math.ceil(H / 3); const t = $('tl'); t.width = t.clientWidth * DPR; t.height = t.clientHeight * DPR; sujo = true;
}
const proj = v => { const z = esc(v, B.f); if (z < .05) return null; const k = F / z; return [CX + k * esc(v, B.r), CY - k * esc(v, B.u)]; }; // v no horizonte
const projC = (x, y, z) => { const c = CAM, q = c[6] * x + c[7] * y + c[8] * z; if (q < .05) return null; const k = F / q; return [CX + k * (c[0] * x + c[1] * y + c[2] * z), CY - k * (c[3] * x + c[4] * y + c[5] * z)]; }; // v J2000
const dentro = (p, m) => p && p[0] > -m && p[0] < W + m && p[1] > -m && p[1] < H + m;
function traco(ps) { cx.beginPath(); let a = false; for (const p of ps) { if (!p) { a = false; continue; } a ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]); a = true; } cx.stroke(); }
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), rgb = c => `rgb(${c})`;
function corCeu(sol, luz) { // [alto, horizonte]
  const T = [[-18, [5, 7, 13], [12, 15, 24]], [-12, [8, 12, 24], [24, 30, 48]], [-6, [20, 32, 60], [88, 78, 88]], [-1, [48, 76, 118], [196, 146, 112]], [8, [70, 116, 168], [158, 184, 206]]];
  let i = 0; while (i < 3 && sol > T[i + 1][0]) i++; const k = lim((sol - T[i][0]) / (T[i + 1][0] - T[i][0]), 0, 1), a = mix(T[i][1], T[i + 1][1], k), b = mix(T[i][2], T[i + 1][2], k);
  return sol < -8 ? [mix(a, [30, 38, 56], luz * .6), mix(b, [48, 56, 76], luz * .6)] : [a, b];
}
let ROT = [];
function rotulo(txt, x, y, cor, tam, prio) { ROT.push({ txt, x, y, cor, tam, prio }); }
function rotulos() {
  ROT.sort((a, b) => b.prio - a.prio); const cx_ = []; cx.lineJoin = 'round';
  for (const r of ROT) {
    cx.font = `${r.prio > 8 ? 600 : 400} ${r.tam}px -apple-system,system-ui,Roboto,sans-serif`; const w = cx.measureText(r.txt).width, b = [r.x, r.y - r.tam, r.x + w, r.y + 3];
    if (b[0] < 4 || b[2] > W - 4 || b[1] < 62 || b[3] > H - ALT_BASE || cx_.some(c => b[0] < c[2] + 5 && b[2] > c[0] - 5 && b[1] < c[3] + 2 && b[3] > c[1] - 2)) continue;
    cx_.push(b); cx.lineWidth = 3; cx.strokeStyle = AR ? 'rgba(0,0,0,.75)' : 'rgba(5,7,12,.55)'; cx.strokeText(r.txt, r.x, r.y); cx.fillStyle = r.cor; cx.fillText(r.txt, r.x, r.y);
  }
  ROT = [];
}
function desenha() {
  const t = agora(), M = mCeu(t, S.lat, S.lon); B = base(); CY = AR ? H / 2 : (H - ALT_BASE + 56) / 2;
  F = AR ? focalCam(S.camG) : Math.max(W, H) / 2 / Math.tan(S.fov * SR / 2); CAM = mm([...B.r, ...B.u, ...B.f], M);
  const sol = dir(O_SOL, t, S.lat, S.lon), lua = dir(O_LUA, t, S.lat, S.lon), aS = deHz(sol).alt, inf = influencia(t, S.lat, S.lon, O_VL), fase = phase(new Date(t)).illum;
  const noi = AR ? 1 : lim((-aS - 5) / 11, 0, 1), limM = AR ? 5 : 6.2 * noi - 2.4 * inf.f; QUADRO = { t, aS, inf };
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H);
  const pz = [B.r[2], -B.u[2]], n = Math.hypot(pz[0], pz[1]) || 1, hx = [pz[0] / n, pz[1] / n], h0 = -F * B.f[2] / n; // horizonte: reta hx·p = h0
  if (!AR) { const [c1, c2] = corCeu(aS, inf.f), g = cx.createLinearGradient(CX + hx[0] * h0, CY + hx[1] * h0, CX + hx[0] * (h0 + F * 1.1), CY + hx[1] * (h0 + F * 1.1)); g.addColorStop(0, rgb(c2)); g.addColorStop(.35, rgb(mix(c2, c1, .7))); g.addColorStop(1, rgb(c1)); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  else if (S.red || !fluxo) { cx.fillStyle = '#05070b'; cx.fillRect(0, 0, W, H); }
  cx.globalAlpha = AR ? S.ov : 1; const G = AR ? S.ov : 1;
  // Via Láctea: contorno real; perde brilho em 9 degraus conforme a Lua
  const br_ = noi * (1 - inf.faixa / 8 * .88);
  if (S.mw && br_ > .02) {
    mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, mwC.width, mwC.height); mx.globalCompositeOperation = 'lighter';
    for (const b of BL) { const p = projC(b.v[0], b.v[1], b.v[2]); if (!p) continue; const s = F * .062 * b.r / 3, x = p[0] / 3, y = p[1] / 3; if (x < -s || y < -s || x > mwC.width + s || y > mwC.height + s) continue; mx.globalAlpha = lim(b.a * (.85 + b.q * .55), 0, 1); mx.drawImage(b.q > .2 && (b.n > 1 || b.r > 1.07) ? M_QUENTE : M_FRIA, x - s, y - s, 2 * s, 2 * s); }
    cx.globalAlpha = br_ * .8 * G; cx.imageSmoothingEnabled = true; cx.drawImage(mwC, 0, 0, W, H);
    cx.globalAlpha = br_ * .34 * G; cx.fillStyle = '#efe6d8'; for (let i = 0; i < PO.length; i += 3) { const p = projC(PO[i], PO[i + 1], PO[i + 2]); if (dentro(p, 0)) cx.fillRect(p[0], p[1], .9, .9); }
  }
  cx.lineWidth = 1; cx.lineCap = 'round';
  if (S.grid) { cx.globalAlpha = .22 * G; cx.strokeStyle = '#aab4c8'; for (let a = 0; a < 90; a += 15) { const l = []; for (let z = 0; z <= 360; z += 4) l.push(proj(vHz(a, z))); traco(l); } for (let z = 0; z < 360; z += 30) { const l = []; for (let a = 0; a <= 88; a += 4) l.push(proj(vHz(a, z))); traco(l); } }
  if (S.ecl) { const l = []; for (let k = 0; k <= 360; k += 3) { const q = eclToEq(k * SR, 0, dayOf(new Date(t))); const v = vEq(q.ra, q.dec); l.push(projC(v[0], v[1], v[2])); } cx.globalAlpha = .6 * G; cx.strokeStyle = '#e3b778'; cx.setLineDash([2, 6]); traco(l); cx.setLineDash([]); const i = l.findIndex(p => dentro(p, -60)); if (i > 0) rotulo('eclíptica', l[i][0] + 6, l[i][1] - 6, '#e3b778', 12, 3); }
  if (S.lines) { cx.globalAlpha = .34 * Math.max(noi, .15) * G; cx.strokeStyle = '#9fb0d0'; for (const l of LIN) traco(l.map(v => projC(v[0], v[1], v[2]))); }
  if (S.names && S.lines && noi > .3) for (const [nm, v] of NOM) { const p = projC(v[0], v[1], v[2]); if (dentro(p, 0) && mv(M, v)[2] > .02) rotulo(nm, p[0], p[1], 'rgba(150,165,196,.85)', 12, 2); }
  // estrelas
  const zm = lim(Math.sqrt(F / 550), .8, 2), lm = limM + lim(Math.log2(F / 550), 0, 1.5);
  for (let i = 0; i < NE; i++) {
    const m = EM[i]; if (m > lm) break; const p = projC(EV[3 * i], EV[3 * i + 1], EV[3 * i + 2]); if (!dentro(p, 4)) continue;
    const r = Math.max(.55, 2.9 - m * .46) * zm; cx.globalAlpha = lim((lm - m) * .6 + .15, .12, 1) * G; cx.fillStyle = CORE[EC[i]];
    if (r < 1.1) cx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); else { cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.fill(); if (m < 1.6) { cx.globalAlpha *= .3; cx.drawImage(M_FRIA, p[0] - r * 5, p[1] - r * 5, r * 10, r * 10); } }
  }
  // objetos
  const A = alvo(); for (const o of OBJ) {
    const h = dir(o, t, S.lat, S.lon); o.h = h; o.p = null; const p = proj(h); if (!dentro(p, 60)) continue; if (h[2] < 0 && o !== A) continue; o.p = p;
    const eA = o === A || o.nome === SEL, w = F * o.tam * SR / 2; let r = 0, a = 1;
    if (o.tipo === 'estrela') { if (S.names && o.mag < Math.min(lm, 1.8 + (F > 900 ? 1.5 : 0)) || eA) rotulo(o.nome, p[0] + 8, p[1] - 6, eA ? '#f0cf9c' : 'rgba(205,212,228,.85)', 12, eA ? 10 : 3 - o.mag * .3); }
    else if (o.tipo === 'planeta') { if (o.mag > lm + .5 && !eA) continue; r = (o.mag > 5 ? 5 : o.nome === 'Saturno' ? 12 : 8) * zm; }
    else if (o.tipo === 'sol') r = Math.max(w * 2.9, 34);
    else if (o.tipo === 'lua') r = Math.max(w, 11);
    else if (o.tipo !== 'vl') { r = Math.max(w * 1.25, 9); a = eA ? 1 : lim((lm + 3.6 - o.mag) * .35, 0, .95); if (a <= .04 || !eA && o.mag > 6.6 && F < 900) continue; }
    if (AR && !S.red && (o.tipo === 'lua' || o.tipo === 'sol')) { r = Math.max(w * 1.7, 15); cx.globalAlpha = 1; cx.lineWidth = 3.5; cx.strokeStyle = 'rgba(0,0,0,.5)'; cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.stroke(); cx.lineWidth = 1.6; cx.strokeStyle = '#ece8df'; cx.stroke(); }
    else if (o.tipo === 'lua') { const e = uni([h[0] + .02 * (sol[0] - h[0]), h[1] + .02 * (sol[1] - h[1]), h[2] + .02 * (sol[2] - h[2])]), q = proj(e) || p; cx.globalAlpha = .55 * fase * G; cx.drawImage(M_BRANCA, p[0] - r * 5, p[1] - r * 5, r * 10, r * 10); cx.globalAlpha = 1; luaFase(cx, p[0], p[1], r, fase, Math.atan2(q[1] - p[1], q[0] - p[0])); }
    else if (r) { cx.globalAlpha = a * G; cx.drawImage(figura(o), p[0] - r, p[1] - r, 2 * r, 2 * r); }
    if (o.tipo !== 'estrela' && o.tipo !== 'vl' && (S.names || eA)) rotulo(o.nome.split(' · ')[0], p[0] + Math.min(r, 40) + 6, p[1] + 4, eA ? '#f0cf9c' : '#e2ddd2', 13, eA ? 10 : o.corpo ? 6 : 4 - o.mag * .2);
    if (o.tipo === 'vl' && (S.names || eA)) rotulo('Centro da Via Láctea', p[0] + 18, p[1] + 4, '#f0cf9c', 13, eA ? 10 : 5);
  }
  // chão
  if (!AR) {
    const g = [CX + hx[0] * h0, CY + hx[1] * h0], tx = [-hx[1], hx[0]], L = 4000; cx.globalAlpha = 1;
    cx.beginPath(); cx.moveTo(g[0] + tx[0] * L, g[1] + tx[1] * L); cx.lineTo(g[0] - tx[0] * L, g[1] - tx[1] * L); cx.lineTo(g[0] - tx[0] * L - hx[0] * L, g[1] - tx[1] * L - hx[1] * L); cx.lineTo(g[0] + tx[0] * L - hx[0] * L, g[1] + tx[1] * L - hx[1] * L); cx.closePath(); cx.fillStyle = aS > -6 ? '#151a1c' : '#080a0d'; cx.fill();
  }
  { cx.globalAlpha = .7 * G; cx.strokeStyle = AR ? '#ece8df' : '#59606e'; const l = []; for (let z = 0; z <= 360; z += 3) l.push(proj(vHz(0, z))); traco(l); cx.globalAlpha = 1; for (let k = 0; k < 24; k++) { const z = k * 15, p = proj(vHz(0, z)), q = proj(vHz(k % 6 ? -.7 : -1.4, z)); if (!p || !q) continue; traco([p, q]); if (k % 3 === 0) { const s = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][k / 3]; rotulo(s, q[0] - 5, q[1] + 17, k % 6 ? '#98a0b0' : '#f0cf9c', k % 6 ? 12 : 16, 9); } } }
  // caminho do alvo durante a noite, com as horas
  const N = NOITE(); if (S.paths) for (const [o, cor, forte] of [[O_LUA, '#c9cbd2', 0], [A, '#e3b778', 1]]) {
    if (o === O_LUA && A.nome === 'Lua') continue; const l = []; for (let k = 0; k <= 144; k += 2) { const h = dir(o, N.t0 + k * 600e3, S.lat, S.lon); l.push(h[2] > -.01 ? proj(h) : null); }
    cx.globalAlpha = (forte ? .85 : .4) * G; cx.strokeStyle = cor; cx.lineWidth = forte ? 1.6 : 1; cx.setLineDash(forte ? [] : [3, 5]); traco(l); cx.setLineDash([]);
    if (forte) for (let k = 5; k < 19; k++) { const x = N.t0 + k * HORA, h = dir(o, x, S.lat, S.lon), p = proj(h); if (h[2] > 0 && dentro(p, 0)) { cx.globalAlpha = 1; cx.fillStyle = cor; cx.beginPath(); cx.arc(p[0], p[1], 2.6, 0, 7); cx.fill(); rotulo((k + 12) % 24 + 'h', p[0] + 6, p[1] - 6, cor, 11, 7); } }
  }
  if (S.land) { const p = proj(vHz(S.land.alt, S.land.az)); if (dentro(p, 0)) { cx.globalAlpha = 1; cx.strokeStyle = '#8fd0b0'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p[0], p[1], 13, 0, 7); cx.stroke(); traco([[p[0], p[1] + 13], [p[0], p[1] + 34]]); rotulo('Ponto da paisagem', p[0] + 18, p[1] + 5, '#8fd0b0', 12, 9); } }
  if (A.p) { cx.globalAlpha = 1; cx.strokeStyle = '#e3b778'; cx.lineWidth = 1.4; const r = Math.max(17, A.tipo === 'vl' ? 13 : Math.min(F * A.tam * SR * .62, 90)); for (let k = 0; k < 4; k++) { cx.beginPath(); cx.arc(A.p[0], A.p[1], r, k * Math.PI / 2 + .35, k * Math.PI / 2 + 1.22); cx.stroke(); } }
  // quadro da foto
  if (S.lente) { const c = campo(fl(), S.crop, S.retrato), a = Math.tan(c.w * SR / 2) * F, b = Math.tan(c.h * SR / 2) * F; cx.globalAlpha = 1; cx.strokeStyle = '#ece8df'; cx.lineWidth = 1.5; cx.strokeRect(CX - a, CY - b, 2 * a, 2 * b); cx.globalAlpha = .25; cx.lineWidth = 1; for (const k of [-1, 1]) { traco([[CX + k * a / 3, CY - b], [CX + k * a / 3, CY + b]]); traco([[CX - a, CY + k * b / 3], [CX + a, CY + k * b / 3]]); } }
  if (AR) { cx.globalAlpha = .9; cx.strokeStyle = '#fff'; traco([[CX - 9, CY], [CX + 9, CY]]); traco([[CX, CY - 9], [CX, CY + 9]]); }
  cx.globalAlpha = 1; rotulos(); vermelho(cx, W, H);
}
function vermelho(x, w, h) { if (!S.red) return; x.globalAlpha = 1; x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#f00'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }

// ---------- linha do tempo ----------
let NC = { k: '' };
function NOITE() { const t0 = meioDia(agora()), k = [t0, S.lat, S.lon, S.tgt].join(); if (NC.k !== k) NC = { k, n: noite(t0, S.lat, S.lon, alvo()) }; return NC.n; }
const TLa = 3.5 * HORA, TLb = 21 * HORA; // 15h30 às 9h
function linha() {
  const c = $('tl'), x = c.getContext('2d'), w = c.width / DPR, h = c.height / DPR, N = NOITE(), X = t => (t - N.t0 - TLa) / (TLb - TLa) * w, Y = a => h - 15 - Math.max(0, a) / 90 * (h - 19);
  x.setTransform(DPR, 0, 0, DPR, 0, 0); x.globalCompositeOperation = 'source-over'; const g = x.createLinearGradient(0, 0, w, 0);
  N.P.forEach(p => { const k = X(p.t) / w; if (k >= 0 && k <= 1) g.addColorStop(k, rgb(corCeu(p.sol, 0)[p.sol > -12 ? 1 : 0].map(v => Math.round(v * .75 + 6)))); }); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (N.melhor) { x.fillStyle = N.melhor.limpa ? 'rgba(227,183,120,.24)' : 'rgba(227,183,120,.1)'; x.fillRect(X(N.melhor.a), 0, X(N.melhor.b) - X(N.melhor.a), h - 14); }
  const curva = (k, cor, l, da) => { x.beginPath(); let a = false; N.P.forEach(p => { if (p[k] < 0) { a = false; return; } a ? x.lineTo(X(p.t), Y(p[k])) : x.moveTo(X(p.t), Y(p[k])); a = true; }); x.strokeStyle = cor; x.lineWidth = l; x.setLineDash(da); x.stroke(); x.setLineDash([]); };
  curva('lua', '#cfd2da', 1.3, [2, 4]); curva('alvo', '#e3b778', 2.2, []);
  x.fillStyle = 'rgba(5,6,10,.72)'; x.fillRect(0, h - 14, w, 14); x.font = '11px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#a9adb9'; for (let k = 6; k <= 18; k += 3) x.fillText((k + 12) % 24 + 'h', X(N.t0 + k * HORA), h - 3);
  const q = lim(X(agora()), 1, w - 1); x.fillStyle = '#fff'; x.fillRect(q - 1, 0, 2, h - 14); x.beginPath(); x.arc(q, 5, 5, 0, 7); x.fill(); vermelho(x, w, h);
}
const janTxt = m => m ? `${hm(m.a)} às ${hm(m.b)}` : '';
function hud() {
  const t = agora(), A = alvo(), h = deHz(dir(A, t, S.lat, S.lon)), N = NOITE(), q = QUADRO, i = q.inf;
  $('alvo').innerHTML = `<b>${A.nome}</b><small>${h.alt > 0 ? `${br(h.alt)}° de altura, ${rumo(h.az)} (${br(h.az)}°)` : 'abaixo do horizonte agora'}</small>`;
  $('hora').textContent = hm(t);
  const s = q.aS, est = s > 6 ? 'Dia' : s > -0.8 ? 'Luz dourada' : s > -4 ? 'Crepúsculo' : s > -6 ? 'Hora azul' : s > -18 ? 'Ainda não escureceu' : 'Céu escuro';
  $('diz').innerHTML = `${dia(t)}<small>${s > -18 && s < -6 && t > N.t0 + 12 * HORA ? 'Começando a clarear' : est}${i.alt > 0 ? `, Lua ${br(i.ilum * 100)}%` : ', sem Lua'}</small>`;
  $('agora').classList.toggle('v', !!OFF); $('tl').setAttribute('aria-valuetext', hm(t));
}

// ---------- painéis ----------
const FECHA = '<button class="x" data-do="fecha" aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
let ACOES = {};
function painel(html, ac) { $('sheet').innerHTML = FECHA + html; ACOES = ac || {}; $('drawer').classList.remove('open'); $('sheet').classList.add('open'); $('scrim').classList.add('open'); $('sheet').scrollTop = 0; $('sheet').querySelectorAll('canvas[data-lua]').forEach(c => { c.width = c.height = 88; const k = c.dataset.lua.split(','); luaFase(c.getContext('2d'), 44, 44, 34, +k[0], k[1] > 0 ? 0 : Math.PI); vermelho(c.getContext('2d'), 88, 88); }); $('sheet').querySelectorAll('canvas[data-fig]').forEach(c => { c.width = c.height = 96; const x = c.getContext('2d'); if (c.dataset.fig === 'Lua') luaFase(x, 48, 48, 38, phase(new Date(agora())).illum, crescente(agora()) ? 0 : Math.PI); else x.drawImage(figura(POR[c.dataset.fig]), 0, 0, 96, 96); vermelho(x, 96, 96); }); }
function fecha() { ['sheet', 'scrim', 'drawer'].forEach(i => $(i).classList.remove('open')); sujo = true; }
function centra(o, t) { if (t) irPara(t); const h = deHz(dir(o, agora(), S.lat, S.lon)); if (!AR) { S.alt = lim(h.alt, -5, 89); S.az = h.az; } sujo = true; }
const seg = (id, l, at) => `<div class="seg">${l.map(([v, n]) => `<button data-do="${id}" data-v="${v}" class="${String(v) === String(at) ? 'on' : ''}" aria-pressed="${String(v) === String(at)}">${n}</button>`).join('')}</div>`;
const opcoes = () => [['Via Láctea e nebulosas', o => o.tipo === 'vl' || o.tipo === 'n'], ['Galáxias', o => o.tipo === 'g'], ['Aglomerados', o => o.tipo === 'a'], ['Lua, Sol e planetas', o => o.corpo], ['Estrelas', o => o.tipo === 'estrela']].map(([n, f]) => `<optgroup label="${n}">${OBJ.filter(f).map(o => `<option ${o.nome === S.tgt ? 'selected' : ''}>${o.nome}</option>`).join('')}</optgroup>`).join('');
const claroDireita = el => (el < 180) === (S.lat >= 0) ? 1 : 0; // no hemisfério sul a crescente é clara à esquerda
const crescente = t => claroDireita(phase(new Date(t)).elong);

function pPlano() {
  const A = alvo(), N = NOITE(), m = N.melhor, i = m ? influencia(m.pico, S.lat, S.lon, A) : influencia(agora(), S.lat, S.lon, A), l = noites(agora(), 30, S.lat, S.lon, A), boas = l.filter(x => x.j).sort((a, b) => (b.j.limpa - a.j.limpa) || b.j.horas - a.j.horas || b.j.alt - a.j.alt).slice(0, 6).sort((a, b) => a.t0 - b.t0);
  const hz = m && deHz(dir(A, m.pico, S.lat, S.lon));
  painel(`<h2>Planejar</h2><p class="sub">Noite de ${dia(N.t0, { weekday: 'long', day: 'numeric', month: 'long' })}, ${S.local}</p>
  <div class="g2"><label>Alvo<select id="pA">${opcoes()}</select></label><label>Noite<input type="date" id="pD" value="${iso(N.t0)}"></label></div>
  <div class="res">${m ? `<b>${janTxt(m)}</b><p>${m.limpa ? 'Céu escuro, com pouca ou nenhuma Lua.' : 'Só dá com a Lua no céu, o que reduz o contraste.'} Fica mais alto às ${hm(m.pico)}, a ${br(m.alt)}°, para o ${rumo(hz.az)}.</p><div class="bts"><button class="bt p" data-do="ver">Ver às ${hm(m.pico)}</button></div>` : `<b>Não dá nesta noite</b><p>${A.nome} não passa de 15° de altura enquanto o céu está escuro.</p>`}</div>
  <h3>Influência da Lua: ${br(i.faixa * 12.5)}%</h3><div class="esc">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => `<i class="${k === i.faixa ? 'on' : ''}" style="background:${S.red ? `rgba(255,40,40,${.85 - k * .095})` : `rgba(226,205,175,${.85 - k * .095})`}"></i>`).join('')}</div><p class="sub">${m ? 'No melhor momento da janela.' : 'No horário escolhido.'} A Via Láctea na tela perde brilho nestes mesmos 9 degraus.</p>
  <h3>Melhores noites nos próximos 30 dias</h3>${boas.length ? boas.map(x => `<button class="li" data-do="noite" data-v="${x.j.pico}"><canvas data-lua="${x.ilum},${crescente(x.t0 + 12 * HORA)}"></canvas><span>${dia(x.t0)}<small>${janTxt(x.j)}, até ${br(x.j.alt)}°</small></span><span>${br(x.j.horas, 1)} h<small>${x.j.limpa ? 'sem Lua' : 'com Lua'}</small></span></button>`).join('') : `<p class="sub">Nenhuma. Neste período ${A.nome} está perto do Sol ou baixo demais.</p>`}
  <h3>Horários da noite</h3><div class="kv">${[['Luz dourada', faixa(N.douradaT)], ['Pôr do Sol', hm(N.porSol)], ['Hora azul', faixa(N.azulT)], ['Céu escuro', hm(N.escuro)], ['Lua nasce', hm(N.nasceLua)], ['Lua se põe', hm(N.poeLua)], ['Começa a clarear', hm(N.clareia)], ['Hora azul', faixa(N.azulM)], ['Nascer do Sol', hm(N.nasceSol)]].map(r => `<span>${r[0]}</span><span>${r[1]}</span>`).join('')}</div>`,
  { ver: () => { fecha(); centra(A, m.pico); }, noite: v => { fecha(); centra(A, +v); } });
  $('pA').onchange = e => { S.tgt = e.target.value; salva(); pPlano(); }; $('pD').onchange = e => { if (!e.target.value) return; const [a, b, c] = e.target.value.split('-').map(Number); irPara(new Date(a, b - 1, c, 21).getTime()); pPlano(); };
}
const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`; };
const faixa = f => f[0] && f[1] ? `${hm(f[0])} às ${hm(f[1])}` : 'não ocorre';

const fl = () => S.lente === 'x' ? S.focal : +S.lente;
function encaixa() { if (S.lente && !AR) { const c = campo(fl(), S.crop, S.retrato), a = Math.tan(c.w * SR / 2), b = Math.tan(c.h * SR / 2), util = H - ALT_BASE - 80; S.fov = lim(2 * Math.atan(Math.max(W, H) / 2 / Math.min(W * .43 / a, util * .43 / b)) * GD, 3, 120); } }
function pLente() {
  const c = S.lente ? campo(fl(), S.crop, S.retrato) : null, e = c && exposicao(fl(), S.N, S.crop, 5.97), f = c && foco(fl(), S.N, 20, S.crop), s = v => v < 1 ? br(v, 1) + ' s' : br(v, v < 10 ? 1 : 0) + ' s', A = alvo();
  painel(`<h2>Lente e quadro</h2><p class="sub">Sony A7. O quadro na tela mostra o que a foto pega.</p>
  <label>Lente</label>${seg('lente', [['', 'Nenhuma'], ['12', '12 mm'], ['85', '85 mm'], ['x', 'Outra']], S.lente)}${S.lente === 'x' ? `<label>Distância focal (mm)<input id="lF" type="number" inputmode="decimal" min="4" max="2000" value="${S.focal}"></label><br>` : ''}
  <label>Sensor</label>${seg('crop', [[1, 'Full frame'], [1.5, 'Crop APS-C (1,5×)']], S.crop)}<label>Posição da câmera</label>${seg('retrato', [[false, 'Deitada'], [true, 'Em pé']], S.retrato)}
  ${S.lente === '12' && S.crop === 1 ? '<p class="sub">A 12 mm é feita para APS-C. Em full frame, espere cantos escuros na foto.</p>' : ''}
  ${c ? `<div class="res"><b>${br(c.w, 1)}° × ${br(c.h, 1)}°</b><p>Campo da foto. ${A.tam > .02 ? `${A.nome.split(' · ')[0]} ocupa cerca de ${br(Math.min(100, A.tam / Math.min(c.w, c.h) * 100))}% do lado menor.` : ''}</p></div>
  <label>Abertura (f/)<input id="lN" type="number" inputmode="decimal" step="0.1" min="0.7" max="32" value="${S.N}"></label>
  <h3>Tempo máximo sem rastro, em tripé fixo</h3><div class="kv"><span>Estrelas em ponto (NPF)</span><span>${s(e.npf)}</span><span>Regra dos 500</span><span>${s(e.r500)}</span></div>
  <h3>Foco com primeiro plano</h3><div class="kv"><span>Distância hiperfocal</span><span>${br(f.H, 1)} m</span><span>Nítido a partir de</span><span>${br(f.H / 2, 1)} m</span></div><p class="sub" style="margin-top:8px">Focando na hiperfocal, tudo dessa distância ao infinito fica aceitável. Só para o céu, foque direto numa estrela.</p>` : ''}
  <div class="bts"><button class="bt p" data-do="fecha">Ver no céu</button></div>`,
  { lente: v => { S.lente = v; if (v === '12') S.crop = 1.5; if (v === '85') S.crop = 1; nova(); }, crop: v => { S.crop = +v; nova(); }, retrato: v => { S.retrato = v === 'true'; nova(); } });
  function nova() { if (!S.lente) S.fov = 75; encaixa(); salva(); ui(); pLente(); if (S.lente) centraAlvoSePossivel(); }
  if ($('lF')) $('lF').onchange = e => { S.focal = lim(+e.target.value || 50, 4, 2000); nova(); }; if ($('lN')) $('lN').onchange = e => { S.N = lim(+e.target.value || 1.8, .7, 32); salva(); pLente(); };
}
function centraAlvoSePossivel() { const o = alvo(), h = deHz(dir(o, agora(), S.lat, S.lon)); if (h.alt > 0) centra(o); }

function pAlinha(res) {
  const L = S.land, A = alvo();
  painel(`<h2>Alinhar com a paisagem</h2><p class="sub">Marque uma pedra, torre ou árvore. O app diz em que dia e hora o alvo passa ali.</p>
  <div class="bts" style="margin:0 0 12px"><button class="bt ${L ? '' : 'p'}" data-do="marca">Marcar o centro da tela</button>${L ? '<button class="bt" data-do="limpa">Apagar ponto</button>' : ''}</div>
  <div class="g2"><label>Direção (° do norte)<input id="aZ" type="number" inputmode="decimal" step="0.1" value="${L ? L.az.toFixed(1) : ''}"></label><label>Altura (°)<input id="aH" type="number" inputmode="decimal" step="0.1" value="${L ? L.alt.toFixed(1) : ''}"></label></div>
  <div class="g2"><label>Alvo<select id="aA">${opcoes()}</select></label><label>Margem<select id="aT"><option value="0.5">0,5°</option><option value="1" selected>1°</option><option value="3">3°</option><option value="6">6°</option></select></label></div>
  <div class="bts"><button class="bt p" data-do="busca">Buscar em 1 ano</button></div><div id="aR"></div>`,
  { marca: () => { const h = deHz(B.f); S.land = { alt: h.alt, az: h.az }; salva(); pAlinha(); avisa('Ponto marcado'); }, limpa: () => { S.land = null; salva(); pAlinha(); }, busca, vai: v => { fecha(); if (!AR && S.land) { irPara(+v); S.alt = lim(S.land.alt, -5, 89); S.az = S.land.az; } else irPara(+v); } });
  $('aA').onchange = e => { S.tgt = e.target.value; salva(); };
  function busca() {
    const z = $('aZ').value, h = $('aH').value; if (z === '' || h === '') return avisa('Marque o ponto ou preencha direção e altura.'); S.land = { alt: lim(+h, -5, 89), az: v360(+z) }; S.tgt = $('aA').value; salva();
    const o = alvo(), dis = !['sol', 'lua'].includes(o.tipo), r = alinhamentos(o, S.land, S.lat, S.lon, Date.now(), 365, +$('aT').value, dis), bons = r.slice().sort((a, b) => dis ? Math.round(a.inf.f * 8) - Math.round(b.inf.f * 8) || a.t - b.t : a.sep - b.sep).slice(0, 12).sort((a, b) => a.t - b.t);
    $('aR').innerHTML = r.length ? `<h3>${r.length === 1 ? '1 passagem' : r.length + ' passagens'}${r.length > 12 ? ', as 12 melhores' : ''}</h3>` + bons.map(x => `<button class="li" data-do="vai" data-v="${x.t}"><canvas data-lua2="${x.inf.ilum},${crescente(x.t)}"></canvas><span>${dia(x.t, { day: '2-digit', month: 'short', year: 'numeric' })}<small>às ${hm(x.t)}, a ${br(x.sep, 1)}° do ponto</small></span><span>${x.inf.alt > 0 ? 'com Lua' : 'sem Lua'}</span></button>`).join('') : `<div class="res"><b>Nenhuma passagem</b><p>${o.v ? 'Este alvo faz sempre o mesmo caminho no céu e ele não cruza esse ponto. Mude de lugar, aumente a margem ou troque o alvo.' : 'Aumente a margem ou escolha outro ponto.'}</p></div>`;
    $('aR').querySelectorAll('canvas').forEach(c => { c.width = c.height = 88; const k = c.dataset.lua2.split(','); luaFase(c.getContext('2d'), 44, 44, 34, +k[0], k[1] > 0 ? 0 : Math.PI); vermelho(c.getContext('2d'), 88, 88); }); sujo = true; $('aR').scrollIntoView({ block: 'start' });
  }
}
function pObjeto(o) {
  SEL = o.nome; const h = deHz(dir(o, agora(), S.lat, S.lon)), N = noite(meioDia(agora()), S.lat, S.lon, o), c = cruza(t => alturaDe(o, t, S.lat, S.lon), agora(), agora() + 25 * HORA, 20 * 60e3, o.corpo === 'Sun' || o.corpo === 'Moon' ? -.833 : 0), nas = c.find(x => x.sobe), poe = c.find(x => !x.sobe), i = influencia(agora(), S.lat, S.lon, o);
  const r = [['Altura', br(h.alt, 1) + '°'], ['Direção', `${br(h.az, 1)}° (${rumo(h.az)})`], ['Próximo nascer', nas ? hm(nas.t) : 'não ocorre'], ['Próximo pôr', poe ? hm(poe.t) : 'não ocorre']]; if (o.tam > .02 && o.tipo !== 'vl') r.push(['Tamanho no céu', br(o.tam, o.tam < 1 ? 2 : 1) + '°']); if (o.tipo === 'lua') r.push(['Iluminada', br(i.ilum * 100) + '%'], ['Fase', phase(new Date(agora())).name]); else if (o.mag !== undefined && !o.corpo) r.push(['Magnitude', br(o.mag, 1)]);
  painel(`<h2>${o.nome}</h2><p class="sub">${TIPO[o.tipo]}</p><div class="kv">${r.map(x => `<span>${x[0]}</span><span>${x[1]}</span>`).join('')}</div>${!['sol', 'lua'].includes(o.tipo) ? `<div class="res">${N.melhor ? `<b>${janTxt(N.melhor)}</b><p>Melhor horário nesta noite${N.melhor.limpa ? ', sem Lua atrapalhando' : ', com Lua no céu'}.</p>` : '<b>Não dá nesta noite</b><p>Fica baixo demais enquanto está escuro.</p>'}</div>` : ''}<div class="bts"><button class="bt p" data-do="plan">Planejar foto</button><button class="bt" data-do="cen">Centralizar</button>${AR ? '<button class="bt" data-do="cal">Ajustar câmera por ele</button>' : ''}</div>`,
  { plan: () => { S.tgt = o.nome; salva(); pPlano(); }, cen: () => { fecha(); centra(o); }, cal: () => { if (h.alt < 4) return avisa('Está baixo demais para ajustar.'); fecha(); irPara(Date.now()); AJ.o = o; AJ.on = true; ui(); } });
}
function pHoje() {
  const t0 = meioDia(agora()), l = OBJ.filter(o => !['estrela', 'sol', 'lua'].includes(o.tipo)).map(o => ({ o, j: noite(t0, S.lat, S.lon, o).melhor })).filter(x => x.j && x.j.horas >= .5).sort((a, b) => (b.j.limpa - a.j.limpa) || b.j.alt - a.j.alt).slice(0, 24);
  painel(`<h2>O que fotografar</h2><p class="sub">Noite de ${dia(t0, { day: 'numeric', month: 'long' })}, do melhor para o pior</p>${l.map(x => `<button class="li" data-do="ab" data-v="${x.o.nome}"><canvas data-fig="${x.o.nome}"></canvas><span>${x.o.nome}<small>${janTxt(x.j)}</small></span><span>${br(x.j.alt)}°<small>${x.j.limpa ? 'sem Lua' : 'com Lua'}</small></span></button>`).join('') || '<p class="sub">Nada bem posicionado nesta noite.</p>'}`, { ab: v => pObjeto(POR[v]) });
}
function pLua() {
  const t0 = meioDia(agora()), l = []; for (let k = 0; k < 30; k++) { const d = new Date(t0); d.setDate(d.getDate() + k); const t = d.getTime(), c = cruza(x => alturaDe(O_LUA, x, S.lat, S.lon), t, t + 24 * HORA, 20 * 60e3, -.833), p = phase(new Date(t + 9 * HORA)); l.push({ t, p, n: c.find(x => x.sobe), q: c.find(x => !x.sobe) }); }
  painel(`<h2>Lua nos próximos 30 dias</h2><p class="sub">Contando de meio-dia a meio-dia</p>${l.map(x => `<button class="li" data-do="v" data-v="${x.t + 9 * HORA}"><canvas data-lua="${x.p.illum},${claroDireita(x.p.elong)}"></canvas><span>${dia(x.t)}<small>nasce ${hm(x.n && x.n.t)}, põe ${hm(x.q && x.q.t)}</small></span><span>${br(x.p.illum * 100)}%</span></button>`).join('')}`, { v: v => { irPara(+v); fecha(); } });
}
function pHora() {
  const d = new Date(agora()); painel(`<h2>Data e hora</h2><p class="sub">Ou arraste a linha do tempo embaixo da tela.</p><label>Quando<input type="datetime-local" id="hT" value="${iso(d)}T${dd(d.getHours())}:${dd(d.getMinutes())}"></label><div class="bts"><button class="bt p" data-do="ok">Ver o céu</button><button class="bt" data-do="ag">Agora</button></div>`, { ok: () => { const t = new Date($('hT').value).getTime(); if (t) irPara(t); fecha(); }, ag: () => { irPara(Date.now()); fecha(); } });
}
function pLocal() {
  painel(`<h2>Local da foto</h2><p class="sub">${S.local}</p><div class="bts" style="margin:0 0 12px"><button class="bt p" data-do="gps">Usar onde estou</button></div><div class="g2"><label>Latitude<input id="lA" type="number" step="0.0001" value="${S.lat}"></label><label>Longitude<input id="lO" type="number" step="0.0001" value="${S.lon}"></label></div><p class="sub">Sul e oeste são negativos. No Google Maps, segure o dedo no lugar para ver os números.</p><label>Nome<input id="lM" maxlength="40" value="${S.local.replace(/["<>&]/g, '')}"></label><div class="bts"><button class="bt p" data-do="ok">Salvar local</button></div>`,
  { gps: () => { if (!navigator.geolocation) return avisa('Localização indisponível neste aparelho.'); avisa('Buscando sua posição'); navigator.geolocation.getCurrentPosition(p => { poe(+p.coords.latitude.toFixed(4), +p.coords.longitude.toFixed(4), 'Minha posição'); }, () => avisa('Libere a localização nas permissões do navegador.'), { timeout: 15000, maximumAge: 60000 }); }, ok: () => { const a = parseFloat($('lA').value), o = parseFloat($('lO').value); if (!(Math.abs(a) <= 89) || !(Math.abs(o) <= 180)) return avisa('Confira a latitude e a longitude.'); poe(a, o, $('lM').value.replace(/[<>&"]/g, '').trim() || 'Local salvo'); } });
  function poe(a, o, n) { S.lat = a; S.lon = o; S.local = n; atualizaDecl(); salva(); fecha(); avisa('Local: ' + n); }
}
function menu() {
  const tg = (k, n) => `<button class="row ${S[k] ? 'on' : ''}" data-t="${k}" role="switch" aria-checked="${!!S[k]}"><span>${n}</span><i class="sw"></i></button>`, ab = (k, n, s = '') => `<button class="row" data-p="${k}"><span>${n}</span><small>${s}</small></button>`;
  $('drawer').innerHTML = `<h1>Céu</h1>${tg('red', 'Modo vermelho')}<h2>Planejamento</h2>${ab('pHoje', 'O que fotografar')}${ab('pLua', 'Lua nos próximos 30 dias')}${ab('pLocal', 'Local da foto', S.local)}${ab('pHora', 'Data e hora')}<h2>No céu</h2>${tg('mw', 'Via Láctea')}${tg('paths', 'Caminho do alvo e da Lua')}${tg('lines', 'Constelações')}${tg('names', 'Nomes')}${tg('ecl', 'Eclíptica')}${tg('grid', 'Grade de altura e direção')}<h2>Câmera</h2><div style="padding:4px 20px"><label>Força do céu sobre a imagem<input type="range" id="ov" min="0.3" max="1" step="0.05" value="${S.ov}" style="accent-color:var(--ac);padding:0"></label></div>${ab('zera', 'Desfazer ajuste da câmera')}<p style="margin:16px 20px 0;font-size:13px;color:var(--dim)">Ao ligar a câmera, toque em Ajustar e depois na Lua ou em uma estrela brilhante. A pinça aproxima a imagem e o céu juntos.</p><p style="margin:14px 20px 0;font-size:13px;color:var(--dim)">produzido por Jonathan Janjacomo<br>Dados do céu: d3-celestial, de Olaf Frohn (<a href="LICENCAS.txt" style="color:inherit">licença</a>)</p>`;
  $('ov').oninput = e => { S.ov = +e.target.value; sujo = true; salva(); };
}
const PAINEIS = { pHoje, pLua, pLocal, pHora, zera: () => { S.yaw = 0; S.camG = 68; AJ.feito = false; salva(); fecha(); ui(); } };

// ---------- controles ----------
function ui() { document.body.classList.toggle('red', S.red); document.body.classList.toggle('ar', AR); $('tCam').classList.toggle('on', AR); $('tLente').classList.toggle('on', !!S.lente); $('lnm').textContent = S.lente ? `${fl()} mm${S.crop > 1 ? ' crop' : ''}` : 'Lente'; $('cam').style.transform = AR ? `scale(${ZC})` : ''; barraAj(); sujo = true; }
const pts = new Map(); let gst = null;
sky.addEventListener('pointerdown', e => { sky.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) gst = { x: e.clientX, y: e.clientY, t: performance.now(), m: false }; else { const [a, b] = [...pts.values()]; gst = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), f: AR ? ZC : S.fov, m: true }; } });
sky.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2 && gst.d) { const [a, b] = [...pts.values()], f = gst.f * gst.d / Math.hypot(a[0] - b[0], a[1] - b[1]); if (AR) { ZC = lim(gst.f * Math.hypot(a[0] - b[0], a[1] - b[1]) / gst.d, 1, 8); $('cam').style.transform = `scale(${ZC})`; } else S.fov = lim(f, 3, 120); sujo = true; return; }
  if (!gst || gst.d) return; if (Math.hypot(e.clientX - gst.x, e.clientY - gst.y) > (AR && AJ.on ? 16 : 7)) gst.m = true; if (!gst.m) return; const dx = (e.clientX - p[0]) / F * GD, dy = (e.clientY - p[1]) / F * GD;
  if (!AR) { S.az = v360(S.az - dx / Math.max(.25, Math.cos(S.alt * SR))); S.alt = lim(S.alt + dy, -20, 89); } sujo = true;
});
const solta = e => {
  if (!pts.delete(e.pointerId)) return; if (e.type === 'pointerup' && gst && !gst.m && AR && AJ.on) { ajusta(e.clientX, e.clientY); gst.m = true; }
  if (e.type === 'pointerup' && gst && !gst.m && performance.now() - gst.t < 500) { let m = null, d = 34; for (const o of OBJ) if (o.p) { const k = Math.hypot(o.p[0] - e.clientX, o.p[1] - e.clientY) - (o.tipo === 'estrela' ? 0 : 8); if (k < d) { d = k; m = o; } } if (m) pObjeto(m); }
  if (!pts.size) { gst = null; salva(); } else gst = { m: true };
};
sky.addEventListener('pointerup', solta); sky.addEventListener('pointercancel', solta);
sky.addEventListener('wheel', e => { if (AR) return; S.fov = lim(S.fov * (e.deltaY > 0 ? 1.08 : .925), 3, 120); sujo = true; }, { passive: true });
const tl = $('tl'); const puxa = e => { const r = tl.getBoundingClientRect(), k = lim((e.clientX - r.left) / r.width, 0, .999), N = tl._n; irPara(Math.round((N + TLa + k * (TLb - TLa)) / 60e3) * 60e3); };
tl.addEventListener('pointerdown', e => { tl.setPointerCapture(e.pointerId); tl._n = meioDia(agora()); puxa(e); }); tl.addEventListener('pointermove', e => { if (tl.hasPointerCapture(e.pointerId)) puxa(e); });
tl.addEventListener('keydown', e => { const k = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (k) irPara(agora() + k * 60e3); });
$('menuBtn').onclick = () => { menu(); $('drawer').classList.add('open'); $('scrim').classList.add('open'); };
$('drawer').onclick = e => { const a = e.target.closest('[data-t]'), b = e.target.closest('[data-p]'); if (a) { S[a.dataset.t] = !S[a.dataset.t]; salva(); ui(); a.classList.toggle('on'); a.setAttribute('aria-checked', !!S[a.dataset.t]); } if (b) PAINEIS[b.dataset.p](); };
$('sheet').onclick = e => { const b = e.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'fecha') fecha(); else if (ACOES[b.dataset.do]) ACOES[b.dataset.do](b.dataset.v); };
$('scrim').onclick = fecha; addEventListener('keydown', e => { if (e.key === 'Escape') { fecha(); $('search').classList.remove('open'); } });
$('alvo').onclick = $('tPlano').onclick = pPlano; $('tCam').onclick = camera; $('tLente').onclick = pLente; $('tAlinha').onclick = () => pAlinha(); $('hora').onclick = pHora; $('agora').onclick = () => irPara(Date.now());
const semAc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function acha(q) { const n = semAc(q), l = OBJ.filter(o => semAc(o.nome + ' ' + TIPO[o.tipo]).includes(n)).slice(0, 60); $('results').innerHTML = l.map(o => `<button class="row" data-n="${o.nome}" style="padding:8px 6px"><span>${o.nome}<br><small>${TIPO[o.tipo]}</small></span><small>${deHz(dir(o, agora(), S.lat, S.lon)).alt > 0 ? 'no céu agora' : 'abaixo do horizonte'}</small></button>`).join('') || '<p class="sub" style="padding:12px 6px">Nada com esse nome. Tente "Órion" ou "M8".</p>'; }
$('searchBtn').onclick = () => { $('search').classList.add('open'); $('q').value = ''; acha(''); $('q').focus(); }; $('closeSearch').onclick = () => $('search').classList.remove('open'); $('q').oninput = e => acha(e.target.value);
$('results').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; $('search').classList.remove('open'); const o = POR[b.dataset.n]; centra(o); pObjeto(o); };
addEventListener('resize', medidas); document.addEventListener('visibilitychange', () => { sujo = true; });
let ult = 0; function laco() { requestAnimationFrame(laco); const n = Date.now(); if (!sujo && n - ult < 1000) return; ult = n; sujo = false; desenha(); linha(); hud(); }
atualizaDecl(); medidas(); ui(); if (S.lente) encaixa(); laco();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
