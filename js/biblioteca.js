// Biblioteca: estante, sagas, desejos e retrospectiva. Os livros chegam por um arquivo importado, nunca pelo código.
import { db } from './db.js';
import { esc, todayISO, confirmBox, toast, go, safeUrl } from './ui.js';
import { S, rerender, notifyChange } from './core.js';
import { regs, reg, saveReg, delReg, formSheet, FORMS, head, win, empty, back, bar, btnNew, editBtn, abas, filtros, pick, search, linkOut, stars, plural, norm, brDate, atalhoBtn, lerJSON, MESES } from './regs.js';
import { importRadar } from './concursos.js';

const C = 'var(--leit)';
const ST = { quero: 'Quero ler', lendo: 'Lendo', lido: 'Lido' };
const PRI = { alta: ['Quero muito', 'var(--aula)'], media: ['Quero', 'var(--vida)'], baixa: ['Um dia', 'var(--conc)'] };
const livros = () => regs('livro').filter((l) => !l.excluidoEm);
export const capa = (l) => `<span class="capa" style="--cor:${/^#[0-9a-f]{3,8}$/i.test(l.cor || '') ? l.cor : '#8f7bb5'}">${l.capa ? `<img data-img="${esc(l.capa)}" alt="" loading="lazy">` : ''}<span class="capa-t">${esc(l.titulo)}</span></span>`;
const num = (v) => Number(String(v ?? '').replace(',', '.')) || 0;

