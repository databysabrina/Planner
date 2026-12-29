// Estante dos cadernos, índice do papel, hábitos, humor, listas, fechamento da semana, flor do dia e busca.
import { esc, uid, icon, todayISO, addDays, parseISO, go } from './ui.js';
import { S, saveItem, rerender, weekStartMon } from './core.js';
import { regs, reg, saveReg, delReg, formSheet, simpleForm, FORMS, CAD, head, win, empty, back, bar, btnNew, editBtn, abas, filtros, search, photo, plural, norm, brDate, dm, diaReg, WD } from './regs.js';
import { errosHoje } from './concursos.js';
import { cena } from './cena.js';

// ---------- Flor do dia ----------
const PET = [['aula', 'Sala de aula'], ['conc', 'Concurso'], ['curs', 'Cursos'], ['leit', 'Leituras'], ['vida', 'Vida']];
export function topoHoje(dia, texto, aviso) {
  const f = diaReg().flor, n = PET.filter(([k]) => f[k]).length, rev = errosHoje().length, tipo = S.ui.cena === 'montanha' ? 'montanha' : 'jardim';
  return `<section class="hero">${cena(tipo, PET.map(([k]) => f[k]))}
  <div class="hero-t"><div><div class="path">${esc(dia)}, ${esc(texto)}</div><h1 class="h1">${esc(saudacao())}</h1></div><a class="icon-btn vidro" href="#/config" aria-label="Ajustes e backup">${icon.gear}</a></div>
  <div class="hero-b"><span class="vidro pilula">${esc(aviso)}</span><button type="button" class="vidro pilula" data-act="cena" data-v="${tipo === 'jardim' ? 'montanha' : 'jardim'}">${tipo === 'jardim' ? 'Ver montanha' : 'Ver jardim'}</button></div></section>
  <section class="flor"><b>${n === 5 ? 'Jardim completo! <i>Pode descansar.</i>' : `<i>${n} de 5</i> flores abertas hoje`}</b><p class="sub m0">Cada registro abre a flor do assunto. Fez no papel? Toque nela.</p><div class="canteiro">${PET.map(([k, l]) => `<button type="button" style="--c:var(--${k})" aria-pressed="${!!f[k]}" data-act="petala" data-v="${k}"><span class="flor-i" aria-hidden="true"><svg viewBox="-20 -20 40 40">${[0, 72, 144, 216, 288].map((x) => `<ellipse cy="-9" rx="6.500" ry="9" transform="rotate(${x})"/>`).join('')}<circle r="4.500"/></svg></span>${l}</button>`).join('')}</div></section>
  <div class="atalhos"><button type="button" class="btn ghost sm" data-act="go" data-v="#/busca">Buscar em tudo</button>${rev ? `<button type="button" class="btn sm" style="--c:var(--conc)" data-act="go" data-v="#/estudos/erros">${plural(rev, 'erro', 'erros')} para revisar</button>` : ''}<button type="button" class="btn ghost sm" data-act="go" data-v="#/vida">Hábitos e humor</button>${[0, 5, 6].includes(new Date().getDay()) && !reg('sem-' + weekStartMon(todayISO())) ? '<button type="button" class="btn sm" style="--c:var(--vida)" data-act="go" data-v="#/vida/semana">Fechar a semana</button>' : ''}</div>`;
}
export const saudacao = () => { const h = new Date().getHours(); return `${h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${S.ui.nome ? ', ' + S.ui.nome : ''}`; };

