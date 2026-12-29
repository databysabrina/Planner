// Caderno de concurso: ficha do edital, tópicos, fichas de erros, placar de questões, cronômetro e radar de notícias.
import { esc, uid, icon, todayISO, addDays, daysFromToday, confirmBox, toast, safeUrl, go } from './ui.js';
import { S, saveItem, rerender, weekStartMon, toMin, PALETTE } from './core.js';
import { regs, reg, saveReg, delReg, abrirPetala, formSheet, simpleForm, FORMS, head, win, empty, bar, btnNew, editBtn, abas, filtros, pick, search, linkOut, photo, plural, norm, brDate, dm, money, fmtTempo, projOpts } from './regs.js';

const C = 'var(--conc)';
export const estudosAbas = (on) => abas('#/estudos', [['', 'Meus concursos'], ['procurar', 'Procurar'], ['erros', 'Fichas de erros'], ['questoes', 'Placar'], ['tempo', 'Cronômetro'], ['radar', 'Notícias']], on, C);
const projNome = (id) => S.projects.find((p) => p.id === id)?.name || '';
const disciplinas = (id) => { const p = S.projects.find((x) => x.id === id); return [...new Set([...(p?.subjects || []).map((s) => s.name), ...(p?.topics || []).map((t) => t.disc)])].filter(Boolean); };
const campoDisc = (b) => { const d = b.projeto ? disciplinas(b.projeto) : [...new Set(S.projects.flatMap((p) => disciplinas(p.id)))]; return { n: 'disc', l: 'Disciplina', ph: d[0] ? 'Ex.: ' + d[0] : 'Ex.: Português' }; };
const umProjeto = () => (S.projects.length === 1 ? S.projects[0].id : '');

// ---------- Ficha do concurso ----------
export function fichaEdital(p) {
  const e = p.edital || {};
  const L = (l, v) => (v ? `<div><dt>${l}</dt><dd>${v}</dd></div>` : '');
  const prazo = (d, ok, feito) => (d ? `${brDate(d)} ${ok ? `<span class="tag" style="--c:var(--leit)">${feito}</span>` : `<span class="forte">${daysFromToday(d) < 0 ? 'passou' : daysFromToday(d) === 0 ? 'é hoje' : 'faltam ' + plural(daysFromToday(d), 'dia', 'dias')}</span>`}` : '');
  return win('Ficha do concurso', C, `${Object.values(e).some(Boolean) || p.examDate ? `<dl class="ficha">${L('Órgão', esc(e.orgao))}${L('Cargo', esc(e.cargo))}${L('Banca', esc(e.banca))}${L('Vagas', esc(e.vagas))}${L('Salário', esc(e.salario))}${L('Inscrição até', prazo(e.inscFim, e.inscrita, 'feita'))}${L('Taxa', [e.taxa ? money(e.taxa) : '', prazo(e.taxaVenc, e.paga, 'paga')].filter(Boolean).join(' · '))}${L('Prova', p.examDate ? prazo(p.examDate) : '')}${L('Local da prova', esc(e.local))}${L('Observações', esc(e.obs))}</dl>${linkOut(e.link, 'Abrir edital')}` : '<p class="sub m0">Banca, cargo, taxa e prazos do edital num lugar só.</p>'}
  <button class="btn sm" type="button" style="--c:${C}" data-act="edital-form">${p.edital ? 'Editar ficha' : 'Preencher ficha'}</button>`);
}
// O prazo vira uma tarefa: assim os lembretes que já funcionam avisam também do edital.
async function tarefaPrazo(id, title, due, feito) {
  const t = S.tasks.find((x) => x.id === id);
  if (!due) return;
  if (t) {
    if (t.status === 'final') return;
    Object.assign(t, { title, due });
    if (feito) Object.assign(t, { status: 'final', finishedAt: Date.now(), top: false, closing: { onde: '', para: '', obs: 'Marcado na ficha do concurso' } });
    await saveItem('tasks', t);
  } else if (!feito) await saveItem('tasks', { id, title, cat: 'pessoal', status: 'afazer', due, top: false, desc: '', links: [], subs: [], comments: [], imageIds: [], closing: null, finishedAt: 0 });
}
function editalForm(p) {
  formSheet({
    title: 'Ficha do concurso', color: C, data: { ...(p.edital || {}), prova: p.examDate },
    fields: [{ n: 'orgao', l: 'Órgão', ph: 'Ex.: Instituto Federal' }, { n: 'cargo', l: 'Cargo' }, { n: 'banca', l: 'Banca' }, { n: 'vagas', l: 'Vagas' }, { n: 'salario', l: 'Salário', ph: 'Ex.: R$ 4.500' }, { n: 'inscFim', l: 'Inscrição até', t: 'date' }, { n: 'inscrita', l: 'Já me inscrevi', t: 'check' }, { n: 'taxa', l: 'Valor da taxa', t: 'money' }, { n: 'taxaVenc', l: 'Taxa vence em', t: 'date' }, { n: 'paga', l: 'Já paguei a taxa', t: 'check' }, { n: 'prova', l: 'Data da prova', t: 'date' }, { n: 'local', l: 'Local da prova' }, { n: 'link', l: 'Link do edital', t: 'url' }, { n: 'obs', l: 'Observações', t: 'area' }],
    onSave: async ({ prova, ...e }) => {
      p.edital = e; p.examDate = prova;
      await saveItem('projects', p);
      await tarefaPrazo('ed-insc-' + p.id, `Fazer inscrição: ${p.name}`, e.inscFim, e.inscrita);
      await tarefaPrazo('ed-taxa-' + p.id, `Pagar taxa: ${p.name}`, e.taxaVenc, e.paga);
      await abrirPetala('conc');
    }
  });
}

