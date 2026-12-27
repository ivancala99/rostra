/* Escribe un .docx sencillo a partir de una lista de bloques.
   Bloques: {h1}, {h2}, {h3}, {p}, {li}, {num,n}, {nota}, {campo}, {tabla:[[…]], anchos:[…]}, {salto:true}
   El texto admite *cursiva*, **negrita** y [[id|texto]] (del enlace se queda el texto). */
{
  const XML = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const sinEnlaces = s => String(s ?? '').replace(/\[\[([a-z0-9-]+)\|([^\]]+)\]\]/g, '$2');

  const tramos = (s, base = '') => sinEnlaces(s).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map(t => {
    let pr = base, x = t;
    if (/^\*\*[^*]+\*\*$/.test(t)) { x = t.slice(2, -2); pr += '<w:b/>'; }
    else if (/^\*[^*]+\*$/.test(t)) { x = t.slice(1, -1); pr += '<w:i/>'; }
    return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${XML(x)}</w:t></w:r>`;
  }).join('');

  const parrafo = (estilo, s, extra = '') => `<w:p><w:pPr>${estilo ? `<w:pStyle w:val="${estilo}"/>` : ''}${extra}</w:pPr>${tramos(s)}</w:p>`;

  const tabla = (filas, medidas) => {
    const n = Math.max(...filas.map(f => f.length)), ancho = 9500;
    const primera = n > 3 ? 1500 : Math.round(ancho / n);
    const anchos = medidas || Array.from({ length: n }, (_, i) => i === 0 ? primera : Math.round((ancho - primera) / (n - 1 || 1)));
    const borde = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(l => `<w:${l} w:val="single" w:sz="4" w:space="0" w:color="CECECE"/>`).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${ancho}" w:type="dxa"/><w:tblBorders>${borde}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${anchos.map(a => `<w:gridCol w:w="${a}"/>`).join('')}</w:tblGrid>${filas.map((f, i) =>
      `<w:tr><w:trPr><w:cantSplit/>${i === 0 ? '<w:tblHeader/>' : ''}</w:trPr>${anchos.map((a, j) =>
        `<w:tc><w:tcPr><w:tcW w:w="${a}" w:type="dxa"/>${i === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>' : ''}</w:tcPr><w:p><w:pPr><w:pStyle w:val="Celda"/></w:pPr>${tramos(f[j] ?? '', i === 0 ? '<w:b/>' : '')}</w:p></w:tc>`).join('')}</w:tr>`).join('')}</w:tbl><w:p><w:pPr><w:spacing w:after="60"/></w:pPr></w:p>`;
  };

  const cuerpo = bloques => bloques.map(b => {
    if (b.salto) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    if (b.h1 != null) return parrafo('Titulo', b.h1);
    if (b.h2 != null) return parrafo('Apartado', b.h2);
    if (b.h3 != null) return parrafo('Rotulo', b.h3);
    if (b.li != null) return parrafo('Lista', b.li);
    if (b.num != null) return parrafo('Paso', `${b.n}.  ${b.num}`);
    if (b.nota != null) return parrafo('Nota', b.nota);
    if (b.campo != null) return parrafo('Campo', b.campo) + '<w:p><w:pPr><w:pStyle w:val="Hueco"/></w:pPr></w:p>';
    if (b.tabla) return tabla(b.tabla, b.anchos);
    return parrafo('', b.p ?? '');
  }).join('');

  const estilo = (id, nombre, ppr, rpr, base = 'Normal') => `<w:style w:type="paragraph" w:customStyle="1" w:styleId="${id}"><w:name w:val="${nombre}"/><w:basedOn w:val="${base}"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="23"/><w:szCs w:val="23"/><w:lang w:val="es-ES"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
    + estilo('Titulo', 'Título de hoja', '<w:keepNext/><w:spacing w:before="0" w:after="120" w:line="240" w:lineRule="auto"/><w:outlineLvl w:val="0"/>', '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="0C0C0C"/><w:sz w:val="40"/><w:szCs w:val="40"/>')
    + estilo('Apartado', 'Apartado', '<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/>', '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="0C0C0C"/><w:sz w:val="27"/><w:szCs w:val="27"/>')
    + estilo('Rotulo', 'Rótulo', '<w:keepNext/><w:spacing w:before="220" w:after="60"/><w:outlineLvl w:val="2"/>', '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:i/><w:color w:val="0C0C0C"/><w:sz w:val="24"/><w:szCs w:val="24"/>')
    + estilo('Lista', 'Punto', '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="60"/><w:ind w:left="360" w:hanging="260"/>', '')
    + estilo('Paso', 'Paso', '<w:spacing w:after="80"/><w:ind w:left="420" w:hanging="420"/>', '')
    + estilo('Celda', 'Celda', '<w:spacing w:after="0" w:line="252" w:lineRule="auto"/>', '<w:sz w:val="21"/><w:szCs w:val="21"/>')
    + estilo('Nota', 'Nota de hoja', '<w:spacing w:before="200"/>', '<w:i/><w:color w:val="6D6D6D"/><w:sz w:val="20"/><w:szCs w:val="20"/>')
    + estilo('Campo', 'Campo', '<w:keepNext/><w:spacing w:before="140" w:after="0"/>', '<w:b/>')
    + estilo('Hueco', 'Hueco para escribir', '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CECECE"/></w:pBdr><w:spacing w:before="200" w:after="80"/>', '')
    + '</w:styles>';

  const LISTA = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="260"/></w:pPr><w:rPr><w:color w:val="0C0C0C"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;

  const cargaZip = () => window.JSZip ? Promise.resolve(window.JSZip) : new Promise((bien, mal) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    s.onload = () => bien(window.JSZip); s.onerror = () => mal(new Error('No se ha podido cargar el compresor'));
    document.head.append(s);
  });

  window.hacerDocx = async (titulo, bloques) => {
    const Zip = await cargaZip(), z = new Zip();
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    z.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${XML(titulo)}</dc:title></cp:coreProperties>`);
    z.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>');
    z.file('word/styles.xml', ESTILOS);
    z.file('word/numbering.xml', LISTA);
    z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${cuerpo(bloques)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1200" w:bottom="1200" w:left="1200" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  };

  /* La misma hoja como texto plano, para copiar */
  window.hojaATexto = bloques => bloques.map(b => {
    const l = s => sinEnlaces(s).replace(/\*\*?([^*]+)\*\*?/g, '$1');
    if (b.salto) return '\n';
    if (b.h1 != null) return l(b.h1).toUpperCase() + '\n';
    if (b.h2 != null) return '\n' + l(b.h2) + '\n';
    if (b.h3 != null) return '\n' + l(b.h3);
    if (b.li != null) return '• ' + l(b.li);
    if (b.num != null) return `${b.n}. ${l(b.num)}`;
    if (b.campo != null) return l(b.campo) + ': ______________________';
    if (b.tabla) return b.tabla.map(f => f.map(l).join(' | ')).join('\n') + '\n';
    return l(b.nota ?? b.p ?? '');
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
