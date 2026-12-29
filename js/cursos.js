// Caderno de cursos: andamento, certificados com soma de horas e resumos no método Cornell.
import { esc, uid, icon, todayISO, toast } from './ui.js';
import { S, rerender } from './core.js';
import { regs, reg, saveReg, simpleForm, FORMS, head, win, empty, back, bar, btnNew, editBtn, abas, search, linkOut, photo, plural, norm, brDate } from './regs.js';

const C = 'var(--curs)';
const cursoOpts = () => [['', 'Nenhum curso'], ...regs('curso').map((c) => [c.id, c.nome])];
const cursoNome = (id) => reg(id)?.nome || '';
const horas = (n) => `${String(n || 0).replace('.', ',')}h`;

export function viewCursos(r) {
  const sub = r.id || '', tabs = abas('#/cursos', [['', 'Meus cursos'], ['certificados', 'Certificados'], ['cornell', 'Resumos']], sub, C), k = 'Caderno de cursos';
  if (sub === 'certificados') {
    const list = regs('cert').sort((a, b) => (b.date || '').localeCompare(a.date || '')), anos = [...new Set(list.map((c) => (c.date || '').slice(0, 4)))];
    const soma = (l) => l.reduce((a, c) => a + (Number(c.horas) || 0), 0);
    return `${head(k, 'Certificados', 'Horas somadas por ano, para progressão e provas de títulos', btnNew('cert', 'Certificado', C))}${tabs}
    ${list.length ? `<div class="stat-grid"><div class="stat"><b>${horas(soma(list))}</b><span>no total</span></div>${anos.slice(0, 2).map((a) => `<div class="stat"><b>${horas(soma(list.filter((c) => (c.date || '').startsWith(a))))}</b><span>${a ? 'em ' + a : 'sem data'}</span></div>`).join('')}</div>${anos.map((a) => `<h2 class="h2">${a || 'Sem data'}</h2><div class="list cards">${list.filter((c) => (c.date || '').slice(0, 4) === a).map((c) => `<article class="card"><span class="card-top"><b>${esc(c.nome)}</b>${editBtn(c, 'Editar certificado')}</span><span class="meta"><span class="forte">${horas(c.horas)}</span>${c.inst ? `<span>${esc(c.inst)}</span>` : ''}<span>${brDate(c.date)}</span></span>${photo(c.img, 'Certificado de ' + c.nome)}${linkOut(c.link, 'Abrir certificado')}</article>`).join('')}</div>`).join('')}` : empty('Guarde a foto ou o link de cada certificado, com a carga horária.')}`;
  }
  if (sub === 'cornell') {
    const q = norm(S.q.cornell), all = regs('cornell'), list = all.filter((c) => !q || norm([c.titulo, c.pistas, c.notas, c.resumo, cursoNome(c.curso)].join(' ')).includes(q)).sort((a, b) => b.updatedAt - a.updatedAt);
    return `${head(k, 'Resumos', 'Método Cornell: perguntas de um lado, anotações do outro', btnNew('cornell', 'Resumo', C))}${tabs}${all.length ? search('cornell', 'Buscar nos resumos') : ''}
    <div class="list cards">${list.length ? list.map((c) => `<button type="button" class="card" data-act="go" data-v="#/cornell/${c.id}"><b>${esc(c.titulo)}</b><span class="sub m0">${esc(cursoNome(c.curso) || brDate(c.date))}</span>${c.resumo ? `<span class="sub m0">${esc(c.resumo.slice(0, 140))}</span>` : ''}</button>`).join('') : empty(all.length ? 'Nada encontrado.' : 'Escreva perguntas na coluna da esquerda e as respostas na direita. Depois esconda as respostas e se teste.')}</div>`;
  }
  const list = regs('curso').sort((a, b) => (feito(a) - feito(b)) || (a.prazo || '9999').localeCompare(b.prazo || '9999'));
  return `${head(k, 'Cursos', '', btnNew('curso', 'Curso', C))}${tabs}
  <div class="list cards">${list.length ? list.map((c) => { const t = c.modulos || 1, f = Math.min(c.feitos || 0, t), ok = feito(c); return `<article class="card"><span class="card-top"><b class="card-title">${esc(c.nome)}</b>${editBtn(c, 'Editar curso')}</span><span class="meta">${c.inst ? `<span>${esc(c.inst)}</span>` : ''}${c.horas ? `<span>${horas(c.horas)}</span>` : ''}${c.prazo && !ok ? `<span class="forte">até ${brDate(c.prazo)}</span>` : ''}</span>
    ${bar(f / t * 100, C, 'andamento do curso')}<div class="row between"><span class="sub m0">${ok ? 'Curso concluído' : `${f} de ${plural(t, 'aula', 'aulas')}`}</span><span class="row">${f ? `<button class="mini" type="button" data-act="curso-passo" data-id="${c.id}" data-v="-1" aria-label="Voltar uma aula">−1</button>` : ''}${ok ? (regs('cert').some((x) => x.curso === c.id) ? '' : `<button class="btn sm" type="button" style="--c:var(--leit)" data-act="reg" data-kind="cert" data-curso="${c.id}">Guardar certificado</button>`) : `<button class="btn sm" type="button" style="--c:${C}" data-act="curso-passo" data-id="${c.id}" data-v="1">+1 aula</button>`}</span></div>${linkOut(c.link, 'Ir para o curso')}${c.obs ? `<p class="sub m0">${esc(c.obs)}</p>` : ''}</article>`; }).join('') : empty('Cadastre os cursos que está fazendo, com o número de aulas e o prazo.')}</div>`;
}
const feito = (c) => (c.feitos || 0) >= (c.modulos || 1);

