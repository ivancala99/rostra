/* Rostra · lo que se mueve: una figura de puntos por semana y el retrato tras el cristal acanalado.
   window.Escena = { FORMA, Lienzo, mini, Cristal } */
window.Escena = (() => {
  const { sin, cos, PI, abs, sqrt, exp, min, max, floor } = Math, T = PI * 2;
  let semilla = 7;
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const curva = (n, f) => Array.from({ length: n }, (_, i) => f(i / n, i));
  const serie = (n, f) => curva(n, f).flat();
  const linea = (a, b, n = 24) => curva(n, t => a.map((v, k) => v + (b[k] - v) * t));
  const aro = (y, r, n = 48, a = 0, b = T, cx = 0, cz = 0, ex = 1) => curva(n, t => { const g = a + (b - a) * t; return [cx + r * ex * cos(g), y, cz + r * sin(g)]; });
  const bola = ([x, y, z], r, filas = 9, den = 34) => serie(filas, (_, k) => { const g = PI * (k + .5) / filas; return aro(y + r * cos(g), r * sin(g), max(4, floor(den * sin(g))), 0, T, x, z); });
  const giro = (P, ax, g) => { const c = cos(g), s = sin(g); return P.map(([x, y, z]) => ax === 'x' ? [x, y * c - z * s, y * s + z * c] : ax === 'y' ? [x * c + z * s, y, z * c - x * s] : [x * c - y * s, x * s + y * c, z]); };
  const mueve = (P, d, e = 1) => P.map(p => p.map((v, k) => v * e + d[k]));
  const aristas = (V, lado, n) => { const o = []; V.forEach((a, i) => V.forEach((b, j) => { if (j > i && abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - lado) < .03 * lado) o.push(...linea(a, b, n)); })); return o; };
  const caja = (w, h, d, n) => { const V = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push([x * w, y * h, z * d]); const o = []; V.forEach((a, i) => V.forEach((b, j) => { if (j > i && a.filter((v, k) => v !== b[k]).length === 1) o.push(...linea(a, b, n)); })); return o; };

  /* Cada figura tiene que ver con lo que se estudia esa semana */
  const F = {
    hilo: () => serie(5, (_, k) => curva(190, t => { const x = t * 2 - 1; return [x, sin(x * 13 + k * .5) * .16 * exp(-x * x * 5) * (1 + k * .35), (k - 2) * .1]; })),
    mundo: () => bola([0, 0, 0], .92, 13, 78),
    remolino: () => serie(5, (_, k) => curva(180, t => { const r = .08 + t * .9, g = t * T * 1.6 + k * T / 5; return [r * cos(g), (1 - t) * 1.300 - .65, r * sin(g)]; })),
    ideal: () => { const f = (1 + sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a, b], [a, b, 0], [b, 0, a]); return mueve([...aristas(V, 2, 26), ...mueve(aristas(V, 2, 9), [0, 0, 0], .5)], [0, 0, 0], .5); },
    columna: () => [...serie(18, (_, k) => { const g = k * T / 18; return linea([.36 * cos(g), -.72, .36 * sin(g)], [.3 * cos(g), .66, .3 * sin(g)], 38); }), ...aro(.72, .38, 60), ...aro(.78, .46, 70), ...caja(.52, .05, .52, 16).map(([x, y, z]) => [x, y + .88, z]), ...aro(-.78, .44, 66), ...caja(.52, .05, .52, 16).map(([x, y, z]) => [x, y - .9, z])],
    pruebas: () => [0, 1, 2].flatMap(k => giro(serie(4, (_, j) => aro((j - 1.500) * .06, .8, 88)), k ? 'x' : 'z', k === 0 ? PI / 2 : k === 1 ? PI / 2 : 0)),
    corazon: () => serie(9, (_, k) => { const z = (k - 4) / 4.500, e = sqrt(1 - z * z); return curva(110, t => { const g = t * T; return [16 * sin(g) ** 3 / 18 * e, (13 * cos(g) - 5 * cos(2 * g) - 2 * cos(3 * g) - cos(4 * g)) / 18 * e + .1, z * .42]; }); }),
    escalera: () => serie(9, (_, k) => { const x = -.8 + k * .2, y = -.72 + k * .18; return [...serie(5, (_, j) => linea([x - .1, y, -.4 + j * .2], [x + .1, y, -.4 + j * .2], 9)), ...serie(4, (_, j) => linea([x - .1, y - .18 + j * .045, -.4], [x - .1, y - .18 + j * .045, .4], 13))]; }),
    teatro: () => [...serie(9, (_, k) => aro(-.5 + k * .115, .34 + k * .075, 60 + k * 9, -.15, PI + .15, 0, -.25)), ...aro(-.52, .2, 34, 0, T, 0, -.2), ...bola([0, -.36, -.2], .07, 4, 10)],
    cinco: () => serie(5, (_, k) => { const g = k * T / 5 + .3, cx = .62 * cos(g), cz = .62 * sin(g), h = .35 + k * .13; return serie(9, (_, j) => aro(-.75 + j / 8 * h * 1.700, .17, 22, 0, T, cx, cz)); }),
    esferas: () => [...bola([0, 0, 0], .94, 11, 62), ...giro(bola([0, 0, 0], .5, 9, 44), 'z', PI / 2), ...bola([0, 0, 0], .14, 5, 14)],
    estilos: () => [[.06, 16, .55], [.17, 9, 0], [.36, 5, -.6]].flatMap(([a, f, z]) => serie(4, (_, j) => curva(88, t => { const x = t * 2 - 1; return [x * .95, a * sin(x * f), z + j * .07]; }))),
    nave: () => [...serie(9, (_, k) => { const u = k / 8; return curva(100, t => { const g = t * T, x = cos(g), a = (.45 + .5 * u); return [x * a, -.62 + u * .34 + .28 * x * x * u, sin(g) * .27 * (.35 + .65 * u) * (1 - .35 * x * x)]; }); }), ...linea([0, -.4, 0], [0, .92, 0], 34), ...serie(11, (_, k) => { const y = .02 + k * .078; return curva(24, t => [(t - .5) * (1.050 - k * .02), y, .22 * cos((t - .5) * PI) * sin((k + 1) / 12 * PI)]); })],
    palacio: () => serie(4, (_, i) => serie(4, (_, j) => [...linea([-.75 + i * .5, -.75, -.75 + j * .5], [-.75 + i * .5, .75, -.75 + j * .5], 20), ...linea([-.75, -.75 + i * .5, -.75 + j * .5], [.75, -.75 + i * .5, -.75 + j * .5], 20), ...linea([-.75 + i * .5, -.75 + j * .5, -.75], [-.75 + i * .5, -.75 + j * .5, .75], 20)])),
    arbol: () => { const o = [], r = (p, d, l, n) => { const q = p.map((v, k) => v + d[k] * l); o.push(...linea(p, q, floor(l * 42) + 3)); if (!n) { o.push(...bola(q, .045, 3, 6)); return; } for (let k = 0; k < 3; k++) { const g = k * T / 3 + n * 1.100, v = [d[0] + .75 * cos(g), d[1] + .15, d[2] + .75 * sin(g)], m = Math.hypot(...v); r(q, v.map(x => x / m), l * .68, n - 1); } }; r([0, -.95, 0], [0, 1, 0], .62, 3); return o; },
    nudo: () => serie(5, (_, k) => curva(190, t => { const g = t * T, q = k * T / 5, r = .58 + .24 * cos(3 * g); return [(r + .07 * cos(q)) * cos(2 * g), .34 * sin(3 * g) + .07 * sin(q), (r + .07 * cos(q)) * sin(2 * g)]; })),
    caracol: () => [...serie(14, (_, k) => { const g = k * .62, y = -.8 + k * .122; return serie(4, (_, j) => linea([.1 * cos(g + j * .11), y, .1 * sin(g + j * .11)], [.72 * cos(g + j * .11), y, .72 * sin(g + j * .11)], 14)); }), ...linea([0, -.92, 0], [0, .92, 0], 60)],
    arco: () => serie(6, (_, j) => { const z = -.25 + j * .1; return [.46, .6, .84].flatMap(r => [...curva(44, t => [r * cos(PI * t), .08 + r * .86 * sin(PI * t), z]), ...linea([-r, -.85, z], [-r, .08, z], 14), ...linea([r, -.85, z], [r, .08, z], 14)]); }),
    roseton: () => [0, -.12].flatMap(z => [...curva(120, t => [.94 * cos(t * T), .94 * sin(t * T), z]), ...curva(40, t => [.2 * cos(t * T), .2 * sin(t * T), z]), ...serie(12, (_, k) => { const g = k * T / 12; return [...linea([.2 * cos(g), .2 * sin(g), z], [.62 * cos(g), .62 * sin(g), z], 9), ...curva(20, t => [.73 * cos(g) + .17 * cos(t * T), .73 * sin(g) + .17 * sin(t * T), z])]; })]),
    libro: () => [-1, 1].flatMap(s => serie(6, (_, p) => serie(9, (_, j) => curva(13, t => [s * t * .92 * cos(p * .14), t * .92 * sin(p * .14) + .16 * sin(t * PI) - .22, -.62 + j * .155])))),
    sol: () => [...bola([0, 0, 0], .42, 11, 40), ...serie(20, (_, k) => { const g = k * T / 20, r = k % 2 ? .92 : .74; return serie(3, (_, j) => linea([.54 * cos(g), .54 * sin(g), (j - 1) * .05], [r * cos(g), r * sin(g), (j - 1) * .05], 12)); })],
    balanza: () => [...linea([0, -.85, 0], [0, .72, 0], 60), ...linea([-.72, .5, 0], [.72, .74, 0], 70), ...serie(4, (_, k) => aro(-.88 + k * .03, .36 - k * .07, 46)), ...[[-.72, .5], [.72, .74]].flatMap(([x, y]) => [...serie(3, (_, k) => { const g = k * T / 3; return linea([x, y, 0], [x + .27 * cos(g), y - .62, .27 * sin(g)], 24); }), ...serie(6, (_, k) => aro(y - .62 - k * .028, .27 * sqrt(1 - (k / 6) ** 2), 40, 0, T, x))])],
    abanico: () => serie(17, (_, k) => { const g = PI * (.08 + .84 * k / 16); return serie(2, (_, j) => linea([.12 * cos(g), -.62 + .12 * sin(g), 0], [1.020 * cos(g + j * .05), -.62 + 1.350 * sin(g + j * .05), (k % 2 ? .1 : -.1)], 30)); }),
    ondas: () => serie(14, (_, k) => { const r = .06 + k * .07; return aro(.3 * cos(k * .95) * exp(-k * .14), r, 14 + k * 8); }),
    persona: () => [...bola([0, .66, 0], .21, 9, 30), ...serie(15, (_, k) => { const u = k / 14, y = .36 - u * 1.250, r = u < .12 ? .16 + u * 2.100 : .42 - (u - .12) * .16; return aro(y, r * .5, 44, 0, T, 0, 0, 2); }), ...serie(6, (_, k) => { const g = k * T / 6, a = .055 * cos(g), b = .055 * sin(g); return [...linea([.38, .24 + a, b], [.68, .3 + a, .12 + b], 14), ...linea([.68, .3 + a, .12 + b], [.74 + a, .82, .2 + b], 20)]; }), ...bola([.75, .9, .2], .07, 4, 10)],
    galaxia: () => serie(3, (_, b) => curva(330, t => { const r = .08 + t * .9, g = t * 5.200 + b * T / 3, d = .1 * (1 - t * .5); return [r * cos(g) + (azar() - .5) * d * 2, (azar() - .5) * d * 1.600, r * sin(g) + (azar() - .5) * d * 2]; })),
    red: () => { const V = curva(26, (_, i) => { const y = 1 - 2 * (i + .5) / 26, r = sqrt(1 - y * y), g = i * 2.400; return [.9 * r * cos(g), .9 * y, .9 * r * sin(g)]; }), o = V.flatMap(v => bola(v, .05, 3, 7)); V.forEach((a, i) => V.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j]).sort((x, y) => x[0] - y[0]).slice(1, 5).forEach(([, j]) => { if (j > i) o.push(...linea(a, V[j], 14)); })); return o; },
    puente: () => [...[-.18, .18].flatMap(z => [...linea([-1, -.2, z], [1, -.2, z], 90), ...[-.5, .5].flatMap(x => linea([x, -.75, z], [x, .62, z], 40)), ...curva(60, t => [-.5 + t, -.12 + .74 * (2 * t - 1) ** 2, z]), ...curva(26, t => [-1 + t * .5, -.2 + .82 * t * t, z]), ...curva(26, t => [1 - t * .5, -.2 + .82 * t * t, z]), ...serie(11, (_, k) => { const t = (k + .5) / 11; return linea([-.5 + t, -.2, z], [-.5 + t, -.12 + .74 * (2 * t - 1) ** 2, z], 9); })]), ...serie(24, (_, k) => linea([-1 + k / 12, -.2, -.18], [-1 + k / 12, -.2, .18], 6))],
    rueda: () => serie(22, (_, k) => { const g = k * T / 22; return curva(38, t => { const q = t * T, r = .64 + .28 * cos(q); return [r * cos(g), .28 * sin(q), r * sin(g)]; }); }),
    orbitas: () => [...bola([0, 0, 0], .2, 7, 24), ...[0, 1, 2, 3].flatMap(k => giro(giro(aro(0, .5 + k * .15, 130), 'x', .5 + k * .75), 'y', k * 1.300)), ...[0, 1, 2, 3].flatMap(k => giro(giro(bola([.5 + k * .15, 0, 0], .055, 4, 9), 'x', .5 + k * .75), 'y', k * 1.300))],
    cinta: () => serie(9, (_, k) => curva(110, t => { const g = t * T, w = (k - 4) * .085, r = .68 + w * cos(g / 2); return [r * cos(g), w * sin(g / 2) * 1.300, r * sin(g)]; })),
    mente: () => serie(15, (_, k) => { const la = PI * (k + .5) / 15; return curva(floor(78 * sin(la)) + 4, t => { const g = t * T, r = .86 + .075 * sin(7 * g + 3 * sin(la * 6)) * sin(la) - .16 * exp(-((cos(g)) ** 2) * 60) * (cos(la) > -.4 ? 1 : 0); return [r * sin(la) * cos(g) * .84, r * cos(la) * .78, r * sin(la) * sin(g)]; }); }),
    pantalla: () => [...serie(4, (_, k) => { const z = -.06 + k * .04; return [...linea([-.5, -.92, z], [.5, -.92, z], 26), ...linea([-.5, .92, z], [.5, .92, z], 26), ...linea([-.5, -.92, z], [-.5, .92, z], 46), ...linea([.5, -.92, z], [.5, .92, z], 46)]; }), ...serie(19, (_, j) => curva(17, t => [-.4 + t * .85, -.76 + j * .083, .06 + .16 * sin(t * 6 + j * .55) * sin(j * .3)]))],
    muelle: () => serie(4, (_, k) => curva(240, t => { const g = t * T * 5, r = .2 + t * .5 + k * .03; return [r * cos(g), -.85 + t * 1.700, r * sin(g)]; })),
    erizo: () => [...bola([0, 0, 0], .4, 9, 36), ...curva(64, (_, i) => { const y = 1 - 2 * (i + .5) / 64, r = sqrt(1 - y * y), g = i * 2.400, l = .62 + .34 * abs(sin(i * 5.100)); return linea([.42 * r * cos(g), .42 * y, .42 * r * sin(g)], [l * r * cos(g), l * y, l * r * sin(g)], 11); }).flat()],
    cubo: () => [...caja(.7, .7, .7, 34), ...giro(caja(.42, .42, .42, 22), 'y', .6), ...caja(.16, .16, .16, 10)],
    ampolla: () => serie(23, (_, k) => { const y = -.88 + k * .08; return aro(y, .07 + .55 * abs(y) ** 1.300 * (abs(y) > .8 ? .98 : 1), 16 + floor(46 * abs(y))); }),
    pareja: () => [...bola([-.5, 0, 0], .42, 11, 42), ...bola([.5, 0, 0], .42, 11, 42), ...serie(3, (_, k) => curva(40, t => [-.5 + t, .5 + .22 * sin(t * PI) + k * .05, 0]))],
    cuatro: () => [[-.55, .5], [.55, .5], [-.55, -.5], [.55, -.5]].flatMap(([x, z], i) => [...bola([x, .32, z], .15, 6, 18), ...serie(8, (_, k) => aro(.1 - k * .09, .1 + k * .024, 22, 0, T, x, z)), ...linea([x * .8, .1, z * .8], [0, -.1, 0], 16)]),
    torres: () => curva(25, (_, i) => { const x = (i % 5 - 2) * .36, z = (floor(i / 5) - 2) * .36, h = .2 + 1.450 * exp(-(x * x + z * z) * 2.200) * (.6 + .4 * abs(sin(i * 2.700))); return serie(floor(h * 10) + 2, (_, k) => { const y = -.85 + k * .1; return [[x - .12, y, z - .12], [x + .12, y, z - .12], [x + .12, y, z + .12], [x - .12, y, z + .12]]; }); }).flat(),
    castillo: () => [...curva(70, (_, i) => { const y = 1 - 2 * (i + .5) / 70, r = sqrt(1 - y * y), g = i * 2.400; return curva(12, t => { const u = .15 + t * .85; return [u * r * cos(g) * .95, .2 + u * y * .8 - u * u * .22, u * r * sin(g) * .95]; }); }).flat(), ...linea([0, -1, 0], [0, .15, 0], 30)],
    voz: () => serie(9, (_, k) => curva(110, t => { const x = t * 2 - 1, a = exp(-x * x * 1.600); return [x, (sin(x * 9 + k * .35) * .5 + sin(x * 21 + k * .6) * .25) * a * (1 - abs(k - 4) * .1), (k - 4) * .12]; })),
    altavoz: () => [...serie(10, (_, k) => giro(aro(-.35 + k * .055, .08 + k * .035, 26), 'z', -PI / 2)), ...serie(5, (_, k) => serie(3, (_, j) => curva(40, t => { const g = (t - .5) * 1.700, r = .42 + k * .13; return [r * cos(g) + .02, r * sin(g), (j - 1) * .12 * (1 + k * .2)]; })))]
  };
  const POR_SEMANA = ['hilo', 'mundo', 'remolino', 'ideal', 'columna', 'pruebas', 'corazon', 'escalera', 'teatro', 'cinco', 'esferas', 'estilos', 'nave', 'palacio', 'arbol', 'nudo', 'caracol', 'arco', 'roseton', 'libro', 'sol', 'balanza', 'abanico', 'ondas', 'persona', 'galaxia', 'red', 'puente', 'rueda', 'orbitas', 'cinta', 'mente', 'pantalla', 'muelle', 'erizo', 'cubo', 'ampolla', 'pareja', 'cuatro', 'torres', 'castillo', 'voz'];

  const N = 1200, guarda = new Map();
  function puntos(f) {
    if (!guarda.has(f)) {
      semilla = 7; const P = (F[f] || F.mundo)(), o = new Float32Array(N * 3), rep = new Map();
      for (let i = 0; i < N; i++) { const j = floor(i * P.length / N) % P.length, v = rep.get(j) || 0; rep.set(j, v + 1); for (let k = 0; k < 3; k++) o[i * 3 + k] = P[j][k] + (v ? .006 * v : 0); }
      guarda.set(f, o);
    }
    return guarda.get(f);
  }
  semilla = 99;
  const RUIDO = Float32Array.from({ length: N * 3 }, () => azar() * 2 - 1), FASE = Float32Array.from({ length: N }, () => azar() * T);
  const lioDe = o => .3 * max(0, 1 - o) ** 1.600;
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pinta(c, W, H, P, gy, gx, luz, tam, tinta) {
    const cy = cos(gy), sy = sin(gy), cx = cos(gx), sx = sin(gx), R = min(W, H) * .4, tandas = [[], [], [], [], []];
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] * cy + P[i + 2] * sy, z0 = P[i + 2] * cy - P[i] * sy, y = P[i + 1] * cx - z0 * sx, z = P[i + 1] * sx + z0 * cx, p = 3.200 / (3.200 - z);
      tandas[max(0, min(4, floor((z + 1.150) * 2.150)))].push(W / 2 + x * R * p, H / 2 - y * R * p, tam * (.62 + .42 * p));
    }
    c.fillStyle = tinta;
    tandas.forEach((t, k) => { c.globalAlpha = luz * [.16, .3, .5, .76, 1][k]; for (let i = 0; i < t.length; i += 3) c.fillRect(t[i], t[i + 1], t[i + 2], t[i + 2]); });
    c.globalAlpha = 1;
  }

  /* La figura grande: guarda sus puntos aunque cambie el lienzo, así una forma se transforma en otra */
  class Lienzo {
    constructor() { this.P = Float32Array.from(RUIDO, v => v * 1.500); this.V = new Float32Array(N * 3); this.forma = 'mundo'; this.orden = 0; this.o = 0; this.g = .4; this.gx = .32; this.ve = 0; this.vivo = false; this.golpe = 0; }
    en(cv) {
      if (this.cv === cv) return;
      this.io?.disconnect(); this.cv = cv; this.c = cv.getContext('2d'); this.ve = 0;
      this.io = new IntersectionObserver(e => { this.vivo = e[e.length - 1].isIntersecting; if (this.vivo) this.anda(); }); this.io.observe(cv);
      let ax = null;
      cv.addEventListener('pointerdown', e => { ax = [e.clientX, e.clientY]; this.golpe = 1; });
      addEventListener('pointerup', () => { ax = null; }, { passive: true });
      cv.addEventListener('pointermove', e => { if (ax) { this.ve = (e.clientX - ax[0]) * .012; this.gx = max(-.9, min(.9, this.gx + (e.clientY - ax[1]) * .008)); ax = [e.clientX, e.clientY]; if (quieto()) { this.g += this.ve; this.cuadro(0); } } });
    }
    ir(forma, orden) { this.forma = forma; this.orden = orden; if (quieto() || document.hidden) this.fijo(); else this.anda(); }
    fijo() { const D = puntos(this.forma); for (let i = 0; i < this.P.length; i++) this.P[i] = D[i] + RUIDO[i] * lioDe(this.orden); this.o = this.orden; this.cuadro(0); }
    anda() { if (this.raf || quieto()) { if (quieto() && this.cv) this.fijo(); return; } this.t = performance.now(); const f = t => { this.raf = 0; if (!this.vivo || !this.cv.isConnected) return; this.cuadro(min(40, t - this.t) / 16.700); this.t = t; this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
    cuadro(dt) {
      const cv = this.cv; if (!cv) return;
      const d = min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
      if (cv.width !== floor(W * d)) { cv.width = floor(W * d); cv.height = floor(H * d); }
      if (dt) {
        const D = puntos(this.forma), P = this.P, V = this.V, t = this.t * .0007, k = .012 * dt, fr = .86 ** dt;
        this.o += (this.orden - this.o) * .03 * dt; const lio = lioDe(this.o), gol = this.golpe * .05; this.golpe *= .9;
        for (let i = 0; i < N; i++) { const s = sin(t + FASE[i]) * .5 + .8, a = k * (.55 + (i % 7) * .11); for (let j = 0; j < 3; j++) { const q = i * 3 + j; V[q] = (V[q] + (D[q] + RUIDO[q] * (lio * s + .004) - P[q]) * a + RUIDO[q] * gol) * fr; P[q] += V[q] * dt; } }
        this.ve *= .95 ** dt; this.g += (.0042 + this.ve) * dt;
      }
      const c = this.c; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
      pinta(c, W, H, this.P, this.g, this.gx, 1, max(1.600, min(W, H) / 230), '#fff');
    }
  }
  /* Las pequeñas se dibujan una vez */
  function mini(cv, forma, orden, tinta = '#fff') {
    const D = puntos(forma), W = cv.width, H = cv.height, m = W < 100 ? 3 : 2, P = new Float32Array(floor(N / m) * 3);
    for (let i = 0; i < P.length / 3; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = D[i * m * 3 + j] + RUIDO[i * m * 3 + j] * lioDe(orden);
    const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); pinta(c, W, H, P, .5, .32, orden >= 1 ? 1 : .55 + orden * .3, max(1.400, W / 78), tinta);
  }

  /* Una persona de espaldas, a punto de hablar, con la luz de la sala delante */
  function retrato() {
    const v = document.createElement('canvas'); v.width = v.height = 900; const c = v.getContext('2d');
    let g = c.createLinearGradient(0, 0, 900, 900); g.addColorStop(0, '#4a4f45'); g.addColorStop(.55, '#262a25'); g.addColorStop(1, '#0f1110'); c.fillStyle = g; c.fillRect(0, 0, 900, 900);
    for (const [x, y, r, k] of [[250, 330, 520, .85], [170, 250, 240, .7], [700, 140, 260, .28]]) { g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,186,112,${k})`); g.addColorStop(.45, `rgba(214,120,52,${k * .4})`); g.addColorStop(1, 'rgba(120,60,20,0)'); c.fillStyle = g; c.fillRect(0, 0, 900, 900); }
    const p = new Path2D('M60 900C70 770 170 700 330 655C392 636 412 612 412 566C366 528 344 462 344 384C344 262 412 178 506 178C604 178 664 258 664 380C664 462 640 530 594 568C596 612 618 638 682 658C820 702 884 780 892 900Z');
    c.fillStyle = '#0b0c0d'; c.fill(p); c.save(); c.clip(p);
    g = c.createLinearGradient(60, 0, 620, 0); g.addColorStop(0, 'rgba(255,170,92,1)'); g.addColorStop(.62, 'rgba(226,128,60,.55)'); g.addColorStop(1, 'rgba(226,128,60,0)'); c.strokeStyle = g;
    for (const [w, a] of [[92, .07], [64, .1], [40, .15], [22, .25], [10, .5], [4, .9]]) { c.lineWidth = w; c.globalAlpha = a; c.stroke(p); }
    c.globalAlpha = .3; c.lineWidth = 3; for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(360 + i * 5, 300 - i * 4 + (i % 3) * 9); c.bezierCurveTo(350 + i * 7, 380, 372 + i * 6, 470, 400 + i * 6, 540 + (i % 4) * 8); c.stroke(); }
    c.restore(); return v;
  }
  class Cristal {
    constructor() { this.f = 1; this.px = -999; }
    en(cv, foto, fuerza) {
      this.io?.disconnect(); this.cv = cv; this.c = cv.getContext('2d'); this.f = fuerza; this.src = null;
      const pon = im => { this.im = im; this.src = null; this.cuadro(0); };
      if (foto) { const im = new Image(); im.onload = () => pon(im); im.onerror = () => pon(retrato()); im.src = foto; } else pon(this.propio ||= retrato());
      this.io = new IntersectionObserver(e => { this.vivo = e[e.length - 1].isIntersecting; if (this.vivo) this.anda(); }); this.io.observe(cv);
      const mira = e => { this.px = e.clientX - cv.getBoundingClientRect().left; if (quieto()) this.cuadro(0); };
      cv.addEventListener('pointermove', mira); cv.addEventListener('pointerdown', mira); cv.addEventListener('pointerleave', () => { this.px = -999; });
    }
    anda() { if (this.raf || quieto()) return; const f = t => { this.raf = 0; if (!this.vivo || !this.cv.isConnected) return; if (!(this.n = (this.n || 0) + 1 & 1)) this.cuadro(t); this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
    cuadro(t) {
      const cv = this.cv, d = min(1.500, devicePixelRatio || 1), W = floor(cv.clientWidth * d), H = floor(cv.clientHeight * d); if (!W || !this.im) return;
      if (cv.width !== W || cv.height !== H || !this.src) {
        cv.width = W; cv.height = H; const s = this.src = document.createElement('canvas'), iw = this.im.naturalWidth || this.im.width, ih = this.im.naturalHeight || this.im.height, e = max(W / iw, H / ih); s.width = W; s.height = H;
        s.getContext('2d').drawImage(this.im, (W - iw * e) / 2, (H - ih * e) * .25, iw * e, ih * e);
      }
      const c = this.c, w = max(12 * d, W / 44), sub = 6, m = w / sub, px = (this.ax = (this.ax ?? -999) + (this.px * d - (this.ax ?? -999)) * .2);
      c.drawImage(this.src, 0, 0);
      for (let r = 0; r * w < W; r++) {
        const x0 = r * w, cen = x0 + w / 2, f = this.f * (1 - .8 * exp(-(((cen - px) / (70 * d)) ** 2))); if (f < .02) continue;
        const est = 1 + f * 6.500, vai = sin(t * .0006 + r * .45) * f * 9 * d;
        for (let j = 0; j < sub; j++) { const u = (j + .5) / sub - .5, an = m * est, sx = max(0, min(W - an, cen + u * w * est + vai - an / 2)); c.drawImage(this.src, sx, 0, an, H, x0 + j * m, 0, m + 1, H); }
        const g = c.createLinearGradient(x0, 0, x0 + w, 0), a = min(1, f * 1.300); g.addColorStop(0, `rgba(0,0,0,${.5 * a})`); g.addColorStop(.28, `rgba(255,255,255,${.1 * a})`); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${.34 * a})`); c.fillStyle = g; c.fillRect(x0, 0, w + 1, H);
      }
    }
  }
  return { POR_SEMANA, F, Lienzo, mini, Cristal, retrato };
})();