// ---------- Estante dos cadernos ----------
const LINKS = {
  planner: [['#/hoje', 'Hoje'], ['#/agenda', 'Agenda'], ['#/tarefas', 'Tarefas'], ['#/vida', 'Hábitos e humor'], ['#/vida/listas', 'Listas'], ['#/vida/semana', 'Fechamento da semana'], ['#/financas', 'Finanças'], ['#/financas/contas', 'Contas do mês']],
  aula: [['#/escola', 'Turmas e grade'], ['#/escola/calendario', 'Calendário do bimestre'], ['#/escola/banco', 'Banco de atividades']],
  conc: [['#/estudos', 'Meus concursos'], ['#/estudo', 'Caderno do Banrisul'], ['#/estudos/procurar', 'Procurar concursos'], ['#/estudos/radar', 'Notícias guardadas'], ['#/estudos/erros', 'Fichas de erros'], ['#/estudos/questoes', 'Placar de questões'], ['#/estudos/tempo', 'Cronômetro']],
  curs: [['#/cursos', 'Meus cursos'], ['#/cursos/certificados', 'Certificados'], ['#/cursos/cornell', 'Resumos Cornell']],
  leit: [['#/biblioteca', 'Biblioteca'], ['#/biblioteca/sagas', 'Sagas'], ['#/biblioteca/desejos', 'Desejos'], ['#/biblioteca/ano', 'Meu ano de leitura']],
  bolso: [['#/notas', 'Anotações rápidas']]
};
const DESENHO = {
  planner: '<path d="M8 6h20v26H8zM8 13h20M14 4v5M22 4v5M13 19h3M20 19h3M13 25h3"/>', aula: '<path d="M4 15l14-7 14 7-14 7zM10 18v8c5 4 11 4 16 0v-8"/>', conc: '<path d="M10 5h16v26H10zM6 10h6M6 16h6M6 22h6M6 28h6M17 13h5M17 19h5"/>',
  curs: '<path d="M7 5h22v26H7zM14 5v20M7 25h22M18 11h7M18 16h7"/>', leit: '<path d="M18 9C14 6 9 6 5 7v21c4-1 9-1 13 2 4-3 9-3 13-2V7c-4-1-9-1-13 2zM18 9v21"/>', bolso: '<path d="M11 6h14v24H11zM15 6V3h6v3M15 14h6M15 19h6"/>'
};
export function viewCadernos() {
  return `${head('Papel e aplicativo juntos', 'Cadernos', '', btnNew('indice', 'Página', 'var(--lilac)'))}
  <div class="nbs">${Object.entries(CAD).map(([k, c]) => `<button type="button" class="nb" style="--c:${c.c}" data-act="go" data-v="#/caderno/${k}"><b>${c.nome}</b><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESENHO[k]}</svg><small>${c.sub}</small></button>`).join('')}</div>
  <button class="btn ghost block" type="button" data-act="go" data-v="#/busca">Buscar em tudo</button>
  ${indiceHtml(regs('indice'), true)}`;
}
export function viewCaderno(r) {
  const c = CAD[r.id];
  if (!c) return back('#/cadernos', 'Cadernos');
  const notas = S.notes.filter((n) => (r.id === 'bolso' ? !n.cad || n.cad === 'bolso' : n.cad === r.id)).sort((a, b) => b.updatedAt - a.updatedAt);
  return `${back('#/cadernos', 'Cadernos')}${head('Caderno', c.nome, c.sub, btnNew('indice', 'Página', c.c, `data-caderno="${r.id}"`))}
  <div class="atalho-grid">${LINKS[r.id].map(([h, l]) => `<button type="button" class="atalho" style="--c:${c.c}" data-act="go" data-v="${h}">${l}</button>`).join('')}</div>
  ${notas.length ? win(r.id === 'bolso' ? 'Anotações para arquivar' : 'Anotações arquivadas aqui', c.c, notas.slice(0, 20).map((n) => `<button type="button" class="nota-linha" data-act="open-note" data-id="${n.id}">${esc(n.text)}</button>`).join('')) : ''}
  ${indiceHtml(regs('indice').filter((i) => i.caderno === r.id), false)}`;
}
function indiceHtml(all, geral) {
  const q = norm(S.q.indice), list = all.filter((i) => !q || norm([i.titulo, i.obs, i.pagina, CAD[i.caderno]?.nome].join(' ')).includes(q)).sort((a, b) => a.caderno.localeCompare(b.caderno) || String(a.pagina).localeCompare(String(b.pagina), 'pt-BR', { numeric: true }));
  return `<h2 class="h2">Índice do papel</h2>${all.length > 5 || q ? search('indice', 'Em que página está?') : ''}<div class="list cards">${list.length ? list.map((i) => `<article class="card linha"><span class="quando pag" style="--c:${CAD[i.caderno]?.c}"><small>pág.</small><b>${esc(i.pagina)}</b></span><span class="miolo"><b>${esc(i.titulo)}</b><small>${geral ? esc(CAD[i.caderno]?.nome || '') + (i.obs ? ' · ' : '') : ''}${esc(i.obs)}</small>${photo(i.img, 'Foto da página')}</span>${editBtn(i, 'Editar página')}</article>`).join('') : empty(q ? 'Nada encontrado no índice.' : 'Anotou algo importante no papel? Registre o caderno e a página, e encontre depois pela busca.')}</div>`;
}
simpleForm('indice', { novo: 'Página do caderno', editar: 'Editar página', color: 'var(--lilac)', defaults: (ds) => ({ caderno: ds.caderno || 'planner', date: todayISO() }), fields: [{ n: 'caderno', l: 'Caderno', t: 'chips', o: Object.entries(CAD).map(([k, c]) => [k, c.nome, c.c]) }, { n: 'pagina', l: 'Página', req: 1, ph: 'Ex.: 42' }, { n: 'titulo', l: 'O que tem nela', req: 1, ph: 'Ex.: Mapa mental de crase' }, { n: 'obs', l: 'Detalhes', t: 'area', rows: 2 }, { n: 'img', l: 'Foto da página', t: 'img' }] });

