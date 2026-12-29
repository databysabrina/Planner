// Caderno de sala de aula: turmas, planos, chamada, entregas, calendário e banco de atividades.
import { esc, uid, icon, todayISO, addDays, parseISO, confirmBox, toast, go, openSheet, closeSheet } from './ui.js';
import { S, rerender, temAula, PALETTE, suave, toMin } from './core.js';
import { regs, reg, saveReg, delReg, formSheet, simpleForm, FORMS, head, win, empty, back, bar, btnNew, editBtn, abas, filtros, search, linkOut, photo, plural, norm, brDate, dm, WD } from './regs.js';

const C = 'var(--aula)';
const COMO = { otima: ['Fluiu bem', 'var(--leit)'], ok: ['Deu certo', 'var(--vida)'], refazer: ['Preciso retomar', 'var(--aula)'] };
const OBS = { avanco: ['Avanço', 'var(--leit)'], atencao: ['Atenção', 'var(--vida)'], conversa: ['Conversa com a família', 'var(--conc)'], outro: ['Outro', 'var(--lilac)'] };
const ENT = ['não entregou', 'entregou', 'corrigido'];
const aulaId = (t, d, h) => `aula-${t}-${d}-${h}`;
const turmas = () => regs('turma').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
const temPlano = (a) => !!(a && (a.tema || a.roteiro || a.objetivo));

// Aulas previstas de uma turma entre duas datas, seguindo a grade e o calendário escolar.
function aulasPrevistas(t, from, to) {
  const out = [], b = regs('bimestre'), l = regs('letivo');
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const wd = parseISO(d).getDay();
    const sl = (t.slots || []).filter((s) => s.weekday === wd);
    if (sl.length && temAula(d, b, l)) sl.sort((x, y) => toMin(x.start) - toMin(y.start)).forEach((s) => out.push({ t, date: d, start: s.start, end: s.end, h: s.start.replace(':', '') }));
  }
  return out;
}
const aulaRow = (x, comTurma = true) => {
  const a = reg(aulaId(x.t.id, x.date, x.h));
  const st = a?.dada ? ['registrada', 'var(--leit)'] : temPlano(a) ? ['planejada', 'var(--conc)'] : ['sem plano', 'var(--surface-2)'];
  return `<button type="button" class="card linha" data-act="go" data-v="#/aula/${x.t.id}/${x.date}/${x.h}"><span class="quando"><b>${esc(x.start)}</b><small>${x.date === todayISO() ? 'hoje' : `${WD[parseISO(x.date).getDay()]} ${dm(x.date)}`}</small></span><span class="miolo"><b>${comTurma ? esc(x.t.nome) + (a?.tema ? ' · ' : '') : ''}${esc(a?.tema || (comTurma ? '' : 'Aula sem tema'))}</b><small>${esc([x.t.disciplina, x.t.sala].filter(Boolean).join(' · '))}</small></span><span class="tag" style="--c:${st[1]}">${st[0]}</span></button>`;
};

