// Planejador de astrofotografia (inspirado no PhotoPills).
// Eventos do dia, janelas de luz, influência da Lua em 9 faixas, alinhamento com pontos da paisagem,
// trajetórias, profundidade de campo e exposição. Usa as funções de astro.js.
const GC = { l: 359.9446, b: -0.0462 }; // centro da Via Láctea (Sagitário A*)
const TARGETS = {
  'Sol': t => bodyEq('Sun', t),
  'Lua': t => bodyEq('Moon', t),
  'Centro da Via Láctea': () => galToEq(GC.l, GC.b),
  'Polo celeste norte': () => ({ ra: 0, dec: 90 }),
  'Vênus': t => bodyEq('Venus', t),
  'Marte': t => bodyEq('Mars', t),
  'Júpiter': t => bodyEq('Jupiter', t),
  'Saturno': t => bodyEq('Saturn', t)
};

// Altura e azimute de um alvo (função t -> RA/Dec) para um instante, no local.
function hz(fn, t, lat, lon) {
  const q = fn(t);
  return altaz(q.ra, q.dec, lat, lstDeg(t, lon));
}

// Instantes em que f(t) cruza o nível lvl. Amostragem a cada stepMin, com refinamento por bisseção.
function crossings(f, t0, t1, stepMin, lvl) {
  const out = [], st = stepMin * 60000;
  let prev = null, pt = null;
  for (let t = t0.getTime(); t <= t1.getTime(); t += st) {
    const v = f(new Date(t)) - lvl;
    if (prev !== null && (prev < 0) !== (v < 0)) {
      let a = pt, b = t, va = prev;
      for (let k = 0; k < 24; k++) {
        const m = (a + b) / 2, vm = f(new Date(m)) - lvl;
        if ((va < 0) === (vm < 0)) { a = m; va = vm; } else b = m;
      }
      out.push({ t: new Date((a + b) / 2), up: v > 0 });
    }
    prev = v; pt = t;
  }
  return out;
}

// Máximos locais de f(t) (culminações).
function extremes(f, t0, t1, stepMin) {
  const out = [], st = stepMin * 60000;
  let a = null, b = null, tb = 0;
  for (let t = t0.getTime(); t <= t1.getTime(); t += st) {
    const c = f(new Date(t));
    if (a !== null && b > a && b >= c) out.push({ t: new Date(tb), alt: b });
    a = b; b = c; tb = t;
  }
  return out;
}

// Intervalos contínuos em que pred(t) é verdadeiro.
function intervals(pred, t0, t1, stepMin) {
  const out = [], st = stepMin * 60000;
  let start = null;
  for (let t = t0.getTime(); t <= t1.getTime(); t += st) {
    const on = pred(new Date(t));
    if (on && start === null) start = t;
    if (!on && start !== null) { out.push([new Date(start), new Date(t)]); start = null; }
  }
  if (start !== null) out.push([new Date(start), t1]);
  return out;
}

// Eventos e janelas de luz de um dia (t0 = meia-noite local).
function dayPlan(t0, lat, lon) {
  const t1 = new Date(t0.getTime() + 864e5);
  const sun = t => hz(TARGETS.Sol, t, lat, lon).alt;
  const moon = t => hz(TARGETS.Lua, t, lat, lon).alt;
  const core = t => hz(TARGETS['Centro da Via Láctea'], t, lat, lon).alt;
  const events = [];
  for (const c of crossings(sun, t0, t1, 2, -0.833)) events.push({ t: c.t, text: c.up ? 'Nascer do Sol' : 'Pôr do Sol' });
  for (const m of extremes(sun, t0, t1, 5)) if (m.alt > 0) events.push({ t: m.t, text: `Sol culmina a ${m.alt.toFixed(0)}°` });
  for (const c of crossings(moon, t0, t1, 5, 0)) events.push({ t: c.t, text: c.up ? 'Nascer da Lua' : 'Pôr da Lua' });
  for (const m of extremes(moon, t0, t1, 5)) if (m.alt > 0) events.push({ t: m.t, text: `Lua culmina a ${m.alt.toFixed(0)}°` });
  for (const c of crossings(core, t0, t1, 5, 0)) events.push({ t: c.t, text: c.up ? 'Centro da Via Láctea nasce' : 'Centro da Via Láctea se põe' });
  for (const m of extremes(core, t0, t1, 5)) if (m.alt > 0) events.push({ t: m.t, text: `Centro da Via Láctea culmina a ${m.alt.toFixed(0)}°` });
  events.sort((a, b) => a.t - b.t);

  const noon = (extremes(sun, t0, t1, 5).find(m => m.alt > 0) || { t: new Date(t0.getTime() + 12 * 3600e3) }).t;
  const windows = [];
  const add = (pred, text) => intervals(pred, t0, t1, 2).forEach(([a, b]) => windows.push({ a, b, text: typeof text === 'function' ? text(a) : text }));
  add(t => { const s = sun(t); return s >= -4 && s <= 6; }, a => a < noon ? 'Hora dourada (manhã)' : 'Hora dourada (tarde)');
  add(t => { const s = sun(t); return s >= -6 && s < -4; }, a => a < noon ? 'Hora azul (amanhecer)' : 'Hora azul (entardecer)');
  add(t => sun(t) < -18, 'Noite astronômica (Sol abaixo de −18°)');
  const mwOk = t => sun(t) < -12 && core(t) > 10;
  add(mwOk, 'Via Láctea (centro) acima de 10° com céu escuro');
  add(t => mwOk(t) && moon(t) < 0, 'Janela ideal: Via Láctea sem Lua acima do horizonte');
  windows.sort((a, b) => a.a - b.a);
  return { events, windows, noon };
}