// ---------- Vida ----------
const V = 'var(--vida)';
const HUMOR = [['1', 'Difícil', '#cbc5ec'], ['2', 'Baixo', '#b4d0ea'], ['3', 'Ok', '#f0dc94'], ['4', 'Bom', '#b9dab0'], ['5', 'Ótimo', '#f3b9b5']];
const rosto = (n) => `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="${HUMOR[n - 1][2]}" stroke="currentColor" stroke-width="1.6"/><circle cx="11.5" cy="13" r="1.6" fill="currentColor"/><circle cx="20.5" cy="13" r="1.6" fill="currentColor"/><path d="${['M10.5 22.5q5.5-6 11 0', 'M11 21.5q5-3 10 0', 'M11 20.5h10', 'M11 19.5q5 4 10 0', 'M10 18q6 9 12 0z'][n - 1]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export function viewVida(r) {
  const sub = r.id || '', tabs = abas('#/vida', [['', 'Hábitos e humor'], ['listas', 'Listas'], ['semana', 'Fechar a semana']], sub, V), k = 'Caderno planner';
  if (sub === 'listas') return head(k, 'Listas', '', btnNew('lista', 'Lista', V)) + tabs + listas();
  if (sub === 'semana') return head(k, 'Fechar a semana', 'Dez minutos para olhar para trás e escolher o que importa') + tabs + semana();
  const today = todayISO(), dia = diaReg(), hs = regs('habito').sort((a, b) => a.createdAt - b.createdAt), sete = [...Array(7)].map((_, i) => addDays(today, i - 6));
  const seq = (h) => { let n = 0, d = today; if (!diaReg(d).hab[h.id]) d = addDays(d, -1); while (reg('dia-' + d)?.hab?.[h.id]) { n++; d = addDays(d, -1); } return n; };
  const ini = today.slice(0, 8) + '01', fim = new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0).getDate(), off = parseISO(ini).getDay();
  return `${head(k, 'Vida', '', btnNew('habito', 'Hábito', V))}${tabs}
  ${win('Como foi seu dia?', V, `<div class="humores">${HUMOR.map(([v, l]) => `<button type="button" aria-pressed="${dia.humor === v}" data-act="humor" data-v="${v}">${rosto(v)}<span>${l}</span></button>`).join('')}</div>${dia.nota ? `<p class="desc">${esc(dia.nota)}</p>` : ''}<button class="link-btn" type="button" data-act="dia-nota">${dia.nota ? 'Editar a frase do dia' : 'Escrever uma frase sobre o dia'}</button>`)}
  ${win('Hábitos', V, hs.length ? `<div class="hab hab-h"><span></span>${sete.map((d) => `<small>${WD[parseISO(d).getDay()]}</small>`).join('')}</div>${hs.map((h) => `<div class="hab"><button type="button" class="hab-n" data-act="reg" data-kind="habito" data-id="${h.id}"><b>${esc(h.nome)}</b><small>${seq(h) > 1 ? seq(h) + ' dias seguidos' : ''}</small></button>${sete.map((d) => { const on = !!reg('dia-' + d)?.hab?.[h.id]; return `<button type="button" class="ck ${on ? 'on' : ''}" style="--c:${h.color || V}" aria-pressed="${on}" data-act="hab" data-id="${h.id}" data-date="${d}" aria-label="${esc(h.nome)}, ${brDate(d)}">${icon.check}</button>`; }).join('')}</div>`).join('')}` : '<p class="sub m0">Comece com um ou dois: beber água, ler 20 minutos, caminhar.</p>')}
  ${win('Humor do mês', V, `<div class="mapa">${WD.map((d) => `<small>${d}</small>`).join('')}${'<span></span>'.repeat(off)}${[...Array(fim)].map((_, i) => { const d = ini.slice(0, 8) + String(i + 1).padStart(2, '0'), x = reg('dia-' + d), h = x?.humor; return `<span class="mdia" style="${h ? `background:${HUMOR[h - 1][2]}` : ''}" title="${esc([brDate(d), h && HUMOR[h - 1][1], x?.nota].filter(Boolean).join(': '))}">${i + 1}</span>`; }).join('')}</div><div class="legend">${HUMOR.map(([, l, c]) => `<span style="--c:${c}">${l}</span>`).join('')}</div>`)}`;
}
function listas() {
  const all = regs('lista').sort((a, b) => b.updatedAt - a.updatedAt);
  return `<div class="cards">${all.length ? all.map((l) => { const it = l.itens || [], n = it.filter((i) => i.ok).length; return win(l.nome, V, `${it.map((i) => `<div class="item-row ${i.ok ? 'done' : ''}"><button class="check" type="button" style="--c:${V}" data-act="lista-ok" data-id="${l.id}" data-i="${i.id}" aria-pressed="${!!i.ok}"><span class="box">${i.ok ? icon.check : ''}</span><span class="check-text">${esc(i.t)}</span></button><button class="icon-btn" type="button" data-act="lista-del" data-id="${l.id}" data-i="${i.id}" aria-label="Remover ${esc(i.t)}">${icon.trash}</button></div>`).join('')}<form class="row" data-lista="${l.id}"><label class="cresce"><span class="sr-only">Novo item</span><input class="input" name="t" placeholder="Novo item…" autocomplete="off"></label><button class="btn sm" type="submit" style="--c:${V}" aria-label="Adicionar item">${icon.plus}</button></form>${n ? `<button class="link-btn" type="button" data-act="lista-limpa" data-id="${l.id}">Desmarcar todos para usar de novo</button>` : ''}`, `<span class="row">${n}/${it.length}${editBtn(l, 'Editar lista')}</span>`); }).join('') : empty('Mercado, papelaria, mala de viagem: listas que você usa mais de uma vez.')}</div>`;
}
const PERG = [['bem', 'O que deu certo?'], ['dificil', 'O que foi difícil?'], ['aprendi', 'O que aprendi?'], ['grata', 'Por que sou grata?'], ['soltar', 'O que posso soltar?']];
function semana() {
  const seg = weekStartMon(todayISO()), at = reg('sem-' + seg), ant = regs('semana').filter((s) => s.date !== seg).sort((a, b) => b.date.localeCompare(a.date)), fim = addDays(seg, 6), na = (l) => l.filter((x) => x.date >= seg && x.date <= fim);
  const bl = (s) => `<dl class="ficha">${PERG.map(([k, l]) => (s[k] ? `<div><dt>${l}</dt><dd>${esc(s[k])}</dd></div>` : '')).join('')}${(s.prio || []).some(Boolean) ? `<div><dt>Três prioridades</dt><dd>${esc(s.prio.filter(Boolean).join('\n'))}</dd></div>` : ''}</dl>`;
  const fatos = [[na(regs('aula').filter((a) => a.dada)).length, 'aula registrada', 'aulas registradas'], [na(regs('questao')).reduce((a, q) => a + q.total, 0), 'questão feita', 'questões feitas'], [na(regs('sessao')).reduce((a, s) => a + s.min, 0), 'minuto de estudo', 'minutos de estudo'], [S.tasks.filter((t) => t.status === 'final' && t.finishedAt >= parseISO(seg).getTime()).length, 'tarefa finalizada', 'tarefas finalizadas']].filter((x) => x[0]);
  return `${win(`Semana de ${dm(seg)} a ${dm(fim)}`, V, `${fatos.length ? `<div class="meta">${fatos.map(([n, a, b]) => `<span class="forte">${plural(n, a, b)}</span>`).join('')}</div>` : ''}${at ? bl(at) : '<p class="desc">Cinco perguntas curtas e três prioridades. As prioridades viram tarefas para a próxima semana.</p>'}<button class="btn block" type="button" style="--c:${V}" data-act="reg" data-kind="semana" ${at ? `data-id="${at.id}"` : ''}>${at ? 'Editar' : 'Fechar esta semana'}</button>`)}
  ${ant.map((s) => `<details class="card"><summary><b>Semana de ${brDate(s.date)}</b></summary>${bl(s)}</details>`).join('')}`;
}
FORMS.semana = (s) => {
  const seg = weekStartMon(todayISO()), d = s ? { ...s, p1: s.prio?.[0], p2: s.prio?.[1], p3: s.prio?.[2] } : {};
  formSheet({
    title: 'Fechar a semana', color: V, data: d, draft: s ? '' : 'sem-' + seg,
    fields: [...PERG.map(([n, l]) => ({ n, l, t: 'area', rows: 2 })), { n: 'p1', l: 'Prioridade 1 da próxima semana' }, { n: 'p2', l: 'Prioridade 2' }, { n: 'p3', l: 'Prioridade 3' }],
    onSave: async ({ p1, p2, p3, ...o }) => {
      const rec = Object.assign(s || { id: 'sem-' + seg, date: seg, feitas: [] }, o, { prio: [p1, p2, p3] });
      // Cada prioridade vira tarefa uma única vez, mesmo que o fechamento seja editado depois.
      for (const p of rec.prio.filter(Boolean)) {
        if ((rec.feitas ||= []).includes(p)) continue;
        await saveItem('tasks', { id: uid(), title: p, cat: 'pessoal', status: 'afazer', due: '', top: true, desc: '', links: [], subs: [], comments: [], imageIds: [], closing: null, finishedAt: 0 });
        rec.feitas.push(p);
      }
      await saveReg('semana', rec);
    }
  });
};
simpleForm('habito', { novo: 'Novo hábito', editar: 'Editar hábito', color: V, fields: [{ n: 'nome', l: 'Hábito', req: 1, ph: 'Ex.: Ler 20 minutos' }, { n: 'color', l: 'Cor', t: 'color' }] });
FORMS.lista = (l) => formSheet({
  title: l ? 'Editar lista' : 'Nova lista', color: V, data: l ? { nome: l.nome, txt: (l.itens || []).map((i) => i.t).join('\n') } : {}, draft: l ? '' : 'novo:lista', fields: [{ n: 'nome', l: 'Nome', req: 1, ph: 'Ex.: Mercado' }, { n: 'txt', l: 'Itens, um por linha', t: 'area', rows: 6 }],
  onSave: async (o) => { const v = [...(l?.itens || [])]; const itens = o.txt.split('\n').map((x) => x.trim()).filter(Boolean).map((t) => { const i = v.findIndex((x) => x.t === t); return i >= 0 ? v.splice(i, 1)[0] : { id: uid(), t, ok: false }; }); await saveReg('lista', Object.assign(l || {}, { nome: o.nome, itens })); },
  onDelete: l ? async () => { await delReg(l); } : null
});

// ---------- Busca em tudo ----------
const BUSCA = {
  turma: ['Turma', (r) => [r.nome, [r.disciplina, r.escola, ...(r.alunos || []).map((a) => a.nome)]], (r) => '#/turma/' + r.id],
  aula: ['Aula', (r) => [`${r.tema || 'Aula'} (${reg(r.turma)?.nome || ''}, ${dm(r.date)})`, [r.objetivo, r.roteiro, r.materiais, r.casa, r.registro, r.faltou]], (r) => `#/aula/${r.turma}/${r.date}/${r.h}`],
  entrega: ['Entrega', (r) => [r.titulo, [reg(r.turma)?.nome]], (r) => `#/turma/${r.turma}/entregas`],
  obs: ['Observação', (r) => [r.texto, [(reg(r.turma)?.alunos || []).find((a) => a.id === r.aluno)?.nome]], (r) => `#/turma/${r.turma}/obs`],
  atividade: ['Atividade', (r) => [r.titulo, [r.disciplina, r.ano, r.tags, r.desc, r.nota]], () => '#/escola/banco', 'banco'],
  letivo: ['Data da escola', (r) => [r.titulo, [brDate(r.date)]], () => '#/escola/calendario'],
  erro: ['Ficha de erro', (r) => [r.questao, [r.disc, r.certo, r.porque]], () => '#/estudos/erros'],
  noticia: ['Notícia', (r) => [r.title, [r.summary, r.source, r.category, ...(r.keywords || [])]], () => '#/estudos/radar', 'radar'],
  achado: ['Concurso encontrado', (r) => [r.titulo, [r.cargo, r.obs]], () => '#/estudos/procurar'],
  bnota: ['Anotação do Banrisul', (r) => [r.titulo, r.linhas], () => '#/estudo/caderno'],
  bmapa: ['Mapa mental', (r) => [r.titulo, [r.txt]], () => '#/estudo/mapas'],
  curso: ['Curso', (r) => [r.nome, [r.inst, r.obs]], () => '#/cursos'],
  cert: ['Certificado', (r) => [r.nome, [r.inst]], () => '#/cursos/certificados'],
  cornell: ['Resumo', (r) => [r.titulo, [r.pistas, r.notas, r.resumo]], (r) => '#/cornell/' + r.id],
  livro: ['Livro', (r) => [r.titulo, [r.autor, r.saga, r.original, r.local, r.resenha, ...(r.etiquetas || [])]], (r) => '#/livro/' + r.id],
  desejo: ['Desejo', (r) => [r.titulo, [r.autor, r.saga]], () => '#/biblioteca/desejos'],
  saga: ['Saga', (r) => [r.nome, (r.volumes || []).map((v) => v.t)], () => '#/biblioteca/sagas', 'saga'],
  gasto: ['Lançamento', (r) => [`${r.desc} (${dm(r.date)})`, [r.setor]], () => '#/financas', '', (r) => { S.finMes = r.date.slice(0, 7); }],
  conta: ['Conta', (r) => [r.nome, [r.setor]], () => '#/financas/contas'],
  lista: ['Lista', (r) => [r.nome, (r.itens || []).map((i) => i.t)], () => '#/vida/listas'],
  semana: ['Semana', (r) => ['Semana de ' + brDate(r.date), [...PERG.map(([k]) => r[k]), ...(r.prio || [])]], () => '#/vida/semana'],
  dia: ['Dia', (r) => [r.nota ? brDate(r.date) + ': ' + r.nota : '', []], () => '#/vida'],
  indice: ['Página do caderno', (r) => [`${CAD[r.caderno]?.nome}, pág. ${r.pagina}: ${r.titulo}`, [r.obs]], (r) => '#/caderno/' + r.caderno]
};
export function buscar(q) {
  const ps = norm(q).split(/\s+/).filter(Boolean), out = [];
  if (!ps.length) return out;
  const add = (tipo, titulo, resto, hash, x = {}) => { if (!titulo) return; const a = norm(titulo), t = a + ' ' + norm((resto || []).filter(Boolean).join(' ')); if (ps.every((p) => t.includes(p))) out.push({ tipo, titulo, hash, peso: ps.every((p) => a.includes(p)) ? 0 : 1, ...x }); };
  S.tasks.forEach((t) => add('Tarefa', t.title, [t.desc, ...t.subs.map((s) => s.text), ...t.comments.map((c) => c.text), t.closing?.onde, t.closing?.para, t.closing?.obs], '#/tarefa/' + t.id));
  S.notes.forEach((n) => add('Anotação', n.text, [], '', { nota: n.id }));
  S.events.forEach((e) => add('Evento', e.title, [e.place, e.desc], '', { ev: e.id, date: e.date }));
  S.projects.forEach((p) => add('Projeto', p.name, [p.goal, ...Object.values(p.edital || {}).filter((v) => typeof v === 'string'), ...(p.subjects || []).map((s) => s.name), ...(p.topics || []).map((t) => t.t)], '#/projeto/' + p.id));
  for (const r of S.regs) { const b = BUSCA[r.kind]; if (!b || r.excluidoEm) continue; const [t, resto] = b[1](r); add(b[0], t, resto, b[2](r), { rid: r.id }); }
  return out.sort((a, b) => a.peso - b.peso);
}
export function viewBusca() {
  const q = S.q.tudo || '', res = q.trim().length > 1 ? buscar(q) : [], tipos = [...new Set(res.map((x) => x.tipo))];
  return `${back('#/hoje', 'Hoje')}${head('Todos os cadernos', 'Busca')}${search('tudo', 'Livro, aluno, assunto, página…')}
  ${q.trim().length > 1 ? `<p class="sub m0">${plural(res.length, 'resultado', 'resultados')}</p>` : ''}${tipos.map((t) => win(t, 'var(--lilac)', res.filter((x) => x.tipo === t).slice(0, 12).map((x) => `<button type="button" class="nota-linha" ${x.nota ? `data-act="open-note" data-id="${esc(x.nota)}"` : x.ev ? `data-act="open-occ" data-kind="event" data-id="${esc(x.ev)}" data-date="${x.date}"` : `data-act="busca-ir" data-id="${esc(x.rid || '')}" data-v="${esc(x.hash)}"`}>${esc(x.titulo.slice(0, 160))}</button>`).join(''), `<span>${res.filter((x) => x.tipo === t).length}</span>`)).join('')}`;
}