export function viewCornell(r) {
  const c = reg(r.id);
  if (!c) return back('#/cursos/cornell', 'Resumos') + empty('Este resumo não existe mais.');
  const tampa = S.cornellTampa === c.id;
  return `<div class="row between">${back('#/cursos/cornell', 'Resumos')}${editBtn(c, 'Editar resumo')}</div>${head(cursoNome(c.curso) || 'Resumo', c.titulo, brDate(c.date))}
  <button class="btn block" type="button" style="--c:${C}" data-act="cornell-tampa" data-id="${c.id}" aria-pressed="${tampa}">${tampa ? 'Mostrar respostas' : 'Esconder respostas e me testar'}</button>
  <div class="cornell"><section><h2>Perguntas e pistas</h2><p class="desc">${esc(c.pistas || 'Nada aqui ainda.')}</p></section><section class="${tampa ? 'tampa' : ''}"><h2>Anotações</h2><p class="desc">${tampa ? 'Tente responder antes de olhar.' : esc(c.notas || 'Nada aqui ainda.')}</p></section><section class="res"><h2>Resumo com minhas palavras</h2><p class="desc">${tampa ? 'Escondido.' : esc(c.resumo || 'Nada aqui ainda.')}</p></section></div>${photo(tampa ? '' : c.img, 'Página do caderno')}`;
}

simpleForm('curso', { novo: 'Novo curso', editar: 'Editar curso', color: C, defaults: () => ({ modulos: 10, feitos: 0 }), fields: [{ n: 'nome', l: 'Nome do curso', req: 1 }, { n: 'inst', l: 'Onde', ph: 'Ex.: AVAMEC' }, { n: 'link', l: 'Link', t: 'url' }, { n: 'horas', l: 'Carga horária', t: 'num' }, { n: 'modulos', l: 'Quantas aulas ou módulos', t: 'num', min: 1 }, { n: 'feitos', l: 'Quantas já fez', t: 'num' }, { n: 'prazo', l: 'Prazo para terminar', t: 'date', hint: 'Aparece na Agenda.' }, { n: 'obs', l: 'Observações', t: 'area', rows: 2 }], antes: (c) => { c.modulos ||= 1; c.feitos = Math.min(c.feitos, c.modulos); } });
simpleForm('cert', { novo: 'Novo certificado', editar: 'Editar certificado', color: C, defaults: (ds) => { const c = reg(ds.curso); return { date: todayISO(), curso: c?.id || '', nome: c?.nome || '', inst: c?.inst || '', horas: c?.horas || '' }; }, fields: [{ n: 'nome', l: 'Curso ou evento', req: 1 }, { n: 'inst', l: 'Quem emitiu' }, { n: 'horas', l: 'Carga horária', t: 'num' }, { n: 'date', l: 'Data', t: 'date', req: 1 }, { n: 'img', l: 'Foto ou imagem do certificado', t: 'img' }, { n: 'link', l: 'Link do PDF', t: 'url', hint: 'Para PDF, guarde no Drive e cole o link.' }] });
simpleForm('cornell', { novo: 'Novo resumo', editar: 'Editar resumo', color: C, defaults: () => ({ date: todayISO() }), fields: () => [{ n: 'titulo', l: 'Assunto', req: 1 }, { n: 'curso', l: 'Curso', t: 'select', o: cursoOpts() }, { n: 'pistas', l: 'Perguntas e pistas', t: 'area', rows: 4 }, { n: 'notas', l: 'Anotações', t: 'area', rows: 7 }, { n: 'resumo', l: 'Resumo com minhas palavras', t: 'area' }, { n: 'img', l: 'Foto da página do caderno', t: 'img' }, { n: 'date', l: 'Data', t: 'date' }] });

export const cursosActions = {
  'curso-passo': async (el) => { const c = reg(el.dataset.id); c.feitos = Math.max(0, Math.min(c.modulos || 1, (c.feitos || 0) + Number(el.dataset.v))); await saveReg('curso', c); rerender(); if (feito(c)) toast('Curso concluído!'); },
  'cornell-tampa': (el) => { S.cornellTampa = S.cornellTampa === el.dataset.id ? '' : el.dataset.id; rerender(); }
};
