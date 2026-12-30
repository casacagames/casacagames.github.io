// Efemérides de baixa precisão (elementos orbitais de Paul Schlyter) e transformações de coordenadas.
// Precisão: ~0,5–1° para Lua e planetas; suficiente para planejamento de astrofotografia.
const RAD = Math.PI / 180, DEG = 180 / Math.PI;

function norm360(x) { x %= 360; return x < 0 ? x + 360 : x; }
function pv(p, d) { return Array.isArray(p) ? p[0] + p[1] * d : p; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function unit(a) { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; }

const EL = {
  Mercury: { N: [48.3313, 3.24587e-5], i: [7.0047, 5.0e-8], w: [29.1241, 1.01444e-5], a: 0.387098, e: [0.205635, 5.59e-10], M: [168.6562, 4.0923344368] },
  Venus:   { N: [76.6799, 2.46590e-5], i: [3.3946, 2.75e-8], w: [54.8910, 1.38374e-5], a: 0.723330, e: [0.006773, -1.302e-9], M: [48.0052, 1.6021302244] },
  Mars:    { N: [49.5574, 2.11081e-5], i: [1.8497, -1.78e-8], w: [286.5016, 2.92961e-5], a: 1.523688, e: [0.093405, 2.516e-9], M: [18.6021, 0.5240207766] },
  Jupiter: { N: [100.4542, 2.76854e-5], i: [1.3030, -1.557e-7], w: [273.8777, 1.64505e-5], a: 5.20256, e: [0.048498, 4.469e-9], M: [19.8950, 0.0830853001] },
  Saturn:  { N: [113.6634, 2.38980e-5], i: [2.4886, -1.081e-7], w: [339.3939, 2.97661e-5], a: 9.55475, e: [0.055546, -9.499e-9], M: [316.9670, 0.0334442282] },
  Uranus:  { N: [74.0005, 1.3978e-5], i: [0.7733, 1.9e-8], w: [96.6612, 3.0565e-5], a: [19.18171, -1.55e-8], e: [0.047318, 7.45e-9], M: [142.5905, 0.011725806] },
  Neptune: { N: [131.7806, 3.0173e-5], i: [1.7700, -2.55e-7], w: [272.8461, -6.027e-6], a: [30.05826, 3.313e-8], e: [0.008606, 2.15e-9], M: [260.2471, 0.005995147] },
  Sun:     { N: 0, i: 0, w: [282.9404, 4.70935e-5], a: 1, e: [0.016709, -1.151e-9], M: [356.0470, 0.9856002585] },
  Moon:    { N: [125.1228, -0.0529538083], i: 5.1454, w: [318.0634, 0.1643573223], a: 60.2666, e: 0.0549, M: [115.3654, 13.0649929509] }
};

// Posição heliocêntrica (ou geocêntrica, para o Sol) em coordenadas cartesianas eclípticas.
function helio(el, d) {
  const M = norm360(pv(el.M, d)) * RAD, e = pv(el.e, d), a = pv(el.a, d);
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
  for (let k = 0; k < 30; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-10) break;
  }
  const xv = a * (Math.cos(E) - e), yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const r = Math.hypot(xv, yv), v = Math.atan2(yv, xv);
  const N = pv(el.N, d) * RAD, i = pv(el.i, d) * RAD, u = v + pv(el.w, d) * RAD;
  return {
    x: r * (Math.cos(N) * Math.cos(u) - Math.sin(N) * Math.sin(u) * Math.cos(i)),
    y: r * (Math.sin(N) * Math.cos(u) + Math.cos(N) * Math.sin(u) * Math.cos(i)),
    z: r * Math.sin(u) * Math.sin(i),
    r
  };
}

