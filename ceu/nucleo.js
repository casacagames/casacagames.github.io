// Cálculos: posições, noites, alinhamentos, lentes. Sem dependência de tela.
const SR = Math.PI / 180, GD = 180 / Math.PI, HORA = 3600e3;
const vEq = (ra, dec) => { const a = ra * SR, d = dec * SR; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
const vHz = (alt, az) => { const a = alt * SR, z = az * SR; return [Math.cos(a) * Math.sin(z), Math.cos(a) * Math.cos(z), Math.sin(a)]; };
const deHz = v => ({ alt: Math.asin(Math.max(-1, Math.min(1, v[2]))) * GD, az: (Math.atan2(v[0], v[1]) * GD + 360) % 360 });
const mv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
const mm = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[3 * i] * B[j] + A[3 * i + 1] * B[3 + j] + A[3 * i + 2] * B[6 + j]); return o; };
const esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uni = a => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
const sepV = (a, b) => 2 * Math.asin(Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2)) * GD;

// Equador da data -> horizonte (leste, norte, zênite).
function mData(t, lat, lon) {
  const T = lstDeg(new Date(t), lon) * SR, f = lat * SR, s = Math.sin(T), c = Math.cos(T), sf = Math.sin(f), cf = Math.cos(f);
  return [-s, c, 0, -sf * c, -sf * s, cf, cf * c, cf * s, sf];
}
// Precessão J2000 -> data (primeira ordem; erro desprezível neste século).
function mPrec(t) {
  const T = (t / 864e5 + 2440587.5 - 2451545) / 36525, m = 1.2812323 * T * SR, n = 0.556753 * T * SR;
  return [1, -m, -n, m, 1, 0, n, 0, 1];
}
const mCeu = (t, lat, lon) => mm(mData(t, lat, lon), mPrec(t));

const CORPO = { Sol: 'Sun', Lua: 'Moon', 'Mercúrio': 'Mercury', 'Vênus': 'Venus', Marte: 'Mars', 'Júpiter': 'Jupiter', Saturno: 'Saturn', Urano: 'Uranus', Netuno: 'Neptune' };
// Direção de um objeto no horizonte local. o = {v: vetor J2000} ou {corpo}.
function dir(o, t, lat, lon) {
  if (o.v) return uni(mv(mCeu(t, lat, lon), o.v));
  const q = bodyEq(o.corpo, new Date(t)), h = mv(mData(t, lat, lon), vEq(q.ra, q.dec));
  if (o.corpo !== 'Moon') return h;
  return uni([h[0] * q.r, h[1] * q.r, h[2] * q.r - 1]); // paralaxe: visto da superfície, não do centro da Terra
}
const alturaDe = (o, t, lat, lon) => deHz(dir(o, t, lat, lon)).alt;
const O_SOL = { corpo: 'Sun' }, O_LUA = { corpo: 'Moon' };
const gc0 = galToEq(359.9446, -0.0462), O_VL = { nome: 'Centro da Via Láctea', tipo: 'vl', v: vEq(gc0.ra, gc0.dec), tam: 12 };

// Influência da Lua sobre um alvo, 0 a 1 (estimativa) e faixa de 0 a 8.
function influencia(t, lat, lon, alvo) {
  const ph = phase(new Date(t)), l = dir(O_LUA, t, lat, lon), alt = deHz(l).alt;
  if (alt <= -0.8) return { f: 0, faixa: 0, ilum: ph.illum, alt };
  let f = Math.pow(ph.illum, 1.4) * Math.min(1, 0.25 + 1.1 * Math.sin(Math.max(0, alt) * SR));
  if (alvo) { const s = sepV(l, dir(alvo, t, lat, lon)); if (s < 60) f *= 1 + 0.5 * (1 - s / 60); }
  f = Math.min(1, f);
  return { f, faixa: Math.round(f * 8), ilum: ph.illum, alt };
}