export const vidaActions = {
  petala: async (el) => { const d = diaReg(); d.flor[el.dataset.v] = !d.flor[el.dataset.v]; await saveReg('dia', d); rerender(); },
  humor: async (el) => { const d = diaReg(); d.humor = d.humor === el.dataset.v ? '' : el.dataset.v; d.flor.vida = true; await saveReg('dia', d); rerender(); },
  hab: async (el) => { const d = diaReg(el.dataset.date); d.hab[el.dataset.id] = !d.hab[el.dataset.id]; if (el.dataset.date === todayISO()) d.flor.vida = true; await saveReg('dia', d); rerender(); },
  'dia-nota': () => { const d = diaReg(); formSheet({ title: 'Frase do dia', color: V, data: d, fields: [{ n: 'nota', l: 'Uma frase basta', t: 'area' }], onSave: async (o) => { d.nota = o.nota; d.flor.vida = true; await saveReg('dia', d); } }); },
  'lista-ok': async (el) => { const l = reg(el.dataset.id), i = l.itens.find((x) => x.id === el.dataset.i); i.ok = !i.ok; await saveReg('lista', l); rerender(); },
  'lista-del': async (el) => { const l = reg(el.dataset.id); l.itens = l.itens.filter((x) => x.id !== el.dataset.i); await saveReg('lista', l); rerender(); },
  'lista-limpa': async (el) => { const l = reg(el.dataset.id); l.itens.forEach((i) => { i.ok = false; }); await saveReg('lista', l); rerender(); },
  // Ao abrir um resultado, leva a busca junto para a tela que tem campo de busca próprio.
  'busca-ir': async (el) => { const r = reg(el.dataset.id), b = r && BUSCA[r.kind]; if (b?.[3]) S.q[b[3]] = b[1](r)[0]; if (b?.[4]) b[4](r); if (r?.kind === 'erro') { S.ui.erroF = ''; S.erroAberto = r.id; } if (r?.kind === 'atividade') S.ui.bancoTag = ''; if (r?.kind === 'noticia') Object.assign(S.ui, { rCat: '', rSrc: '' }); if (r?.kind === 'saga') S.ui.sagaF = ''; go(el.dataset.v); }
};
export async function addLista(form) {
  const t = String(new FormData(form).get('t') || '').trim(), id = form.dataset.lista;
  if (!t) return;
  const l = reg(id); (l.itens ||= []).push({ id: uid(), t, ok: false });
  await saveReg('lista', l); await rerender();
  document.querySelector(`[data-lista="${id}"] input`)?.focus();
}
