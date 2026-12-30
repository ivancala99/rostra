/* Rostra. Una página, varias vistas por #hash. Los contenidos están en datos/*.json (un registro por línea).
   Lo que escribe la persona se guarda en su navegador y, si puede, en su base privada (data/users/<id>). */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('main');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => esc(s)
    .replace(/\[\[([a-z0-9-]+)\|([^\]]+)\]\]/g, '<a href="#$1">$2</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const llano = s => String(s ?? '').replace(/\[\[([a-z0-9-]+)\|([^\]]+)\]\]/g, '$2').replace(/\*+/g, '');
  const norm = s => llano(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  /* En español el punto va fuera de las comillas; las ideas resumidas van sin ellas */
  const sinPunto = s => String(s).replace(/([^.])\.$/, '$1');
  const entre = c => c.v === 'referencia' ? fmt(c.c) : `«${fmt(sinPunto(c.c))}»`;
  const ps = a => (a || []).map(p => `<p>${fmt(p)}</p>`).join('');
  const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const masDias = n => { const d = new Date(); d.setDate(d.getDate() + n); return dia(d); };
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  /* ───────── Datos ───────── */
  const ARCHIVOS = ['ruta', 'autores', 'conceptos', 'figuras', 'argumentos', 'persuasion', 'discursos', 'citas', 'libros', 'dinamicas', 'talleres', 'clinica', 'fichas'];
  const D = {}, IDX = new Map(), ENTRAN = new Map();
  const SECCION = { semana: 'ruta', autor: 'biblioteca', concepto: 'biblioteca', figura: 'biblioteca', argumento: 'biblioteca', persuasion: 'biblioteca', discurso: 'biblioteca', cita: 'biblioteca', libro: 'biblioteca', dinamica: 'cantera', taller: 'cantera', clinica: 'cantera', ficha: 'cantera' };
  const LISTA_DE = { autor: 'autores', concepto: 'conceptos', figura: 'figuras', argumento: 'argumentos', persuasion: 'persuasion', discurso: 'discursos', cita: 'citas', libro: 'libros', dinamica: 'dinamicas', taller: 'talleres', clinica: 'clinica', ficha: 'fichas', semana: 'ruta' };
  const NOMBRE = { semana: 'Ruta', autor: 'Autores', concepto: 'Conceptos', figura: 'Figuras', argumento: 'Argumentos y falacias', persuasion: 'Persuasión y mitos', discurso: 'Discursos', cita: 'Citas', libro: 'Libros y estudios', dinamica: 'Dinámicas', taller: 'Talleres', clinica: 'Clínica del orador', ficha: 'Fichas' };

  const ETAPAS = [
    { n: 1, corto: 'Grecia', t: 'Grecia: las preguntas', d: 'De los primeros maestros de pago a Aristóteles. Aquí se decide casi todo lo que la retórica sigue discutiendo.' },
    { n: 2, corto: 'Roma', t: 'Roma: el sistema', d: 'El manual, el orador y el maestro. Con Cicerón aprendes a pensar un discurso; con Quintiliano, a formar a quien lo dice.' },
    { n: 3, corto: 'Tribuna', t: 'Del púlpito a la tribuna', d: 'Mil quinientos años de sermones, colegios, parlamentos y gestos, con parada en Vives, Mayans, Castelar y Campoamor.' },
    { n: 4, corto: 'Siglo XX', t: 'La retórica vuelve', d: 'Perelman, Toulmin, Burke y la psicología de la persuasión: qué se ha añadido y qué se ha comprobado.' },
    { n: 5, corto: 'Oficio', t: 'El oficio de formar', d: 'Cómo se aprende, cómo se corrige y cómo se trabaja con institutos, directivos y falleras mayores.' }
  ];
  const TAREAS = [['lee', 'Lecturas'], ['haz', 'Práctica'], ['cantera', 'Para tu cantera'], ['comprueba', 'Comprueba lo que sabes']];

  const COLS = {
    autores: { t: 'Autores', d: 'Quién dijo qué, cuándo, y para qué te sirve a ti. Los imprescindibles llevan más texto.', k: 'e', g: { grecia: 'Grecia', roma: 'Roma', medieval: 'Edad Media', humanismo: 'Humanismo', barroco: 'Siglo de Oro', ilustracion: 'De la Ilustración al XIX', tribuna: 'Grandes oradores', contemporanea: 'Teoría contemporánea', psicologia: 'Psicología', hispanica: 'Escuela hispánica', oficio: 'Maestros del oficio' }, it: r => [r.t, r.i, r.f] },
    conceptos: { t: 'Conceptos', d: 'El vocabulario del oficio, con su nombre original, un ejemplo de hoy y la referencia exacta.', k: 'c', g: { fundamentos: 'Fundamentos', tareas: 'Tareas del orador', pruebas: 'Pruebas', generos: 'Géneros', partes: 'Partes del discurso', estilo: 'Estilo', ejecucion: 'Voz, cuerpo y memoria', argumentacion: 'Argumentación', contexto: 'Situación y público', psicologia: 'Psicología', ensenanza: 'Enseñanza', etica: 'Ética', oficio: 'Oficio', fiesta: 'Fiesta' }, it: r => [r.t, llano(r.d).split('. ')[0] + '.', r.o] },
    figuras: { t: 'Figuras', d: 'Qué hace cada figura, un ejemplo que podrías decir mañana y cuándo es mejor callarla.', k: 'c', g: { repeticion: 'Repetición', omision: 'Omisión', orden: 'Orden', contraste: 'Contraste', semejanza: 'Semejanza', descripcion: 'Descripción', dialogo: 'Diálogo con el público', argumentativas: 'De argumentación', intensidad: 'Intensidad', amplificacion: 'Amplificación', sonido: 'Sonido' }, it: r => [r.t, '«' + sinPunto(llano(r.e)).replace(/«/g, '“').replace(/»/g, '”') + '»', r.d] },
    argumentos: { t: 'Argumentos y falacias', d: 'Cada esquema con las preguntas que lo ponen a prueba, y cada falacia con una respuesta para decir en directo.', k: 'c', g: { esquema: 'Esquemas de argumento', falacia: 'Falacias' }, it: r => [r.t, r.d] },
    persuasion: { t: 'Persuasión y mitos', d: 'Qué se ha comprobado, con cuánta fuerza, y qué conviene dejar de repetir en los cursos.', k: 'g', g: { solida: 'Evidencia sólida', prometedora: 'Prometedora', discutida: 'En discusión', mito: 'Mitos' }, it: r => [r.t, llano(r.d).split('. ')[0] + '.'] },
    discursos: { t: 'Discursos', d: 'De Gorgias a la Crida. Qué estaba en juego, en qué fijarse y un ejercicio para robar algo de cada uno.', it: r => [r.t, r.o + '. ' + r.g, r.f] },
    citas: { t: 'Citas comprobadas', d: 'Las clásicas están cotejadas en el texto griego o latino y traducidas para este espacio. También están las falsas, para que no se te cuelen.', k: 'g', g: { 'que es': 'Qué es la palabra', estilo: 'Estilo', etica: 'Ética', ensenar: 'Enseñar', voz: 'Voz y emoción', debate: 'Debate', miedo: 'Miedo', fiesta: 'Fiesta', falsas: 'Falsas o dudosas' } },
    libros: { t: 'Libros y estudios', d: 'En formato APA 7. Los artículos se han contrastado con el registro de Crossref.', k: 'c', g: { fuentes: 'Fuentes clásicas', historia: 'Historia', manuales: 'Manuales', teoria: 'Teoría', discursos: 'Discursos', persuasion: 'Persuasión', voz: 'Voz y cuerpo', miedo: 'Miedo', ensenar: 'Enseñar y asesorar' } },
    dinamicas: { t: 'Dinámicas', d: 'Ejercicios con tiempos, consignas y preguntas de cierre. Cada uno tiene detrás un autor.', k: 'ha', g: { argumentar: 'Argumentar', estructura: 'Estructura', estilo: 'Estilo', emocion: 'Emoción y relato', voz: 'Voz y memoria', escuchar: 'Escuchar', improvisar: 'Improvisar', adaptar: 'Adaptarse', miedo: 'Miedo' }, it: r => [r.t, r.o, `${r.m} min · ${r.g} personas`] },
    talleres: { t: 'Talleres completos', d: 'Escaletas minuto a minuto. Úsalas como están o como base para las tuyas.', it: r => [r.t, r.i, `${horas(r.du)} · ${r.p}`] },
    clinica: { t: 'Clínica del orador', d: 'Qué le pasa a quien habla, por qué suele pasar y qué decirle.', k: 'z', g: { Voz: 'Voz', Cuerpo: 'Cuerpo', Miedo: 'Miedo', 'Ejecución': 'Ejecución', Estructura: 'Estructura', Contenido: 'Contenido', Ethos: 'Actitud' }, it: r => [r.t, r.q] },
    fichas: { t: 'Fichas y plantillas', d: 'Hojas para repartir o rellenar. Se descargan en Word para que las hagas tuyas.', it: r => [r.t, r.i, r.p] }
  };
  const PUBLICOS = { secundaria: 'Secundaria', universidad: 'Universidad', empresa: 'Empresa', fiesta: 'Fiesta', general: 'Público general' };
  const NIVEL = { 1: 'Empieza por aquí', 2: 'Fundamental', 3: 'De consulta', 4: 'Avanzado' };
  function horas(m) { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ' ' + r + ' min' : ''}` : `${r} min`; }

  /* ───────── Lo que guarda la persona ───────── */
  const CLAVE = 'rostra:v1';
  let A = {};
  try { A = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { A = {}; }
  const enLocal = () => { try { localStorage.setItem(CLAVE, JSON.stringify(A)); } catch { /* sin almacenamiento: se queda en memoria */ } };
  const val = (k, d = null) => A[k] && !A[k].x ? A[k].v : d;
  const claves = pre => Object.keys(A).filter(k => k.startsWith(pre) && !A[k].x);
  let nube = null, bajar = null, reloj = 0, bombeando = false, fallos = 0, buscando = false;
  const cola = new Set();
  function pon(k, v) {
    A[k] = v === null ? { x: 1, m: Date.now() } : { v, m: Date.now() };
    enLocal(); encola(k);
  }
  function encola(k) { if (window.Sincro && !window.claude) { window.Sincro.toca(); return; } cola.add(k); clearTimeout(reloj); reloj = setTimeout(bombea, 700); }
  async function bombea() {
    if (bombeando || !nube) return;
    bombeando = true;
    for (const k of [...cola]) {
      cola.delete(k);
      try { await nube.doc(k).set({ k, ...JSON.parse(JSON.stringify(A[k])) }); fallos = 0; }
      catch (e) {
        cola.add(k); fallos++;
        if (e?.code !== 'unavailable' && e?.code !== 'resource_exhausted') { nube = null; estadoNube(); }
        break;
      }
    }
    bombeando = false; estadoNube();
    if (cola.size && nube && fallos < 5) reloj = setTimeout(bombea, 1500 * (fallos + 1));
  }
  /* Junta lo de fuera con lo de aquí: de cada dato se queda el más reciente */
  function mezcla(B) {
    let cambio = false;
    for (const [k, r] of Object.entries(B || {})) {
      if (!/^(?:[a-z]:.+|foto)$/.test(k) || typeof r?.m !== 'number' || (A[k] && A[k].m >= r.m)) continue;
      A[k] = r.x ? { x: 1, m: r.m } : { v: r.v ?? null, m: r.m }; cambio = true;
    }
    if (cambio) { enLocal(); refresca(); }
    return cambio;
  }
  const enWeb = () => !!window.Sincro && !window.claude;
  function estadoNube() {
    const t = enWeb() ? (window.Sincro.cfg ? window.Sincro.texto : 'Guardado solo en este dispositivo.') : nube ? 'Guardado en tu cuenta: lo verás igual en el móvil y en el ordenador.' : buscando ? 'Buscando lo que tienes guardado en tu cuenta…' : 'Guardado en este navegador.';
    $$('[data-nube]').forEach(e => { e.textContent = t; });
  }
  let porRefrescar = false;
  function refresca() {
    const f = document.activeElement;
    if (f && main.contains(f) && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) { porRefrescar = true; return; }
    porRefrescar = false; pinta(false);
  }
  main.addEventListener('focusout', () => setTimeout(() => { if (porRefrescar) refresca(); }, 50));
  async function conecta() {
    const c = window.claude;
    if (!c?.use) {
      bajar = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } };
      $$('[data-word]').forEach(b => { b.hidden = false; });
      if (window.Sincro) { nombre = window.Sincro.cfg?.n || ''; window.Sincro.crea({ lee: () => A, mezcla, estado: estadoNube }); refresca(); }
      return;
    }
    c.use('downloads').then(d => { bajar = d; $$('[data-word]').forEach(b => { b.hidden = !d; }); }).catch(() => {});
    const deja = () => { clearTimeout(espera); buscando = false; estadoNube(); };
    buscando = true; estadoNube();
    const espera = setTimeout(deja, 10000);
    try {
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      const id = await user?.id?.();
      if (id) user.profiles?.([id]).then(ps => { const n = (ps?.[id]?.name || '').trim().split(/\s+/)[0]; if (n && n !== nombre) { nombre = n; refresca(); } }).catch(() => {});
      if (!db || !id) { deja(); return; }
      const col = db.collection('data/users/' + id);
      col.onSnapshot(s => {
        let cambio = false; const alli = new Map();
        for (const d of s.docs) {
          const r = d.data();
          if (!r?.k || typeof r.m !== 'number') continue;
          alli.set(r.k, r.m);
          if (!A[r.k] || r.m > A[r.k].m) { A[r.k] = r.x ? { x: 1, m: r.m } : { v: JSON.parse(JSON.stringify(r.v ?? null)), m: r.m }; cambio = true; }
        }
        if (!nube && !s.metadata.fromCache) {
          nube = col;
          for (const k in A) if (!(alli.get(k) >= A[k].m)) encola(k);
          deja();
        }
        if (cambio) { enLocal(); refresca(); }
      }, () => { nube = null; deja(); });
    } catch { deja(); }
  }

  /* ───────── Progreso ───────── */
  const prog = id => val('s:' + id, {});
  const cuantas = id => TAREAS.filter(([k]) => prog(id)[k]).length;
  const hecha = id => cuantas(id) === TAREAS.length;
  /* La semana que toca sale de la última en la que se ha marcado algo, no de la primera incompleta */
  const actual = () => {
    const u = D.ruta.filter(s => cuantas(s.id)).sort((a, b) => A['s:' + b.id].m - A['s:' + a.id].m)[0];
    if (u && !hecha(u.id)) return u;
    return (u && D.ruta.slice(D.ruta.indexOf(u) + 1).find(s => !hecha(s.id))) || D.ruta.find(s => !hecha(s.id)) || D.ruta[D.ruta.length - 1];
  };
  const sueltas = () => D.ruta.slice(0, D.ruta.indexOf(actual())).filter(s => !hecha(s.id) && (cuantas(s.id) || s.n === 0));
  const pendientes = () => {
    const l = sueltas(), sem = l.filter(x => x.n), cero = l.find(x => !x.n), a = sem.slice(0, 5).map(x => `<a class="n" href="#${x.id}" aria-label="Semana ${x.n}">${x.n}</a>`);
    if (!l.length) return '';
    const cola = sem.length > 5 ? `${a.join(', ')} y otras` : a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0];
    return ` Te queda algo en ${[cero && '<a href="#semana-0">el discurso cero</a>', sem.length && `la${sem.length > 1 ? 's semanas' : ' semana'} ${cola}`].filter(Boolean).join(' y en ')}.`;
  };
  const deEtapa = n => D.ruta.filter(s => s.et === n);

  /* Repaso espaciado: las preguntas de las semanas en que ya se ha marcado «Comprueba» */
  const PASOS = [1, 3, 7, 16, 35, 90];
  const cartas = () => D.ruta.filter(s => prog(s.id).comprueba).flatMap(s => s.p.map((p, i) => ({ k: `r:${s.id}:${i}`, s, p })));
  const paraHoy = () => { const h = dia(); return cartas().filter(c => { const v = val(c.k); return !v || v.d <= h; }); };

  /* ───────── Cada semana, una figura ───────── */
  const { Lienzo, Cristal, POR_SEMANA } = window.Escena;
  const grande = new Lienzo(), cristal = new Cristal();
  const hechasRuta = () => D.ruta.filter(x => x.et >= 1 && x.et <= 5 && hecha(x.id)).length;
  const formaDe = s => POR_SEMANA[s.n], ordenDe = s => [.12, .4, .62, .82, 1][cuantas(s.id)];
  const estadoDe = s => ['Por descubrir', 'Tomando forma', 'Tomando forma', 'Casi', 'Descubierta'][cuantas(s.id)];
  const figura = (f, o) => `<canvas class="figura" data-forma="${f}" data-orden="${o}" role="img" aria-label="Figura de puntos de la semana"></canvas>`;
  const chica = (f, o, t = 112) => `<canvas class="chica" data-chica="${f}" data-orden="${o}" width="${t}" height="${t}" aria-hidden="true"></canvas>`;
  const PASO_F = { idea: 'mundo', lee: 'libro', haz: 'altavoz', cantera: 'cubo', comprueba: 'orbitas' };
  function monta() {
    const g = $('canvas[data-forma]', main); if (g) { grande.en(g); grande.ir(g.dataset.forma, +g.dataset.orden); }
    $$('canvas[data-chica]', main).forEach(c => window.Escena.mini(c, c.dataset.chica, +c.dataset.orden));
    const v = $('canvas[data-cristal]', main); if (v) cristal.en(v, val('foto'), +v.dataset.cristal);
  }

  /* ───────── Piezas ───────── */
  const TRAZOS = {
    idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.400-1.600 1-2.100A6 6 0 0 0 12 3z',
    lee: 'M12 7c-2-1.500-4.500-2-8-2v13c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2V5c-3.500 0-6 .5-8 2zM12 7v13',
    haz: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21',
    cantera: 'M4 20l1-4L16 5l3 3L8 19zM13.500 7.500l3 3',
    comprueba: 'M20 12a8 8 0 1 1-2.500-5.800M20 4v4h-4',
    ok: 'M6 12.500l4 4 8-9',
    autores: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500',
    conceptos: 'M4 6h16v10H11l-4 4v-4H4zM8 11h8',
    figuras: 'M12 3l2.200 5.800L20 11l-5.800 2.200L12 19l-2.200-5.800L4 11l5.800-2.200zM19 17v4M17 19h4',
    argumentos: 'M12 4v16M8 20h8M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z',
    persuasion: 'M12 20s-7.500-4.500-7.500-10A4 4 0 0 1 12 7.500 4 4 0 0 1 19.500 10C19.500 15.500 12 20 12 20z',
    discursos: 'M4 10v4h3l6 4V6L7 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
    citas: 'M10 7c-3 .5-5 2.500-5 6v4h5v-5H7.500M19 7c-3 .5-5 2.500-5 6v4h5v-5h-2.500',
    libros: 'M5 4h4v16H5zM9 4h4v16H9zM14 5.500l3.800-1 3.700 15-3.800 1z',
    metodo: 'M12 3l7.500 3v5c0 5-3 8-7.500 10-4.500-2-7.500-5-7.500-10V6zM8.500 12l2.500 2.500 4.500-5',
    montador: 'M4 5h16v4H4zM4 11h10v4H4zM4 17h13v3H4z',
    dinamicas: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.500 11a2.500 2.500 0 1 0 0-5M2.500 19c.5-3.500 2.500-5 5.500-5s5 1.500 5.500 5M16 14c3 0 5 1.500 5.500 5',
    talleres: 'M5 6h14v14H5zM5 10h14M9 3.500V7M15 3.500V7',
    clinica: 'M4 12h4l2-5 4 10 2-5h4',
    fichas: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6'
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAZOS[n]}"/></svg>`;
  const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z"/></svg>';
  const estrella = id => `<button type="button" class="estrella" data-act="fav" data-id="${id}" aria-pressed="${!!val('f:' + id)}" aria-label="Guardar en favoritos">${ICONO}</button>`;
  /* Lo que se abre y se cierra recuerda cómo lo dejaste */
  const AB = {};
  const pliega = (k, def, cab, dentro, cl = '') => `<details class="pliega ${cl}" ${k ? `data-gr="${k}"` : ''} ${(k ? AB[k] ?? def : def) ? 'open' : ''}><summary>${cab}</summary><div>${dentro}</div></details>`;
  const nota = (id, t = 'Mis notas') => { const v = val('n:' + id, ''); return pliega('nota-' + id, !!v, `${v ? t : 'Añadir una nota'}`, `<label class="oculto" for="nota-${id}">${t}</label><textarea id="nota-${id}" data-nota="${id}" rows="5" placeholder="Lo que quieras recordar o probar">${esc(v)}</textarea><p class="estado" data-nube></p>`, 'nota'); };
  const relac = (ids, t = 'Sigue por aquí') => { const l = (ids || []).map(i => IDX.get(i)).filter(Boolean); return l.length ? `<h3>${t}</h3><ul class="rel">${l.map(r => `<li><a href="#${r.id}">${esc(r.tipo === 'semana' ? `Semana ${r.n}: ${r.t}` : llano(r.t))}</a></li>`).join('')}</ul>` : ''; };
  const semanasDe = id => { const l = [...new Set([...(ENTRAN.get(id) || []), ...(IDX.get(id)?.r || [])])].map(i => IDX.get(i)).filter(r => r?.tipo === 'semana').sort((a, b) => a.n - b.n); return l.length ? `<h3>En tu ruta</h3><ul class="rel">${l.map(s => `<li><a href="#${s.id}">Semana ${s.n}: ${esc(s.t)}</a></li>`).join('')}</ul>` : ''; };
  const volver = v => `<a class="volver" href="#${v}">← ${esc((COLS[v] || {}).t || { ruta: 'Ruta', cantera: 'Cantera', biblioteca: 'Biblioteca', montador: 'Montador', cuaderno: 'Cuaderno' }[v])}</a>`;
  const bajarBot = id => `<div class="botones"><button type="button" class="boton" data-act="word" data-word data-id="${id}" ${bajar ? '' : 'hidden'}>Descargar en Word</button><button type="button" class="boton sec" data-act="copiar" data-id="${id}">Copiar el texto</button></div>`;
  const avisa = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(avisa.r); avisa.r = setTimeout(() => a.classList.remove('ver'), 2600); };
  const refer = r => `${fmt(r.a)} (${esc(r.y)}). ${r.art ? fmt(r.t) : `<em>${fmt(r.t)}</em>`}${/[?!]\*?$/.test(r.t) ? '' : '.'} ${fmt(r.p)}${r.doi ? ` <a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">https://doi.org/${esc(r.doi)}</a>` : ''}`;

  const LEIDO = { entero: 'Leído entero', resumen: 'Resumen leído' };
  const leido = b => b.doi && b.art ? `<span class="sello${b.le ? ' solida' : ''}">${LEIDO[b.le] || 'Solo la referencia'}</span>` : '';

  /* ───────── Vistas ───────── */
  const V = {};

  const PASOS_SEM = [['idea', 'Idea', ''], ['lee', 'Lee', 'Los pasajes de la semana'], ['haz', 'Habla', 'Un ejercicio que se graba'], ['cantera', 'Crea', 'Algo para tus talleres'], ['comprueba', 'Repasa', 'Unas preguntas rápidas']];
  let nombre = '', vista = null;
  const avance = () => { const t = D.ruta.reduce((a, s) => a + cuantas(s.id), 0); return t / (D.ruta.length * TAREAS.length); };
  const dominadas = () => claves('r:').filter(k => (val(k)?.c ?? -1) >= 2).length;
  const largo = t => t.length > 24 ? 'largo' : '';
  const cejaDe = s => s.et >= 1 && s.et <= 5 ? `Semana ${s.n} de 40 · ${ETAPAS[s.et - 1].corto}` : s.n ? 'Semana 41 · Final' : 'Punto de partida';
  V.ruta = () => {
    const mia = actual(), s = IDX.get(vista) || mia, n = cuantas(s.id), hoy = paraHoy().length, p = prog(mia.id), fin = D.ruta.every(x => hecha(x.id)), otra = s !== mia, a = avance();
    const frase = a >= 1 ? 'Aquí estás' : a > .75 ? 'Casi transparente' : a > .5 ? 'Ya se te reconoce' : a > .25 ? 'Se adivina quién eres' : a > 0 ? 'Empiezas a asomar' : 'Todavía no se te ve';
    const datos = [[hechasRuta(), 'figuras descubiertas de 40'], [grabaciones().length, 'grabaciones puntuadas'], [dominadas(), 'preguntas que ya te sabes'], [claves('n:').filter(k => val(k).trim()).length + claves('a:').length, 'notas y hallazgos tuyos']].filter(([x], i) => x || !i);
    const rec = claves('n:').filter(k => val(k).trim().length > 12).sort((x, y) => A[x].m - A[y].m)[0];
    return `<section class="cap heroe"><div class="heroe-in"><div class="escena">${figura(formaDe(s), ordenDe(s))}<p class="estado-f">${estadoDe(s)}</p></div>
      <div class="dicho"><p class="ceja">${!otra && nombre ? `Hola, ${esc(nombre)}. ` : ''}${cejaDe(s)}</p><h1 class="${largo(s.t)}">${fin && !otra ? 'Has llegado al final' : esc(s.t)}</h1><p class="pregunta">${fin && !otra ? 'Compara los dos vídeos. Lo siguiente es enseñar.' : s.n ? fmt(s.q) : 'Graba cinco minutos antes de estudiar nada. Ese vídeo será la prueba de todo lo que cambies.'}</p>
      <div class="botones"><a class="boton" href="#${fin && !otra ? 'montador' : s.id}">${fin && !otra ? 'Montar un taller' : otra ? (s.n >= 1 && s.n <= 40 ? `Abrir la semana ${s.n}` : 'Abrir') : n ? 'Seguir' : 'Empezar'}</a>${otra ? '<button type="button" class="boton sec" data-act="mira" data-id="">Volver a la mía</button>' : hoy ? `<a class="boton sec" href="#repaso">Repasar ${plural(hoy, 'pregunta', 'preguntas')}</a>` : ''}</div></div></div>
      <div class="fila-f" role="group" aria-label="Las figuras de cada semana">${D.ruta.map(x => `<button type="button" id="ver-${x.n}" data-act="mira" data-id="${x.id}" ${x === s ? 'aria-current="true"' : ''} aria-label="${x.n >= 1 && x.n <= 40 ? `Semana ${x.n}: ` : ''}${esc(x.t)}. ${estadoDe(x)}">${chica(formaDe(x), ordenDe(x), 104)}<span>${x.n === 0 ? 'Inicio' : x.n === 41 ? 'Final' : x.n}</span></button>`).join('')}</div></section>
      ${enWeb() && !window.Sincro.cfg ? '<div class="pag" style="padding-bottom:0"><p class="ejemplo" style="max-width:none;margin:0">Tu avance se guarda solo en este dispositivo. <a href="#cuaderno">Une el móvil y el ordenador</a>.</p></div>' : ''}
      <div class="pag"><section class="tramo"><h2>${n && !otra ? 'Lo que toca ahora' : 'Cada semana, cuatro pasos'}</h2><ul class="fichero">${PASOS_SEM.slice(1).map(([k, t, d]) => `<li><a href="#${mia.id}" data-paso="${k}"><b>${t}</b><small>${d}</small><i>${p[k] ? 'Hecho' : 'Abrir'}</i></a></li>`).join('')}</ul>${sueltas().length ? `<p class="meta">${pendientes()}</p>` : ''}</section></div>
      <section class="tu"><div class="tu-foto"><canvas data-cristal="${(1 - a) ** 1.200}" role="img" aria-label="Retrato tras un cristal acanalado que se aclara al avanzar"></canvas><div class="tu-pie"><h2>${frase}</h2><p>${a >= 1 ? 'El cristal ya está limpio.' : 'Cada paso que terminas aclara un poco el cristal.'}</p>
        <button type="button" class="boton claro" data-act="pon-foto">${val('foto') ? 'Cambiar la foto' : 'Poner mi foto detrás'}</button>${val('foto') ? '<button type="button" class="boton-texto" data-act="sin-foto">Quitarla</button>' : ''}</div></div>
        <div class="tu-datos"><dl>${datos.map(([x, t]) => `<div><dd>${x}</dd><dt>${t}</dt></div>`).join('')}</dl>${rec ? `<blockquote><p>«${esc(val(rec).slice(0, 180))}${val(rec).length > 180 ? '…' : ''}»</p><a href="#${rec.slice(2)}">Lo escribiste en ${esc(llano(IDX.get(rec.slice(2))?.t || 'tu cuaderno'))}</a></blockquote>` : ''}</div></section>
      <div class="pag"><h2 class="aparte">El mapa entero</h2>
      ${ETAPAS.map(e => { const l = deEtapa(e.n), h = l.filter(x => hecha(x.id)).length; return pliega('et-' + e.n, mia.et === e.n || (!mia.et && e.n === 1), `<span class="et-t"><b>${e.t}</b><small>${h ? `${h} de 8 descubiertas` : `Semanas ${l[0].n} a ${l[7].n}`}</small></span>`, `<p>${e.d}</p><ol class="galeria">${l.map(tarjeta).join('')}</ol>`, 'etapa'); }).join('')}
      ${pliega('et-0', false, '<span class="et-t"><b>El principio y el final</b><small>El mismo discurso, antes y después</small></span>', `<ol class="galeria">${[D.ruta[0], D.ruta[D.ruta.length - 1]].map(tarjeta).join('')}</ol>`, 'etapa')}</div>`;
  };
  const tarjeta = s => `<li><a href="#${s.id}"><span class="cuadro">${chica(formaDe(s), ordenDe(s), 220)}<em>${s.n >= 1 && s.n <= 40 ? s.n : ''}</em></span><b>${esc(s.t)}</b><small>${esc(s.s)}</small></a></li>`;
  /* Al terminar una semana, su figura se completa a pantalla entera */
  function logro(s) {
    const d = document.createElement('dialog'), sig = D.ruta[D.ruta.indexOf(s) + 1], L = new Lienzo(), num = s.n >= 1 && s.n <= 40;
    d.id = 'logro'; d.setAttribute('aria-label', 'Semana terminada');
    d.innerHTML = `<canvas class="figura"></canvas><div class="dicho"><p class="ceja">${num ? `${hechasRuta()} de 40 descubiertas` : s.n ? 'Fin de la ruta' : 'Ya tienes tu punto de partida'}</p><h2>${esc(s.t)}</h2><p class="pregunta">${s.n === 0 ? 'Guarda bien ese vídeo. Dentro de cuarenta semanas lo vas a querer ver.' : sig ? `Siguiente por descubrir: ${esc(sig.t)}.` : 'Se te oye, y se te ve.'}</p><div class="botones">${sig ? `<a class="boton" href="#${sig.id}">Seguir</a>` : '<a class="boton" href="#ruta">Ver el mapa</a>'}<button type="button" class="boton sec">Cerrar</button></div></div>`;
    document.body.append(d); d.showModal(); L.en($('canvas', d)); L.ir(formaDe(s), 0); setTimeout(() => L.ir(formaDe(s), 1), 350);
    d.addEventListener('click', e => { if (e.target.closest('a,button')) d.close(); }); d.addEventListener('close', () => d.remove());
  }

  /* Cada lectura con su puerta: enlaces abiertos o búsqueda en bibliotecas */
  const enBiblio = q => `https://search.worldcat.org/search?q=${encodeURIComponent(q)}`;
  const acceso = ([t, u]) => t !== 'B' ? `<a class="abre" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`
    : u.startsWith('10.') ? `<a class="abre pide" href="https://doi.org/${esc(u)}" target="_blank" rel="noopener">Ficha del artículo</a>` : `<a class="abre pide" href="${esc(enBiblio(u))}" target="_blank" rel="noopener">Buscar en bibliotecas</a>`;
  const lecturas = (l = [], a = []) => `<ul class="claves">${l.map((x, i) => `<li>${fmt(x)}${a[i]?.length ? `<span class="puertas">${a[i].map(acceso).join('')}</span>` : ''}</li>`).join('')}</ul>`;
  const CONSEGUIR = `<p>Lo imprescindible se abre gratis. Muchas traducciones son antiguas: sirven para entender y para el ejercicio, pero no cites palabras exactas de ellas sin comprobarlas.</p><ul>
    <li><b>Tu universidad.</b> Con tu usuario puedes abrir muchos de los artículos marcados como «Ficha del artículo» y sacar los libros. Lo que no tengan, pídelo por préstamo interbibliotecario.</li>
    <li><b>La biblioteca pública.</b> El carné sirve también para eBiblio, el préstamo gratuito de libros electrónicos.</li>
    <li><b>Quien lo escribió.</b> Un correo de dos líneas pidiendo el artículo suele funcionar.</li>
    <li><b>Si compras uno,</b> la <em>Retórica</em> de Aristóteles en bolsillo (Alianza). Si compras dos, <em>El imperio retórico</em> de Perelman.</li></ul>`;

  /* La semana se recorre paso a paso: un solo paso a la vista */
  let paso = {};
  const pasoDe = id => paso[id] || (cuantas(id) ? (TAREAS.find(([k]) => !prog(id)[k]) || ['idea'])[0] : 'idea');
  V.semana = s => {
    const et = ETAPAS.find(e => e.n === s.et), p = prog(s.id), i = D.ruta.indexOf(s), ant = D.ruta[i - 1], sig = D.ruta[i + 1], ya = pasoDe(s.id);
    const li = a => `<ul class="claves">${a.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`;
    const DENTRO = {
      idea: () => `${ps(s.d)}<h2>Quédate con esto</h2>${li(s.k)}${relac(s.r, 'Para tirar del hilo')}`,
      lee: () => `<h2>Lo imprescindible</h2>${lecturas(s.l2, s.a2)}${s.l4 ? `<h2>Si tienes más tiempo</h2>${lecturas(s.l4, s.a4)}` : ''}${pliega('conseguir', false, 'Cómo conseguir lo que no está abierto', CONSEGUIR)}`,
      haz: () => `<h2>El ejercicio</h2><p class="grande">${fmt(s.h)}</p><div class="botones"><a class="boton sec" href="#grabaciones" data-grab="${s.id}">Puntuar la grabación</a></div>`,
      cantera: () => `<h2>Para tus talleres</h2><p class="grande">${fmt(s.c)}</p>${relac(s.x, 'Te puede servir')}`,
      comprueba: () => `<h2>¿Te acuerdas?</h2><p>Contesta en voz alta y después abre la respuesta. Al terminar, estas preguntas volverán de vez en cuando.</p>${s.p.map((q, j) => pliega(`q-${s.id}-${j}`, false, fmt(q.q), `<p>${fmt(q.a)}</p>`, 'preg')).join('')}`
    };
    const k = PASOS_SEM.findIndex(x => x[0] === ya), sigue = PASOS_SEM[k + 1];
    const pie = ya === 'idea' ? `<button type="button" class="boton" data-act="paso" data-id="${s.id}" data-k="lee">Seguir con las lecturas</button>`
      : p[ya] ? `${sigue ? `<button type="button" class="boton" data-act="paso" data-id="${s.id}" data-k="${sigue[0]}">Siguiente paso</button>` : sig ? `<a class="boton" href="#${sig.id}">Ir a la siguiente semana</a>` : ''}<button type="button" class="boton-texto" data-act="deshecho" data-id="${s.id}" data-k="${ya}">Marcar como no hecho</button>`
      : `<button type="button" class="boton" data-act="hecho" data-id="${s.id}" data-k="${ya}">${ic('ok')}Hecho</button>${sigue ? `<button type="button" class="boton sec" data-act="paso" data-id="${s.id}" data-k="${sigue[0]}">Lo dejo para luego</button>` : ''}`;
    return `<section class="cap sem"><div class="sem-in"><a class="volver" href="#ruta">← Ruta</a>${figura(formaDe(s), ordenDe(s))}
      <p class="ceja">${cejaDe(s)}</p><h1 class="${largo(s.t)}">${esc(s.t)}</h1><p class="pregunta">${fmt(s.q)}</p>
      <nav class="tramos" aria-label="Pasos de la semana">${PASOS_SEM.map(([c, t]) => `<button type="button" data-act="paso" data-id="${s.id}" data-k="${c}" ${c === ya ? 'aria-current="step"' : ''}>${chica(PASO_F[c], p[c] || c === ya || c === 'idea' ? 1 : .4, 104)}<span>${t}${p[c] ? ' ✓<span class="oculto"> (hecho)</span>' : ''}</span></button>`).join('')}</nav></div></section>
      <div class="pag estrecha">
      <article class="cuerpo hojita" id="paso-ahora" tabindex="-1">${DENTRO[ya]()}<div class="botones pie">${pie}</div></article>
      ${nota(s.id, 'Mis notas de la semana')}
      <nav class="nav-sem" aria-label="Semanas">${ant ? `<a class="volver" href="#${ant.id}">← ${esc(ant.t)}</a>` : '<span></span>'}${sig ? `<a class="volver" href="#${sig.id}">${esc(sig.t)} →</a>` : ''}</nav></div>`;
  };

  /* Carpetas: asoman tres tarjetas de verdad de lo que hay dentro */
  const ASOMA = { autores: ['Aristóteles', 'Quintiliano', 'Clara Campoamor'], metodo: ['Cotejado', 'Resumido', 'Por mirar'], montador: ['Bienvenida, 10 min', 'Dinámica, 30 min', 'Cierre, 5 min'] };
  const puerta = (v, t, d, n) => { const l = D[v] || [], c = ASOMA[v] || [0, 1, 2].map(i => l[Math.floor((i * .37 + .05) * l.length)]).filter(Boolean).map(x => llano(x.t)); return `<li><a class="carpeta" href="#${v}" title="${esc(llano(d))}"><span class="lomo"></span>${c.map((x, i) => `<span class="hoja-c h${i + 1}">${esc(x)}</span>`).join('')}<span class="tapa"><b>${t}</b>${n != null ? `<i>${n}</i>` : ''}</span></a></li>`; };
  const vigila = () => { if (!matchMedia('(hover: none)').matches) return; const o = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('abierta', e.isIntersecting)), { rootMargin: '-34% 0px -34% 0px', threshold: .5 }); $$('.carpeta', main).forEach(c => o.observe(c)); };
  V.biblioteca = () => `<div class="pag"><header class="cab"><h1>Biblioteca</h1><p>Todo lo que puedes consultar. Si buscas algo concreto, usa la lupa.</p></header>
    <ul class="carpetas">${['autores', 'conceptos', 'figuras', 'argumentos', 'persuasion', 'discursos', 'citas', 'libros'].map(v => puerta(v, COLS[v].t, COLS[v].d, D[v].length)).join('')}${puerta('metodo', 'Cómo se ha comprobado', 'Qué está cotejado, qué viene de resúmenes y qué deberías mirar tú antes de citarlo.')}</ul></div>`;
  const CLIENTES = [
    { t: 'Un instituto o un colegio', d: 'Si te piden una charla suelta, propón sesiones seguidas: a hablar se aprende repitiendo, y en una hora solo da tiempo a pasarlo bien.', r: ['tal-club-debate-instituto', 'fic-seis-partes', 'fic-progymnasmata', 'semana-38'], p: 'secundaria' },
    { t: 'Una universidad o un club de debate', d: 'Oradores ya tienen. Pregunta quién les corrige y cómo: ahí suele estar el hueco.', r: ['tal-programa-formadores', 'fic-protocolo-de-correccion', 'fic-rubrica-general', 'fic-carga-de-la-prueba', 'semana-36'], p: 'universidad' },
    { t: 'Un empresario o un equipo directivo', d: 'Empieza por el encargo: qué tiene que cambiar cuando termine de hablar y quién puede cambiarlo.', r: ['fic-ficha-de-encargo', 'tal-equipo-directivo', 'tal-asesoria-directivo', 'tal-relato', 'fic-conclusion-primero', 'semana-39'], p: 'empresa' },
    { t: 'Una fallera mayor', d: 'El protocolo de su comisión va antes que tu estilo. Pregunta orden del acto, lengua y duración antes de escribir una línea.', r: ['tal-fallera-mayor', 'fic-exaltacion', 'exaltacion', 'mantenedor', 'semana-40'], p: 'fiesta' },
    { t: 'Gente que quiere hablar sin miedo', d: 'Grupos pequeños y muchos turnos. Que todos hayan hablado antes del minuto diez.', r: ['tal-perder-el-miedo', 'tal-dos-horas-publico', 'tal-sin-papeles', 'fic-voz', 'semana-34'], p: 'general' }
  ];
  V.cantera = () => `<div class="pag"><header class="cab"><h1>Cantera</h1><p>Material para dar clase. Cógelo, cámbialo y ponle tu nombre.</p></header>
    <ul class="carpetas">${puerta('montador', 'Montador de talleres', 'Junta dinámicas, ajusta los minutos y descarga la escaleta en Word con las instrucciones de cada ejercicio.', claves('t:').length || null)}${['dinamicas', 'talleres', 'clinica', 'fichas'].map(v => puerta(v, COLS[v].t, COLS[v].d, D[v].length)).join('')}</ul>
    <section><h2 class="aparte">Según quién te llame</h2>${CLIENTES.map((c, i) => pliega('cli-' + i, false, `<span class="et-t"><b>${c.t}</b></span>`, `<p>${c.d}</p><ul class="rel">${c.r.map(i => IDX.get(i)).map(r => `<li><a href="#${r.id}">${r.tipo === 'semana' ? `Semana ${r.n}: ` : ''}${esc(llano(r.t))}</a></li>`).join('')}<li><a href="#dinamicas" data-pub="${c.p}">${D.dinamicas.filter(x => x.p.includes(c.p)).length} dinámicas</a></li></ul>`, 'etapa')).join('')}</section></div>`;

  /* Listas con filtro */
  const F = {};
  V.lista = v => {
    const c = COLS[v], f = F[v] ||= { q: '', g: '', p: '', n: '' };
    const chips = (nombre, op, sel) => `<div class="chips" role="group" aria-label="${nombre}">${Object.entries(op).map(([k, t]) => `<button type="button" class="chip" data-act="chip" data-v="${v}" data-f="${nombre}" data-k="${esc(k)}" aria-pressed="${sel === k}">${t}</button>`).join('')}</div>`;
    return `<div class="pag">${volver(SECCION[D[v][0].tipo])}<header class="cab"><h1>${c.t}</h1><p>${c.d}</p></header>
      <div class="filtros">${D[v].length > 20 ? `<label class="oculto" for="q-${v}">Filtrar</label><input id="q-${v}" type="search" data-filtro="${v}" placeholder="Filtrar por palabra" value="${esc(f.q)}" autocomplete="off">` : ''}${v === 'dinamicas' ? chips('p', PUBLICOS, f.p) : ''}${v === 'libros' ? chips('n', NIVEL, f.n) : ''}</div>
      <div id="res-${v}">${resultados(v)}</div></div>`;
  };
  function resultados(v) {
    const c = COLS[v], f = F[v], q = norm(f.q).trim().split(/\s+/).filter(Boolean);
    const l = D[v].filter(r => (!f.g || r[c.k] === f.g) && (!f.p || r.p.includes(f.p)) && (!f.n || String(r.n) === f.n) && q.every(w => texto(r).includes(w)));
    if (!l.length) return '<p class="cuenta">Nada con ese filtro. Prueba con otra palabra o quita un filtro.</p>';
    const pinta1 = r => v === 'citas' ? citaLi(r) : v === 'libros' ? `<li><p>${refer(r)}</p>${r.d ? `<p class="por">${fmt(r.d)}</p>` : ''}<p class="por">${NIVEL[r.n] || ''} <a href="#${r.id}">Notas</a> ${leido(r)}</p></li>`
      : (([t, d, m]) => `<li><a class="item" href="#${r.id}"><b>${esc(llano(t))}</b>${m ? `<span>${v === 'conceptos' ? `<em class="org">${fmt(m)}</em>` : esc(llano(m))}</span>` : ''}<span>${esc(llano(d))}</span></a></li>`)(c.it(r));
    const env = x => v === 'citas' ? `<ul class="citas">${x}</ul>` : v === 'libros' ? `<ul class="libros">${x}</ul>` : `<ul class="lista">${x}</ul>`;
    const cuenta = `<p class="cuenta">${l.length === D[v].length ? '' : `${l.length} de ${D[v].length}`}</p>`;
    if (!c.g || f.g) return cuenta + env(l.map(pinta1).join(''));
    const filtrado = q.length || f.p || f.n;
    return cuenta + Object.entries(c.g).map(([k, t]) => { const g = l.filter(r => r[c.k] === k); return g.length ? pliega(filtrado ? '' : `${v}-${k}`, !!filtrado, `<span class="et-t"><b>${t}</b><small>${g.length}</small></span>`, env(g.map(pinta1).join('')), 'etapa grupo') : ''; }).join('');
  }
  const ESTADO = { original: 'Cotejada en el original', referencia: 'Idea resumida, con su pasaje', conocida: 'Cita muy conocida, sin cotejar aquí', falsa: 'Falsa o sin fuente', matiz: 'Con matiz' };
  const citaLi = r => `<li><p class="cita-grande">${entre(r)}</p><p class="fuente">${fmt(r.a)}. ${fmt(r.s || '')} <span class="sello${r.v === 'original' ? ' solida' : r.v === 'falsa' ? ' mito' : ''}">${ESTADO[r.v]}</span></p><p class="fuente"><a href="#${r.id}">Original y uso</a></p></li>`;

  /* Fichas de la biblioteca */
  const cabecera = (r, extra = '', sub = '') => `${volver(LISTA_DE[r.tipo])}<header class="cab"><div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between"><h1>${esc(llano(r.t))}</h1>${estrella(r.id)}</div>${sub}${extra}</header>`;
  const sinSem = r => (r.r || []).filter(i => IDX.get(i)?.tipo !== 'semana');
  const lateral = r => `<aside class="lado">${relac(sinSem(r))}${semanasDe(r.id)}${nota(r.id)}</aside>`;
  const marco = (cab, cuerpo, lado) => `<div class="pag">${cab}<div class="dos"><article class="cuerpo">${cuerpo}</article>${lado}</div></div>`;

  V.autor = r => {
    const citas = D.citas.filter(c => c.r?.includes(r.id) || norm(c.a) === norm(r.t)), libros = D.libros.filter(b => b.r?.includes(r.id));
    return marco(cabecera(r, `<p class="cita-grande">${fmt(r.i)}</p>`, `<p class="meta">${r.o ? `<span class="original">${fmt(r.o)}</span>. ` : ''}${fmt(r.f)}</p>`),
      `${ps(r.d)}${r.k ? `<h2>Ideas que te llevas</h2><ul class="claves">${r.k.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>` : ''}${r.w ? `<h2>Obras</h2><p>${fmt(r.w)}</p>` : ''}${r.l ? `<h2>Por dónde empezar</h2><p>${fmt(r.l)}</p>` : ''}${r.u ? `<h2>Para qué te sirve</h2><p>${fmt(r.u)}</p>` : ''}
      ${citas.length ? `<h2>En sus palabras</h2><ul class="claves">${citas.slice(0, 5).map(c => `<li>${entre(c)} (<a href="#${c.id}">${fmt(c.s)}</a>).</li>`).join('')}</ul>` : ''}
      ${libros.length ? `<h2>Para leer</h2><ul class="libros">${libros.map(b => `<li><p>${refer(b)}</p></li>`).join('')}</ul>` : ''}`, lateral(r));
  };
  V.concepto = r => marco(cabecera(r, '', `<p class="meta">${r.o ? `<span class="original">${fmt(r.o)}</span>. ` : ''}${COLS.conceptos.g[r.c]}</p>`),
    `<p>${fmt(r.d)}</p>${r.e ? `<h2>Por ejemplo</h2><div class="ejemplo"><p>${fmt(r.e)}</p></div>` : ''}${r.a ? `<h2>Cuidado</h2><p>${fmt(r.a)}</p>` : ''}${r.s ? `<h2>Dónde está</h2><p>${fmt(r.s)}</p>` : ''}`, lateral(r));
  V.figura = r => marco(cabecera(r, '', `<p class="meta">${r.o ? `<span class="original">${fmt(r.o)}</span>. ` : ''}${COLS.figuras.g[r.c]}</p>`),
    `<p>${fmt(r.d)}</p><p class="cita-grande">${fmt(r.e)}</p>${r.u ? `<h2>Cuándo usarla</h2><p>${fmt(r.u)}</p>` : ''}${r.a ? `<h2>Cuándo no</h2><p>${fmt(r.a)}</p>` : ''}${r.s ? `<h2>Dónde está</h2><p>${fmt(r.s)}</p>` : ''}`, lateral(r));
  V.argumento = r => marco(cabecera(r, '', `<p class="meta">${r.o ? `<span class="original">${fmt(r.o)}</span>. ` : ''}${r.c === 'falacia' ? 'Falacia' : 'Esquema de argumento'}</p>`),
    `<p>${fmt(r.d)}</p>${r.e ? `<h2>Suena así</h2><div class="ejemplo"><p>${fmt(r.e)}</p></div>` : ''}${r.q ? `<h2>Preguntas que lo ponen a prueba</h2><ul class="claves">${r.q.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>` : ''}${r.h ? `<h2>Cómo responder</h2><p>${fmt(r.h)}</p>` : ''}${r.n ? `<h2>Matiz</h2><p>${fmt(r.n)}</p>` : ''}${r.u ? `<h2>Consejo de uso</h2><p>${fmt(r.u)}</p>` : ''}${r.s ? `<h2>Dónde está</h2><p>${fmt(r.s)}</p>` : ''}`, lateral(r));
  V.persuasion = r => marco(cabecera(r, '', `<p><span class="sello ${r.g}">${COLS.persuasion.g[r.g].replace('Mitos', 'Mito')}</span></p>`),
    `<p>${fmt(r.d)}</p>${r.v ? `<h2>Lo que sí se puede decir</h2><p>${fmt(r.v)}</p>` : ''}${r.u ? `<h2>En la práctica</h2><p>${fmt(r.u)}</p>` : ''}${r.b ? `<h2>Estudios</h2><ul class="libros">${r.b.map(b => IDX.get(b)).filter(Boolean).map(b => `<li><p>${refer(b)} ${leido(b)}</p></li>`).join('')}</ul><p class="meta" style="margin-top:10px">El sello dice hasta dónde se ha leído cada estudio para escribir esta ficha. <a href="#metodo">Cómo se ha comprobado</a></p>` : ''}`, lateral(r));
  V.discurso = r => marco(cabecera(r, '', `<p class="meta">${fmt(r.o)}. ${fmt(r.f)}. ${fmt(r.g)}.</p>`),
    `<p>${fmt(r.d)}</p><h2>Fíjate en esto</h2><ul class="claves">${r.k.map(x => `<li>${fmt(x)}</li>`).join('')}</ul><h2>Llévate algo</h2><p>${fmt(r.h)}</p>${r.l ? `<h2>Dónde leerlo</h2><p>${fmt(r.l)}${r.w ? ` <a href="${esc(r.w)}" target="_blank" rel="noopener">Abrir el texto</a>` : ''}</p>` : ''}`, lateral(r));
  V.cita = r => marco(`${volver('citas')}<header class="cab"><div style="display:flex;gap:10px;justify-content:space-between;align-items:flex-start"><h1 class="cita-grande">${entre(r)}</h1>${estrella(r.id)}</div></header>`,
    `<p><b>${fmt(r.a)}</b>. ${fmt(r.s || '')}</p><p><span class="sello${r.v === 'original' ? ' solida' : r.v === 'falsa' ? ' mito' : ''}">${ESTADO[r.v]}</span></p>${r.o ? `<h2>En el original</h2><p class="original">${esc(r.o)}</p>` : ''}<h2>${r.v === 'falsa' ? 'Qué se sabe' : 'Cuándo usarla'}</h2><p>${fmt(r.u)}</p><div class="botones"><button type="button" class="boton sec" data-act="copiar" data-id="${r.id}">Copiar la cita</button></div>`, lateral(r));
  V.libro = r => marco(cabecera(r, '', `<p class="meta">${NIVEL[r.n]}. ${COLS.libros.g[r.c]}.</p>`), `<p>${refer(r)}</p>${r.d ? `<p>${fmt(r.d)}</p>` : ''}${leido(r) ? `<p>${leido(r)}</p>` : ''}<div class="botones">${r.oa ? `<a class="boton" href="${esc(r.oa)}" target="_blank" rel="noopener">Leer gratis</a>` : `<a class="boton" href="${esc(enBiblio(llano(r.t) + ' ' + llano(r.a).split(',')[0]))}" target="_blank" rel="noopener">Buscar en bibliotecas</a>`}<button type="button" class="boton sec" data-act="copiar" data-id="${r.id}">Copiar la referencia</button></div>${r.oa && !r.doi ? '<p class="meta">La copia abierta puede ser otra traducción u otra edición.</p>' : ''}`, lateral(r));

  /* Fichas de la cantera */
  V.dinamica = r => marco(cabecera(r, `<p class="cita-grande">${fmt(r.o)}</p>`),
    `<dl class="dato"><dt>Tiempo</dt><dd>${r.m} minutos</dd><dt>Grupo</dt><dd>${esc(r.g)} personas</dd><dt>Nivel</dt><dd>${esc(r.v)}</dd><dt>Para</dt><dd>${r.p.map(x => PUBLICOS[x]).join(', ')}</dd>${r.ma ? `<dt>Hace falta</dt><dd>${fmt(r.ma)}</dd>` : ''}</dl>
     <h2>Paso a paso</h2><ol class="pasos">${r.s.map(x => `<li><span>${fmt(x)}</span></li>`).join('')}</ol>${r.pr ? `<h2>Para cerrar, pregunta</h2><ul class="claves">${r.pr.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>` : ''}${r.va ? `<h2>Otra versión</h2><p>${fmt(r.va)}</p>` : ''}<h2>De dónde viene</h2><p>${fmt(r.ra)}</p>`,
    `<aside class="lado"><button type="button" class="boton" data-act="a-taller" data-id="${r.id}">Añadir a un taller mío</button>${bajarBot(r.id)}${relac(sinSem(r))}${semanasDe(r.id)}${nota(r.id, 'Cómo me fue')}</aside>`);
  const tira = b => { const t = b.reduce((s, x) => s + (+x.m || 0), 0) || 1; return `<div class="tiempo" aria-hidden="true">${b.filter(x => +x.m).map(x => `<i style="width:calc(${(+x.m / t * 100).toFixed(2)}% - 2px)" title="${esc(x.t)}"></i>`).join('')}</div>`; };
  const bloqueLi = x => x.h ? `<li class="sesion"><h3>${esc(x.h)}</h3></li>` : `<li><span class="min">${x.m}<small>min</small></span><span><b>${x.x && IDX.get(x.x) ? `<a href="#${x.x}">${esc(x.t)}</a>` : esc(x.t)}</b>${x.d ? `<p>${fmt(x.d)}</p>` : ''}</span></li>`;
  V.taller = r => marco(cabecera(r, `<p class="cita-grande">${fmt(r.i)}</p>`, `<p class="meta">${horas(r.du)}. ${fmt(r.p)}.</p>`),
    `<h2>Al terminar sabrán</h2><ul class="claves">${r.ob.map(x => `<li>${fmt(x)}</li>`).join('')}</ul><h2>Necesitas</h2><p>${fmt(r.ne)}</p><h2>Minuto a minuto</h2>${tira(r.b)}<ol class="bloques">${r.b.map(bloqueLi).join('')}</ol><h2>Cómo saber si ha servido</h2><p>${fmt(r.ev)}</p><h2>Ajustes</h2><ul class="claves">${r.aj.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`,
    `<aside class="lado"><button type="button" class="boton" data-act="base" data-id="${r.id}">Usar como base</button>${bajarBot(r.id)}${relac(sinSem(r))}${semanasDe(r.id)}${nota(r.id, 'Cómo me fue')}</aside>`);
  V.clinica = r => marco(cabecera(r, `<p class="cita-grande">${fmt(r.q)}</p>`),
    `<h2>Por qué suele pasar</h2><p>${fmt(r.c)}</p><h2>Qué hacer</h2><ul class="claves">${r.h.map(x => `<li>${fmt(x)}</li>`).join('')}</ul><h2>Qué decirle</h2><div class="ejemplo"><p>${fmt(r.f)}</p></div>${r.n ? `<h2>Ojo</h2><p>${fmt(r.n)}</p>` : ''}`, lateral(r));
  const hojaHTML = b => {
    let h = '', ul = false, tb = null;
    const cierra = () => { if (ul) { h += '</ul>'; ul = false; } if (tb) { const [c, ...f] = tb; h += `<table class="stack"><thead><tr>${c.map(x => `<th>${fmt(x)}</th>`).join('')}</tr></thead><tbody>${f.map(r => `<tr>${r.map((x, i) => `<td data-l="${esc(llano(c[i] || ''))}">${fmt(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; tb = null; } };
    for (const x of b) {
      if (x.startsWith('|')) { if (ul) cierra(); (tb ||= []).push(x.slice(1).split('|').map(s => s.trim())); continue; }
      if (x.startsWith('- ')) { if (tb) cierra(); if (!ul) { h += '<ul>'; ul = true; } h += `<li>${fmt(x.slice(2))}</li>`; continue; }
      cierra();
      h += x.startsWith('# ') ? `<h2>${fmt(x.slice(2))}</h2>` : x.startsWith('_ ') ? `<div class="campo">${fmt(x.slice(2))}</div>` : `<p>${fmt(x)}</p>`;
    }
    cierra(); return h;
  };
  V.ficha = r => marco(cabecera(r, `<p>${fmt(r.i)}</p>`, `<p class="meta">${fmt(r.p)}</p>`), `<div class="hoja">${hojaHTML(r.b)}</div>`, `<aside class="lado">${r.id === 'fic-rubrica-general' ? '<div class="botones"><a class="boton" href="#grabaciones">Puntuar una grabación mía</a></div>' : ''}${bajarBot(r.id)}${relac(sinSem(r))}${semanasDe(r.id)}${nota(r.id)}</aside>`);

  const cuantos = le => D.libros.filter(b => b.doi && b.art && b.le === le).length;
  V.metodo = () => `<div class="pag">${volver('biblioteca')}<header class="cab"><h1>Cómo se ha comprobado</h1><p>Vas a citar cosas de aquí delante de gente que sabe. Esto es lo que puedes dar por seguro y lo que no.</p></header><div class="cuerpo">
    <h2>Citas clásicas</h2><p>Las que llevan el sello «Cotejada en el original» se han buscado una a una en el texto griego o latino de bibliotecas abiertas (Perseus, First1KGreek y The Latin Library), con su libro, capítulo y párrafo. Las traducciones están hechas para este espacio. Si vas a publicarlas, compáralas con las de Gredos.</p>
    <h2>Autores modernos</h2><p>Las ideas de Perelman, Burke, Toulmin y los demás están resumidas, no citadas literalmente. Las ediciones en español salen de catálogos y pueden tener reimpresiones con otra fecha.</p>
    <h2>Estudios</h2><p>Los artículos con DOI se han contrastado con Crossref: existen, y coinciden título, autores, año y revista. Cada uno lleva un sello con lo que se ha leído de él.</p><ul class="claves" style="margin-bottom:.8em"><li><b>Leído entero:</b> el de O'Keefe y Hoeken, que reúne treinta metaanálisis y sirve de contraste para los demás.</li><li><b>Resumen leído:</b> ${cuantos('resumen')}. Lo principal que se dice de ellos está en su resumen.</li><li><b>Solo la referencia:</b> ${cuantos()}. El artículo existe y la referencia es correcta; lo que se cuenta es lo que se les atribuye habitualmente.</li></ul><p>Antes de llevar uno a un artículo tuyo, ábrelo.</p>
    <h2>Discursos</h2><p>De los antiguos tenemos versiones escritas, a veces por otros. Cuando hay dudas sobre las palabras exactas, se avisa.</p>
    <h2>Lo que cambia</h2><p>Las bases de las ligas de debate, los protocolos de las fallas y los currículos se renuevan cada curso. Comprueba la versión vigente antes de prometer nada a un cliente.</p></div></div>`;

  /* ───────── Montador ───────── */
  const misTalleres = () => claves('t:').map(k => ({ id: k.slice(2), ...val(k) })).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''));
  const nuevoTaller = (o = {}) => { const id = 'taller-' + Date.now().toString(36); pon('t:' + id, { nombre: 'Taller sin nombre', publico: '', du: 120, objetivo: '', creado: new Date().toISOString(), bloques: [], ...o }); return id; };
  const suma = t => (t.bloques || []).reduce((s, b) => s + (+b.m || 0), 0);
  V.montador = () => {
    const l = misTalleres();
    return `<div class="pag">${volver('cantera')}<header class="cab"><h1>Montador de talleres</h1><p>Elige dinámicas, ajusta los tiempos y descarga la escaleta. Se guarda solo.</p></header>
    <div class="botones" style="margin-bottom:26px"><button type="button" class="boton" data-act="nuevo-taller">Nuevo taller en blanco</button></div>
    ${l.length ? `<h2>Mis talleres</h2><ul class="lista" style="margin:10px 0 34px">${l.map(t => `<li><a class="item" href="#${t.id}"><b>${esc(t.nombre || 'Taller sin nombre')}</b><span>${horas(suma(t))} en ${plural((t.bloques || []).length, 'bloque', 'bloques')}${t.publico ? '. ' + esc(t.publico) : ''}</span></a></li>`).join('')}</ul>` : ''}
    <h2>Partir de un modelo</h2><ul class="lista" style="margin-top:10px">${D.talleres.map(t => `<li><a class="item" href="#${t.id}"><b>${esc(t.t)}</b><span>${horas(t.du)} · ${esc(t.p)}</span></a></li>`).join('')}</ul></div>`;
  };
  const edBloque = (b, i, n) => `<li data-i="${i}"><label>Minutos<input type="number" inputmode="numeric" min="0" max="600" id="b-m-${i}" data-ed="m" value="${esc(b.m)}"></label><label>Bloque<input id="b-t-${i}" data-ed="t" value="${esc(b.t)}"></label><textarea id="b-d-${i}" data-ed="d" rows="2" aria-label="Qué pasa en este bloque" placeholder="Qué pasa y qué digo">${esc(b.d)}</textarea>
    <div class="acc">${b.x && IDX.get(b.x) ? `<a class="volver" href="#${b.x}" style="margin-inline-end:10px">Ver la dinámica</a>` : ''}${i ? '<button type="button" data-act="subir">Subir</button>' : ''}${i < n - 1 ? '<button type="button" data-act="bajar">Bajar</button>' : ''}<button type="button" data-act="quitar">Quitar</button></div></li>`;
  const totalHTML = t => { const s = suma(t), d = (+t.du || 0) - s; return `<p><b>${horas(s)}</b> de ${horas(+t.du || 0)}. ${d > 0 ? `Te sobran ${horas(d)}.` : d < 0 ? `Te pasas ${horas(-d)}: quita algo.` : 'Clavado.'}</p>${tira(t.bloques || [])}`; };
  V.miTaller = id => {
    const t = val('t:' + id);
    if (!t) return `<div class="pag">${volver('montador')}<p>Este taller ya no está. Quizá lo borraste desde otro dispositivo.</p></div>`;
    const grupos = Object.entries(COLS.dinamicas.g).map(([k, n]) => `<optgroup label="${n}">${D.dinamicas.filter(d => d.ha === k).map(d => `<option value="${d.id}">${esc(d.t)} (${d.m} min)</option>`).join('')}</optgroup>`).join('');
    return `<div class="pag" data-taller="${id}">${volver('montador')}<h1 class="oculto">${esc(t.nombre)}</h1>
      <div class="rejilla"><label style="grid-column:1/-1">Nombre<input id="t-nombre" data-t="nombre" value="${esc(t.nombre)}" class="gordo"></label>
      <label>Para quién<input id="t-publico" data-t="publico" value="${esc(t.publico)}" placeholder="2.º de Bachillerato, 24 personas"></label>
      <label>Duración total (minutos)<input id="t-du" data-t="du" type="number" inputmode="numeric" min="0" max="3000" value="${esc(t.du)}"></label>
      <label style="grid-column:1/-1">Al terminar sabrán<textarea id="t-objetivo" data-t="objetivo" rows="2" placeholder="Una cosa que se pueda ver">${esc(t.objetivo)}</textarea></label></div>
      <ol class="ed" id="bloques">${(t.bloques || []).map((b, i, a) => edBloque(b, i, a.length)).join('')}</ol>
      ${(t.bloques || []).length ? '' : '<p>Todavía no hay bloques. Añade una dinámica o un bloque tuyo.</p>'}
      <div class="rejilla" style="align-items:end"><label>Añadir una dinámica<select id="t-sel">${grupos}</select></label><div class="botones" style="margin:0"><button type="button" class="boton" data-act="mete">Añadir</button><button type="button" class="boton sec" data-act="mete-libre">Bloque en blanco</button></div></div>
      <div class="total" id="total" aria-live="polite">${totalHTML(t)}</div>
      ${bajarBot(id)}<div class="botones"><button type="button" class="boton-texto" data-act="duplicar">Duplicar</button><button type="button" class="boton-texto" data-act="borrar-taller">Borrar este taller</button></div><p class="meta" data-nube></p></div>`;
  };

  /* ───────── Cuaderno y repaso ───────── */
  const TIPOS_AP = ['Idea', 'Cita', 'Libro', 'Ejercicio', 'Anécdota', 'Discurso'];
  let borrador = {};
  try { borrador = JSON.parse(localStorage.getItem('rostra:borrador')) || {}; } catch { borrador = {}; }
  const guardaBorrador = () => { try { localStorage.setItem('rostra:borrador', JSON.stringify(borrador)); } catch { /* nada */ } };
  const apuntes = () => claves('a:').map(k => ({ k, ...val(k) })).sort((a, b) => (b.f || '').localeCompare(a.f || ''));
  const URL_REPO = 'https://github.com/new?name=rostra-avance&visibility=private&description=Mi+avance+en+Rostra';
  const URL_CLAVE = 'https://github.com/settings/personal-access-tokens/new?name=Rostra&description=Guardar+mi+avance&expires_in=365&contents=write';
  const panelSincro = () => { const c = window.Sincro.cfg;
    return pliega('sincro', !c, `<span class="et-t"><b>${c ? 'Móvil y ordenador conectados' : 'Unir móvil y ordenador'}</b><small>${c ? `En tu repositorio privado ${esc(c.r)}` : 'Se hace una vez en cada dispositivo'}</small></span>`,
      c ? `<p>Se guarda solo al escribir y se pone al día al abrir la página. En el otro dispositivo, entra aquí mismo y pega la misma clave.</p><div class="botones"><button type="button" class="boton" data-act="sinc-ya">Actualizar ahora</button><button type="button" class="boton sec" data-act="sinc-clave">Copiar la clave</button><button type="button" class="boton-texto" data-act="sinc-fuera">Desconectar este dispositivo</button></div>`
      : `<ol class="pasos"><li><span><a href="${URL_REPO}" target="_blank" rel="noopener">Crea el repositorio privado</a> <b>rostra-avance</b>. Déjalo vacío.</span></li><li><span><a href="${URL_CLAVE}" target="_blank" rel="noopener">Crea la clave</a>. En «Repository access» elige «Only select repositories» y marca solo <b>rostra-avance</b>. En «Contents» tiene que poner «Read and write».</span></li><li><span>Pégala aquí. Se queda en este navegador y solo sirve para ese repositorio.</span></li></ol>
        <form id="f-sincro" class="rejilla" style="margin-top:18px;align-items:end"><label>Clave de GitHub<input id="sinc-t" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…" required></label><label>Repositorio<input id="sinc-r" value="rostra-avance" autocapitalize="none" autocomplete="off"></label><div class="botones" style="margin:0"><button class="boton">Conectar</button></div></form><p id="sinc-mal" role="alert" style="margin-top:12px"></p>`, 'etapa'); };
  V.cuaderno = () => {
    const hoy = paraHoy().length, notas = claves('n:').filter(k => val(k).trim()).map(k => ({ id: k.slice(2), t: val(k), m: A[k].m })).sort((a, b) => b.m - a.m), favs = claves('f:').map(k => IDX.get(k.slice(2))).filter(Boolean), ap = apuntes(), gr = grabaciones(), b = borrador;
    return `<div class="franja"><div class="franja-in"><p>${hoy ? `Hoy tienes <b>${plural(hoy, 'pregunta', 'preguntas')}</b> para repasar.` : cartas().length ? 'Hoy no hay nada que repasar. Las preguntas volverán solas.' : 'Cuando termines el paso «Repasa» de una semana, sus preguntas aparecerán aquí para repasarlas de vez en cuando.'}</p>${hoy ? '<a class="boton" href="#repaso">Repasar ahora</a>' : ''}</div></div>
      <div class="pag"><header class="cab"><h1>Cuaderno</h1><p data-nube></p></header>${enWeb() ? panelSincro() : ''}<div class="dos"><div>
      <h2>Mi biblioteca</h2><p>Aquí va lo que saques de tus libros, de tus clases y de lo que oigas por ahí. Aparece en el buscador junto a todo lo demás.</p>
      <details class="pliega etapa" data-gr="apunte" ${AB.apunte || b.k || b.titulo || b.texto ? 'open' : ''}><summary><span class="et-t"><b>${b.k ? 'Editar' : 'Añadir algo'}</b></span></summary><div><form id="f-apunte" class="rejilla" style="margin:0 0 20px"><label>Qué es<select id="ap-tipo" data-ap="tipo">${TIPOS_AP.map(t => `<option${b.tipo === t ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Título<input id="ap-titulo" data-ap="titulo" value="${esc(b.titulo)}" required></label><label style="grid-column:1/-1">Texto<textarea id="ap-texto" data-ap="texto" rows="4">${esc(b.texto)}</textarea></label><label>Fuente y página<input id="ap-fuente" data-ap="fuente" value="${esc(b.fuente)}"></label><div class="botones" style="margin:0;align-self:end"><button class="boton">${b.k ? 'Guardar cambios' : 'Guardar'}</button>${b.k ? '<button type="button" class="boton-texto" data-act="ap-cancela">Cancelar</button>' : ''}</div></form></div></details>
      ${ap.length ? `<ul class="libros">${ap.map(a => `<li><p><span class="sello">${esc(a.tipo)}</span> <b>${esc(a.titulo)}</b></p>${a.texto ? `<p style="white-space:pre-wrap">${esc(a.texto)}</p>` : ''}${a.fuente ? `<p class="por">${esc(a.fuente)}</p>` : ''}<button type="button" class="boton-texto" data-act="ap-edita" data-k="${esc(a.k)}">Editar</button><button type="button" class="boton-texto" data-act="ap-borra" data-k="${esc(a.k)}">Borrar</button></li>`).join('')}</ul>` : '<p class="meta">Todavía no has guardado nada.</p>'}</div>
      <div><h2>Mis grabaciones</h2><p>${gr.length ? `Llevas ${gr.length}. La última, «${esc(gr[gr.length - 1].t)}», tiene ${totalG(gr[gr.length - 1])} de 32.` : 'Puntúa cada discurso que grabes con la misma rúbrica y verás en qué mejoras.'}</p><div class="botones"><a class="boton sec" href="#grabaciones">${gr.length ? 'Puntuar otra' : 'Puntuar la primera'}</a></div>
      <h2 style="margin-top:1.4em">Avance</h2>${ETAPAS.map(e => { const l = deEtapa(e.n), h = l.reduce((s, x) => s + cuantas(x.id), 0); return `<p style="margin:10px 0 2px"><b>${e.corto}</b> <span class="meta">${l.filter(x => hecha(x.id)).length} de 8</span></p><div class="tiempo e${e.n}" role="img" aria-label="${h} de 32 tareas" style="height:12px;margin:0"><i style="width:${h / 32 * 100}%"></i></div>`; }).join('')}
      <h2 style="margin-top:1.4em">Notas</h2>${notas.length ? `<ul class="libros">${notas.map(n => { const r = IDX.get(n.id); return `<li><p><b><a href="#${n.id}">${esc(r ? llano(r.t) : n.id)}</a></b></p><p class="por">${esc(n.t.slice(0, 160))}${n.t.length > 160 ? '…' : ''}</p></li>`; }).join('')}</ul>` : '<p class="meta">Escribe en el recuadro de notas de cualquier página y lo verás aquí reunido.</p>'}
      <h2 style="margin-top:1.4em">Favoritos</h2>${favs.length ? `<ul class="rel">${favs.map(r => `<li><a href="#${r.id}">${esc(llano(r.t))}</a></li>`).join('')}</ul>` : '<p class="meta">Toca la estrella de una página para guardarla aquí.</p>'}
      ${notas.length || ap.length || gr.length ? `<h2 style="margin-top:1.4em">Llevártelo</h2>${bajarBot('cuaderno')}` : ''}
      <h2 style="margin-top:1.4em">Copia de seguridad</h2><p>Un archivo con todo tu avance. Al cargarlo se suma a lo que ya haya; no borra nada más reciente.</p><div class="botones"><button type="button" class="boton sec" data-act="copia" data-word ${bajar ? '' : 'hidden'}>Guardar copia</button><button type="button" class="boton sec" data-act="carga-copia">Cargar copia</button></div></div></div></div>`;
  };
  /* Grabaciones puntuadas con los ocho criterios de la rúbrica general */
  const criterios = () => IDX.get('fic-rubrica-general').b.filter(x => x.startsWith('|')).slice(1).map(x => x.slice(1).split('|').map(s => s.trim()));
  const grabaciones = () => claves('g:').map(k => ({ k, ...val(k) })).sort((a, b) => (a.f || '').localeCompare(b.f || '') || a.k.localeCompare(b.k));
  const totalG = g => (g.p || []).reduce((s, x) => s + (+x || 0), 0);
  const enLetra = f => { const [a, m, d] = String(f || '').split('-').map(Number); return a ? new Date(a, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  let borG = {};
  try { borG = JSON.parse(localStorage.getItem('rostra:grabacion')) || {}; } catch { borG = {}; }
  const guardaG = () => { try { localStorage.setItem('rostra:grabacion', JSON.stringify(borG)); } catch { /* nada */ } };
  V.grabaciones = () => {
    const l = grabaciones(), cr = criterios(), b = borG, p = b.p || [], una = l[0], otra = l[l.length - 1];
    const cambio = l.length > 1 ? `<h2>De la primera a la última</h2><p class="meta">«${esc(una.t)}», ${enLetra(una.f)}, frente a «${esc(otra.t)}», ${enLetra(otra.f)}: de ${totalG(una)} a ${totalG(otra)} puntos sobre 32.</p>
      <ul class="cambio">${cr.map((c, i) => { const x = +una.p[i] || 0, y = +otra.p[i] || 0; return `<li><b>${c[0]}</b><span class="antes-ahora">${[1, 2, 3, 4].map(n => `<i class="${n <= Math.min(x, y) ? 'base' : n <= y ? 'gana' : n <= x ? 'pierde' : ''}"></i>`).join('')}</span><span>${x === y ? `Igual, ${y}` : `De ${x} a ${y}`}</span></li>`; }).join('')}</ul>` : '';
    return `<div class="pag">${volver('cuaderno')}<header class="cab"><h1>Mis grabaciones</h1><p>Puntúa siempre con la misma rúbrica y, si puedes, al día siguiente de grabar. Aquí se queda la nota; el vídeo guárdalo tú.</p></header>
      <div class="dos"><form id="f-grab"><div class="rejilla"><label>Qué has grabado<input id="g-t" data-g="t" value="${esc(b.t)}" placeholder="Discurso cero"></label><label>Cuándo<input id="g-f" data-g="f" type="date" value="${esc(b.f || dia())}"></label></div>
      ${cr.map((c, i) => `<fieldset class="crit" id="crit-${i}"><legend>${c[0]}</legend><div class="niveles">${[1, 2, 3, 4].map(n => `<label><input type="radio" id="g-${i}-${n}" name="crit-${i}" data-gp="${i}" value="${n}" ${+p[i] === n ? 'checked' : ''}><span><b>${n}</b>${c[n]}</span></label>`).join('')}</div></fieldset>`).join('')}
      <div class="rejilla" style="margin-top:6px"><label>Mantén<input id="g-m" data-g="m" value="${esc(b.m)}" placeholder="Lo que ya funciona"></label><label>Prueba a<input id="g-c" data-g="c" value="${esc(b.c)}" placeholder="Una sola cosa para la próxima"></label></div>
      <div class="botones"><button class="boton">${b.k ? 'Guardar cambios' : 'Guardar la puntuación'}</button>${b.k ? '<button type="button" class="boton-texto" data-act="g-cancela">Cancelar</button>' : ''}</div></form>
      <div id="historial">${cambio}<h2 ${cambio ? 'style="margin-top:1.4em"' : ''}>Lo que llevas</h2>${l.length ? `<ul class="libros">${[...l].reverse().map(g => `<li><p><b>${esc(g.t)}</b></p><p class="por">${enLetra(g.f)}. ${totalG(g)} de 32.</p>${g.m ? `<p><b>Mantén:</b> ${esc(g.m)}</p>` : ''}${g.c ? `<p><b>Prueba a:</b> ${esc(g.c)}</p>` : ''}<button type="button" class="boton-texto" data-act="g-edita" data-k="${esc(g.k)}">Editar</button><button type="button" class="boton-texto" data-act="g-borra" data-k="${esc(g.k)}">Borrar</button></li>`).join('')}</ul>` : '<p class="meta">Empieza por el discurso cero. Cuando guardes dos, verás aquí qué ha cambiado, criterio por criterio.</p>'}</div></div></div>`;
  };
  let sesion = null;
  V.repaso = () => {
    if (!sesion) sesion = { l: paraHoy().slice(0, 15), i: 0, bien: 0, abierta: false };
    const { l, i } = sesion;
    if (!l.length) return `<div class="pag">${volver('cuaderno')}<h1>Repaso</h1><p style="margin-top:12px">${cartas().length ? 'Por hoy está todo repasado.' : 'Aún no hay preguntas. Aparecen al terminar el paso «Repasa» de una semana.'}</p><div class="botones"><a class="boton" href="#${actual().id}">Ir a la semana que toca</a></div></div>`;
    if (i >= l.length) return `<div class="pag">${volver('cuaderno')}<h1>Hecho</h1><p style="margin-top:12px">Sabías ${sesion.bien} de ${l.length}. Las que han fallado volverán mañana.</p><div class="botones"><a class="boton" href="#ruta">Volver a la ruta</a></div></div>`;
    const c = l[i];
    return `<div class="pag">${volver('cuaderno')}<h1 class="oculto">Repaso</h1><p class="meta">${i + 1} de ${l.length}. Semana ${c.s.n}: ${esc(c.s.t)}</p><div class="carta">${chica(formaDe(c.s), 1, 160)}<p class="cita-grande">${fmt(c.p.q)}</p>${sesion.abierta ? `<p>${fmt(c.p.a)}</p>` : '<p class="meta">Contesta en voz alta y después compruébalo.</p>'}</div>
      <div class="botones">${sesion.abierta ? '<button type="button" class="boton" data-act="rep" data-v="2">La sabía</button><button type="button" class="boton sec" data-act="rep" data-v="1">A medias</button><button type="button" class="boton sec" data-act="rep" data-v="0">No la sabía</button>' : '<button type="button" class="boton" data-act="ver-rep">Ver la respuesta</button>'}</div></div>`;
  };

  /* ───────── Hojas para Word y para copiar ───────── */
  const deFicha = b => {
    const out = []; let tb = null;
    const cierra = () => { if (tb) { out.push({ tabla: tb }); tb = null; } };
    for (const x of b) {
      if (x.startsWith('|')) { (tb ||= []).push(x.slice(1).split('|').map(s => s.trim())); continue; }
      cierra();
      out.push(x.startsWith('# ') ? { h2: x.slice(2) } : x.startsWith('- ') ? { li: x.slice(2) } : x.startsWith('_ ') ? { campo: x.slice(2) } : { p: x });
    }
    cierra(); return out;
  };
  const deDinamica = (r, anexo) => [{ [anexo ? 'h2' : 'h1']: r.t }, { p: `**Objetivo.** ${r.o}` }, { p: `**Tiempo:** ${r.m} min. **Grupo:** ${r.g} personas.${r.ma ? ` **Material:** ${r.ma}.` : ''}` }, ...r.s.map((x, i) => ({ num: x, n: i + 1 })), ...(r.pr || []).map(x => ({ p: `**Para cerrar:** ${x}` })), ...(r.va ? [{ p: `**Otra versión.** ${r.va}` }] : []), ...(anexo ? [] : [{ nota: r.ra }])];
  const deEscaleta = b => [{ tabla: [['Min', 'Bloque', 'Qué pasa'], ...b.map(x => x.h ? ['', `**${x.h}**`, ''] : [String(x.m), x.t, x.d || (IDX.get(x.x)?.o ?? '')])], anchos: [800, 3000, 5700] }];
  const anexos = b => { const v = [...new Set(b.map(x => x.x).filter(Boolean))].map(i => IDX.get(i)).filter(Boolean); const a = v.flatMap(r => r.tipo === 'dinamica' ? deDinamica(r, true) : r.tipo === 'ficha' ? [{ h2: r.t }, ...deFicha(r.b).map(z => z.h2 ? { h3: z.h2 } : z)] : []); return a.length ? [{ salto: true }, { h1: 'Instrucciones' }, ...a] : []; };
  function hoja(id) {
    if (id === 'cuaderno') {
      const n = claves('n:').filter(k => val(k).trim());
      const g = grabaciones();
      return { t: 'Mi cuaderno de oratoria', b: [{ h1: 'Mi cuaderno de oratoria' }, ...(g.length ? [{ h2: 'Mis grabaciones' }, { tabla: [['Fecha', 'Grabación', 'Total', 'Mantén', 'Prueba a'], ...g.map(x => [enLetra(x.f), x.t, `${totalG(x)}/32`, x.m || '', x.c || ''])], anchos: [1700, 2300, 800, 2350, 2350] }] : []), ...apuntes().flatMap(a => [{ h2: `${a.tipo}: ${a.titulo}` }, ...(a.texto || '').split('\n').filter(Boolean).map(p => ({ p })), ...(a.fuente ? [{ nota: a.fuente }] : [])]), ...n.flatMap(k => [{ h2: llano(IDX.get(k.slice(2))?.t || k.slice(2)) }, ...val(k).split('\n').filter(Boolean).map(p => ({ p }))])] };
    }
    if (id.startsWith('taller-')) { const t = val('t:' + id); return { t: t.nombre || 'Taller', b: [{ h1: t.nombre || 'Taller' }, { p: `${t.publico ? t.publico + '. ' : ''}${horas(suma(t))}.` }, ...(t.objetivo ? [{ h2: 'Al terminar sabrán' }, { p: t.objetivo }] : []), { h2: 'Escaleta' }, ...deEscaleta(t.bloques || []), ...anexos(t.bloques || [])] }; }
    const r = IDX.get(id), t = llano(r.t);
    if (r.tipo === 'ficha') return { t, b: [{ h1: r.t }, { p: r.i }, ...deFicha(r.b)] };
    if (r.tipo === 'dinamica') return { t, b: deDinamica(r) };
    if (r.tipo === 'taller') return { t, b: [{ h1: r.t }, { p: `${r.p}. ${horas(r.du)}.` }, { h2: 'Al terminar sabrán' }, ...r.ob.map(li => ({ li })), { h2: 'Necesitas' }, { p: r.ne }, { h2: 'Escaleta' }, ...deEscaleta(r.b), { h2: 'Cómo saber si ha servido' }, { p: r.ev }, { h2: 'Ajustes' }, ...r.aj.map(li => ({ li })), ...anexos(r.b)] };
    if (r.tipo === 'cita') return { t, b: [{ p: `${r.v === 'referencia' ? sinPunto(r.c) : `«${sinPunto(r.c)}»`} (${llano(r.a)}${r.s ? ', ' + r.s : ''}).${r.o ? `\n${r.o}` : ''}` }] };
    return { t, b: [{ p: `${r.a} (${r.y}). ${r.t}${/[?!]\*?$/.test(r.t) ? '' : '.'} ${r.p}${r.doi ? ` https://doi.org/${r.doi}` : ''}` }] };
  }

  /* ───────── Buscador ───────── */
  const TX = new Map();
  function texto(r) {
    let t = TX.get(r.id);
    if (!t) { t = norm(Object.entries(r).filter(([k]) => !['id', 'tipo', 'r', 'x', 'w', 'doi'].includes(k)).map(([, v]) => typeof v === 'string' ? v : JSON.stringify(v)).join(' ')); TX.set(r.id, t); }
    return t;
  }
  const ORDEN = ['semana', 'autor', 'concepto', 'figura', 'argumento', 'persuasion', 'dinamica', 'clinica', 'taller', 'ficha', 'discurso', 'cita', 'libro'];
  const VACIAS = new Set('a al como con cuando de del donde el en es esta la las le les lo los mas me mi muy no o para por que se si su sus te tu un una y'.split(' '));
  function busca(q) {
    const todas = norm(q).replace(/[«»"'¿?¡!.,;:()]/g, ' ').trim().split(/\s+/).filter(Boolean), llenas = todas.filter(x => !VACIAS.has(x)), caja = $('#busca-res');
    let w = llenas.length ? llenas : todas;
    if (!w.length || w.join('').length < 2) { caja.innerHTML = '<p class="meta" style="margin-top:14px">Prueba con «miedo», «Vives», «metáfora», «muletillas» o «carga de la prueba».</p>'; return; }
    const mira = () => {
      const l = [];
      for (const r of IDX.values()) {
        const t = norm(r.t), x = texto(r);
        if (!w.every(p => x.includes(p))) continue;
        l.push([w.every(p => t.includes(p)) ? (t.startsWith(w[0]) ? 0 : 1) : 2, r]);
      }
      return l;
    };
    let res = mira();
    /* Con pocos aciertos se prueba con la raíz: «miran» encuentra «mira» y «nervioso», «nervios» */
    if (res.length < 3) { w = w.map(p => p.length > 4 ? p.replace(/(os|as|es|o|a|e|s|n|r)$/, '') : p); res = mira(); }
    /* Si no aparece todo junto, se van soltando las palabras más corrientes */
    if (!res.length && w.length > 1) {
      const veces = new Map(w.map(p => [p, [...IDX.values()].filter(r => texto(r).includes(p)).length]));
      const orden = w.filter(p => veces.get(p)).sort((a, b) => veces.get(a) - veces.get(b));
      for (w = orden; w.length && !res.length; w = w.slice(0, -1)) res = mira();
    }
    const mios = [...apuntes().filter(a => w.every(p => norm(`${a.titulo} ${a.texto} ${a.fuente}`).includes(p))).map(a => ({ h: 'cuaderno', t: a.titulo, d: a.texto })), ...claves('n:').filter(k => w.every(p => norm(val(k)).includes(p))).map(k => ({ h: k.slice(2), t: `Nota en «${llano(IDX.get(k.slice(2))?.t || k.slice(2))}»`, d: val(k) }))];
    const linea = r => llano(r.i || r.o && r.tipo === 'dinamica' && r.o || r.q && typeof r.q === 'string' && r.q || (Array.isArray(r.d) ? r.d[0] : r.d) || r.a || '').slice(0, 130);
    caja.innerHTML = (mios.length ? `<h2>Tuyo</h2>${mios.slice(0, 8).map(m => `<a href="#${m.h}"><b>${esc(m.t)}</b><span>${esc((m.d || '').slice(0, 130))}</span></a>`).join('')}` : '')
      + ORDEN.map(tp => [tp, res.filter(([, r]) => r.tipo === tp).sort((a, b) => a[0] - b[0])]).filter(([, l]) => l.length).sort((a, b) => a[1][0][0] - b[1][0][0])
        .map(([tp, l]) => `<h2>${NOMBRE[tp]}</h2>${l.slice(0, 6).map(([, r]) => `<a href="#${r.id}"><b>${tp === 'semana' ? `Semana ${r.n}: ` : ''}${esc(llano(r.t))}</b><span>${esc(linea(r))}</span></a>`).join('')}${l.length > 6 ? `<p class="meta">Y ${l.length - 6} más en <button type="button" class="boton-texto" data-ver="${LISTA_DE[tp]}">${NOMBRE[tp]}</button></p>` : ''}`).join('')
      || '<p style="margin-top:14px">No hay nada con esas palabras. Prueba con otra o con menos.</p>';
  }
  const cuadro = $('#busca');
  const abreBusca = () => { cuadro.showModal(); const i = $('#busca-q'); i.select(); busca(i.value); };
  $('#abrir-busca').addEventListener('click', abreBusca);
  $('#busca-q').addEventListener('input', e => busca(e.target.value));
  $('#busca-q').addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); cuadro.close(); } });
  $('.busca-cab').addEventListener('submit', e => { e.preventDefault(); if (e.submitter) { cuadro.close(); return; } const p = $('#busca-res a'); if (p) p.click(); });
  cuadro.addEventListener('click', e => {
    if (e.target === cuadro || e.target.closest('a[href^="#"]')) { cuadro.close(); return; }
    const v = e.target.closest('[data-ver]');
    if (v) { const n = v.dataset.ver; if (COLS[n]) F[n] = { q: $('#busca-q').value, g: '', p: '', n: '' }; cuadro.close(); if (location.hash === '#' + n) pinta(true); else location.hash = n; }
  });
  addEventListener('keydown', e => { if (e.key === '/' && !cuadro.open && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) { e.preventDefault(); abreBusca(); } });

  /* ───────── Navegación ───────── */
  let porClic = false, antes = '';
  const alturas = {};
  try { history.scrollRestoration = 'manual'; } catch { /* nada */ }
  function pinta(arriba) {
    const h = decodeURIComponent(location.hash.slice(1)) || 'ruta';
    let sec = 'ruta', html, tit = '';
    const r = IDX.get(h);
    if (r) { html = V[r.tipo](r); sec = SECCION[r.tipo]; tit = llano(r.t); }
    else if (COLS[h]) { html = V.lista(h); sec = SECCION[D[h][0].tipo]; tit = COLS[h].t; }
    else if (h.startsWith('taller-')) { html = V.miTaller(h); sec = 'cantera'; tit = val('t:' + h)?.nombre || 'Taller'; }
    else if (['ruta', 'biblioteca', 'cantera', 'cuaderno', 'montador', 'repaso', 'metodo', 'grabaciones'].includes(h)) { html = V[h](); sec = { montador: 'cantera', repaso: 'cuaderno', metodo: 'biblioteca', grabaciones: 'cuaderno' }[h] || h; tit = h === 'ruta' ? '' : { metodo: 'Cómo se ha comprobado', grabaciones: 'Mis grabaciones' }[h] || h[0].toUpperCase() + h.slice(1); }
    else { html = V.ruta(); }
    if (h !== 'repaso') sesion = null;
    if (h !== 'ruta' && vista) vista = null;
    main.innerHTML = html;
    document.body.classList.toggle('osc', /^(cap|franja)\b/.test(main.firstElementChild?.className || ''));
    monta(); vigila(); if (h === 'ruta') centra($('.fila-f [aria-current]'));
    $$('.menu a').forEach(a => a.dataset.sec === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = (tit ? tit + ' · ' : '') + 'Rostra, escuela de oratoria';
    const lado = $('.lado'); if (lado && lado.offsetHeight < innerHeight - 100) lado.classList.add('fija');
    estadoNube();
    if (arriba) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  }
  addEventListener('click', e => { if (e.target.closest?.('a[href^="#"]')) { porClic = true; setTimeout(() => { porClic = false; }, 500); } }, true);
  addEventListener('scroll', () => { alturas[antes] = scrollY; }, { passive: true });
  addEventListener('hashchange', () => { const h = location.hash, sube = porClic; porClic = false; antes = h; pinta(sube); if (!sube) scrollTo(0, alturas[h] || 0); });
  $('[data-saltar]').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); main.focus(); });
  const ve = h => { porClic = true; location.hash = h; };

  /* ───────── Acciones ───────── */
  main.addEventListener('input', e => {
    const el = e.target, d = el.dataset;
    if (d.nota) { pon('n:' + d.nota, el.value); }
    else if (d.filtro) { F[d.filtro].q = el.value; $('#res-' + d.filtro).innerHTML = resultados(d.filtro); }
    else if (d.ap) { borrador[d.ap] = el.value; guardaBorrador(); }
    else if (d.g) { borG[d.g] = el.value; guardaG(); }
    else if (d.gp) { borG.p = Object.assign(Array(8).fill(0), borG.p); borG.p[+d.gp] = +el.value; guardaG(); }
    else if (d.t || d.ed) {
      const id = $('[data-taller]').dataset.taller, t = JSON.parse(JSON.stringify(val('t:' + id)));
      if (d.t) t[d.t] = d.t === 'du' ? +el.value || 0 : el.value;
      else { const b = t.bloques[+el.closest('li').dataset.i]; b[d.ed] = d.ed === 'm' ? +el.value || 0 : el.value; }
      pon('t:' + id, t); $('#total').innerHTML = totalHTML(t);
    }
  });
  const marca = (id, k, si) => {
    const antesHecha = hecha(id);
    pon('s:' + id, { ...prog(id), [k]: si ? dia() : null });
    if (!antesHecha && hecha(id)) setTimeout(() => logro(IDX.get(id)), 60);
  };
  const alPaso = (id, k) => { paso = { [id]: k }; pinta(false); const t = $('.sem'); if (t && t.getBoundingClientRect().top < 0) scrollTo(0, 0); $('#paso-ahora')?.focus({ preventScroll: true }); };
  main.addEventListener('toggle', e => { const k = e.target.dataset?.gr; if (k) AB[k] = e.target.open; }, true);
  main.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'f-sincro') {
      const b = $('#f-sincro button'), mal = $('#sinc-mal'); b.disabled = true; b.textContent = 'Conectando…'; mal.textContent = '';
      window.Sincro.conecta($('#sinc-t').value, $('#sinc-r').value).then(() => { nombre = window.Sincro.cfg.n; AB.sincro = true; pinta(false); avisa('Conectado'); }, x => { mal.textContent = x.message; b.disabled = false; b.textContent = 'Conectar'; });
      return;
    }
    if (e.target.id === 'f-grab') {
      const g = { t: $('#g-t').value.trim() || 'Sin título', f: $('#g-f').value || dia(), p: criterios().map((c, i) => +($(`input[name="crit-${i}"]:checked`)?.value || 0)), m: $('#g-m').value.trim(), c: $('#g-c').value.trim() };
      const falta = g.p.indexOf(0);
      if (falta >= 0) { avisa(`Te falta puntuar «${criterios()[falta][0]}»`); $('#crit-' + falta).scrollIntoView({ block: 'center' }); $(`#g-${falta}-1`).focus({ preventScroll: true }); return; }
      pon(borG.k || 'g:' + Date.now().toString(36), g);
      borG = {}; guardaG(); pinta(false); $('#historial').scrollIntoView({ block: 'start' }); avisa(`Guardada: ${totalG(g)} de 32`);
      return;
    }
    if (e.target.id !== 'f-apunte') return;
    const b = { tipo: $('#ap-tipo').value, titulo: $('#ap-titulo').value.trim(), texto: $('#ap-texto').value.trim(), fuente: $('#ap-fuente').value.trim() };
    if (!b.titulo) return;
    const k = borrador.k || 'a:' + Date.now().toString(36);
    pon(k, { ...b, f: val(k)?.f || new Date().toISOString() });
    borrador = {}; guardaBorrador(); pinta(false); avisa('Guardado en tu biblioteca');
  });
  const cambiaTaller = (id, f) => { const t = JSON.parse(JSON.stringify(val('t:' + id))); t.bloques ||= []; f(t); pon('t:' + id, t); pinta(false); };
  const confirma = (b, t) => { if (b.dataset.seguro) return true; b.dataset.seguro = 1; const o = b.textContent; b.textContent = t; setTimeout(() => { if (b.isConnected) { b.textContent = o; delete b.dataset.seguro; } }, 3500); return false; };
  const centra = (el, suave) => { const f = el?.parentElement; if (f) f.scrollTo({ left: el.offsetLeft - (f.clientWidth - el.offsetWidth) / 2, behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); };
  let selector = null;
  const elige = (tipos, hacer) => { selector = document.createElement('input'); selector.type = 'file'; selector.accept = tipos; selector.onchange = () => selector.files[0] && hacer(selector.files[0]); selector.click(); };
  const ponFoto = async archivo => {
    const url = URL.createObjectURL(archivo);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const lado = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); let q = .82, px = 760, dato;
      do { c.width = c.height = px; c.getContext('2d').drawImage(im, (im.naturalWidth - lado) / 2, (im.naturalHeight - lado) * .3, lado, lado, 0, 0, px, px); dato = c.toDataURL('image/jpeg', q); q -= .1; px -= 60; } while (dato.length > 190000 && q > .3);
      pon('foto', dato); pinta(false); avisa('Ya estás detrás del cristal');
    } catch { avisa('No se ha podido abrir esa foto. Prueba con otra en JPG.'); }
    URL.revokeObjectURL(url);
  };
  const cargaCopia = async archivo => {
    try { const j = JSON.parse(await archivo.text()); if (!j?.rostra || typeof j.datos !== 'object') throw 0; const si = mezcla(j.datos); if (si) for (const k in A) encola(k); pinta(false); avisa(si ? 'Copia cargada' : 'Ya lo tenías todo'); } catch { avisa('Ese archivo no es una copia de Rostra'); }
  };
  const ACC = {
    'pon-foto'() { elige('image/*', ponFoto); },
    'carga-copia'() { elige('.json,application/json', cargaCopia); },
    paso(b) { alPaso(b.dataset.id, b.dataset.k); },
    mira(b) { const id = b.dataset.id; vista = id && id !== actual().id ? id : null; const f = $('.fila-f').scrollLeft; pinta(false); $('.fila-f').scrollLeft = f; const y = $('.fila-f [aria-current]'); centra(y, true); y.focus({ preventScroll: true }); },
    async copia() { try { await bajar.save({ filename: `rostra-avance-${dia()}.json`, data: new Blob([JSON.stringify({ rostra: 1, datos: A })], { type: 'application/json' }) }); } catch { avisa('No se ha guardado la copia'); } },
    async 'sinc-ya'() { await window.Sincro.pon(); avisa(window.Sincro.texto); },
    async 'sinc-clave'() { try { await navigator.clipboard.writeText(window.Sincro.cfg.t); avisa('Clave copiada. Pégala en tu otro dispositivo.'); } catch { avisa('Tu navegador no deja copiar desde aquí'); } },
    'sinc-fuera'(b) { if (!confirma(b, 'Toca otra vez para desconectar')) return; window.Sincro.olvida(); AB.sincro = true; pinta(false); },
    'sin-foto'() { pon('foto', null); pinta(false); },
    hecho(b) { const { id, k } = b.dataset; marca(id, k, true); const s = PASOS_SEM[PASOS_SEM.findIndex(x => x[0] === k) + 1]; alPaso(id, s ? s[0] : k); },
    deshecho(b) { marca(b.dataset.id, b.dataset.k, false); alPaso(b.dataset.id, b.dataset.k); },
    fav(b) { const k = 'f:' + b.dataset.id, si = !val(k); pon(k, si ? 1 : null); b.setAttribute('aria-pressed', si); avisa(si ? 'Guardado en favoritos' : 'Quitado de favoritos'); },
    chip(b) { const { v, f, k } = b.dataset; F[v][f] = F[v][f] === k ? '' : k; $$(`.chip[data-f="${f}"]`).forEach(c => c.setAttribute('aria-pressed', c.dataset.k === F[v][f])); $('#res-' + v).innerHTML = resultados(v); },
    async copiar(b) { const h = hoja(b.dataset.id); try { await navigator.clipboard.writeText(window.hojaATexto(h.b)); avisa('Copiado'); } catch { avisa('Tu navegador no deja copiar desde aquí'); } },
    async word(b) {
      const h = hoja(b.dataset.id), o = b.textContent; b.disabled = true; b.textContent = 'Preparando…';
      try { const blob = await window.hacerDocx(h.t, h.b); await bajar.save({ filename: h.t.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80) + '.docx', data: blob }); }
      catch (e) { if (!/declin|cancel|denied|dismiss/i.test(`${e?.code} ${e?.message}`)) avisa('No se ha podido descargar. Puedes copiar el texto.'); }
      b.disabled = false; b.textContent = o;
    },
    'nuevo-taller'() { ve(nuevoTaller()); },
    base(b) { const r = IDX.get(b.dataset.id); ve(nuevoTaller({ nombre: r.t, publico: r.p, du: r.du, objetivo: r.ob.map(llano).join(' '), bloques: r.b.filter(x => !x.h).map(x => ({ m: x.m, t: x.t, d: llano(x.d), x: x.x || '' })) })); },
    'a-taller'(b) {
      const r = IDX.get(b.dataset.id), bl = { m: r.m, t: r.t, d: r.o, x: r.id }, l = misTalleres();
      if (!l.length) { ve(nuevoTaller({ bloques: [bl] })); return; }
      b.outerHTML = `<div class="rejilla" style="align-items:end"><label>¿A cuál?<select id="elige-taller">${l.map(t => `<option value="${t.id}">${esc(t.nombre)}</option>`).join('')}<option value="">Un taller nuevo</option></select></label><button type="button" class="boton" data-act="mete-en" data-id="${r.id}">Añadir</button></div>`;
      $('#elige-taller').focus();
    },
    'mete-en'(b) { const r = IDX.get(b.dataset.id), bl = { m: r.m, t: r.t, d: r.o, x: r.id }, id = $('#elige-taller').value; if (!id) { ve(nuevoTaller({ bloques: [bl] })); return; } const t = JSON.parse(JSON.stringify(val('t:' + id))); (t.bloques ||= []).push(bl); pon('t:' + id, t); avisa(`Añadida a «${t.nombre}»`); },
    mete() { const id = $('[data-taller]').dataset.taller, r = IDX.get($('#t-sel').value); cambiaTaller(id, t => t.bloques.push({ m: r.m, t: r.t, d: r.o, x: r.id })); avisa('Añadida'); },
    'mete-libre'() { const id = $('[data-taller]').dataset.taller; cambiaTaller(id, t => t.bloques.push({ m: 10, t: '', d: '', x: '' })); const l = $$('#bloques input[data-ed=t]'); l[l.length - 1]?.focus(); },
    subir(b) { mueve(b, -1); }, bajar(b) { mueve(b, 1); },
    quitar(b) { const i = +b.closest('li').dataset.i; cambiaTaller($('[data-taller]').dataset.taller, t => t.bloques.splice(i, 1)); },
    duplicar() { const t = val('t:' + $('[data-taller]').dataset.taller); ve(nuevoTaller({ ...JSON.parse(JSON.stringify(t)), nombre: t.nombre + ' (copia)', creado: new Date().toISOString() })); },
    'borrar-taller'(b) { if (!confirma(b, 'Toca otra vez para borrarlo')) return; pon('t:' + $('[data-taller]').dataset.taller, null); ve('montador'); avisa('Taller borrado'); },
    'ap-edita'(b) { borrador = { ...val(b.dataset.k), k: b.dataset.k }; guardaBorrador(); pinta(false); $('#ap-titulo').focus(); $('#f-apunte').scrollIntoView({ block: 'center' }); },
    'ap-cancela'() { borrador = {}; guardaBorrador(); pinta(false); },
    'ap-borra'(b) { if (!confirma(b, 'Toca otra vez para borrar')) return; pon(b.dataset.k, null); pinta(false); },
    'g-edita'(b) { borG = { ...JSON.parse(JSON.stringify(val(b.dataset.k))), k: b.dataset.k }; guardaG(); pinta(true); },
    'g-cancela'() { borG = {}; guardaG(); pinta(false); },
    'g-borra'(b) { if (!confirma(b, 'Toca otra vez para borrar')) return; if (borG.k === b.dataset.k) { borG = {}; guardaG(); } pon(b.dataset.k, null); pinta(false); },
    'ver-rep'() { sesion.abierta = true; pinta(false); },
    rep(b) {
      const c = sesion.l[sesion.i], v = val(c.k) || { c: -1 }, n = +b.dataset.v;
      const caja = n === 2 ? Math.min(v.c + 1, PASOS.length - 1) : n === 1 ? Math.max(v.c, 0) : 0;
      pon(c.k, { c: n ? caja : -1, d: masDias(n ? PASOS[caja] : 1) });
      if (n === 2) sesion.bien++;
      sesion.i++; sesion.abierta = false; pinta(false);
    }
  };
  const mueve = (b, d) => { const i = +b.closest('li').dataset.i; cambiaTaller($('[data-taller]').dataset.taller, t => { const [x] = t.bloques.splice(i, 1); t.bloques.splice(i + d, 0, x); }); $(`#bloques li[data-i="${i + d}"] [data-act="${d < 0 ? 'subir' : 'bajar'}"]`)?.focus(); };
  main.addEventListener('click', e => { const f = e.target.closest('[data-pub]'); if (f) F.dinamicas = { q: '', g: '', p: f.dataset.pub, n: '' };
    const pa = e.target.closest('[data-paso]'); if (pa) paso = { [pa.getAttribute('href').slice(1)]: pa.dataset.paso };
    const g = e.target.closest('[data-grab]'); if (g && !borG.k && !(borG.p || []).some(Boolean)) { const s = IDX.get(g.dataset.grab); borG = { t: s.n >= 1 && s.n <= 40 ? `Semana ${s.n}: ${s.t}` : s.t, f: dia() }; guardaG(); }
    const b = e.target.closest('[data-act]'); if (b && ACC[b.dataset.act]) ACC[b.dataset.act](b); });
  /* Si la página se actualiza mientras está abierta: vuelve al mismo sitio, con los mismos filtros y el repaso a medias */
  window.claude?.hot?.snapshot?.(() => ({ F, AB, paso, y: scrollY, s: sesion && { k: sesion.l.map(c => c.k), i: sesion.i, bien: sesion.bien, abierta: sesion.abierta } }));
  const recupera = d => {
    if (!d || !D.ruta) return;
    Object.assign(F, d.F || {}); Object.assign(AB, d.AB || {}); paso = d.paso || {};
    if (d.s) { const m = new Map(cartas().map(c => [c.k, c])); sesion = { ...d.s, l: d.s.k.map(k => m.get(k)).filter(Boolean) }; }
    pinta(false); if (d.y) scrollTo(0, d.y);
  };

  /* ───────── Arranque ───────── */
  Promise.all(ARCHIVOS.map(a => fetch(`datos/${a}.json`).then(r => { if (!r.ok) throw new Error(a); return r.json(); }).then(j => { D[a] = j; }))).then(() => {
    for (const a of ARCHIVOS) for (const r of D[a]) IDX.set(r.id, r);
    for (const r of IDX.values()) {
      const s = new Set([...(r.r || []), ...(r.x || [])]);
      for (const m of JSON.stringify(r).matchAll(/\[\[([a-z0-9-]+)\|/g)) s.add(m[1]);
      for (const i of s) { if (!ENTRAN.has(i)) ENTRAN.set(i, new Set()); ENTRAN.get(i).add(r.id); }
    }
    antes = location.hash;
    pinta(false); conecta();
    window.claude?.hot?.ready?.(recupera);
  }).catch(() => { const c = $('#cargando'); if (c) c.textContent = 'No se han podido cargar los contenidos. Cierra la página y vuelve a abrirla.'; });
}