export function viewEscola(r) {
  const sub = r.id || '';
  const tabs = abas('#/escola', [['', 'Turmas'], ['calendario', 'Calendário'], ['banco', 'Banco de atividades']], sub, C);
  if (sub === 'calendario') return head('Caderno de sala de aula', 'Calendário', 'Bimestres, feriados e datas da escola') + tabs + calendario();
  if (sub === 'banco') return head('Caderno de sala de aula', 'Atividades', 'O que já funcionou, pronto para usar de novo', btnNew('atividade', 'Atividade', C)) + tabs + banco();
  const list = turmas(), today = todayISO();
  const prox = list.flatMap((t) => aulasPrevistas(t, today, addDays(today, 7))).sort((a, b) => a.date.localeCompare(b.date) || toMin(a.start) - toMin(b.start));
  const hoje = prox.filter((x) => x.date === today);
  const lista = hoje.length ? hoje : prox.slice(0, 4);
  return `${head('Caderno de sala de aula', 'Escola', '', btnNew('turma', 'Turma', C))}${tabs}
  ${list.length ? `<h2 class="h2">${hoje.length ? 'Aulas de hoje' : 'Próximas aulas'}</h2><div class="list cards">${lista.length ? lista.map((x) => aulaRow(x)).join('') : empty('Nenhuma aula prevista nos próximos 7 dias. Confira os horários das turmas e o calendário.')}</div>
  <h2 class="h2">Minhas turmas</h2><div class="cards">${list.map((t) => {
    const pend = regs('entrega').filter((e) => e.turma === t.id).reduce((n, e) => n + Object.values(e.st || {}).filter((v) => v === 1).length, 0);
    return `<button type="button" class="folder" data-act="go" data-v="#/turma/${t.id}" style="--c:${suave(t.color)}"><span class="folder-tab">${esc(t.disciplina || 'Turma')}</span><span class="folder-body"><span class="folder-title">${esc(t.nome)}</span><span class="meta"><span>${plural((t.alunos || []).length, 'estudante', 'estudantes')}</span><span>${plural((t.slots || []).length, 'aula', 'aulas')} por semana</span>${pend ? `<span class="forte">${plural(pend, 'entrega', 'entregas')} para corrigir</span>` : ''}</span></span></button>`;
  }).join('')}</div>${gradeHtml(list)}` : empty('Cadastre sua primeira turma com os dias e horários.<br>As aulas aparecem sozinhas na Agenda, na aba Hoje e na grade da semana.')}`;
}

function gradeHtml(list) {
  const slots = list.flatMap((t) => (t.slots || []).map((s) => ({ ...s, t })));
  if (!slots.length) return '';
  const days = [1, 2, 3, 4, 5]; [6, 0].forEach((d) => { if (slots.some((s) => s.weekday === d)) days.push(d); });
  const horas = [...new Set(slots.map((s) => s.start))].sort();
  return win('Grade horária', C, `<div class="grow ghead" style="--n:${days.length}"><span></span>${days.map((d) => `<span>${WD[d]}</span>`).join('')}</div>${horas.map((h) => `<div class="grow" style="--n:${days.length}"><span class="gtime">${h}</span>${days.map((d) => { const s = slots.filter((x) => x.weekday === d && x.start === h); return s.length ? `<button type="button" class="gcell on" style="background:${suave(s[0].t.color)}" data-act="go" data-v="#/turma/${s[0].t.id}" title="${esc(s.map((x) => x.t.nome).join(', '))}">${esc(s[0].t.nome)}${s.length > 1 ? `<small>+${s.length - 1}</small>` : ''}</button>` : '<span class="gcell"></span>'; }).join('')}</div>`).join('')}`);
}

export function viewTurma(r) {
  const t = reg(r.id);
  if (!t) return back('#/escola', 'Escola') + empty('Esta turma não existe mais.');
  const sub = r.p[2] || '';
  const right = `<div class="row">${editBtn(t, 'Editar turma')}</div>`;
  const body = { '': turmaAulas, entregas: turmaEntregas, chamada: turmaChamada, obs: turmaObs }[sub] || turmaAulas;
  return `<div class="row between">${back('#/escola', 'Escola')}${right}</div>
  ${head([t.disciplina, t.escola].filter(Boolean).join(' · ') || 'Turma', t.nome, (t.slots || []).map((s) => `${WD[s.weekday]} ${s.start}`).join(', '))}
  ${abas('#/turma/' + t.id, [['', 'Aulas'], ['entregas', 'Entregas'], ['chamada', 'Chamada'], ['obs', 'Observações']], sub, C)}${body(t)}`;
}