// Longitude/latitude eclípticas geocêntricas (radianos) do corpo.
function geo(name, d) {
  const s = helio(EL.Sun, d);
  if (name === 'Sun') return { lon: Math.atan2(s.y, s.x), lat: 0, r: s.r };
  if (name === 'Moon') {
    const m = helio(EL.Moon, d), S = x => Math.sin(x * RAD), C = x => Math.cos(x * RAD);
    // Principais perturbações da órbita da Lua (evecção, variação, equação anual...).
    const Ms = pv(EL.Sun.M, d), Mm = pv(EL.Moon.M, d), Nm = pv(EL.Moon.N, d);
    const Ls = Ms + pv(EL.Sun.w, d), Lm = Mm + Nm + pv(EL.Moon.w, d), D = Lm - Ls, F = Lm - Nm;
    const dl = -1.274 * S(Mm - 2 * D) + 0.658 * S(2 * D) - 0.186 * S(Ms) - 0.059 * S(2 * Mm - 2 * D) - 0.057 * S(Mm - 2 * D + Ms) + 0.053 * S(Mm + 2 * D)
      + 0.046 * S(2 * D - Ms) + 0.041 * S(Mm - Ms) - 0.035 * S(D) - 0.031 * S(Mm + Ms) - 0.015 * S(2 * F - 2 * D) + 0.011 * S(Mm - 4 * D);
    const db = -0.173 * S(F - 2 * D) - 0.055 * S(Mm - F - 2 * D) - 0.046 * S(Mm + F - 2 * D) + 0.033 * S(F + 2 * D) + 0.017 * S(2 * Mm + F);
    return { lon: Math.atan2(m.y, m.x) + dl * RAD, lat: Math.atan2(m.z, Math.hypot(m.x, m.y)) + db * RAD, r: m.r - 0.58 * C(Mm - 2 * D) - 0.46 * C(2 * D) };
  }
  const p = helio(EL[name], d);
  if (name === 'Jupiter' || name === 'Saturn') { // perturbação mútua
    const j = pv(EL.Jupiter.M, d), q = pv(EL.Saturn.M, d), S = x => Math.sin(x * RAD), C = x => Math.cos(x * RAD);
    const k = (name === 'Jupiter'
      ? -0.332 * S(2 * j - 5 * q - 67.6) - 0.056 * S(2 * j - 2 * q + 21) + 0.042 * S(3 * j - 5 * q + 21) - 0.036 * S(j - 2 * q) + 0.022 * C(j - q) + 0.023 * S(2 * j - 3 * q + 52) - 0.016 * S(j - 5 * q - 69)
      : 0.812 * S(2 * j - 5 * q - 67.6) - 0.229 * C(2 * j - 4 * q - 2) + 0.119 * S(j - 2 * q - 3) + 0.046 * S(2 * j - 6 * q - 69) + 0.014 * S(j - 3 * q + 32)) * RAD;
    const x0 = p.x; p.x = x0 * Math.cos(k) - p.y * Math.sin(k); p.y = x0 * Math.sin(k) + p.y * Math.cos(k);
  }
  const x = p.x + s.x, y = p.y + s.y, z = p.z;
  return { lon: Math.atan2(y, x), lat: Math.atan2(z, Math.hypot(x, y)), r: Math.hypot(x, y, z) };
}

// Eclíptica -> equatorial (RA, Dec em graus).
function eclToEq(lon, lat, d) {
  const eps = (23.4393 - 3.563e-7 * d) * RAD;
  const x = Math.cos(lat) * Math.cos(lon), y = Math.cos(lat) * Math.sin(lon), z = Math.sin(lat);
  const ye = y * Math.cos(eps) - z * Math.sin(eps);
  const ze = y * Math.sin(eps) + z * Math.cos(eps);
  return { ra: norm360(Math.atan2(ye, x) * DEG), dec: Math.atan2(ze, Math.hypot(x, ye)) * DEG };
}

function dayOf(date) { return date.getTime() / 86400000 + 2440587.5 - 2451543.5; }