// Noite = meio-dia ao meio-dia seguinte (assim nada é cortado à meia-noite).
function meioDia(t) { const d = new Date(t); if (d.getHours() < 12) d.setDate(d.getDate() - 1); d.setHours(12, 0, 0, 0); return d.getTime(); }
function cruza(f, a, b, passo, nivel) {
  const out = []; let p = f(a) - nivel;
  for (let t = a + passo; t <= b; t += passo) {
    const v = f(t) - nivel;
    if ((p < 0) !== (v < 0)) { let x = t - passo, y = t; for (let k = 0; k < 14; k++) { const m = (x + y) / 2; if ((f(m) - nivel < 0) === (p < 0)) x = m; else y = m; } out.push({ t: (x + y) / 2, sobe: v > 0 }); }
    p = v;
  }
  return out;
}
function noite(t0, lat, lon, alvo) {
  const t1 = t0 + 24 * HORA, n = 144, P = [];
  for (let k = 0; k <= n; k++) {
    const t = t0 + k * 10 * 60e3;
    P.push({ t, sol: alturaDe(O_SOL, t, lat, lon), lua: alturaDe(O_LUA, t, lat, lon), alvo: alturaDe(alvo, t, lat, lon) });
  }
  const fs = t => alturaDe(O_SOL, t, lat, lon), fl = t => alturaDe(O_LUA, t, lat, lon), pas = 20 * 60e3;
  const c = nv => cruza(fs, t0, t1, pas, nv), um = (l, s) => { const x = l.find(e => e.sobe === s); return x ? x.t : null; };
  const h = c(-0.833), a = c(-18), g = c(6), az = c(-4), az2 = c(-6), l = cruza(fl, t0, t1, pas, -0.833);
  return { t0, t1, P, porSol: um(h, false), nasceSol: um(h, true), escuro: um(a, false), clareia: um(a, true),
    douradaT: [um(g, false), um(az, false)], douradaM: [um(az, true), um(g, true)], azulT: [um(az, false), um(az2, false)], azulM: [um(az2, true), um(az, true)],
    nasceLua: um(l, true), poeLua: um(l, false), ilum: phase(new Date(t0 + 12 * HORA)).illum, melhor: janela(P, lat, lon, alvo) };
}
// Melhor janela: Sol abaixo de -15°, alvo acima de 15°, pouca Lua. Devolve o maior trecho.
function janela(P, lat, lon, alvo) {
  const ok = P.map(p => p.sol < -15 && p.alvo > 15), lim = P.map((p, i) => ok[i] ? influencia(p.t, lat, lon, alvo).f : 1);
  const acha = maxF => { let b = null, i = 0; while (i < P.length) { if (ok[i] && lim[i] <= maxF) { let j = i; while (j + 1 < P.length && ok[j + 1] && lim[j + 1] <= maxF) j++; if (!b || j - i > b.j - b.i) b = { i, j }; i = j + 1; } else i++; } return b; };
  let limpa = true, b = acha(0.12);
  if (!b || b.j - b.i < 3) { const c = acha(1); if (c && (!b || c.j > c.i)) { b = c; limpa = false; } }
  if (!b || b.j === b.i) return null;
  let pico = b.i; for (let k = b.i; k <= b.j; k++) if (P[k].alvo > P[pico].alvo) pico = k;
  return { a: P[b.i].t, b: P[b.j].t, pico: P[pico].t, alt: P[pico].alvo, limpa, horas: (b.j - b.i) / 6 };
}
// Próximas noites, com horas úteis do alvo sem Lua.
function noites(t, dias, lat, lon, alvo) {
  const out = [], d = new Date(meioDia(t));
  for (let k = 0; k < dias; k++) {
    const t0 = d.getTime(), P = [];
    for (let i = 0; i <= 144; i += 1) { const x = t0 + i * 600e3, s = alturaDe(O_SOL, x, lat, lon); P.push({ t: x, sol: s, alvo: s < -15 ? alturaDe(alvo, x, lat, lon) : -90 }); }
    out.push({ t0, ilum: phase(new Date(t0 + 12 * HORA)).illum, j: janela(P, lat, lon, alvo) });
    d.setDate(d.getDate() + 1);
  }
  return out;
}
// Quando o alvo passa por um ponto da paisagem. Refina cada aproximação ao segundo.
function alinhamentos(o, L, lat, lon, t0, dias, tol, soEscuro) {
  const D = vHz(L.alt, L.az), out = [], pas = 10 * 60e3, f = t => sepV(dir(o, t, lat, lon), D);
  let a = f(t0 - pas), b = f(t0);
  for (let t = t0 + pas; t <= t0 + dias * 24 * HORA; t += pas) {
    const c = f(t);
    if (b <= a && b < c && b < tol + 3) {
      let x = t - 2 * pas, y = t; for (let k = 0; k < 22; k++) { const m1 = x + (y - x) / 3, m2 = y - (y - x) / 3; if (f(m1) < f(m2)) y = m2; else x = m1; }
      const m = (x + y) / 2, s = f(m), h = deHz(dir(o, m, lat, lon));
      if (s <= tol && h.alt > -0.5 && (!soEscuro || alturaDe(O_SOL, m, lat, lon) < -12)) out.push({ t: m, sep: s, alt: h.alt, az: h.az, inf: influencia(m, lat, lon, o) });
    }
    a = b; b = c;
  }
  return out;
}
// Campo da lente em graus, com sensor 36 x 24 mm dividido pelo crop.
function campo(focal, crop, retrato) {
  const w = 2 * Math.atan(18 / crop / focal) * GD, h = 2 * Math.atan(12 / crop / focal) * GD;
  return retrato ? { w: h, h: w } : { w, h };
}
// NPF usa a focal real e o tamanho do pixel: o crop não muda o rastro medido em pixels.
function exposicao(focal, N, crop, pixel) { return { r500: 500 / (focal * crop), npf: (35 * N + 30 * pixel) / focal }; }
function foco(focal, N, dist, crop) {
  const H = focal * focal / (N * 0.03 / crop) + focal, s = dist * 1000;
  return { H: H / 1000, perto: H * s / (H + s - focal) / 1000, longe: s >= H ? Infinity : H * s / (H - s + focal) / 1000 };
}
// Declinação magnética (graus, leste positivo), interpolada na grade de 5°.
function declinacao(lat, lon, G) {
  const y = Math.max(0, Math.min(33.999, (lat + 85) / 5)), x = (((lon + 180) % 360 + 360) % 360) / 5, j = Math.floor(y), i = Math.floor(x), g = (a, b) => G[a * 72 + b % 72];
  const u = x - i, w = y - j; return ((g(j, i) * (1 - u) + g(j, i + 1) * u) * (1 - w) + (g(j + 1, i) * (1 - u) + g(j + 1, i + 1) * u) * w) / 10;
}
if (typeof module !== 'undefined' && module.exports) module.exports = { dir, deHz, vEq, vHz, sepV, noite, noites, alinhamentos, campo, exposicao, foco, declinacao, influencia, meioDia, O_VL, O_SOL, O_LUA, CORPO, alturaDe };