// ---------- Edital em tópicos ----------
const ETAPAS = [['teo', 'Teoria'], ['rev', 'Revisão'], ['que', 'Questões']];
export const pctTopicos = (list) => (list.length ? list.reduce((n, t) => n + ETAPAS.filter(([k]) => t[k]).length, 0) / (list.length * 3) * 100 : 0);
export function topicosView(p) {
  const list = p.topics || [], discs = [...new Set(list.map((t) => t.disc))];
  return `<div class="row between"><p class="sub m0">Marque teoria, revisão e questões de cada tópico.</p><button class="btn sm" type="button" style="--c:${C}" data-act="topicos-colar">+ Tópicos</button></div>
  ${list.length ? `<div class="linha-barra"><span>Edital inteiro</span><b>${Math.round(pctTopicos(list))}%</b>${bar(pctTopicos(list), C, 'edital estudado')}</div>` : empty('Copie o conteúdo programático do edital e cole aqui, um tópico por linha.<br>Uma linha terminada em dois pontos vira nome de disciplina, por exemplo <b>Português:</b>')}
  ${discs.map((d) => { const ts = list.filter((t) => t.disc === d); return win(d || 'Geral', C, `${bar(pctTopicos(ts), C, 'andamento de ' + (d || 'Geral'))}${ts.map((t) => `<div class="topico"><span>${esc(t.t)}</span><span class="row">${ETAPAS.map(([k, l]) => `<button type="button" class="mini" aria-pressed="${!!t[k]}" data-act="topico-toque" data-id="${t.id}" data-k="${k}">${l}</button>`).join('')}<button class="icon-btn" type="button" data-act="topico-del" data-id="${t.id}" aria-label="Remover tópico">${icon.trash}</button></span></div>`).join('')}`, `<span>${Math.round(pctTopicos(ts))}%</span>`); }).join('')}`;
}
export function lerTopicos(texto, atual = []) {
  let disc = atual.length ? atual[atual.length - 1].disc : '';
  const vistos = new Set(atual.map((t) => norm(t.disc + '|' + t.t))), out = [];
  for (const raw of texto.split('\n')) {
    const l = raw.replace(/^\s*(?:[-•*–·]|\d+(?:\.\d+)*[.)]\s|\d+(?:\.\d+)+\s)\s*/, '').trim();
    if (!l) continue;
    if (/:$/.test(l)) { disc = l.slice(0, -1).trim(); continue; }
    const k = norm(disc + '|' + l);
    if (vistos.has(k)) continue;
    vistos.add(k);
    out.push({ id: uid(), disc, t: l });
  }
  return out;
}