function turmaAulas(t) {
  const today = todayISO();
  const prox = aulasPrevistas(t, today, addDays(today, 21)).slice(0, 6);
  const feitas = regs('aula').filter((a) => a.turma === t.id && (a.dada || a.date < today)).sort((a, b) => (b.date + b.h).localeCompare(a.date + a.h));
  return `<div class="row between"><h2 class="h2">Próximas aulas</h2><button class="btn sm" type="button" style="--c:${C}" data-act="aula-avulsa" data-id="${t.id}">+ Aula avulsa</button></div>
  <div class="list cards">${prox.length ? prox.map((x) => aulaRow(x, false)).join('') : empty('Sem aulas previstas. Edite a turma para cadastrar os horários.')}</div>
  <h2 class="h2">Diário</h2><div class="list cards">${feitas.length ? feitas.slice(0, 40).map((a) => `<button type="button" class="card" data-act="go" data-v="#/aula/${t.id}/${a.date}/${a.h}"><span class="card-top"><span class="due">${dm(a.date)}</span>${a.dada && COMO[a.como] ? `<span class="tag" style="--c:${COMO[a.como][1]}">${COMO[a.como][0]}</span>` : '<span class="tag" style="--c:var(--surface-2)">sem registro</span>'}</span><b>${esc(a.tema || 'Aula sem tema')}</b>${a.registro ? `<span class="sub m0">${esc(a.registro)}</span>` : ''}</button>`).join('') : empty('As aulas que você registrar aparecem aqui, da mais nova para a mais antiga.')}</div>`;
}

export function viewAula(r) {
  const t = reg(r.id), date = r.p[2] || '', h = r.p[3] || '0000';
  if (!t || !/^\d{4}-\d\d-\d\d$/.test(date)) return back('#/escola', 'Escola') + empty('Não encontrei esta aula.');
  const a = reg(aulaId(t.id, date, h)) || {};
  const hora = `${h.slice(0, 2)}:${h.slice(2)}`;
  const ant = regs('aula').filter((x) => x.turma === t.id && x.dada && x.date + x.h < date + h).sort((x, y) => (y.date + y.h).localeCompare(x.date + x.h))[0];
  const linha = (l, v) => (v ? `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>` : '');
  const ch = reg(`ch-${t.id}-${date}`);
  const faltas = ch ? Object.values(ch.f || {}).filter((v) => v === 'F').length : 0;
  const ds = `data-turma="${t.id}" data-date="${date}" data-h="${h}"`;
  return `<div class="row between">${back('#/turma/' + t.id, t.nome)}${a.id ? `<button class="icon-btn" type="button" data-act="aula-del" data-id="${esc(a.id)}" aria-label="Excluir plano e registro">${icon.trash}</button>` : ''}</div>
  ${head(`${WD[parseISO(date).getDay()]}, ${brDate(date)} às ${hora}`, a.tema || 'Aula de ' + (t.disciplina || t.nome), t.nome)}
  ${ant && ant.faltou ? win('Ficou da aula passada', 'var(--vida)', `<p class="desc">${esc(ant.faltou)}</p>`) : ''}
  <div class="cards">${win('Plano de aula', 'var(--conc)', `${temPlano(a) ? `<dl class="ficha">${linha('Objetivo', a.objetivo)}${linha('Roteiro', a.roteiro)}${linha('Materiais', a.materiais)}${linha('Para casa', a.casa)}</dl>${linkOut(a.link, 'Abrir material')}` : '<p class="sub m0">Tema, objetivo, roteiro e materiais. Preencha só o que ajudar.</p>'}
    <div class="grid2"><button class="btn sm" type="button" style="--c:var(--conc)" data-act="aula-plano" ${ds}>${temPlano(a) ? 'Editar plano' : 'Planejar'}</button>${temPlano(a) ? `<button class="btn ghost sm" type="button" data-act="aula-copiar" data-id="${esc(a.id)}">Copiar para outra turma</button>` : ''}</div>`)}
  ${win('Como foi', C, `${a.dada ? `<span class="tag" style="--c:${COMO[a.como]?.[1] || C}">${COMO[a.como]?.[0] || 'Registrada'}</span><dl class="ficha">${linha('O que aconteceu', a.registro)}${linha('Ficou para a próxima', a.faltou)}</dl>` : '<p class="sub m0">Depois da aula, anote em um minuto o que aconteceu e o que ficou para a próxima.</p>'}
    <button class="btn sm" type="button" style="--c:${C}" data-act="aula-como" ${ds}>${a.dada ? 'Editar registro' : 'Registrar aula'}</button>`)}</div>
  <button class="btn ghost block" type="button" data-act="chamada-abrir" data-id="${t.id}" data-date="${date}">${ch ? `Chamada feita, ${plural(faltas, 'falta', 'faltas')}` : 'Fazer a chamada deste dia'}</button>`;
}