// Posição equatorial aparente (aprox.) do corpo na data.
function bodyEq(name, date) {
  const d = dayOf(date), g = geo(name, d);
  const q = eclToEq(g.lon, g.lat, d);
  return { ra: q.ra, dec: q.dec, r: g.r, lon: g.lon };
}

// Tempo sidéreal local médio (graus). lonEast: longitude positiva a leste.
function lstDeg(date, lonEast) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  return norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0) + lonEast);
}

// Altitude e azimute (a partir do norte, sentido leste) a partir de RA/Dec.
function altaz(ra, dec, latDeg, lstDegV) {
  const H = (lstDegV - ra) * RAD, phi = latDeg * RAD, de = dec * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(de) + Math.cos(phi) * Math.cos(de) * Math.cos(H));
  const az = norm360(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(de) * Math.cos(phi)) * DEG + 180);
  return { alt: alt * DEG, az };
}

// Distância angular entre dois pontos (graus).
function sepDeg(ra1, dec1, ra2, dec2) {
  const a = dec1 * RAD, b = dec2 * RAD, dr = (ra1 - ra2) * RAD;
  return Math.acos(Math.max(-1, Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(dr)))) * DEG;
}

// Fase da Lua: elongação Lua–Sol e fração iluminada.
function phase(date) {
  const d = dayOf(date);
  const s = geo('Sun', d), m = geo('Moon', d);
  const e = norm360((m.lon - s.lon) * DEG);
  const illum = (1 - Math.cos(e * RAD)) / 2;
  let name;
  if (e < 22.5 || e >= 337.5) name = 'Lua nova';
  else if (e < 67.5) name = 'Crescente';
  else if (e < 112.5) name = 'Quarto crescente';
  else if (e < 157.5) name = 'Gibosa crescente';
  else if (e < 202.5) name = 'Lua cheia';
  else if (e < 247.5) name = 'Gibosa minguante';
  else if (e < 292.5) name = 'Quarto minguante';
  else name = 'Minguante';
  return { elong: e, illum, name };
}

// Magnitude-limite efetiva do céu, reduzida pela Lua (acima do horizonte e perto dela).
// M: {ra, dec, alt, illum}. Estimativa heurística para planejamento.
function limitMag(base, M, ra, dec) {
  let loss = 0;
  if (M.alt > 0) {
    loss += 3.0 * M.illum * Math.sin(M.alt * RAD);
    const s = sepDeg(ra, dec, M.ra, M.dec);
    if (s < 45) loss += 1.5 * M.illum * (1 - s / 45);
  }
  return base - loss;
}

// Galáctico (l, b em graus) -> equatorial (RA, Dec em graus). Polo galáctico norte: J2000.
function galToEq(l, b) {
  const aNGP = 192.85948 * RAD, dNGP = 27.12825 * RAD, lNCP = 122.93192 * RAD;
  const L = l * RAD, B = b * RAD;
  const dec = Math.asin(Math.sin(B) * Math.sin(dNGP) + Math.cos(B) * Math.cos(dNGP) * Math.cos(lNCP - L));
  const y = Math.cos(B) * Math.sin(lNCP - L);
  const x = Math.sin(B) * Math.cos(dNGP) - Math.cos(B) * Math.sin(dNGP) * Math.cos(lNCP - L);
  return { ra: norm360((aNGP + Math.atan2(y, x)) * DEG), dec: dec * DEG };
}

// Direção unitária (leste, norte, zênite) para alt/az.
function dirOf(alt, az) {
  const a = alt * RAD, z = az * RAD;
  return [Math.cos(a) * Math.sin(z), Math.cos(a) * Math.cos(z), Math.sin(a)];
}

const exported = { RAD, DEG, norm360, bodyEq, geo, lstDeg, altaz, sepDeg, phase, limitMag, galToEq, dirOf, dayOf, EL, dot, cross, unit };
if (typeof module !== 'undefined' && module.exports) module.exports = exported;
