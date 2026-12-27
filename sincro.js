/* Rostra · sincronización con un repositorio PRIVADO de GitHub (solo en la versión de GitHub Pages).
   El avance se guarda en avance.json y la foto en foto.json. Cada dato lleva su hora y gana el más reciente,
   así que móvil y ordenador pueden escribir a la vez. La clave se queda en el navegador de cada dispositivo. */
window.Sincro = (() => {
  const API = 'https://api.github.com', CFG = 'rostra:github', ARCH = ['avance.json', 'foto.json'];
  const deQuien = k => k === 'foto' ? ARCH[1] : ARCH[0];
  let cfg = null, h = null, reloj = 0, enCurso = false, otra = false, texto = '';
  const sha = {}, alli = {};
  try { cfg = JSON.parse(localStorage.getItem(CFG)); } catch { cfg = null; }
  const di = (t, mal) => { texto = t; h?.estado(t, !!mal); };
  const fallo = (codigo, msj) => Object.assign(new Error(msj), { codigo });
  async function pide(ruta, op = {}, t = cfg.t) {
    let r;
    try { r = await fetch(API + ruta, { ...op, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + t } }); }
    catch { throw fallo('red', 'Sin conexión: se guardará al volver.'); }
    if (r.ok) return r.json();
    if (r.status === 401) throw fallo(401, 'GitHub no acepta la clave: puede que haya caducado o que falte un trozo.');
    if (r.status === 403 || r.status === 429) throw fallo(403, op.method === 'PUT' ? 'La clave no puede escribir. En «Contents» tiene que poner «Read and write».' : 'GitHub pide esperar un poco. Lo vuelvo a intentar solo.');
    throw fallo(r.status, 'GitHub ha respondido con un error (' + r.status + ').');
  }
  const aB64 = s => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(o); };
  const deB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const base = () => `/repos/${cfg.o}/${cfg.r}`;
  async function baja(f) {
    let j;
    try { j = await pide(`${base()}/contents/${f}`); }
    catch (e) { if (e.codigo === 404) { sha[f] = null; alli[f] = {}; return; } throw e; }
    if (j.sha === sha[f]) return;
    const b64 = j.content || (await pide(`${base()}/git/blobs/${j.sha}`)).content;
    let B; try { B = JSON.parse(deB64(b64)); } catch { throw fallo('roto', `El archivo ${f} de GitHub no se puede leer. No he tocado nada.`); }
    sha[f] = j.sha; alli[f] = B; h.mezcla(B);
  }
  const falta = f => { const A = h.lee(), B = alli[f] || {}; return Object.keys(A).some(k => deQuien(k) === f && !(B[k]?.m >= A[k].m)); };
  async function sube(f) {
    for (let v = 0; v < 4 && falta(f); v++) {
      const A = h.lee(), B = { ...alli[f] };
      for (const k in A) if (deQuien(k) === f && !(B[k]?.m >= A[k].m)) B[k] = JSON.parse(JSON.stringify(A[k]));
      try {
        const j = await pide(`${base()}/contents/${f}`, { method: 'PUT', body: JSON.stringify({ message: f === ARCH[1] ? 'Foto' : 'Avance', content: aB64(JSON.stringify(B)), ...(sha[f] ? { sha: sha[f] } : {}) }) });
        sha[f] = j.content.sha; alli[f] = B;
      } catch (e) { if (e.codigo !== 409 && e.codigo !== 422) throw e; sha[f] = undefined; await baja(f); }
    }
  }
  async function pon() {
    if (!cfg || !h) return;
    if (enCurso) { otra = true; return; }
    enCurso = true; clearTimeout(reloj);
    try { for (const f of ARCH) { await baja(f); await sube(f); } di(`Al día en móvil y ordenador, ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.`); }
    catch (e) { di(e.message, e.codigo !== 'red'); }
    enCurso = false;
    if (otra) { otra = false; toca(); }
  }
  const toca = () => { if (!cfg) return; di('Guardando…'); clearTimeout(reloj); reloj = setTimeout(pon, 4000); };
  function crea(manejador) {
    h = manejador; if (cfg) { di('Buscando tu avance…'); pon(); } else di('');
    document.addEventListener('visibilitychange', () => { if (cfg) pon(); });
    addEventListener('online', pon);
    setInterval(() => { if (cfg && !document.hidden) pon(); }, 60000);
  }
  async function conecta(t, r) {
    t = t.trim(); r = r.trim().split('/').pop() || 'rostra-avance';
    const yo = await pide('/user', {}, t); let repo;
    try { repo = await pide(`/repos/${yo.login}/${encodeURIComponent(r)}`, {}, t); }
    catch (e) { throw e.codigo === 404 ? fallo(404, `La clave funciona, pero no llega al repositorio «${r}». Créalo y elígelo en «Only select repositories».`) : e; }
    if (!repo.private) throw fallo('publico', `«${r}» es público y cualquiera leería tus notas. Hazlo privado y vuelve a probar.`);
    cfg = { o: yo.login, r: repo.name, t, n: (yo.name || '').trim().split(/\s+/)[0] };
    try { localStorage.setItem(CFG, JSON.stringify(cfg)); } catch { /* solo esta visita */ }
    for (const f of ARCH) { sha[f] = undefined; alli[f] = {}; }
    await pon();
  }
  function olvida() { cfg = null; clearTimeout(reloj); try { localStorage.removeItem(CFG); } catch { /* nada */ } di(''); }
  return { crea, conecta, olvida, toca, pon, get texto() { return texto; }, get cfg() { return cfg; } };
})();