// Influência da Lua (0 a 1) e a faixa da escala de 9 níveis (0 = sem influência, 8 = máxima).
// Combina iluminação, altura da Lua e proximidade da Via Láctea (centro).
function moonInfluence(t, lat, lon) {
  const ph = phase(t);
  const m = hz(TARGETS.Lua, t, lat, lon);
  const mq = bodyEq('Moon', t), gq = galToEq(GC.l, GC.b);
  const sep = sepDeg(mq.ra, mq.dec, gq.ra, gq.dec);
  let f = ph.illum * Math.max(0, Math.min(1, Math.sin(m.alt * RAD)));
  if (sep < 60) f += 0.25 * ph.illum * (1 - sep / 60);
  f = Math.max(0, Math.min(1, f));
  const step = Math.round(f * 8);
  return { f, step, pct: Math.floor(step * 12.5), illum: ph.illum };
}

// Trajetória de um alvo entre t0 e t1 (lista de {t, alt, az}).
function trajectory(fn, t0, t1, stepMin, lat, lon) {
  const out = [];
  for (let t = t0.getTime(); t <= t1.getTime(); t += stepMin * 60000) {
    const d = new Date(t), h = hz(fn, d, lat, lon);
    out.push({ t: d, alt: h.alt, az: h.az });
  }
  return out;
}

// Quando o alvo passa pelo ponto da paisagem L = {alt, az} (acima do horizonte), dentro de tolDeg.
// Retorna os mínimos de separação angular encontrados no período.
function findAlignments(fn, L, lat, lon, t0, days, tolDeg) {
  const stepMin = 5, n = Math.round(days * 1440 / stepMin);
  const D = dirOf(L.alt, L.az), cTol = Math.cos(tolDeg * RAD);
  const C = new Float64Array(n + 1), A = new Float64Array(n + 1), Z = new Float64Array(n + 1);
  for (let k = 0; k <= n; k++) {
    const h = hz(fn, new Date(t0.getTime() + k * stepMin * 60000), lat, lon);
    const v = dirOf(h.alt, h.az);
    C[k] = dot(v, D); A[k] = h.alt; Z[k] = h.az;
  }
  const out = [];
  for (let k = 1; k < n; k++) {
    if (C[k] >= cTol && C[k] > C[k - 1] && C[k] >= C[k + 1] && A[k] > 0) {
      out.push({ t: new Date(t0.getTime() + k * stepMin * 60000), alt: A[k], az: Z[k], sep: Math.acos(Math.min(1, C[k])) * DEG });
    }
  }
  return out;
}

// Profundidade de campo. f em mm, N = abertura, dist em metros, crop = 1 (full frame) ou 1,5 (APS-C).
// Círculo de confusão: 0,03 mm no full frame; dividido pelo fator de corte no APS-C.
function dofInfo(f, N, dist, crop) {
  const c = 0.03 / crop;
  const H = (f * f / (N * c) + f); // mm
  const s = dist * 1000;
  const near = H * s / (H + s);
  const far = s >= H ? Infinity : H * s / (H - s);
  return { H: H / 1000, near: near / 1000, far: far === Infinity ? Infinity : far / 1000 };
}

// Tempo máximo de exposição (s) para não formar rastro: regra dos 500 e NPF.
// pitchUm = tamanho do pixel em micrômetros.
function exposure(f, N, crop, pitchUm) {
  const feq = f * crop;
  return { r500: 500 / feq, npf: (35 * N + 30 * pitchUm) / feq };
}

const plannerExports = { TARGETS, GC, hz, crossings, extremes, intervals, dayPlan, moonInfluence, trajectory, findAlignments, dofInfo, exposure };
if (typeof module !== 'undefined' && module.exports) module.exports = plannerExports;