export function viewBiblioteca(r) {
  const sub = r.id || '', k = 'Caderno de leituras';
  const tabs = abas('#/biblioteca', [['', 'Estante'], ['sagas', 'Sagas'], ['desejos', 'Desejos'], ['ano', 'Meu ano'], ['arquivo', 'Importar']], sub, C);
  if (sub === 'sagas') return head(k, 'Sagas', 'O que você tem e o que falta em cada coleção') + tabs + sagas();
  if (sub === 'desejos') return head(k, 'Desejos', '', btnNew('desejo', 'Desejo', C)) + tabs + desejos();
  if (sub === 'ano') return head(k, 'Meu ano de leitura') + tabs + ano();
  if (sub === 'arquivo') return head(k, 'Importar') + tabs + arquivo();
  const all = livros();
  if (!all.length) return `${head(k, 'Biblioteca', '', btnNew('livro', 'Livro', C))}${tabs}${empty('Sua estante está vazia. Traga os livros da sua biblioteca com o arquivo que preparei, ou cadastre um a um.')}<button class="btn block" type="button" style="--c:${C}" data-act="go" data-v="#/biblioteca/arquivo">Importar minha biblioteca</button>`;
  const q = norm(S.q.bib), st = S.ui.bibSt || '', se = S.ui.bibSec || '', ge = S.ui.bibGen || '', or = S.ui.bibOrd || '';
  const list = all.filter((l) => (!st || (st === 'sem' ? !l.status : l.status === st)) && (!se || l.secao === se) && (!ge || l.genero === ge) && (!q || norm([l.titulo, l.original, l.autor, l.saga, l.editora, l.local, l.isbn, l.genero, ...(l.etiquetas || [])].join(' ')).includes(q)));
  const ord = { titulo: (a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'), autor: (a, b) => (a.autor || '').localeCompare(b.autor || '', 'pt-BR') || num(a.ordemVol) - num(b.ordemVol), nota: (a, b) => (b.nota || 0) - (a.nota || 0), novos: (a, b) => b.createdAt - a.createdAt };
  list.sort(ord[or] || ((a, b) => (num(a.ordem) || 9999) - (num(b.ordem) || 9999) || a.titulo.localeCompare(b.titulo, 'pt-BR')));
  const cont = (x) => all.filter((l) => l.status === x).length, lendo = all.filter((l) => l.status === 'lendo'), lim = S.bibN || 60;
  const uni = (f) => [...new Set(all.map((l) => l[f]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')).map((x) => [x, x]);
  return `${head(k, 'Biblioteca', `${plural(all.length, 'livro', 'livros')}, ${plural(cont('lido'), 'lido', 'lidos')}`, btnNew('livro', 'Livro', C))}${tabs}
  ${lendo.length && !q && !st ? win('Lendo agora', C, lendo.map((l) => `<button type="button" class="lendo" data-act="go" data-v="#/livro/${esc(l.id)}">${capa(l)}<span class="miolo"><b>${esc(l.titulo)}</b><small>${esc(l.autor)}</small>${num(l.paginas) ? `${bar((l.pag || 0) / num(l.paginas) * 100, C, 'página atual')}<small>página ${l.pag || 0} de ${num(l.paginas)}</small>` : ''}</span></button>`).join('')) : ''}
  ${search('bib', 'Buscar título, autor, saga ou prateleira')}${filtros('bibSt', [['', 'Todos'], ['quero', `Quero ler (${cont('quero')})`], ['lendo', `Lendo (${cont('lendo')})`], ['lido', `Lidos (${cont('lido')})`], ['sem', 'Sem marcar']], C)}
  <details class="mais" ${se || ge || or ? 'open' : ''}><summary>Mais filtros</summary><div class="grid2">${pick('bibSec', [['', 'Todas as seções'], ...uni('secao')], 'Seção')}${pick('bibGen', [['', 'Todos os gêneros'], ...uni('genero')], 'Gênero')}${pick('bibOrd', [['', 'Ordem da estante'], ['titulo', 'Título'], ['autor', 'Autor'], ['nota', 'Melhor nota'], ['novos', 'Adicionados por último']], 'Ordem')}</div></details>
  <p class="sub m0">${plural(list.length, 'livro', 'livros')}</p>
  ${list.length ? `<div class="estante">${list.slice(0, lim).map((l) => `<button type="button" class="livro" data-act="go" data-v="#/livro/${esc(l.id)}">${capa(l)}<b>${esc(l.titulo)}</b><small>${esc(l.autor)}</small>${l.status ? `<span class="tag" style="--c:${C}">${ST[l.status] || ''}</span>` : ''}</button>`).join('')}</div>` : empty('Nenhum livro com esses filtros.')}
  ${list.length > lim ? '<button class="dashed" type="button" data-act="bib-mais">Mostrar mais</button>' : ''}`;
}

export function viewLivro(r) {
  const l = reg(r.id);
  if (!l || l.excluidoEm) return back('#/biblioteca', 'Biblioteca') + empty('Este livro não está mais na estante.');
  const L = (a, b) => (b ? `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>` : ''), pg = num(l.paginas);
  const saga = l.sagaId && reg('sg-' + l.sagaId);
  return `<div class="row between">${back('#/biblioteca', 'Biblioteca')}<div class="row">${editBtn(l, 'Editar livro')}</div></div>
  <div class="livro-topo">${capa(l)}<div><h1 class="h1 h1p">${esc(l.titulo)}</h1><p class="sub">${esc(l.autor)}</p>${l.saga ? `<p class="sub m0">${esc(l.saga)}${l.volume ? ', volume ' + esc(l.volume) : ''}</p>` : ''}${stars(l.nota, l.id)}</div></div>
  <div class="seg" role="group" aria-label="Situação">${Object.entries(ST).map(([k, v]) => `<button type="button" style="--c:${C}" aria-pressed="${l.status === k}" data-act="livro-st" data-id="${esc(l.id)}" data-v="${k}">${v}</button>`).join('')}</div>
  ${l.status === 'lendo' ? win('Onde parei', C, `${pg ? bar((l.pag || 0) / pg * 100, C, 'página atual') : ''}<form class="row" data-pagina="${esc(l.id)}"><label class="field cresce">Página${pg ? ` (de ${pg})` : ''}<input class="input" type="number" inputmode="numeric" min="0" ${pg ? `max="${pg}"` : ''} name="pag" value="${l.pag || ''}"></label><button class="btn" type="submit" style="--c:${C}">Salvar</button></form>`) : ''}
  ${win('O que senti', 'var(--aula)', `${l.resenha ? `<p class="desc">${esc(l.resenha)}</p>` : '<p class="sub m0">Uma frase já ajuda a lembrar do livro depois.</p>'}${l.inicio || l.fim ? `<p class="sub m0">${[l.inicio && 'começo em ' + brDate(l.inicio), l.fim && 'fim em ' + brDate(l.fim)].filter(Boolean).join(', ')}</p>` : ''}<button class="btn ghost sm" type="button" data-act="livro-resenha" data-id="${esc(l.id)}">Escrever e ajustar datas</button>`)}
  ${l.sinopse ? win('Sinopse', C, `<p class="desc">${esc(l.sinopse)}</p>`) : ''}
  ${win('Ficha', C, `<dl class="ficha">${L('Onde está', l.local)}${L('Título original', l.original)}${L('Editora', l.editora)}${L('Ano', l.ano)}${L('Páginas', l.paginas)}${L('ISBN', l.isbn)}${L('Gênero', (l.generos || []).join(', ') || l.genero)}${L('Seção', l.secao)}${L('Personagens', (l.personagens || []).join(', '))}${L('Etiquetas', (l.etiquetas || []).join(', '))}${L('Edição', l.notaEdicao)}</dl>${saga ? `<button class="link-btn" type="button" data-act="ui-go" data-q="saga" data-t="${esc(saga.nome)}" data-v="#/biblioteca/sagas">Ver a saga completa</button>` : ''}`)}`;
}

// Um volume conta como "tenho" pelo livro ligado a ele, pelo título ou pelo número do volume.
function volumes(s) {
  const da = livros().filter((l) => l.sagaId && 'sg-' + l.sagaId === s.id);
  return (s.volumes || []).map((v) => {
    const l = (v.livro && livros().find((x) => x.id === 'lv-' + v.livro)) || da.find((x) => norm(x.titulo) === norm(v.t)) || (/^\d+([.,]\d+)?$/.test(v.n || '') && da.find((x) => num(x.volume) === num(v.n))) || null;
    return { ...v, l };
  });
}
function sagas() {
  const q = norm(S.q.saga), f = S.ui.sagaF || '', des = new Set(regs('desejo').map((d) => norm(d.titulo)));
  const all = regs('saga').map((s) => ({ s, v: volumes(s) })).sort((a, b) => a.s.nome.localeCompare(b.s.nome, 'pt-BR'));
  const list = all.filter(({ s, v }) => (!q || norm(s.nome + ' ' + v.map((x) => x.t).join(' ')).includes(q)) && (!f || (f === 'falta' ? v.some((x) => !x.l) : v.every((x) => x.l))));
  if (!all.length) return empty('As sagas chegam junto com o arquivo da sua biblioteca.');
  return `${search('saga', 'Buscar saga')}${filtros('sagaF', [['', 'Todas'], ['falta', 'Faltam volumes'], ['completa', 'Completas']], C)}<div class="list cards">${list.map(({ s, v }) => { const n = v.filter((x) => x.l).length; return `<details class="card" ${q || S.sagaAberta === s.id ? 'open' : ''}><summary><b>${esc(s.nome)}</b><span class="sub m0"> ${n} de ${v.length}</span></summary>${bar(v.length ? n / v.length * 100 : 0, C, 'volumes que tenho')}${s.nota ? `<p class="sub m0">${esc(s.nota)}</p>` : ''}<ul class="vols">${v.map((x) => `<li><span>${x.n ? esc(x.n) + '. ' : ''}${esc(x.t)}</span>${x.l ? `<button class="mini" type="button" aria-pressed="true" data-act="go" data-v="#/livro/${esc(x.l.id)}">tenho</button>` : des.has(norm(x.t)) ? '<span class="sub m0">nos desejos</span>' : `<button class="mini" type="button" data-act="saga-quero" data-id="${esc(s.id)}" data-t="${esc(x.t)}" data-n="${esc(x.n || '')}">quero</button>`}</li>`).join('')}</ul></details>`; }).join('') || empty('Nenhuma saga com esse filtro.')}</div>`;
}
function desejos() {
  const rank = { alta: 0, media: 1, baixa: 2 }, list = regs('desejo').sort((a, b) => (rank[a.prioridade] ?? 1) - (rank[b.prioridade] ?? 1) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
  return `<div class="list cards">${list.length ? list.map((d) => `<article class="card desejo">${capa(d)}<div><span class="card-top"><b>${esc(d.titulo)}</b>${editBtn(d, 'Editar desejo')}</span><span class="sub m0">${esc(d.autor)}</span><span class="tag" style="--c:${(PRI[d.prioridade] || PRI.media)[1]}">${(PRI[d.prioridade] || PRI.media)[0]}</span>${(d.links || []).map((u, i) => linkOut(u, 'Ver na loja' + (i ? ' ' + (i + 1) : ''))).join('')}<button class="btn sm" type="button" style="--c:${C}" data-act="desejo-comprei" data-id="${esc(d.id)}">Comprei!</button></div></article>`).join('') : empty('Os livros que você quer comprar ficam aqui.')}</div>`;
}
function ano() {
  const hoje = todayISO().slice(0, 4), lidos = livros().filter((l) => l.status === 'lido' && l.fim), anos = [...new Set([hoje, ...lidos.map((l) => l.fim.slice(0, 4))])].sort().reverse(), a = anos.includes(S.ui.bibAno) ? S.ui.bibAno : hoje;
  const list = lidos.filter((l) => l.fim.startsWith(a)), pg = list.reduce((n, l) => n + num(l.paginas), 0), mes = MESES.map((_, i) => list.filter((l) => Number(l.fim.slice(5, 7)) === i + 1).length), mx = Math.max(1, ...mes);
  const top = (f) => { const m = {}; list.forEach((l) => { if (l[f]) m[l[f]] = (m[l[f]] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  const fav = [...list].filter((l) => l.nota).sort((x, y) => y.nota - x.nota).slice(0, 5), g = top('genero');
  return `${pick('bibAno', anos.map((x) => [x, x]), 'Ano')}
  ${list.length ? `<div class="stat-grid"><div class="stat"><b>${list.length}</b><span>${list.length === 1 ? 'livro lido' : 'livros lidos'}</span></div><div class="stat"><b>${pg.toLocaleString('pt-BR')}</b><span>páginas</span></div><div class="stat"><b class="menor">${esc(top('autor')[0]?.[0] || '')}</b><span>mais presente</span></div></div>
  <div class="cards">${win('Mês a mês', C, `<div class="colunas doze">${mes.map((n, i) => `<div><small>${n || ''}</small><i style="height:${n / mx * 100}%"></i><span>${MESES[i].slice(0, 3)}</span></div>`).join('')}</div>`)}${g.length ? win('Gêneros', C, g.slice(0, 6).map(([x, n]) => `<div class="linha-barra"><span>${esc(x)}</span><span class="sub m0">${n}</span>${bar(n / g[0][1] * 100, C, x)}</div>`).join('')) : ''}</div>
  ${fav.length ? `<h2 class="h2">Favoritos do ano</h2><div class="estante">${fav.map((l) => `<button type="button" class="livro" data-act="go" data-v="#/livro/${esc(l.id)}">${capa(l)}<b>${esc(l.titulo)}</b>${stars(l.nota)}</button>`).join('')}</div>` : ''}
  ${win('Lidos', C, list.sort((x, y) => x.fim.localeCompare(y.fim)).map((l) => `<div class="row between"><span>${esc(l.titulo)}</span><span class="sub m0">${brDate(l.fim)}</span></div>`).join(''))}` : empty(`Nenhuma leitura terminada em ${a}. Quando marcar um livro como lido, ele entra aqui.`)}`;
}
function arquivo() {
  return `${win('Trazer meus livros', C, `<p class="desc">Escolha o arquivo da sua biblioteca. Entram livros, sagas, desejos e capas. Se você importar de novo, o app atualiza as fichas e mantém suas notas, páginas e datas de leitura.</p><label class="btn block" style="--c:${C}">Escolher arquivo<input type="file" accept="application/json,.json" class="sr-only" data-import="biblioteca"></label><p class="sub m0" id="imp-status" role="status"></p>`)}
  ${win('A biblioteca que você compartilha', 'var(--lilac)', `<p class="desc">Ela continua separada para quem você quiser mostrar. O que você muda aqui não aparece lá. Para trazer livros novos de lá, use "Baixar cópia completa" e importe o arquivo aqui.</p>${atalhoBtn('biblioteca', 'Abrir a biblioteca compartilhada')}`)}`;
}

// ---------- Formulários ----------
FORMS.livro = (l) => formSheet({
  title: l ? 'Editar livro' : 'Novo livro', color: C, draft: l ? '' : 'novo:livro',
  data: l ? { ...l, etq: (l.etiquetas || []).join(', ') } : { status: 'quero' },
  fields: [{ n: 'titulo', l: 'Título', req: 1 }, { n: 'autor', l: 'Autor' }, { n: 'capa', l: 'Capa', t: 'img' }, ...(l ? [] : [{ n: 'status', l: 'Situação', t: 'chips', o: Object.entries(ST) }]), { n: 'paginas', l: 'Páginas', t: 'num' }, { n: 'genero', l: 'Gênero' }, { n: 'secao', l: 'Seção da estante' }, { n: 'local', l: 'Onde está' }, { n: 'saga', l: 'Saga' }, { n: 'volume', l: 'Volume' }, { n: 'editora', l: 'Editora' }, { n: 'ano', l: 'Ano' }, { n: 'isbn', l: 'ISBN' }, { n: 'sinopse', l: 'Sinopse', t: 'area' }, { n: 'etq', l: 'Etiquetas, separadas por vírgula' }],
  onSave: async ({ etq, ...o }) => { const n = Object.assign(l || {}, o, { etiquetas: etq.split(',').map((x) => x.trim()).filter(Boolean), editado: true }); if (!n.generos?.length || n.generos.length === 1) n.generos = n.genero ? [n.genero] : []; marcaDatas(n); await saveReg('livro', n); },
  onDelete: l ? async () => { go('#/biblioteca'); if (l.id.startsWith('lv-')) { l.excluidoEm = todayISO(); l.editado = true; await saveReg('livro', l); } else await delReg(l); } /* livro importado fica só escondido, para não voltar na próxima importação */ : null
});
FORMS.desejo = (d) => formSheet({
  title: d ? 'Editar desejo' : 'Novo desejo', color: C, draft: d ? '' : 'novo:desejo', data: d ? { ...d, lk: (d.links || []).join('\n') } : { prioridade: 'media' },
  fields: [{ n: 'titulo', l: 'Título', req: 1 }, { n: 'autor', l: 'Autor' }, { n: 'capa', l: 'Capa', t: 'img' }, { n: 'prioridade', l: 'Vontade', t: 'chips', o: Object.entries(PRI).map(([k, [l, c]]) => [k, l, c]) }, { n: 'lk', l: 'Links das lojas, um por linha', t: 'area', rows: 2 }, { n: 'saga', l: 'Saga' }, { n: 'volume', l: 'Volume' }],
  onSave: async ({ lk, ...o }) => { await saveReg('desejo', Object.assign(d || {}, o, { links: lk.split('\n').map(safeUrl).filter(Boolean) })); },
  onDelete: d ? () => delReg(d) : null
});
function marcaDatas(l) {
  if (l.status === 'lendo' && !l.inicio) l.inicio = todayISO();
  if (l.status === 'lido') { l.fim ||= todayISO(); if (num(l.paginas)) l.pag = num(l.paginas); } else l.fim = '';
}

// ---------- Importação ----------
// Aceita o arquivo preparado por mim e também o "Baixar cópia completa" da biblioteca compartilhada.
const LIVRO = ['titulo', 'original', 'autor', 'ano', 'editora', 'isbn', 'paginas', 'genero', 'generos', 'secao', 'saga', 'sagaId', 'volume', 'ordemVol', 'ordem', 'colecao', 'local', 'sinopse', 'personagens', 'etiquetas', 'cor', 'notaEdicao', 'exComum', 'exDura', 'exEspiral', 'excluidoEm'];
const LISTAS = new Set(['generos', 'personagens', 'etiquetas', 'links']);
const limpa = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, LISTAS.has(k) ? (Array.isArray(o[k]) ? o[k].map(String) : []) : typeof o[k] === 'object' ? '' : o[k]]));
export async function importBiblioteca(d, aviso = () => {}) {
  if (!d || typeof d !== 'object' || !d.livros || typeof d.livros !== 'object') throw new Error('Este arquivo não é da biblioteca.');
  const capas = d.capas || {}, usar = new Map(), novos = [];
  const capaDe = (x) => { const k = [x.capaAsset, x.capaArq].find((c) => c && capas[c]); if (!k) return ''; const id = 'capa-' + k.replace(/[^\w-]/g, '-'); usar.set(id, capas[k]); return id; };
  const add = (id, kind, obj) => { const t = Date.now(); novos.push({ createdAt: t, ...(reg(id) || {}), ...obj, id, kind, updatedAt: t }); };
  for (const [k, x] of Object.entries(d.livros)) {
    if (!x || !x.titulo) continue;
    const id = 'lv-' + k, a = reg(id);
    const o = a?.editado ? {} : limpa(x, LIVRO);
    if (!a?.capa) o.capa = capaDe(x);
    if (!a?.status && x.lido) Object.assign(o, { status: 'lido', fim: a?.fim || String(x.lidoEm || '').slice(0, 10) });
    if (!a?.nota && x.nota) o.nota = Number(x.nota) || 0;
    add(id, 'livro', o);
  }
  for (const [k, x] of Object.entries(d.sagas || {})) if (x?.nome) add('sg-' + k, 'saga', { nome: String(x.nome), nota: String(x.nota || ''), volumes: (x.volumes || []).map((v) => ({ n: String(v.n || ''), t: String(v.t || ''), livro: v.livro || '' })) });
  const comprados = new Set((reg('bib-meta') || {}).comprados || []);
  for (const [k, x] of Object.entries(d.desejos || {})) {
    const id = 'ds-' + k;
    if (!x?.titulo || x.excluidoEm || comprados.has(id)) continue;
    const o = limpa(x, ['titulo', 'autor', 'editora', 'genero', 'isbn', 'saga', 'sagaId', 'volume', 'sinopse', 'prioridade', 'cor', 'links']);
    if (!reg(id)?.capa) o.capa = capaDe(x);
    add(id, 'desejo', o);
  }
  let n = 0;
  for (const [id, url] of usar) {
    if (!/^data:image\//.test(url)) continue;
    await db.put('images', { id, blob: await (await fetch(url)).blob(), createdAt: Date.now() });
    notifyChange('images', id, false);
    if (++n % 20 === 0) aviso(`Guardando capas: ${n} de ${usar.size}`);
  }
  await db.putMany('regs', novos);
  const ids = new Set(novos.map((x) => x.id));
  S.regs = S.regs.filter((x) => !ids.has(x.id)).concat(novos);
  novos.forEach((x) => notifyChange('regs', x.id, false));
  const news = d.news || d.indicators ? await importRadar(d) : 0;
  if (d.atalhos) await saveReg('atalhos', { ...d.atalhos, ...(reg('atalhos') || {}), id: 'atalhos' });
  return { livros: novos.filter((x) => x.kind === 'livro').length, sagas: novos.filter((x) => x.kind === 'saga').length, desejos: novos.filter((x) => x.kind === 'desejo').length, capas: n, news };
}
export const bibImports = {
  biblioteca: async (file) => {
    const st = (t) => { const el = document.getElementById('imp-status'); if (el) el.textContent = t; };
    st('Lendo o arquivo…');
    try {
      const r = await importBiblioteca(await lerJSON(file), st);
      toast(`${r.livros} livros, ${r.sagas} sagas e ${r.desejos} desejos na estante${r.news ? `, ${r.news} notícias guardadas` : ''}`);
      go('#/biblioteca');
    } catch (e) { st(''); throw e; }
  }
};

export const bibliotecaActions = {
  'bib-mais': () => { S.bibN = (S.bibN || 60) + 60; rerender(); },
  'ui-go': (el) => { S.q[el.dataset.q] = el.dataset.t; go(el.dataset.v); },
  'livro-nota': async (el) => { const l = reg(el.dataset.id), v = Number(el.dataset.v); l.nota = l.nota === v ? 0 : v; await saveReg('livro', l); rerender(); },
  'livro-st': async (el) => { const l = reg(el.dataset.id); l.status = l.status === el.dataset.v ? '' : el.dataset.v; marcaDatas(l); await saveReg('livro', l); rerender(); },
  'livro-resenha': (el) => { const l = reg(el.dataset.id); formSheet({ title: 'O que senti', color: 'var(--aula)', data: l, fields: [{ n: 'resenha', l: 'Minhas impressões', t: 'area', rows: 6 }, { n: 'inicio', l: 'Comecei em', t: 'date' }, { n: 'fim', l: 'Terminei em', t: 'date' }], onSave: async (o) => { Object.assign(l, o); if (l.fim) l.status = 'lido'; await saveReg('livro', l); } }); },
  'saga-quero': async (el) => { const s = reg(el.dataset.id); S.sagaAberta = s.id; await saveReg('desejo', { titulo: el.dataset.t, volume: el.dataset.n, saga: s.nome, sagaId: s.id.replace(/^sg-/, ''), autor: livros().find((l) => 'sg-' + l.sagaId === s.id)?.autor || '', prioridade: 'media', links: [] }); rerender(); toast('Está nos desejos'); },
  'desejo-comprei': async (el) => {
    const d = reg(el.dataset.id), { kind, id, links, prioridade, createdAt, ...resto } = d;
    // Guarda quais desejos já viraram livro, para uma nova importação não trazê-los de volta.
    const meta = reg('bib-meta') || { id: 'bib-meta' };
    meta.comprados = [...new Set([...(meta.comprados || []), id])];
    await saveReg('meta', meta);
    const l = await saveReg('livro', { ...resto, status: 'quero' });
    d.capa = '';
    await delReg(d);
    go('#/livro/' + l.id); toast('Livro novo na estante!');
  }
};
export async function salvarPagina(form) {
  const l = reg(form.dataset.pagina), v = Number(new FormData(form).get('pag')) || 0, t = num(l.paginas);
  l.pag = t ? Math.min(v, t) : v;
  if (t && l.pag >= t && await confirmBox('Terminou o livro?', { ok: 'Terminei!', danger: false })) { l.status = 'lido'; marcaDatas(l); }
  await saveReg('livro', l); rerender(); toast('Página salva');
}