// ---------- Fichas de erros ----------
const INTERVALOS = [1, 7, 30];
export const errosHoje = () => regs('erro').filter((e) => !e.dominado && e.prox <= todayISO());
export function viewErros() {
  const all = regs('erro'), hoje = errosHoje(), f = S.ui.erroF || '';
  const list = all.filter((e) => (f === 'dominado' ? e.dominado : f === 'abertos' ? !e.dominado : true)).sort((a, b) => (a.dominado ? 1 : 0) - (b.dominado ? 1 : 0) || (a.prox || '').localeCompare(b.prox || ''));
  const disc = {}; all.forEach((e) => { const k = e.disc || 'Sem disciplina'; disc[k] = (disc[k] || 0) + 1; });
  return `${head('Caderno de concurso', 'Fichas de erros', 'O erro volta em 1, 7 e 30 dias, até você dominar', btnNew('erro', 'Erro', C))}${estudosAbas('erros')}
  ${hoje.length ? win(`Para revisar hoje (${hoje.length})`, 'var(--aula)', cardErro(hoje[0], true)) : all.length ? empty('Nenhuma revisão para hoje.') : ''}
  ${all.length ? `${filtros('erroF', [['', 'Todas'], ['abertos', 'Em revisão'], ['dominado', 'Dominadas']], C)}${Object.keys(disc).length > 1 ? `<p class="sub m0">${Object.entries(disc).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${esc(k)}: ${n}`).join(' · ')}</p>` : ''}<div class="list cards">${list.map((e) => cardErro(e)).join('')}</div>` : empty('Errou uma questão? Anote aqui o que ela pedia e por que você errou.')}`;
}
const cardErro = (e, rev) => `<article class="card"><span class="card-top"><span class="tag" style="--c:${C}">${esc(e.disc || 'Geral')}</span><span class="row">${e.dominado ? '<span class="tag" style="--c:var(--leit)">dominada</span>' : rev ? '' : `<span class="sub m0">volta ${dm(e.prox)}</span>`}${editBtn(e, 'Editar ficha')}</span></span><b class="pre">${esc(e.questao)}</b>${photo(e.img, 'Questão')}
  <details ${S.erroAberto === e.id ? 'open' : ''}><summary>Ver resposta</summary><p class="desc">${esc(e.certo || 'Sem resposta anotada.')}</p>${e.porque ? `<p class="sub m0">Errei porque: ${esc(e.porque)}</p>` : ''}</details>
  ${rev ? `<div class="grid2"><button class="btn ghost sm" type="button" data-act="erro-rev" data-id="${e.id}" data-v="0">Errei de novo</button><button class="btn sm" type="button" style="--c:var(--leit)" data-act="erro-rev" data-id="${e.id}" data-v="1">Acertei</button></div>` : ''}</article>`;
simpleForm('erro', {
  novo: 'Nova ficha de erro', editar: 'Editar ficha', color: C, defaults: () => ({ projeto: umProjeto(), etapa: 0, prox: addDays(todayISO(), 1) }),
  fields: (b) => [{ n: 'questao', l: 'A questão', t: 'area', req: 1, ph: 'Resuma o que ela pedia' }, { n: 'img', l: 'Foto da questão', t: 'img' }, { n: 'certo', l: 'Resposta certa e explicação', t: 'area' }, { n: 'porque', l: 'Por que errei', t: 'area', rows: 2, ph: 'Falta de atenção, não sabia a regra…' }, campoDisc(b), { n: 'projeto', l: 'Projeto', t: 'select', o: projOpts() }]
});

// ---------- Placar de questões ----------
export function viewQuestoes() {
  const p = S.ui.qProj || '', all = regs('questao').filter((q) => !p || q.projeto === p).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const soma = (l) => l.reduce((a, q) => [a[0] + q.total, a[1] + q.certas], [0, 0]);
  const [t, c] = soma(all), pc = (x, y) => (x ? Math.round(y / x * 100) : 0);
  const discs = [...new Set(all.map((q) => q.disc || 'Geral'))].map((d) => [d, ...soma(all.filter((q) => (q.disc || 'Geral') === d))]).sort((a, b) => pc(a[1], a[2]) - pc(b[1], b[2]));
  const seg = weekStartMon(todayISO()), sem = [...Array(8)].map((_, i) => { const s = addDays(seg, (i - 7) * 7); return [s, ...soma(all.filter((q) => q.date >= s && q.date <= addDays(s, 6)))]; });
  return `${head('Caderno de concurso', 'Placar', 'Quantas fez, quantas acertou', btnNew('questao', 'Questões', C))}${estudosAbas('questoes')}
  ${S.projects.length > 1 ? pick('qProj', [['', 'Todos os projetos'], ...S.projects.map((x) => [x.id, x.name])], 'Projeto') : ''}
  ${t ? `<div class="stat-grid"><div class="stat"><b>${t}</b><span>questões</span></div><div class="stat"><b>${c}</b><span>acertos</span></div><div class="stat"><b>${pc(t, c)}%</b><span>de acerto</span></div></div>
  <div class="cards">${win('Por disciplina, da mais fraca para a mais forte', C, discs.map(([d, x, y]) => `<div class="linha-barra"><span>${esc(d)}</span><span class="sub m0">${y} de ${x} · ${pc(x, y)}%</span>${bar(pc(x, y), C, 'acertos em ' + d)}</div>`).join(''))}
  ${win('Acerto nas últimas 8 semanas', C, `<div class="colunas">${sem.map(([s, x, y]) => `<div><small>${x ? pc(x, y) + '%' : ''}</small><i style="height:${x ? Math.max(4, pc(x, y)) : 0}%"></i><span>${dm(s)}</span></div>`).join('')}</div>`)}</div>
  <h2 class="h2">Registros</h2><div class="list cards">${all.slice(0, 30).map((q) => `<button type="button" class="card linha" data-act="reg" data-kind="questao" data-id="${q.id}"><span class="quando"><b>${dm(q.date)}</b></span><span class="miolo"><b>${esc(q.disc || 'Geral')}</b><small>${esc([q.banca, projNome(q.projeto)].filter(Boolean).join(' · '))}</small></span><b>${q.certas}/${q.total}</b></button>`).join('')}</div>` : empty('Depois de resolver questões, anote o total e os acertos. O placar mostra onde vale estudar mais.')}`;
}
simpleForm('questao', {
  novo: 'Registrar questões', editar: 'Editar registro', color: C, defaults: () => ({ date: todayISO(), projeto: umProjeto() }),
  fields: (b) => [campoDisc(b), { n: 'total', l: 'Quantas questões fez', t: 'num', req: 1, min: 1 }, { n: 'certas', l: 'Quantas acertou', t: 'num', req: 1 }, { n: 'banca', l: 'Banca', ph: 'Opcional' }, { n: 'date', l: 'Dia', t: 'date', req: 1 }, { n: 'projeto', l: 'Projeto', t: 'select', o: projOpts() }],
  antes: (r) => { if (r.certas > r.total) throw new Error('Os acertos não podem ser mais que o total.'); }
});

// ---------- Cronômetro ----------
const TK = 'planner-timer';
const timer = () => { try { return JSON.parse(localStorage.getItem(TK)) || null; } catch (e) { return null; } };
const setTimer = (t) => { if (t) localStorage.setItem(TK, JSON.stringify(t)); else localStorage.removeItem(TK); };
const seg = (t) => (t ? Math.floor(t.acc + (t.desde ? (Date.now() - t.desde) / 1000 : 0)) : 0);
const rel = (s) => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
setInterval(() => { const el = document.getElementById('relogio'); if (el) el.textContent = rel(seg(timer())); }, 1000);
export function viewTempo() {
  const t = timer(), segunda = weekStartMon(todayISO()), ses = regs('sessao'), sem = ses.filter((s) => s.date >= segunda && s.date <= addDays(segunda, 6));
  const tot = (l) => l.reduce((a, s) => a + s.min, 0);
  const linhas = S.projects.map((p) => { const plan = (p.subjects || []).flatMap((s) => s.slots || []).reduce((a, s) => a + Math.max(0, toMin(s.end) - toMin(s.start)), 0), feito = tot(sem.filter((s) => s.projeto === p.id)); return [p, plan, feito]; }).filter((x) => x[1] || x[2]);
  return `${head('Caderno de concurso', 'Cronômetro', 'Tempo planejado e tempo estudado', btnNew('sessao', 'Tempo', C))}${estudosAbas('tempo')}
  ${win(t ? (t.desde ? 'Estudando agora' : 'Em pausa') : 'Começar', C, `<div class="relogio" id="relogio" role="timer">${rel(seg(t))}</div>
  ${t ? `<p class="sub m0 centro">${esc([t.disc, projNome(t.projeto)].filter(Boolean).join(' · ') || 'Estudo livre')}</p><div class="grid2"><button class="btn ghost" type="button" data-act="tempo-pausa">${t.desde ? 'Pausar' : 'Continuar'}</button><button class="btn" type="button" style="--c:var(--leit)" data-act="tempo-fim">Terminar</button></div><button class="link-btn" type="button" data-act="tempo-zera">Descartar</button>` : `<button class="btn block" type="button" style="--c:${C}" data-act="tempo-ini">Iniciar cronômetro</button><p class="sub m0 centro">Continua contando mesmo com o app fechado.</p>`}`)}
  <div class="stat-grid"><div class="stat"><b>${fmtTempo(tot(ses.filter((s) => s.date === todayISO())))}</b><span>hoje</span></div><div class="stat"><b>${fmtTempo(tot(sem))}</b><span>nesta semana</span></div><div class="stat"><b>${fmtTempo(tot(ses))}</b><span>no total</span></div></div>
  ${linhas.length ? win('Planejado e feito nesta semana', C, linhas.map(([p, pl, fe]) => `<div class="linha-barra"><span>${esc(p.name)}</span><span class="sub m0">${fmtTempo(fe)}${pl ? ' de ' + fmtTempo(pl) : ''}</span>${bar(pl ? fe / pl * 100 : 100, C, 'tempo em ' + p.name)}</div>`).join('')) : ''}
  <div class="list cards">${ses.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 20).map((s) => `<button type="button" class="card linha" data-act="reg" data-kind="sessao" data-id="${s.id}"><span class="quando"><b>${dm(s.date)}</b></span><span class="miolo"><b>${esc(s.disc || projNome(s.projeto) || 'Estudo livre')}</b></span><b>${fmtTempo(s.min)}</b></button>`).join('')}</div>`;
}
simpleForm('sessao', { novo: 'Registrar tempo de estudo', editar: 'Editar tempo', color: C, defaults: () => ({ date: todayISO(), projeto: umProjeto() }), fields: (b) => [{ n: 'min', l: 'Minutos', t: 'num', req: 1, min: 1 }, campoDisc(b), { n: 'date', l: 'Dia', t: 'date', req: 1 }, { n: 'projeto', l: 'Projeto', t: 'select', o: projOpts() }] });

// ---------- Procurar concursos novos ----------
const UF = { ac: 'Acre', al: 'Alagoas', ap: 'Amapá', am: 'Amazonas', ba: 'Bahia', ce: 'Ceará', df: 'Distrito Federal', es: 'Espírito Santo', go: 'Goiás', ma: 'Maranhão', mt: 'Mato Grosso', ms: 'Mato Grosso do Sul', mg: 'Minas Gerais', pa: 'Pará', pb: 'Paraíba', pr: 'Paraná', pe: 'Pernambuco', pi: 'Piauí', rj: 'Rio de Janeiro', rn: 'Rio Grande do Norte', rs: 'Rio Grande do Sul', ro: 'Rondônia', rr: 'Roraima', sc: 'Santa Catarina', sp: 'São Paulo', se: 'Sergipe', to: 'Tocantins' };
const SIT = [['interesse', 'Me interessa'], ['vou', 'Vou fazer'], ['nao', 'Descartei']];
const google = (q) => 'https://www.google.com/search?q=' + encodeURIComponent(q);
function buscas() {
  const t = (S.q.pcTermo || '').trim() || 'professor', uf = S.ui.pcUf || '', e = UF[uf] || '', ano = new Date().getFullYear() + (new Date().getMonth() > 9 ? 1 : 0), q = `concurso ${t} ${e}`.trim();
  return [
    ['Notícias da última semana', 'Google, só páginas dos últimos 7 dias', google(q + ' inscrições abertas') + '&tbs=qdr:w'],
    ['Editais abertos', 'Google, em todos os sites', google(`${q} inscrições abertas edital ${ano}`)],
    ['PCI Concursos', 'resultados desse site', google(`site:pciconcursos.com.br ${t} ${e} inscrições`)],
    ['Folha Dirigida', 'busca do próprio site', 'https://folha.qconcursos.com/?s=' + encodeURIComponent(`${t} ${e}`.trim())],
    ...(uf ? [['Concursos no Brasil', 'página de ' + e, `https://concursosnobrasil.com/concursos/${uf}/`]] : []),
    ['Institutos Federais e universidades', 'páginas oficiais do ensino federal', google(`site:edu.br edital concurso ${t} ${e} ${ano}`)],
    ['Editais em PDF', 'páginas do governo', google(`site:gov.br filetype:pdf edital concurso ${t} ${e} ${ano}`)]
  ];
}
export function viewProcurar() {
  const all = regs('achado'), f = S.ui.achF || '', hoje = todayISO();
  const list = all.filter((a) => (f ? a.sit === f : a.sit !== 'nao')).sort((a, b) => ((a.inscFim || '9') < hoje) - ((b.inscFim || '9') < hoje) || (a.inscFim || '9').localeCompare(b.inscFim || '9'));
  return `${head('Caderno de concurso', 'Procurar', 'Encontre concursos novos e guarde os que interessam', btnNew('achado', 'Guardar', C))}${estudosAbas('procurar')}
  ${win('O que você procura?', C, `<label class="field">Cargo, órgão ou área<input class="input" type="search" data-search="pcTermo" value="${esc(S.q.pcTermo || '')}" placeholder="professor" autocomplete="off"></label><div class="chips">${['professor', 'técnico administrativo em educação', 'bancário', 'Instituto Federal', 'prefeitura'].map((t) => `<button type="button" class="fchip sm" style="--c:${C}" aria-pressed="${S.q.pcTermo === t}" data-act="pc-termo" data-v="${t}">${t}</button>`).join('')}</div>${pick('pcUf', [['', 'Brasil inteiro'], ...Object.entries(UF)], 'Estado')}
  <div class="buscas">${buscas().map(([l, s, u]) => `<a class="card linha" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span class="miolo"><b>${esc(l)}</b><small>${esc(s)}</small></span>${icon.link}</a>`).join('')}</div>`)}
  <h2 class="h2">Concursos que encontrei</h2>${all.length ? filtros('achF', [['', 'Todos'], ...SIT], C) : ''}
  <div class="list cards">${list.map((a) => { const n = a.inscFim ? daysFromToday(a.inscFim) : null, p = S.projects.find((x) => x.id === a.projeto); return `<article class="card"><span class="card-top"><span class="tag" style="--c:${n !== null && n < 0 ? 'var(--line)' : n !== null && n <= 7 ? 'var(--aula)' : 'var(--leit)'}">${n === null ? 'sem prazo anotado' : n < 0 ? 'inscrição encerrada' : n === 0 ? 'último dia' : 'faltam ' + plural(n, 'dia', 'dias')}</span>${editBtn(a, 'Editar concurso')}</span><b class="card-title">${esc(a.titulo)}</b><p class="sub m0">${esc([a.cargo, a.uf && UF[a.uf], a.vagas && a.vagas + ' vagas', a.salario, a.prova && 'prova em ' + brDate(a.prova)].filter(Boolean).join(' · '))}</p>${a.obs ? `<p class="desc">${esc(a.obs)}</p>` : ''}${linkOut(a.link, 'Abrir página')}${p ? `<button class="btn ghost sm" type="button" data-act="go" data-v="#/projeto/${p.id}">Abrir em Meus concursos</button>` : `<button class="btn sm" type="button" style="--c:${C}" data-act="achado-projeto" data-id="${a.id}">Vou estudar para este</button>`}</article>`; }).join('') || empty(all.length ? 'Nada nesse filtro.' : 'Achou um concurso na busca? Copie o endereço da página e toque em <b>+ Guardar</b>.')}</div>`;
}
simpleForm('achado', {
  novo: 'Guardar concurso', editar: 'Editar concurso', color: C, defaults: () => ({ sit: 'interesse', uf: S.ui.pcUf || '', cargo: S.q.pcTermo || '' }),
  fields: [{ n: 'titulo', l: 'Concurso', req: 1, ph: 'Ex.: Prefeitura de Canoas, professor' }, { n: 'link', l: 'Endereço da página ou do edital', t: 'url' }, { n: 'cargo', l: 'Cargo' }, { n: 'uf', l: 'Estado', t: 'select', o: [['', 'Brasil'], ...Object.entries(UF)] }, { n: 'inscFim', l: 'Inscrição até', t: 'date' }, { n: 'prova', l: 'Data da prova', t: 'date' }, { n: 'vagas', l: 'Vagas' }, { n: 'salario', l: 'Salário' }, { n: 'sit', l: 'Situação', t: 'chips', o: SIT }, { n: 'obs', l: 'Observações', t: 'area' }]
});