function turmaEntregas(t) {
  const al = t.alunos || [], list = regs('entrega').filter((e) => e.turma === t.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return `<div class="row between"><p class="sub m0">Toque no nome para mudar: ${ENT.join(', ')}.</p>${btnNew('entrega', 'Entrega', C, `data-turma="${t.id}"`)}</div>
  ${!al.length ? empty('Edite a turma e escreva a lista de estudantes, um por linha.') : ''}
  <div class="list">${list.length ? list.map((e) => {
    const st = e.st || {}, n = [0, 1, 2].map((k) => al.filter((a) => (st[a.id] || 0) === k).length);
    return `<section class="win"><div class="win-bar" style="--c:${C}"><span>${esc(e.titulo)}</span>${editBtn(e, 'Editar entrega')}</div><div class="win-body"><div class="meta"><span>${e.date ? 'para ' + dm(e.date) : 'sem data'}</span><span>${n[1] + n[2]} de ${al.length} entregaram</span><span>${n[1]} para corrigir</span></div>${bar(al.length ? (n[1] + n[2]) / al.length * 100 : 0, 'var(--leit)', 'entregas')}
    <div class="alunos">${al.map((a) => `<button type="button" class="aluno e${st[a.id] || 0}" data-act="entrega-toque" data-id="${e.id}" data-a="${a.id}" aria-label="${esc(a.nome)}: ${ENT[st[a.id] || 0]}">${esc(a.nome)}<small>${ENT[st[a.id] || 0]}</small></button>`).join('')}</div>${n[0] && al.length ? `<button class="link-btn" type="button" data-act="entrega-todos" data-id="${e.id}">Marcar todos como entregue</button>` : ''}</div></section>`;
  }).join('') : empty('Crie uma entrega para cada trabalho, prova ou tarefa que você vai recolher.')}</div>`;
}

function turmaChamada(t) {
  const al = t.alunos || [], d = S.chDate || todayISO(), ch = reg(`ch-${t.id}-${d}`), f = ch?.f || {};
  const todas = regs('chamada').filter((c) => c.turma === t.id);
  const L = { F: 'falta', A: 'atraso' };
  if (!al.length) return empty('Edite a turma e escreva a lista de estudantes, um por linha.<br>Se preferir, use só o primeiro nome ou o número da chamada.');
  return `<div class="row between"><label class="field"><span>Dia da chamada</span><input class="input" type="date" id="ch-date" value="${d}"></label>${ch ? `<span class="tag" style="--c:var(--leit)">chamada feita</span>` : `<button class="btn sm" type="button" style="--c:${C}" data-act="chamada-ok" data-id="${t.id}">Todos presentes</button>`}</div>
  <p class="sub m0">Toque no nome: presente, falta, atraso.</p>
  <div class="alunos">${al.map((a) => `<button type="button" class="aluno ${f[a.id] === 'F' ? 'falta' : f[a.id] === 'A' ? 'e1' : ch ? 'e2' : 'e0'}" data-act="chamada-toque" data-id="${t.id}" data-a="${a.id}" aria-label="${esc(a.nome)}: ${L[f[a.id]] || 'presente'}">${esc(a.nome)}<small>${L[f[a.id]] || (ch ? 'presente' : 'sem marcar')}</small></button>`).join('')}</div>
  ${todas.length ? win('Frequência', C, al.map((a) => { const n = todas.filter((c) => (c.f || {})[a.id] === 'F').length, p = (todas.length - n) / todas.length * 100; return `<div class="linha-barra"><span>${esc(a.nome)}</span><span class="sub m0">${plural(n, 'falta', 'faltas')} em ${todas.length}</span>${bar(p, p < 75 ? 'var(--aula)' : 'var(--leit)', 'frequência de ' + a.nome)}</div>`; }).join('')) : ''}`;
}

function turmaObs(t) {
  const list = regs('obs').filter((o) => o.turma === t.id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const nome = (id) => (t.alunos || []).find((a) => a.id === id)?.nome || 'Turma toda';
  return `<div class="row between"><p class="sub m0">Ajuda no conselho de classe e nas conversas com as famílias.</p>${btnNew('obs', 'Observação', C, `data-turma="${t.id}"`)}</div>
  <div class="list cards">${list.length ? list.map((o) => `<button type="button" class="card" data-act="reg" data-kind="obs" data-id="${o.id}"><span class="card-top"><b>${esc(nome(o.aluno))}</b><span class="tag" style="--c:${(OBS[o.tipo] || OBS.outro)[1]}">${(OBS[o.tipo] || OBS.outro)[0]}</span></span><span class="desc">${esc(o.texto)}</span><span class="sub m0">${brDate(o.date)}</span></button>`).join('') : empty('Nenhuma observação ainda.')}</div>`;
}

function calendario() {
  const bims = regs('bimestre').sort((a, b) => a.inicio.localeCompare(b.inicio)), datas = regs('letivo').sort((a, b) => a.date.localeCompare(b.date)), today = todayISO();
  return `<div class="row between"><h2 class="h2">Bimestres</h2>${btnNew('bimestre', 'Bimestre', C)}</div>
  <div class="list cards">${bims.length ? bims.map((b) => {
    const tot = Math.max(1, (parseISO(b.fim) - parseISO(b.inicio)) / 864e5), foi = Math.max(0, Math.min(tot, (parseISO(today) - parseISO(b.inicio)) / 864e5));
    const atual = today >= b.inicio && today <= b.fim;
    return `<section class="card"><span class="card-top"><b>${esc(b.nome)}</b>${editBtn(b, 'Editar bimestre')}</span><span class="sub m0">${brDate(b.inicio)} a ${brDate(b.fim)}</span>${bar(foi / tot * 100, C, 'andamento do bimestre')}${turmas().map((t) => { const pr = aulasPrevistas(t, b.inicio, b.fim), falta = pr.filter((x) => x.date >= today).length, pl = pr.filter((x) => temPlano(reg(aulaId(t.id, x.date, x.h)))).length; return pr.length ? `<div class="row between"><span>${esc(t.nome)}</span><span class="sub m0">${plural(pr.length, 'aula', 'aulas')}, ${atual ? `faltam ${falta}, ` : ''}${pl} com plano</span></div>` : ''; }).join('')}</section>`;
  }).join('') : empty('Com as datas dos bimestres, o app conta quantas aulas cada turma ainda tem e só mostra aula nos dias letivos.')}</div>
  <div class="row between"><h2 class="h2">Datas da escola</h2>${btnNew('letivo', 'Data', C)}</div>
  <div class="list cards">${datas.length ? datas.map((l) => `<button type="button" class="card linha" data-act="reg" data-kind="letivo" data-id="${l.id}"><span class="quando"><b>${dm(l.date)}</b>${l.fim ? `<small>até ${dm(l.fim)}</small>` : ''}</span><span class="miolo"><b>${esc(l.titulo)}</b></span>${l.semAula ? `<span class="tag" style="--c:var(--vida)">sem aula</span>` : ''}</button>`).join('') : empty('Feriados, conselho de classe, entrega de notas, reuniões.')}</div>`;
}

function banco() {
  const q = norm(S.q.banco), f = S.ui.bancoTag || '';
  const all = regs('atividade'), tags = [...new Set(all.map((a) => a.disciplina).filter(Boolean))].sort();
  const list = all.filter((a) => (!f || a.disciplina === f) && (!q || norm([a.titulo, a.disciplina, a.ano, a.tags, a.desc].join(' ')).includes(q))).sort((a, b) => b.updatedAt - a.updatedAt);
  return `${all.length ? search('banco', 'Buscar por tema, ano ou palavra') : ''}${tags.length > 1 ? filtros('bancoTag', [['', 'Todas'], ...tags.map((t) => [t, t])], C) : ''}
  <div class="list cards">${list.length ? list.map((a) => `<article class="card"><span class="card-top"><b>${esc(a.titulo)}</b>${editBtn(a, 'Editar atividade')}</span><span class="meta">${[a.disciplina, a.ano, a.tempo, a.tags].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('')}</span>${photo(a.img, a.titulo)}${a.desc ? `<p class="desc">${esc(a.desc)}</p>` : ''}${linkOut(a.link, 'Abrir material')}${a.nota ? `<p class="sub m0">Para a próxima: ${esc(a.nota)}</p>` : ''}</article>`).join('') : empty(all.length ? 'Nada encontrado com essa busca.' : 'Guarde aqui as atividades que deram certo, com link, foto e o que mudar da próxima vez.')}</div>`;
}

// ---------- Formulários ----------
FORMS.turma = (t) => {
  const d = t ? { ...t, lista: (t.alunos || []).map((a) => a.nome).join('\n') } : { color: PALETTE[regs('turma').length % PALETTE.length], slots: [{ weekday: 1, start: '07:30', end: '08:20' }] };
  formSheet({
    title: t ? 'Editar turma' : 'Nova turma', color: C, data: d, draft: t ? '' : 'novo:turma',
    fields: [
      { n: 'nome', l: 'Turma', req: 1, ph: 'Ex.: 7º A' }, { n: 'disciplina', l: 'Disciplina', ph: 'Ex.: Matemática' },
      { n: 'escola', l: 'Escola', ph: 'Opcional' }, { n: 'sala', l: 'Sala', ph: 'Opcional' }, { n: 'color', l: 'Cor', t: 'color' },
      { n: 'slots', l: 'Dias e horários', t: 'slots' },
      { n: 'lista', l: 'Estudantes, um por linha', t: 'area', rows: 6, ph: 'Ana\nBeto\nCaio', hint: 'Se preferir, use só o primeiro nome ou o número da chamada.' }
    ],
    onSave: async ({ lista, ...o }) => {
      const livres = [...(t?.alunos || [])];
      const linhas = lista.split('\n').map((x) => x.trim()).filter(Boolean);
      // Mesmo nome mantém o mesmo histórico. Se só um nome mudou, é correção de digitação.
      const novos = linhas.map((nome) => { const i = livres.findIndex((a) => a.nome === nome); return i >= 0 ? livres.splice(i, 1)[0] : { nome }; });
      const semId = novos.filter((a) => !a.id);
      if (semId.length === 1 && livres.length === 1) semId[0].id = livres[0].id;
      const alunos = novos.map((a) => ({ id: a.id || uid(), nome: a.nome }));
      await saveReg('turma', Object.assign(t || {}, o, { alunos }));
    },
    onDelete: t ? async () => { for (const r of S.regs.filter((x) => x.turma === t.id && ['aula', 'entrega', 'chamada', 'obs'].includes(x.kind))) await delReg(r); await delReg(t); go('#/escola'); } : null,
    deleteMsg: 'Excluir a turma com as aulas, entregas, chamadas e observações dela? Isso não pode ser desfeito.'
  });
};
simpleForm('entrega', { novo: 'Nova entrega', editar: 'Editar entrega', color: C, defaults: (ds) => ({ turma: ds.turma, date: todayISO(), st: {} }), fields: [{ n: 'titulo', l: 'O que será entregue', req: 1, ph: 'Ex.: Lista de frações' }, { n: 'date', l: 'Data de entrega', t: 'date' }] });
simpleForm('obs', {
  novo: 'Nova observação', editar: 'Editar observação', color: C, defaults: (ds) => ({ turma: ds.turma, date: todayISO(), tipo: 'avanco' }),
  fields: (b) => [{ n: 'aluno', l: 'Sobre quem', t: 'select', o: [['', 'Turma toda'], ...((reg(b.turma)?.alunos || []).map((a) => [a.id, a.nome]))] }, { n: 'tipo', l: 'Tipo', t: 'chips', o: Object.entries(OBS).map(([k, [l, c]]) => [k, l, c]) }, { n: 'texto', l: 'Observação', t: 'area', req: 1 }, { n: 'date', l: 'Data', t: 'date', req: 1 }]
});
const periodo = (a, b) => (r) => { if (r[b] && r[b] < r[a]) throw new Error('A data final precisa ser depois da inicial.'); };
simpleForm('bimestre', { novo: 'Novo bimestre', editar: 'Editar bimestre', color: C, defaults: () => ({ nome: `${regs('bimestre').length + 1}º bimestre` }), fields: [{ n: 'nome', l: 'Nome', req: 1 }, { n: 'inicio', l: 'Começa em', t: 'date', req: 1 }, { n: 'fim', l: 'Termina em', t: 'date', req: 1 }], antes: periodo('inicio', 'fim') });
simpleForm('letivo', { novo: 'Data da escola', editar: 'Editar data', color: C, defaults: () => ({ date: todayISO() }), fields: [{ n: 'titulo', l: 'O que é', req: 1, ph: 'Ex.: Conselho de classe' }, { n: 'date', l: 'Dia', t: 'date', req: 1 }, { n: 'fim', l: 'Até (se durar mais de um dia)', t: 'date' }, { n: 'semAula', l: 'Não tem aula', t: 'check', hint: 'As aulas somem da Agenda nesses dias.' }], antes: periodo('date', 'fim') });
simpleForm('atividade', { novo: 'Nova atividade', editar: 'Editar atividade', color: C, fields: [{ n: 'titulo', l: 'Nome', req: 1, ph: 'Ex.: Jogo das frações' }, { n: 'disciplina', l: 'Disciplina' }, { n: 'ano', l: 'Ano ou série', ph: 'Ex.: 6º e 7º' }, { n: 'tempo', l: 'Duração', ph: 'Ex.: 2 aulas' }, { n: 'tags', l: 'Palavras para achar depois', ph: 'Ex.: grupo, revisão' }, { n: 'desc', l: 'Como funciona', t: 'area', rows: 4 }, { n: 'link', l: 'Link do material', t: 'url' }, { n: 'img', l: 'Foto', t: 'img' }, { n: 'nota', l: 'O que mudar da próxima vez', t: 'area', rows: 2 }] });

const getAula = (ds) => reg(aulaId(ds.turma, ds.date, ds.h)) || { id: aulaId(ds.turma, ds.date, ds.h), turma: ds.turma, date: ds.date, h: ds.h };
async function toque(t, a) {
  const d = S.chDate || todayISO(), id = `ch-${t}-${d}`, c = reg(id) || { id, turma: t, date: d, f: {} };
  if (a) { const v = c.f[a]; if (!v) c.f[a] = 'F'; else if (v === 'F') c.f[a] = 'A'; else delete c.f[a]; }
  await saveReg('chamada', c); rerender();
}
export const escolaActions = {
  'aula-plano': (el) => { const a = getAula(el.dataset); formSheet({ title: 'Plano de aula', color: 'var(--conc)', data: a, draft: a.kind ? '' : a.id, fields: [{ n: 'tema', l: 'Tema', req: 1, ph: 'Ex.: Frações equivalentes' }, { n: 'objetivo', l: 'Objetivo', t: 'area', rows: 2 }, { n: 'roteiro', l: 'Roteiro', t: 'area', rows: 5, ph: '10 min: retomada\n25 min: atividade em duplas\n15 min: correção' }, { n: 'materiais', l: 'Materiais', t: 'area', rows: 2 }, { n: 'casa', l: 'Para casa', t: 'area', rows: 2 }, { n: 'link', l: 'Link do material', t: 'url' }], onSave: (o) => saveReg('aula', Object.assign(a, o)) }); },
  'aula-como': (el) => { const a = getAula(el.dataset); formSheet({ title: 'Como foi a aula', color: C, data: { como: 'ok', ...a }, draft: a.dada ? '' : a.id, fields: [{ n: 'como', l: 'No geral', t: 'chips', o: Object.entries(COMO).map(([k, [l, c]]) => [k, l, c]) }, ...(a.tema ? [] : [{ n: 'tema', l: 'Tema da aula' }]), { n: 'registro', l: 'O que aconteceu', t: 'area' }, { n: 'faltou', l: 'O que ficou para a próxima', t: 'area', rows: 2, hint: 'Aparece no topo da próxima aula desta turma.' }], onSave: (o) => saveReg('aula', Object.assign(a, o, { dada: true })) }); },
  'aula-del': async (el) => { const a = reg(el.dataset.id); if (a && await confirmBox('Excluir o plano e o registro desta aula?', { ok: 'Excluir' })) { await delReg(a); rerender(); } },
  'aula-avulsa': (el) => formSheet({ title: 'Aula avulsa', color: C, data: { date: todayISO(), hora: '07:30' }, ok: 'Abrir aula', fields: [{ n: 'date', l: 'Dia', t: 'date', req: 1 }, { n: 'hora', l: 'Horário', t: 'time', req: 1 }], onSave: async (o) => { setTimeout(() => go(`#/aula/${el.dataset.id}/${o.date}/${o.hora.replace(':', '')}`), 30); } }),
  'aula-copiar': (el) => {
    const a = reg(el.dataset.id), today = todayISO();
    const ops = turmas().filter((t) => t.id !== a.turma).map((t) => ({ t, x: aulasPrevistas(t, today, addDays(today, 60)).find((x) => !temPlano(reg(aulaId(t.id, x.date, x.h)))) })).filter((o) => o.x);
    if (!ops.length) { toast('Nenhuma outra turma tem aula livre nos próximos dias'); return; }
    const s = openSheet(`<div class="sheet" role="dialog" aria-label="Copiar plano"><div class="grip"></div><h2 class="h2">Copiar para a próxima aula sem plano</h2>${ops.map((o, i) => `<button type="button" class="card linha" data-i="${i}"><span class="miolo"><b>${esc(o.t.nome)}</b><small>${brDate(o.x.date)} às ${o.x.start}</small></span></button>`).join('')}</div>`);
    s.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', async () => {
      const { x, t } = ops[b.dataset.i], alvo = getAula({ turma: t.id, date: x.date, h: x.h });
      ['tema', 'objetivo', 'roteiro', 'materiais', 'casa', 'link'].forEach((k) => { alvo[k] = a[k] || ''; });
      await saveReg('aula', alvo); closeSheet(); go(`#/aula/${t.id}/${x.date}/${x.h}`); toast('Plano copiado');
    }));
  },
  'entrega-toque': async (el) => { const e = reg(el.dataset.id); e.st ||= {}; e.st[el.dataset.a] = ((e.st[el.dataset.a] || 0) + 1) % 3; await saveReg('entrega', e); rerender(); },
  'entrega-todos': async (el) => { const e = reg(el.dataset.id); e.st ||= {}; (reg(e.turma)?.alunos || []).forEach((a) => { e.st[a.id] ||= 1; }); await saveReg('entrega', e); rerender(); },
  'chamada-abrir': (el) => { S.chDate = el.dataset.date; go(`#/turma/${el.dataset.id}/chamada`); },
  'chamada-ok': (el) => toque(el.dataset.id),
  'chamada-toque': (el) => toque(el.dataset.id, el.dataset.a)
};
