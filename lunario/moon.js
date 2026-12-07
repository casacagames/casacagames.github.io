/* Lunário — cálculo das fases da Lua (Jean Meeus, "Astronomical Algorithms", cap. 49).
   Precisão de poucos minutos. Funciona no navegador (window.Lua) e no Node (require). */
(function (root) {
  const rad = Math.PI / 180;
  const sin = (d) => Math.sin(d * rad);
  const cos = (d) => Math.cos(d * rad);

  // tipo: 0 = Lua Nova, 1 = Quarto Crescente, 2 = Lua Cheia, 3 = Quarto Minguante
  function phaseJDE(kInt, tipo) {
    const k = kInt + tipo / 4;
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    let JDE = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4;
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    const M = 2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3;
    const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4;
    const F = 160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4;
    const Om = 124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3;
    let c = 0;
    if (tipo === 0 || tipo === 2) {
      const n = tipo === 0;
      c += (n ? -0.4072 : -0.40614) * sin(Mp);
      c += (n ? 0.17241 : 0.17302) * E * sin(M);
      c += (n ? 0.01608 : 0.01614) * sin(2 * Mp);
      c += (n ? 0.01039 : 0.01043) * sin(2 * F);
      c += (n ? 0.00739 : 0.00734) * E * sin(Mp - M);
      c += (n ? -0.00514 : -0.00515) * E * sin(Mp + M);
      c += (n ? 0.00208 : 0.00209) * E * E * sin(2 * M);
      c += -0.00111 * sin(Mp - 2 * F);
      c += -0.00057 * sin(Mp + 2 * F);
      c += 0.00056 * E * sin(2 * Mp + M);
      c += -0.00042 * sin(3 * Mp);
      c += 0.00042 * E * sin(M + 2 * F);
      c += 0.00038 * E * sin(M - 2 * F);
      c += -0.00024 * E * sin(2 * Mp - M);
      c += -0.00017 * sin(Om);
      c += -0.00007 * sin(Mp + 2 * M);
      c += 0.00004 * sin(2 * Mp - 2 * F);
      c += 0.00004 * sin(3 * M);
      c += 0.00003 * sin(Mp + M - 2 * F);
      c += 0.00003 * sin(2 * Mp + 2 * F);
      c += -0.00003 * sin(Mp + M + 2 * F);
      c += 0.00003 * sin(Mp - M + 2 * F);
      c += -0.00002 * sin(Mp - M - 2 * F);
      c += -0.00002 * sin(3 * Mp + M);
      c += 0.00002 * sin(4 * Mp);
    } else {
      c += -0.62801 * sin(Mp);
      c += 0.17172 * E * sin(M);
      c += -0.01183 * E * sin(Mp + M);
      c += 0.00862 * sin(2 * Mp);
      c += 0.00804 * sin(2 * F);
      c += 0.00454 * E * sin(Mp - M);
      c += 0.00204 * E * E * sin(2 * M);
      c += -0.0018 * sin(Mp - 2 * F);
      c += -0.0007 * sin(Mp + 2 * F);
      c += -0.0004 * sin(3 * Mp);
      c += -0.00034 * E * sin(2 * Mp - M);
      c += 0.00032 * E * sin(M + 2 * F);
      c += 0.00032 * E * sin(M - 2 * F);
      c += -0.00028 * E * E * sin(Mp + 2 * M);
      c += 0.00027 * E * sin(2 * Mp + M);
      c += -0.00017 * sin(Om);
      c += -0.00005 * sin(Mp - M - 2 * F);
      c += 0.00004 * sin(2 * Mp + 2 * F);
      c += -0.00004 * sin(Mp + M + 2 * F);
      c += 0.00004 * sin(Mp - 2 * M);
      c += 0.00003 * sin(Mp + M - 2 * F);
      c += 0.00003 * sin(3 * M);
      c += 0.00002 * sin(2 * Mp - 2 * F);
      c += 0.00002 * sin(Mp - M + 2 * F);
      c += -0.00002 * sin(3 * Mp + M);
      const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M) + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F);
      c += tipo === 1 ? W : -W;
    }
    const A = [
      [0.000325, 299.77 + 0.107408 * k - 0.009173 * T2], [0.000165, 251.88 + 0.016321 * k],
      [0.000164, 251.83 + 26.651886 * k], [0.000126, 349.42 + 36.412478 * k],
      [0.00011, 84.66 + 18.206239 * k], [0.000062, 141.74 + 53.303771 * k],
      [0.00006, 207.14 + 2.453732 * k], [0.000056, 154.84 + 7.30686 * k],
      [0.000047, 34.52 + 27.261239 * k], [0.000042, 207.19 + 0.121824 * k],
      [0.00004, 291.34 + 1.844379 * k], [0.000037, 161.72 + 24.198154 * k],
      [0.000035, 239.56 + 25.513099 * k], [0.000023, 331.55 + 3.592518 * k],
    ];
    for (const [a, ang] of A) c += a * sin(ang);
    return JDE + c;
  }

  // JDE (Tempo Terrestre) -> Date (UTC). ΔT ≈ 70 s nesta década.
  function jdeToDate(jde) {
    return new Date((jde - 2440587.5) * 86400000 - 70000);
  }

  const NOMES = ['Lua Nova', 'Quarto Crescente', 'Lua Cheia', 'Quarto Minguante'];
  const EMOJI = ['🌑', '🌓', '🌕', '🌗']; // emojis seguem o padrão do hemisfério norte

  // Todas as fases principais entre duas datas (Date)
  function phasesBetween(start, end) {
    const out = [];
    const yr = (d) => d.getUTCFullYear() + (d.getUTCMonth() + 0.5) / 12;
    const k0 = Math.floor((yr(start) - 2000) * 12.3685) - 2;
    const k1 = Math.ceil((yr(end) - 2000) * 12.3685) + 2;
    for (let k = k0; k <= k1; k++) {
      for (let t = 0; t < 4; t++) {
        const date = jdeToDate(phaseJDE(k, t));
        if (date >= start && date < end) out.push({ tipo: t, nome: NOMES[t], emoji: EMOJI[t], date });
      }
    }
    return out.sort((a, b) => a.date - b.date);
  }

  // Situação da Lua num instante: idade, fração do ciclo, iluminação e nome da fase (8 fases)
  function moonInfo(now) {
    now = now || new Date();
    const around = phasesBetween(new Date(now - 40 * 864e5), new Date(+now + 40 * 864e5)).filter((p) => p.tipo === 0);
    let prev = null, next = null;
    for (const p of around) { if (p.date <= now) prev = p; else if (!next) next = p; }
    const ciclo = (now - prev.date) / (next.date - prev.date); // 0..1
    const idade = (now - prev.date) / 864e5;
    const ilum = (1 - Math.cos(2 * Math.PI * ciclo)) / 2;
    // fase principal mais próxima (até ~1 dia de distância conta como a própria fase)
    const prox = phasesBetween(new Date(now - 864e5 * 1.1), new Date(+now + 864e5 * 1.1));
    let nome;
    if (prox.length) nome = prox.reduce((a, b) => (Math.abs(a.date - now) < Math.abs(b.date - now) ? a : b)).nome;
    else if (ciclo < 0.25) nome = 'Lua Crescente';
    else if (ciclo < 0.5) nome = 'Crescente Gibosa';
    else if (ciclo < 0.75) nome = 'Minguante Gibosa';
    else nome = 'Lua Minguante';
    return { ciclo, idade, ilum, nome, novaAnterior: prev.date, proximaNova: next.date };
  }

  const api = { phaseJDE, jdeToDate, phasesBetween, moonInfo, NOMES, EMOJI };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lua = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