// ---------- Notícias guardadas ----------
const CATS = ['Banrisul', 'Banco do Brasil', 'TAE / Institutos Federais', 'Mercado Financeiro / BACEN', 'Indicadores (IBGE/Copom)'];
const catsRadar = () => [...new Set([...CATS, ...regs('noticia').map((n) => n.category).filter(Boolean)])];
function realce(txt, q) {
  const s = String(txt || ''), n = norm(s);
  if (!q || n.length !== s.length) return esc(s);
  let out = '', i = 0, j;
  while ((j = n.indexOf(q, i)) >= 0) { out += esc(s.slice(i, j)) + '<mark>' + esc(s.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
  return out + esc(s.slice(i));
}
export function viewRadar() {
  const all = regs('noticia'), q = norm(S.q.radar), cat = S.ui.rCat || '', src = S.ui.rSrc || '', de = S.q.rDe || '', ate = S.q.rAte || '';
  const list = all.filter((n) => (!cat || n.category === cat) && (!src || n.source === src) && (!de || (n.date || '') >= de) && (!ate || ((n.date || '') && n.date <= ate)) && (!q || norm([n.title, n.summary, n.source, ...(n.keywords || [])].join(' ')).includes(q)))
    .sort((a, b) => (S.ui.rOrd === 'antigas' ? 1 : -1) * (a.date || '').localeCompare(b.date || ''));
  const ind = (reg('indicadores') || {}).items || [], fontes = [...new Set(all.map((n) => n.source).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const ult = all.map((n) => n.date || '').sort().pop(), lim = S.radarN || 20;
  return `${head('Caderno de concurso', 'Notícias', 'Notícias guardadas e indicadores para a prova', btnNew('noticia', 'Notícia', C))}${estudosAbas('radar')}
  ${win('Indicadores', 'var(--vida)', ind.length ? `<div class="stat-grid">${ind.map((i) => `<div class="stat"><b class="menor">${esc(i.value)}</b><span>${esc(i.label)}</span>${i.note ? `<small>${esc(i.note)}</small>` : ''}</div>`).join('')}</div>` : '<p class="sub m0">Selic, IPCA e o que mais cair na prova.</p>', `<button class="icon-btn" type="button" data-act="reg" data-kind="indicadores" aria-label="Editar indicadores">${icon.edit}</button>`)}
  ${all.length ? `<div class="stat-grid"><div class="stat"><b>${all.length}</b><span>notícias</span></div><div class="stat"><b>${fontes.length}</b><span>fontes</span></div><div class="stat"><b class="menor">${dm(ult)}</b><span>mais recente</span></div></div>
  ${search('radar', 'Buscar palavra nas notícias')}${filtros('rCat', [['', 'Todas'], ...catsRadar().filter((c) => all.some((n) => n.category === c)).map((c) => [c, `${c} (${all.filter((n) => n.category === c).length})`])], C)}
  <details class="mais" ${src || de || ate || S.ui.rOrd ? 'open' : ''}><summary>Mais filtros</summary><div class="grid2">${pick('rSrc', [['', 'Todas as fontes'], ...fontes.map((f) => [f, f])], 'Fonte')}${pick('rOrd', [['', 'Mais novas primeiro'], ['antigas', 'Mais antigas primeiro']], 'Ordem')}<label class="field">De<input class="input" type="date" data-q="rDe" value="${esc(de)}"></label><label class="field">Até<input class="input" type="date" data-q="rAte" value="${esc(ate)}"></label></div></details>
  <p class="sub m0">${plural(list.length, 'notícia', 'notícias')}</p><div class="list cards">${list.slice(0, lim).map((n) => `<article class="card"><span class="card-top"><span class="tag" style="--c:${C}">${esc(n.category || 'Outros')}</span><span class="row"><span class="due">${dm(n.date)}</span>${editBtn(n, 'Editar notícia')}</span></span><b>${safeUrl(n.url) ? `<a href="${esc(safeUrl(n.url))}" target="_blank" rel="noopener noreferrer">${realce(n.title, q)}</a>` : realce(n.title, q)}</b>${n.summary ? `<p class="desc">${realce(n.summary, q)}</p>` : ''}<span class="meta"><span>${realce(n.source, q)}</span>${(n.keywords || []).map((k) => `<span>#${realce(k, q)}</span>`).join('')}</span></article>`).join('') || empty('Nada com esses filtros.')}</div>${list.length > lim ? '<button class="dashed" type="button" data-act="radar-mais">Mostrar mais</button>' : ''}` : empty('Adicione notícias ou importe o arquivo do seu Radar de concursos.')}`;
}
FORMS.noticia = (n) => {
  const d = n ? { ...n, kw: (n.keywords || []).join(', ') } : { date: todayISO(), category: S.ui.rCat || CATS[0] };
  formSheet({
    title: n ? 'Editar notícia' : 'Nova notícia', color: C, data: d, draft: n ? '' : 'novo:noticia',
    fields: [{ n: 'title', l: 'Título', req: 1 }, { n: 'url', l: 'Link', t: 'url' }, { n: 'source', l: 'Fonte' }, { n: 'date', l: 'Data', t: 'date', req: 1 }, { n: 'category', l: 'Assunto', t: 'select', o: catsRadar().map((c) => [c, c]) }, { n: 'summary', l: 'Resumo', t: 'area' }, { n: 'kw', l: 'Palavras-chave, separadas por vírgula' }],
    onSave: async ({ kw, ...o }) => { await saveReg('noticia', Object.assign(n || { addedBy: 'manual' }, o, { keywords: kw.split(',').map((x) => x.trim()).filter(Boolean) })); },
    onDelete: n ? () => delReg(n) : null
  });
};
FORMS.indicadores = () => {
  const r = reg('indicadores') || { id: 'indicadores', items: [] };
  formSheet({
    title: 'Indicadores', color: C, data: { txt: (r.items || []).map((i) => [i.label, i.value, i.note].filter(Boolean).join(' | ')).join('\n') },
    fields: [{ n: 'txt', l: 'Um por linha: nome | valor | observação', t: 'area', rows: 6, ph: 'Taxa Selic | 13,75% a.a. | Copom de setembro' }],
    onSave: async (o) => { r.items = o.txt.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((l) => l[0]).map(([label, value = '', note = '']) => ({ label, value, note, alert: false })); await saveReg('indicadores', r); }
  });
};
export async function importRadar(d) {
  const news = Array.isArray(d.news) ? d.news : [], ind = Array.isArray(d.indicators) ? d.indicators : d.indicators?.items || [];
  if (!news.length && !ind.length) return 0;
  const tem = new Set(regs('noticia').flatMap((n) => [n.url, norm(n.title)]).filter(Boolean));
  let k = 0;
  for (const n of news) {
    if (!n || !n.title || (n.url && tem.has(n.url)) || tem.has(norm(n.title))) continue;
    if (n.url) tem.add(n.url); tem.add(norm(n.title));
    await saveReg('noticia', { id: uid(), title: String(n.title), url: safeUrl(n.url), source: String(n.source || ''), date: String(n.date || '').slice(0, 10), category: String(n.category || ''), summary: String(n.summary || ''), keywords: Array.isArray(n.keywords) ? n.keywords.map(String) : [], addedBy: n.addedBy || '' });
    k++;
  }
  if (ind.length) await saveReg('indicadores', { ...(reg('indicadores') || { id: 'indicadores' }), items: ind.map((i) => ({ label: String(i.label || ''), value: String(i.value || ''), note: String(i.note || ''), alert: !!i.alert })) });
  return k;
}

const proj = (r) => S.projects.find((p) => p.id === r.id);
export const concursosActions = {
  'edital-form': (el, r) => editalForm(proj(r)),
  'topicos-colar': (el, r) => { const p = proj(r); formSheet({ title: 'Adicionar tópicos', color: C, draft: 'topicos:' + p.id, ok: 'Adicionar', fields: [{ n: 'txt', l: 'Um tópico por linha', t: 'area', rows: 10, req: 1, ph: 'Português:\nInterpretação de texto\nCrase\nLegislação:\nLDB, artigos 1 a 20' }], onSave: async (o) => { const n = lerTopicos(o.txt, p.topics || []); if (!n.length) throw new Error('Não encontrei tópicos novos nesse texto.'); p.topics = [...(p.topics || []), ...n]; await saveItem('projects', p); } }); },
  'topico-toque': async (el, r) => { const p = proj(r), t = p.topics.find((x) => x.id === el.dataset.id); t[el.dataset.k] = !t[el.dataset.k]; await saveItem('projects', p); await abrirPetala('conc'); rerender(); },
  'topico-del': async (el, r) => { const p = proj(r); if (await confirmBox('Remover este tópico?', { ok: 'Remover' })) { p.topics = p.topics.filter((x) => x.id !== el.dataset.id); await saveItem('projects', p); rerender(); } },
  'erro-rev': async (el) => {
    const e = reg(el.dataset.id);
    if (el.dataset.v === '1') { e.etapa = (e.etapa || 0) + 1; if (e.etapa >= INTERVALOS.length) e.dominado = true; else e.prox = addDays(todayISO(), INTERVALOS[e.etapa]); } else { e.etapa = 0; e.prox = addDays(todayISO(), 1); }
    await saveReg('erro', e); rerender(); toast(e.dominado ? 'Dominada!' : 'Volta em ' + dm(e.prox));
  },
  'pc-termo': (el) => { S.q.pcTermo = S.q.pcTermo === el.dataset.v ? '' : el.dataset.v; rerender(); },
  'achado-projeto': async (el) => {
    const a = reg(el.dataset.id);
    const p = await saveItem('projects', { id: uid(), name: a.titulo, color: PALETTE[S.projects.length % PALETTE.length], goal: '', examDate: a.prova || '', subjects: [], links: [], topics: [], edital: { orgao: '', cargo: a.cargo || '', banca: '', vagas: a.vagas || '', salario: a.salario || '', inscFim: a.inscFim || '', link: a.link || '', obs: a.obs || '' } });
    Object.assign(a, { projeto: p.id, sit: 'vou' }); await saveReg('achado', a);
    await tarefaPrazo('ed-insc-' + p.id, `Fazer inscrição: ${p.name}`, a.inscFim && a.inscFim >= todayISO() ? a.inscFim : '', false);
    S.ui.estSub = 'edital'; go('#/projeto/' + p.id); toast('Agora está em Meus concursos');
  },
  'tempo-ini': () => formSheet({ title: 'Vai estudar o quê?', color: C, ok: 'Iniciar', data: { projeto: umProjeto() }, fields: [campoDisc({ projeto: umProjeto() }), { n: 'projeto', l: 'Projeto', t: 'select', o: projOpts() }], onSave: async (o) => setTimer({ ...o, acc: 0, desde: Date.now() }) }),
  'tempo-pausa': () => { const t = timer(); if (!t) return; if (t.desde) { t.acc = seg(t); t.desde = 0; } else t.desde = Date.now(); setTimer(t); rerender(); },
  'tempo-fim': async () => { const t = timer(); if (!t) return; const min = Math.round(seg(t) / 60); setTimer(null); if (min < 1) { rerender(); toast('Menos de um minuto, não registrei'); return; } await saveReg('sessao', { date: todayISO(), min, projeto: t.projeto, disc: t.disc }); rerender(); toast(`${fmtTempo(min)} de estudo`); },
  'tempo-zera': async () => { if (await confirmBox('Descartar este tempo?', { ok: 'Descartar' })) { setTimer(null); rerender(); } },
  'radar-mais': () => { S.radarN = (S.radarN || 20) + 20; rerender(); }
};
