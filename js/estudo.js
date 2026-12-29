// Caderno de estudo do Banrisul: conceitos, dúvidas, questões comentadas, simulados, mapas mentais, anotações e materiais.
// O conteúdo vem de dados/banrisul.json. Respostas, notas e mapas são registros seus, como os outros do app.
import { esc, uid, icon, todayISO, addDays, confirmBox, toast, go, safeUrl } from './ui.js';
import { S, saveItem, rerender, PALETTE } from './core.js';
import { regs, reg, saveReg, delReg, formSheet, FORMS, head, win, empty, back, bar, abas, filtros, pick, search, plural, norm, abrirPetala, copiar, baixar, lerJSON } from './regs.js';

const C = 'var(--conc)', L = 'ABCDE';
let D = null, falhou = false;
async function carregar() {
  try {
    const r = await fetch('./dados/banrisul.json');
    if (!r.ok) throw new Error();
    D = await r.json(); D.FAQ = D.FAQ.filter(Boolean); falhou = false;
  } catch (e) { falhou = true; }
  rerender();
}
// Só passam as marcas simples de texto: nada de script, link ou imagem vindo de questão colada.
const limpa = (h) => String(h ?? '').replace(/<(?!\/?(?:b|i|u|sub|sup|br|p|small)\s*\/?>)[^>]*>/gi, '').replace(/<(?![/a-z])/gi, '&lt;');
const semTags = (h) => { const e = document.createElement('template'); e.innerHTML = limpa(h); return e.content.textContent; };
const nome = (d) => D.DISC[d]?.n || 'Geral';
const todas = () => [...D.QUESTIONS, ...regs('bquest')];
const resp = (id) => reg('rs-' + id);
const conceito = (id) => D.CONCEPTS.find((c) => c.id === id);
const pc = (a, b) => (b ? Math.round(a / b * 100) : 0);
const tempo = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const mistura = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const SUBS = [['', 'Painel'], ['conceitos', 'Conceitos'], ['questoes', 'Questões'], ['simulados', 'Simulados'], ['duvidas', 'Tira-dúvidas'], ['mapas', 'Mapas mentais'], ['caderno', 'Anotações'], ['materiais', 'Materiais']];
export function viewEstudo(r) {
  const sub = r.id || '';
  const topo = `${back('#/estudos', 'Concursos')}${head('Banrisul, Escriturário', SUBS.find(([k]) => k === sub)?.[1] || 'Painel')}${abas('#/estudo', SUBS, sub, C)}`;
  if (!D) {
    if (falhou) return topo + empty('Não consegui abrir o conteúdo. Confira a internet.') + '<button class="btn block" type="button" data-act="est-tentar">Tentar de novo</button>';
    carregar();
    return topo + empty('Abrindo o caderno de estudo…');
  }
  return topo + ({ conceitos, questoes, simulados, duvidas, mapas, caderno, materiais }[sub] || painel)(r);
}

// ---------- Painel ----------
function desempenho() {
  const st = Object.fromEntries(Object.keys(D.DISC).map((d) => [d, { n: 0, ok: 0 }]));
  for (const q of todas()) { const x = resp(q.id); if (x && st[q.d]) { st[q.d].n++; if (x.lastOk) st[q.d].ok++; } }
  return st;
}
const projBanrisul = () => S.projects.find((p) => /banrisul/i.test(p.name));
function painel() {
  const st = desempenho(), n = Object.values(st).reduce((a, x) => a + x.n, 0), ok = Object.values(st).reduce((a, x) => a + x.ok, 0), sims = regs('bsim').sort((a, b) => b.at - a.at), A = D.EDITAL_ANALISE, p = projBanrisul();
  const foco = Object.entries(D.DISC).map(([d, x]) => { const a = st[d].n ? st[d].ok / st[d].n : 0; return { d, a, n: st[d].n, peso: x.q * x.p * (1.2 - a) * (st[d].n ? 1 : 1.15) }; }).sort((a, b) => b.peso - a.peso).slice(0, 4);
  return `<div class="stat-grid"><div class="stat"><b>${n}</b><span>de ${todas().length} questões respondidas</span></div><div class="stat"><b>${n ? pc(ok, n) + '%' : '–'}</b><span>de acerto</span></div><div class="stat"><b>${sims[0] ? Math.round(sims[0].pct) + '%' : '–'}</b><span>${sims[0] ? 'no último simulado' : 'nenhum simulado'}</span></div></div>
  ${p ? `<button class="btn ghost block" type="button" data-act="go" data-v="#/projeto/${p.id}">Abrir ficha, tópicos e grade deste concurso</button>` : win('Acompanhar este concurso', 'var(--leit)', '<p class="sub m0">Cria o concurso na sua lista, com a ficha do edital 01/2022 e os conceitos separados por disciplina, para marcar teoria, revisão e questões.</p><button class="btn block" type="button" style="--c:var(--leit)" data-act="est-projeto">Adicionar aos meus concursos</button>')}
  <div class="cards">${win('Onde focar agora', C, foco.map((f) => `<div class="linha"><span class="miolo"><b>${esc(nome(f.d))}</b><small>${f.n ? `${Math.round(f.a * 100)}% de acerto em ${plural(f.n, 'questão', 'questões')}` : 'ainda sem questões'}</small></span><button class="btn sm" type="button" style="--c:${C}" data-act="est-praticar" data-d="${f.d}">Praticar</button></div>`).join(''))}
  ${win('Prova do edital 2022 e seu acerto', C, Object.entries(D.DISC).map(([d, x]) => `<div class="linha-barra"><span>${esc(x.n)}</span><span class="sub m0">${x.q} questões${x.p > 1 ? ', peso ' + x.p : ''} · ${st[d].n ? pc(st[d].ok, st[d].n) + '%' : 'sem respostas'}</span>${bar(pc(st[d].ok, st[d].n), C, 'acerto em ' + x.n)}</div>`).join(''))}</div>
  ${win('Análise do edital', 'var(--vida)', `<div class="stat-grid quatro">${A.numeros.map(([v, l]) => `<div class="stat"><b class="menor">${v}</b><span>${l}</span></div>`).join('')}</div>${A.plano.map(([q, f, t]) => `<div><b>${q}: ${f}</b><p class="sub m0">${t}</p></div>`).join('')}<ul class="passos">${A.dicas.map((d) => `<li>${d}</li>`).join('')}</ul>`)}
  ${win('Mudou até 2026', 'var(--aula)', D.CONCEPTS.filter((c) => c.upd).map((c) => `<button type="button" class="nota-linha" data-act="est-conceito" data-id="${c.id}">${esc(c.t)}</button>`).join(''))}
  ${win('Progresso do caderno antigo', 'var(--lilac)', '<p class="sub m0">Traz respostas, anotações, mapas e simulados do artefato. O que já está aqui é mantido.</p><label class="btn ghost sm">Importar progresso<input type="file" accept="application/json,.json" class="sr-only" data-import="estudo"></label>')}
  <p class="sub centro">Material pessoal, não oficial. Legislação conferida em setembro de 2026: confirme no site oficial antes da prova.</p>`;
}

// ---------- Conceitos ----------
const nota = (linhas, titulo, d, src) => `<div class="papel"><b>Para o caderno</b><ul>${linhas.map((l) => `<li>${esc(l)}</li>`).join('')}</ul><button class="btn sm ghost" type="button" data-act="est-anotar" data-nota="${esc(JSON.stringify({ titulo, d, src, linhas }))}">+ Anotações</button></div>`;
function conceitos() {
  const d = S.ui.estDisc || '', q = norm(S.q.conceito);
  const list = D.CONCEPTS.filter((c) => (!d || c.d === d) && (!q || norm(c.t + ' ' + semTags(c.body)).includes(q)));
  return `${search('conceito', 'Buscar nos conceitos')}${filtros('estDisc', [['', 'Todas'], ...D.DORDER.map((k) => [k, D.DISC[k].n])], C, 'Disciplina')}<p class="sub m0">${plural(list.length, 'conceito', 'conceitos')}</p>
  <div class="list">${list.map((c) => { const n = todas().filter((x) => x.c === c.id).length; return `<details class="card conceito" id="c-${c.id}" ${S.estAberto === c.id ? 'open' : ''}><summary><b>${esc(c.t)}</b><small>${esc(nome(c.d))}${c.upd ? ' · atualizado em 2026' : ''}</small></summary><div class="texto">${c.body}</div>${nota(c.nota, c.t, c.d, 'Conceitos')}<div class="row wrap">${n ? `<button class="btn sm" type="button" style="--c:${C}" data-act="est-praticar" data-c="${c.id}">Praticar (${n})</button>` : ''}<button class="btn ghost sm" type="button" data-act="est-mapa-de" data-id="${c.id}">Criar mapa mental</button></div></details>`; }).join('') || empty('Nada encontrado.')}</div>`;
}

// ---------- Tira-dúvidas ----------
const CTX = 'Você é especialista no concurso de Escriturário do Banrisul (último edital 01/2022, banca Cesgranrio). Use a legislação vigente e diga quando não tiver certeza de um dado recente. Responda em português do Brasil, direto e didático.';
function duvidas() {
  const d = S.ui.duvD || '', list = D.FAQ.filter((f) => !d || f.d === d), ds = [...new Set(D.FAQ.map((f) => f.d))];
  return `${win('Perguntar ao Claude', 'var(--leit)', '<p class="sub m0">O app copia sua pergunta já com o contexto do concurso. Depois é só colar no Claude.</p><label class="field">Sua pergunta<textarea class="textarea" id="est-perg" rows="3" data-draft="est:pergunta" placeholder="Ex.: Qual a diferença entre CDB e LCI?"></textarea></label><button class="btn block" type="button" style="--c:var(--leit)" data-act="est-perguntar">Copiar e abrir o Claude</button>')}
  ${filtros('duvD', [['', 'Todas'], ...ds.map((k) => [k, k === 'geral' ? 'Edital e prova' : nome(k)])], C)}
  <div class="list">${list.map((f) => `<details class="card conceito"><summary><b>${esc(f.q)}</b></summary><div class="texto">${f.a}</div>${nota(f.nota, f.q, f.d, 'Tira-dúvidas')}${(f.src || []).map((s) => `<a class="out" href="${esc(safeUrl(s.u))}" target="_blank" rel="noopener noreferrer">${icon.link}<span>${esc(s.t)}</span></a>`).join('')}</details>`).join('')}</div>`;
}

// ---------- Questões ----------
const T = { idx: 0, sess: {}, ordem: null };
function listaQ() {
  const { qD = '', qS = '', qT = '', qC = '' } = S.ui;
  const l = todas().filter((q) => (!qC || q.c === qC) && (!qD || q.d === qD) && (!qS || (qS === 'real' ? q.real : qS === 'fcc' ? q.fcc : qS === 'minhas' ? q.kind : !q.real && !q.fcc && !q.kind)) && (!qT || T.sess[q.id] !== undefined || (qT === 'novas' ? !resp(q.id) : resp(q.id) && !resp(q.id).lastOk)));
  return T.ordem ? l.sort((a, b) => (T.ordem[a.id] ??= Math.random()) - (T.ordem[b.id] ??= Math.random())) : l;
}
const origem = (q) => (q.real ? 'prova 2023' : q.fcc ? 'FCC 2019' : q.kind ? 'minhas' : 'inédita');
const enunciado = (q) => `<div class="row wrap"><span class="tag" style="--c:${C}">${esc(nome(q.d))}</span><span class="tag" style="--c:var(--vida)">${origem(q)}</span></div><div class="enun">${limpa(q.q)}</div>`;
const alternativas = (q, ch, act) => `<div class="opts">${q.o.map((o, i) => { const c = act === 'est-resp' && ch !== undefined || act === 'fim' ? (i === q.a ? 'certa' : i === ch ? 'errada' : '') : ch === i ? 'sel' : ''; return `<button type="button" class="opt ${c}" data-act="${act}" data-i="${i}" ${act === 'fim' || (act === 'est-resp' && ch !== undefined) ? 'disabled' : ''}><b>${L[i]}</b><span>${limpa(o)}${c === 'certa' ? '<small class="sr-only"> (correta)</small>' : c === 'errada' ? '<small class="sr-only"> (sua resposta)</small>' : ''}</span></button>`; }).join('')}</div>`;
function correcao(q, ch, rev) {
  const ok = ch === q.a, c = conceito(q.c);
  return `<div class="corr ${ok ? 'ok' : 'nao'}"><b>${ch === undefined ? 'Em branco' : ok ? 'Acertou!' : 'Resposta errada'}. Gabarito ${L[q.a]}</b>
  ${!ok && ch !== undefined && q.why?.[ch] ? `<p><b>Por que a ${L[ch]} está errada:</b> ${limpa(q.why[ch])}</p>` : ''}<p><b>Por que a ${L[q.a]} está certa:</b> ${limpa(q.exp)}</p>
  ${Object.entries(q.why || {}).filter(([i]) => Number(i) !== ch).map(([i, t]) => `<p class="sub m0"><b>${L[i]}:</b> ${limpa(t)}</p>`).join('')}${q.key ? `<p><b>Conceito-chave:</b> ${limpa(q.key)}</p>` : ''}
  ${q.nota?.length ? nota(q.nota.map(semTags), (c ? c.t : nome(q.d)) + ' (questão)', q.d, 'Questões') : ''}
  <div class="row wrap">${c ? `<button class="btn ghost sm" type="button" data-act="est-conceito" data-id="${c.id}">Revisar conceito</button>` : ''}${ok ? '' : `<button class="btn sm" type="button" style="--c:var(--aula)" data-act="est-erro" data-id="${q.id}">Criar ficha de erro</button>`}${rev ? '' : `<button class="btn ghost sm" type="button" data-act="est-refazer" data-id="${q.id}">Refazer</button>`}</div></div>`;
}
function questoes() {
  const l = listaQ(); if (T.idx >= l.length) T.idx = 0;
  const q = l[T.idx], ch = q && T.sess[q.id], c = S.ui.qC && conceito(S.ui.qC);
  return `<div class="grid3">${pick('qD', [['', 'Todas as disciplinas'], ...D.DORDER.map((d) => [d, D.DISC[d].n])], 'Disciplina')}${pick('qS', [['', 'Todas'], ['real', 'Prova real 2023'], ['ined', 'Inéditas'], ['fcc', 'FCC 2019'], ['minhas', 'Minhas e do Claude']], 'Origem')}${pick('qT', [['', 'Todas'], ['novas', 'Não respondidas'], ['erradas', 'Que errei']], 'Situação')}</div>
  ${c ? `<div class="row wrap"><span class="tag" style="--c:var(--leit)">${esc(c.t)}</span><button class="link-btn" type="button" data-act="est-sem-tema">Tirar tema</button></div>` : ''}
  ${q ? `<section class="card questao"><span class="card-top"><span class="sub m0">Questão ${T.idx + 1} de ${l.length}</span><button class="link-btn" type="button" data-act="est-mistura">Embaralhar</button></span>${enunciado(q)}${alternativas(q, ch, 'est-resp')}${ch !== undefined ? correcao(q, ch) : ''}
  <div class="grid2"><button class="btn ghost" type="button" data-act="est-passa" data-v="-1" ${T.idx ? '' : 'disabled'}>Anterior</button><button class="btn" type="button" style="--c:${C}" data-act="est-passa" data-v="1" ${T.idx < l.length - 1 ? '' : 'disabled'}>Próxima</button></div></section>
  <details class="mais"><summary>Ir para uma questão</summary><div class="bolinhas">${l.map((x, i) => { const r = resp(x.id); return `<button type="button" class="${i === T.idx ? 'aqui' : ''} ${r ? (r.lastOk ? 'ok' : 'nao') : ''}" data-act="est-vai" data-i="${i}" aria-label="Questão ${i + 1}${r ? (r.lastOk ? ', acertou' : ', errou') : ''}">${i + 1}</button>`; }).join('')}</div></details>` : empty('Nenhuma questão com esses filtros.')}
  ${win('Mais questões', 'var(--leit)', `<p class="sub m0">Peça questões novas ao Claude e cole a resposta aqui, ou escreva a sua.</p><div class="grid2"><button class="btn ghost sm" type="button" data-act="est-gerar">Pedir ao Claude</button><button class="btn ghost sm" type="button" data-act="est-colar">Colar questões</button></div><button class="btn ghost sm" type="button" data-act="reg" data-kind="bquest">Escrever uma questão</button>`)}`;
}
async function responder(q, i) {
  const r = resp(q.id) || { id: 'rs-' + q.id, n: 0, ok: 0 }, certo = i === q.a;
  r.n++; if (certo) r.ok++; r.last = i; r.lastOk = certo; r.at = Date.now();
  await saveReg('resp', r); return certo;
}
FORMS.bquest = (r) => formSheet({
  title: r ? 'Editar questão' : 'Nova questão', color: C, draft: r ? '' : 'novo:bquest', data: r ? { ...r, q: semTags(r.q), exp: semTags(r.exp), alt: r.o.map(semTags).join('\n'), cert: String(r.a) } : { d: S.ui.qD || 'vend', cert: '0' },
  fields: [{ n: 'd', l: 'Disciplina', t: 'select', o: D.DORDER.map((d) => [d, D.DISC[d].n]) }, { n: 'q', l: 'Enunciado', t: 'area', req: 1 }, { n: 'alt', l: 'Alternativas, uma por linha', t: 'area', rows: 5, req: 1 }, { n: 'cert', l: 'Correta', t: 'chips', o: [...L].map((x, i) => [String(i), x]) }, { n: 'exp', l: 'Explicação', t: 'area' }],
  onSave: async (o) => { const alt = o.alt.split('\n').map((x) => x.replace(/^\s*[A-E][).]\s*/i, '').trim()).filter(Boolean); if (alt.length < 2 || alt.length > 5) throw new Error('Escreva de duas a cinco alternativas.'); if (!alt[o.cert]) throw new Error('A letra correta não tem alternativa.'); await saveReg('bquest', Object.assign(r || { nota: [], why: {} }, { d: o.d, q: esc(o.q), o: alt.map(esc), a: Number(o.cert), exp: esc(o.exp) })); }
});
export function lerQuestoes(txt, d) {
  const m = txt.match(/\[[\s\S]*\]/); let a;
  try { a = JSON.parse(m[0]); } catch (e) { throw new Error('Não reconheci as questões. Copie a resposta inteira do Claude, do primeiro [ até o último ].'); }
  const ok = a.filter((x) => x && typeof x.q === 'string' && Array.isArray(x.o) && x.o.length >= 2 && x.o.length <= 5 && Number.isInteger(+x.a) && +x.a >= 0 && +x.a < x.o.length);
  if (!ok.length) throw new Error('Nenhuma questão completa nesse texto.');
  return ok.map((x) => ({ d, q: esc(x.q), o: x.o.map(esc), a: +x.a, exp: esc(x.exp || ''), why: Object.fromEntries(Object.entries(x.why || {}).map(([k, v]) => [k, esc(v)])), key: esc(x.key || ''), nota: (Array.isArray(x.nota) ? x.nota : []).map(esc).slice(0, 5) }));
}
async function abrirClaude(texto) {
  // A aba abre primeiro: depois de esperar a cópia, o celular bloquearia a janela.
  const ok = copiar(texto); window.open('https://claude.ai/new', '_blank', 'noopener');
  toast(await ok ? 'Copiado. Cole na conversa do Claude' : 'Não consegui copiar');
}

// ---------- Simulados ----------
const SK = 'planner-sim';
const sim = () => { try { return JSON.parse(localStorage.getItem(SK)); } catch (e) { return null; } };
const setSim = (s) => { if (s) localStorage.setItem(SK, JSON.stringify(s)); else localStorage.removeItem(SK); };
const porId = (id) => todas().find((q) => q.id === id);
const MODOS = [['relampago', 'Relâmpago', '10 questões misturadas, 34 minutos'], ['especificos', 'Específicos com peso', '20 questões, metade de Vendas, 68 minutos'], ['disc', 'Por disciplina', '10 questões da disciplina escolhida, 34 minutos'], ['sprint', 'Sprint de 60 segundos', '15 questões, um minuto para cada'], ['prova2023', 'Prova Banrisul 2023', 'Questões reais, na ordem da prova'], ['fcc2019', 'Exatas FCC 2019', '20 questões, 68 minutos'], ['erros', 'Revanche dos erros', 'Até 15 questões que você errou']];
function misto(n) {
  const t = Object.values(D.DISC).reduce((a, x) => a + x.q, 0), out = Object.entries(D.DISC).flatMap(([d, x]) => mistura(todas().filter((q) => q.d === d)).slice(0, Math.round(n * x.q / t)));
  return mistura([...out, ...mistura(todas().filter((q) => !out.includes(q)))].slice(0, n));
}
function comecar(k) {
  let l, seg = 0, per = 0; const all = todas();
  if (k === 'relampago') l = misto(10);
  else if (k === 'sprint') { l = misto(15); per = 60; }
  else if (k === 'especificos') l = mistura([...mistura(all.filter((q) => q.d === 'vend')).slice(0, 10), ...mistura(all.filter((q) => ['banc', 'mfin', 'info', 'etica'].includes(q.d))).slice(0, 10)]);
  else if (k === 'disc') l = mistura(all.filter((q) => q.d === (S.ui.simD || 'vend'))).slice(0, 10);
  else if (k === 'prova2023') l = all.filter((q) => q.real).sort((a, b) => parseInt(a.id.slice(1), 10) - parseInt(b.id.slice(1), 10));
  else if (k === 'fcc2019') l = all.filter((q) => q.fcc);
  else l = mistura(all.filter((q) => resp(q.id) && !resp(q.id).lastOk)).slice(0, 15);
  if (!l.length) { toast('Ainda não há questões para esse simulado'); return; }
  if (!per) seg = Math.round(l.length * 3.4 * 60);
  const n = Date.now();
  S.simRes = null;
  setSim({ modo: MODOS.find((m) => m[0] === k)[1] + (k === 'disc' ? ': ' + nome(S.ui.simD || 'vend') : ''), ids: l.map((q) => q.id), idx: 0, ans: {}, ini: n, fim: seg ? n + seg * 1000 : 0, per, qfim: per ? n + per * 1000 : 0 });
  rerender();
}
let entregando = false;
async function entregar() {
  const s = sim(); if (!s || entregando) return;
  entregando = true; setSim(null);
  const per = {}; let pts = 0, max = 0, certas = 0; const bl = { Básicos: [0, 0], Específicos: [0, 0] };
  const qs = s.ids.map(porId).filter(Boolean);
  for (const q of qs) {
    const x = D.DISC[q.d] || { p: 1, bloco: 'Específicos' }, ch = s.ans[q.id], ok = ch === q.a, e = per[q.d] ||= [0, 0];
    max += x.p; e[1]++; bl[x.bloco][1] += x.p;
    if (ok) { pts += x.p; certas++; e[0]++; bl[x.bloco][0] += x.p; }
    if (ch !== undefined) await responder(q, ch);
  }
  const pct = max ? pts / max * 100 : 0, cortes = [];
  if (pct < 50) cortes.push('menos de 50% do total');
  for (const [b, [a, m]] of Object.entries(bl)) if (m && a / m < 0.5) cortes.push('menos de 50% nos ' + b);
  const zero = Object.entries(per).filter(([, x]) => !x[0]).map(([d]) => nome(d));
  if (zero.length) cortes.push('zero em ' + zero.join(', '));
  await saveReg('bsim', { at: Date.now(), date: todayISO(), mode: s.modo, pts, max, pct, n: qs.length, ok: certas });
  S.simRes = { modo: s.modo, pts, max, pct, per, cortes, seg: Math.min((Date.now() - s.ini) / 1000, s.per ? s.ids.length * s.per : (s.fim - s.ini) / 1000), ids: s.ids, ans: s.ans };
  entregando = false;
  if (location.hash.startsWith('#/estudo/simulados')) { await rerender(); document.getElementById('view').scrollTop = 0; } else toast('Tempo do simulado esgotado. O resultado está em Simulados.');
}
// Relógio do simulado: vale mesmo que a tela tenha sido fechada no meio.
setInterval(() => {
  const s = D && sim(); if (!s) return;
  const n = Date.now();
  if (s.per && n >= s.qfim) {
    const pulou = 1 + Math.floor((n - s.qfim) / (s.per * 1000));
    if (s.idx + pulou >= s.ids.length) { entregar(); return; }
    s.idx += pulou; s.qfim += pulou * s.per * 1000; setSim(s);
    if (location.hash.startsWith('#/estudo/simulados')) rerender();
  } else if (!s.per && n >= s.fim) { entregar(); return; }
  const el = document.getElementById('sim-rel'); if (el) el.textContent = tempo(((s.per ? s.qfim : s.fim) - n) / 1000);
}, 500);
function simulados() {
  const s = sim();
  if (s) {
    const q = porId(s.ids[s.idx]), feitas = Object.keys(s.ans).length, ult = s.idx === s.ids.length - 1;
    return `<div class="simbar"><span class="miolo"><b>${esc(s.modo)}</b><small>${feitas} de ${s.ids.length} respondidas</small></span><b class="sim-rel" id="sim-rel" role="timer">${tempo(((s.per ? s.qfim : s.fim) - Date.now()) / 1000)}</b></div>
    <section class="card questao"><span class="sub m0">Questão ${s.idx + 1} de ${s.ids.length}</span>${q ? enunciado(q) + alternativas(q, s.ans[q.id], 'sim-resp') : empty('Questão removida.')}
    <div class="grid2"><button class="btn ghost" type="button" data-act="sim-passa" data-v="-1" ${s.idx && !s.per ? '' : 'disabled'}>Anterior</button><button class="btn" type="button" style="--c:${C}" data-act="${ult ? 'sim-entrega' : 'sim-passa'}" data-v="1">${ult ? 'Entregar' : 'Próxima'}</button></div></section>
    ${s.per ? '' : `<div class="bolinhas">${s.ids.map((id, i) => `<button type="button" class="${i === s.idx ? 'aqui' : ''} ${s.ans[id] !== undefined ? 'feita' : ''}" data-act="sim-vai" data-i="${i}" aria-label="Questão ${i + 1}">${i + 1}</button>`).join('')}</div>`}
    <div class="grid2"><button class="btn ghost sm" type="button" data-act="sim-larga">Abandonar</button><button class="btn sm" type="button" style="--c:var(--leit)" data-act="sim-entrega">Entregar agora</button></div>`;
  }
  const R = S.simRes, hist = regs('bsim').sort((a, b) => b.at - a.at);
  return `${R ? win('Resultado: ' + R.modo, R.cortes.length ? 'var(--aula)' : 'var(--leit)', `<div class="stat-grid"><div class="stat"><b>${Math.round(R.pct)}%</b><span>${R.pts} de ${R.max} pontos</span></div><div class="stat"><b class="menor">${tempo(R.seg)}</b><span>de prova</span></div></div><p class="m0">${R.cortes.length ? 'Pelas regras do edital, este resultado seria eliminado: ' + esc(R.cortes.join('; ')) + '.' : 'Dentro dos critérios de corte do edital.'}</p>${Object.entries(R.per).map(([d, [a, n]]) => `<div class="linha-barra"><span>${esc(nome(d))}</span><span class="sub m0">${a} de ${n}</span>${bar(pc(a, n), C, 'acerto em ' + nome(d))}</div>`).join('')}<button class="btn sm" type="button" style="--c:${C}" data-act="sim-placar">Somar ao meu placar</button>
  <details class="mais"><summary>Revisar questões</summary><div class="list">${R.ids.map((id) => { const q = porId(id); return q ? `<div class="card questao">${enunciado(q)}${alternativas(q, R.ans[id], 'fim')}${correcao(q, R.ans[id], true)}</div>` : ''; }).join('')}</div></details>`) : ''}
  <p class="sub m0">Ritmo da prova: 80 questões em 4h30. A nota usa os pesos e os cortes do edital 2022.</p>
  <div class="cards">${MODOS.map(([k, t, s2]) => `<div class="card"><b class="card-title">${t}</b><p class="sub m0">${s2}</p>${k === 'disc' ? pick('simD', D.DORDER.map((d) => [d, D.DISC[d].n]), 'Disciplina') : ''}<button class="btn sm" type="button" style="--c:${C}" data-act="sim-ini" data-v="${k}">Começar</button></div>`).join('')}</div>
  ${hist.length ? win('Histórico', 'var(--lilac)', hist.slice(0, 15).map((h) => `<div class="linha"><span class="miolo"><b>${esc(h.mode)}</b><small>${new Date(h.at).toLocaleDateString('pt-BR')} · ${h.ok} de ${h.n}</small></span><b>${Math.round(h.pct)}%</b></div>`).join('')) : ''}`;
}

// ---------- Mapas mentais ----------
let M = null;
function arvore(txt) {
  const ls = txt.split('\n').filter((l) => l.trim()); if (!ls.length) return null;
  const limpo = (l) => l.trim().replace(/^[-*•]\s*/, ''), raiz = { t: limpo(ls[0]), c: [] }, pilha = [{ n: raiz, i: -1 }];
  for (const l of ls.slice(1)) { const i = l.replace(/\t/g, '  ').match(/^ */)[0].length, n = { t: limpo(l), c: [] }; while (pilha.length > 1 && pilha[pilha.length - 1].i >= i) pilha.pop(); pilha[pilha.length - 1].n.c.push(n); pilha.push({ n, i }); }
  return raiz;
}
function desenho(txt) {
  const r = arvore(txt); if (!r) return null;
  const cores = ['#f3b9b5', '#b4d0ea', '#f3cba0', '#b9dab0', '#f0dc94', '#cbc5ec'], xs = [], LH = 18;
  const quebra = (t) => { const o = []; let c = ''; for (const p of t.split(' ')) { if ((c + ' ' + p).trim().length > 25 && c) { o.push(c); c = p; } else c = (c + ' ' + p).trim(); } o.push(c); return o; };
  const mede = (n, d) => { n.d = d; n.l = quebra(n.t); n.w = Math.max(...n.l.map((x) => x.length)) * 7.7 + 26; n.h = n.l.length * LH + 16; xs[d] = Math.max(xs[d] || 0, n.w); n.c.forEach((k) => mede(k, d + 1)); n.s = Math.max(n.h, n.c.reduce((a, k) => a + k.s, 0) + 12 * Math.max(0, n.c.length - 1)); };
  mede(r, 0);
  const px = [16]; xs.forEach((w, i) => { px[i + 1] = px[i] + w + 48; });
  const poe = (n, y, cor) => { n.x = px[n.d]; n.y = y + n.s / 2 - n.h / 2; n.cor = cor; let t = y + (n.s - n.c.reduce((a, k) => a + k.s, 0) - 12 * Math.max(0, n.c.length - 1)) / 2; n.c.forEach((k, i) => { poe(k, t, n.d ? cor : cores[i % 6]); t += k.s + 12; }); };
  poe(r, 16, '#2f6a4b');
  let li = '', no = '';
  (function anda(n) {
    n.c.forEach((k) => { const a = n.x + n.w, b = n.y + n.h / 2, e = k.y + k.h / 2, m = (a + k.x) / 2; li += `<path d="M${a} ${b}C${m} ${b} ${m} ${e} ${k.x} ${e}" fill="none" stroke="${k.cor}" stroke-width="3"/>`; anda(k); });
    no += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="13" fill="${n.d === 0 ? '#2f6a4b' : n.d === 1 ? n.cor : '#ffffff'}" stroke="${n.cor}" stroke-width="2"/>${n.l.map((l, i) => `<text x="${n.x + 13}" y="${n.y + 21 + i * LH}" font-family="Figtree, Arial, sans-serif" font-size="14" font-weight="${n.d < 2 ? 700 : 500}" fill="${n.d ? '#23382e' : '#ffffff'}">${esc(l)}</text>`).join('')}`;
  })(r);
  const W = Math.ceil(px[xs.length] - 48 + 16), H = Math.ceil(r.s + 32);
  return { W, H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa mental"><rect width="${W}" height="${H}" fill="#fbfcf5"/>${li}${no}</svg>` };
}
const mapaDoConceito = (c) => ({ titulo: c.t, txt: c.t + '\n' + c.nota.map((l) => { const p = l.split(/\s*(?:→|\||;)\s*/).filter(Boolean); return '  ' + p[0] + p.slice(1).map((x) => '\n    ' + x).join(''); }).join('\n') });
function mapas() {
  M ||= { titulo: Object.keys(D.MAP_PRESETS)[0], txt: Object.values(D.MAP_PRESETS)[0] };
  const d = desenho(M.txt), meus = regs('bmapa');
  return `<label class="field">Começar de<select class="input" id="mapa-de"><option value="">Escolher…</option>${meus.length ? `<optgroup label="Meus mapas">${meus.map((m) => `<option value="m:${m.id}" ${M.id === m.id ? 'selected' : ''}>${esc(m.titulo)}</option>`).join('')}</optgroup>` : ''}<optgroup label="Modelos">${Object.keys(D.MAP_PRESETS).map((k) => `<option value="p:${esc(k)}">${esc(k)}</option>`).join('')}</optgroup>${D.DORDER.map((x) => `<optgroup label="${esc(nome(x))}">${D.CONCEPTS.filter((c) => c.d === x).map((c) => `<option value="c:${c.id}">${esc(c.t)}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <div class="mapa-area" id="mapa-svg" tabindex="0" aria-label="Mapa mental, role para ver tudo">${d ? d.svg : empty('Escreva ao menos uma linha.')}</div>
  <div class="row wrap"><button class="btn sm" type="button" style="--c:${C}" data-act="mapa-salva">${M.id ? 'Salvar mudanças' : 'Salvar nos meus mapas'}</button><button class="btn ghost sm" type="button" data-act="mapa-png">Baixar imagem</button><button class="btn ghost sm" type="button" data-act="mapa-novo">Novo em branco</button>${M.id ? '<button class="btn danger sm" type="button" data-act="mapa-del">Excluir</button>' : ''}</div>
  <label class="field">Título<input class="input" id="mapa-tit" value="${esc(M.titulo)}" autocomplete="off"></label><label class="field">Estrutura<textarea class="textarea mono" id="mapa-txt" rows="12" spellcheck="false">${esc(M.txt)}</textarea><small class="hint">Uma ideia por linha. Dois espaços no começo criam um ramo.</small></label>`;
}

// ---------- Anotações ----------
function caderno() {
  const all = regs('bnota').sort((a, b) => (b.at || b.createdAt) - (a.at || a.createdAt)), ds = [...D.DORDER, 'geral'].filter((d) => all.some((n) => (n.d || 'geral') === d));
  return `<div class="row wrap"><button class="btn sm" type="button" style="--c:${C}" data-act="reg" data-kind="bnota">+ Anotação</button>${all.length ? '<button class="btn ghost sm" type="button" data-act="est-copia-notas">Copiar tudo</button><button class="btn ghost sm" type="button" data-act="est-baixa-notas">Baixar</button>' : ''}</div>
  ${ds.map((d) => `<h2 class="h2">${esc(d === 'geral' ? 'Geral' : nome(d))}</h2><div class="cards">${all.filter((n) => (n.d || 'geral') === d).map((n) => `<div class="papel"><div class="row between"><b>${esc(n.titulo)}</b><button class="icon-btn" type="button" data-act="reg" data-kind="bnota" data-id="${n.id}" aria-label="Editar anotação">${icon.edit}</button></div><ul>${n.linhas.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('')}</div>`).join('') || empty('Toque em <b>+ Anotações</b> nos conceitos e nas questões para guardar aqui o que quer lembrar.')}`;
}
FORMS.bnota = (n) => formSheet({
  title: n ? 'Editar anotação' : 'Nova anotação', color: C, draft: n ? '' : 'novo:bnota', data: n ? { ...n, txt: n.linhas.join('\n') } : { d: 'geral' },
  fields: [{ n: 'titulo', l: 'Título', req: 1 }, { n: 'd', l: 'Disciplina', t: 'select', o: [['geral', 'Geral'], ...D.DORDER.map((d) => [d, D.DISC[d].n])] }, { n: 'txt', l: 'Uma ideia por linha', t: 'area', rows: 6, req: 1 }],
  onSave: async ({ txt, ...o }) => { await saveReg('bnota', Object.assign(n || { at: Date.now(), src: 'Minha' }, o, { linhas: txt.split('\n').map((x) => x.trim()).filter(Boolean) })); }, onDelete: n ? () => delReg(n) : null
});
const notasTexto = () => '# Anotações do Banrisul\n\n' + regs('bnota').map((n) => `## ${n.titulo}\n${n.linhas.map((l) => '- ' + l).join('\n')}`).join('\n\n') + '\n';

// ---------- Materiais ----------
function materiais() {
  const k = S.ui.matC || 'videos', li = (v) => `<a class="card" href="${esc(safeUrl(v.u))}" target="_blank" rel="noopener noreferrer"><b>${esc(v.t)}</b><small>${esc(v.s)}${v.free === 1 ? ' · gratuito' : v.free === 0 ? ' · pago ou com cadastro' : ''}</small></a>`;
  return `${filtros('matC', D.SRC_CATS, C)}${k === 'buscas' ? D.VIDEOS.map((g) => `<h2 class="h2">${esc(g.g)}</h2><div class="cards">${g.items.map(li).join('')}</div>`).join('') : `<div class="cards">${D.SOURCES.filter((s) => s.c === k).map(li).join('')}</div>`}<p class="sub">Links reunidos em setembro de 2026. Confira a data de atualização antes de comprar cursos ou apostilas.</p>`;
}

// ---------- Importar o progresso do artefato ----------
export const estudoImports = {
  estudo: async (file) => {
    const x = await lerJSON(file), e = x.estudo || x;
    if (!e || typeof e.ans !== 'object') throw new Error('Este arquivo não é o progresso do Banrisul.');
    let n = 0; const novo = async (kind, o) => { if (reg(o.id)) return; await saveReg(kind, o, { flor: false }); n++; };
    for (const [id, a] of Object.entries(e.ans || {})) await novo('resp', { id: 'rs-' + id, n: +a.n || 0, ok: +a.ok || 0, last: a.last, lastOk: !!a.lastOk, at: a.at || 0 });
    for (const q of e.aiq || []) if (Array.isArray(q.o)) await novo('bquest', { id: String(q.id), d: q.d, q: q.q, o: q.o, a: +q.a, exp: q.exp || '', why: q.why || {}, key: q.key || '', nota: q.nota || [] });
    for (const o of e.notes || []) await novo('bnota', { id: 'bn-' + o.id, titulo: o.title || 'Anotação', d: o.d || 'geral', src: o.src || '', linhas: o.lines || [], at: o.at || 0 });
    for (const m of e.maps || []) await novo('bmapa', { id: 'bm-' + m.id, titulo: m.title, txt: m.outline });
    for (const s of e.sims || []) await novo('bsim', { id: 'bs-' + s.at, at: s.at, mode: s.mode, pts: s.pts, max: s.max, pct: s.pct, n: s.n, ok: s.ok });
    toast(n ? `${plural(n, 'registro trazido', 'registros trazidos')}` : 'Tudo isso já estava aqui');
  }
};
export function ligarMapa(view) {
  const t = view.querySelector('#mapa-txt'), ti = view.querySelector('#mapa-tit'), de = view.querySelector('#mapa-de');
  if (!t) return;
  let h; t.addEventListener('input', () => { M.txt = t.value; clearTimeout(h); h = setTimeout(() => { const d = desenho(M.txt), a = view.querySelector('#mapa-svg'); if (a) a.innerHTML = d ? d.svg : ''; }, 300); });
  ti.addEventListener('input', () => { M.titulo = ti.value; });
  de.addEventListener('change', () => { const k = de.value.slice(0, 1), v = de.value.slice(2); if (!v) return; if (k === 'p') M = { titulo: v, txt: D.MAP_PRESETS[v] }; else if (k === 'c') M = mapaDoConceito(conceito(v)); else { const m = reg(v); M = { id: m.id, titulo: m.titulo, txt: m.txt }; } rerender(); });
}
const irQuestoes = (o) => { Object.assign(S.ui, { qD: '', qS: '', qT: '', qC: '' }, o); T.idx = 0; T.sess = {}; go('#/estudo/questoes'); };
export const estudoActions = {
  'est-tentar': () => { falhou = false; rerender(); },
  'est-praticar': (el) => irQuestoes({ qD: el.dataset.d || '', qC: el.dataset.c || '' }),
  'est-sem-tema': () => { S.ui.qC = ''; T.idx = 0; rerender(); },
  'est-conceito': async (el) => { const c = conceito(el.dataset.id); S.ui.estDisc = c.d; S.q.conceito = ''; S.estAberto = c.id; await go('#/estudo/conceitos'); setTimeout(() => document.getElementById('c-' + c.id)?.scrollIntoView({ block: 'start' }), 120); },
  'est-anotar': async (el) => { const n = JSON.parse(el.dataset.nota), k = norm(n.titulo + n.linhas.join()); if (regs('bnota').some((x) => norm(x.titulo + x.linhas.join()) === k)) { toast('Já está nas suas anotações'); return; } await saveReg('bnota', { ...n, at: Date.now() }); await abrirPetala('conc'); toast('Guardado nas anotações'); },
  'est-resp': async (el) => { const q = listaQ()[T.idx]; if (!q || T.sess[q.id] !== undefined) return; T.sess[q.id] = Number(el.dataset.i); await responder(q, Number(el.dataset.i)); await abrirPetala('conc'); rerender(); },
  'est-refazer': (el) => { delete T.sess[el.dataset.id]; rerender(); },
  'est-passa': (el) => { T.idx += Number(el.dataset.v); rerender(); document.querySelector('.questao')?.scrollIntoView({ block: 'nearest' }); },
  'est-vai': (el) => { T.idx = Number(el.dataset.i); rerender(); },
  'est-mistura': () => { T.ordem = {}; T.idx = 0; rerender(); },
  'est-erro': async (el) => { const q = porId(el.dataset.id), id = 'er-' + q.id; if (reg(id)) { toast('Já existe uma ficha desta questão'); return; } await saveReg('erro', { id, questao: semTags(q.q), certo: `${L[q.a]}) ${semTags(q.o[q.a])}\n${semTags(q.exp)}`, porque: '', disc: nome(q.d), projeto: projBanrisul()?.id || '', etapa: 0, prox: addDays(todayISO(), 1) }); toast('Ficha criada: volta amanhã'); },
  'est-perguntar': () => { const t = document.getElementById('est-perg').value.trim(); if (!t) { toast('Escreva a pergunta primeiro'); return; } abrirClaude(`${CTX}\n\nPergunta: ${t}\n\nResponda com explicação, base legal, um exemplo de como cai na prova e de 3 a 5 linhas curtas para o caderno.`); },
  'est-gerar': () => formSheet({ title: 'Pedir questões ao Claude', color: C, ok: 'Copiar e abrir o Claude', data: { d: S.ui.qD || 'vend', n: 5 }, fields: [{ n: 'd', l: 'Disciplina', t: 'select', o: D.DORDER.map((d) => [d, D.DISC[d].n]) }, { n: 'tema', l: 'Tema', ph: 'Opcional' }, { n: 'n', l: 'Quantas', t: 'num', min: 1 }], onSave: async (o) => { S.ui.qD = o.d; abrirClaude(`${CTX}\n\nCrie ${Math.min(10, o.n)} questões inéditas de ${nome(o.d)}${o.tema ? `, tema ${o.tema}` : ''}, no estilo Cesgranrio, com 5 alternativas e só uma correta. Responda SOMENTE com um array JSON: [{"q":"enunciado","o":["A","B","C","D","E"],"a":0,"exp":"por que a correta está certa","why":{"1":"por que a B está errada"},"key":"conceito-chave","nota":["linha curta"]}]. "a" é o índice da correta, de 0 a 4.`); } }),
  'est-colar': () => formSheet({ title: 'Colar questões', color: C, ok: 'Adicionar', data: { d: S.ui.qD || 'vend' }, fields: [{ n: 'd', l: 'Disciplina', t: 'select', o: D.DORDER.map((d) => [d, D.DISC[d].n]) }, { n: 'txt', l: 'Resposta do Claude', t: 'area', rows: 8, req: 1 }], onSave: async (o) => { for (const q of lerQuestoes(o.txt, o.d)) await saveReg('bquest', q); Object.assign(S.ui, { qD: o.d, qS: 'minhas', qT: '', qC: '' }); T.idx = 0; } }),
  'est-copia-notas': async () => toast(await copiar(notasTexto()) ? 'Anotações copiadas' : 'Não consegui copiar'),
  'est-baixa-notas': () => baixar('anotacoes-banrisul.md', notasTexto(), 'text/markdown'),
  'est-projeto': async () => {
    if (projBanrisul()) return;
    const p = await saveItem('projects', { id: uid(), name: 'Banrisul, Escriturário', color: PALETTE[1], goal: 'Estudar pelo edital 01/2022 enquanto o próximo não sai.', examDate: '', subjects: [], links: [], edital: { orgao: 'Banrisul', cargo: 'Escriturário', banca: 'Cesgranrio (edital 2022)', vagas: '824 imediatas no edital 2022', salario: 'R$ 2.963 após 90 dias (edital 2022)', link: D.SOURCES.find((s) => s.c === 'oficial' && /edital/i.test(s.t))?.u || '', obs: 'Dados do edital 01/2022. Atualize quando sair um novo.' }, topics: D.DORDER.flatMap((d) => D.CONCEPTS.filter((c) => c.d === d).map((c) => ({ id: uid(), disc: D.DISC[d].n, t: c.t }))) });
    S.ui.estSub = 'topicos'; go('#/projeto/' + p.id); toast('Banrisul está nos seus concursos');
  },
  'sim-ini': (el) => comecar(el.dataset.v),
  'sim-resp': (el) => { const s = sim(); if (!s) return; s.ans[s.ids[s.idx]] = Number(el.dataset.i); setSim(s); rerender(); },
  'sim-passa': (el) => { const s = sim(); if (!s) return; s.idx = Math.max(0, Math.min(s.ids.length - 1, s.idx + Number(el.dataset.v))); if (s.per) s.qfim = Date.now() + s.per * 1000; setSim(s); rerender(); },
  'sim-vai': (el) => { const s = sim(); if (!s) return; s.idx = Number(el.dataset.i); setSim(s); rerender(); },
  'sim-entrega': async () => { const s = sim(); if (!s) return; const f = s.ids.length - Object.keys(s.ans).length; if (f && !(await confirmBox(`Entregar com ${plural(f, 'questão', 'questões')} em branco?`, { ok: 'Entregar' }))) return; await entregar(); await abrirPetala('conc'); rerender(); },
  'sim-larga': async () => { if (await confirmBox('Abandonar o simulado? As respostas dele serão descartadas.', { ok: 'Abandonar' })) { setSim(null); rerender(); } },
  'sim-placar': async () => { const R = S.simRes; if (!R || R.placar) { toast('Já está no placar'); return; } R.placar = true; for (const [d, [a, n]] of Object.entries(R.per)) await saveReg('questao', { date: todayISO(), disc: nome(d), total: n, certas: a, banca: 'Simulado', projeto: projBanrisul()?.id || '' }); toast('Somado ao placar'); },
  'est-mapa-de': (el) => { M = mapaDoConceito(conceito(el.dataset.id)); go('#/estudo/mapas'); },
  'mapa-novo': () => { M = { titulo: 'Meu mapa', txt: 'Tema central\n  Primeiro ramo\n    Detalhe\n  Segundo ramo' }; rerender(); },
  'mapa-salva': async () => { const m = M.id ? reg(M.id) : {}; const s = await saveReg('bmapa', Object.assign(m, { titulo: M.titulo.trim() || 'Mapa mental', txt: M.txt })); M.id = s.id; await abrirPetala('conc'); rerender(); toast('Mapa salvo'); },
  'mapa-del': async () => { if (await confirmBox('Excluir este mapa?', { ok: 'Excluir' })) { await delReg(reg(M.id)); M = null; rerender(); } },
  'mapa-png': async () => {
    const d = desenho(M.txt); if (!d) return;
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d.svg);
    try { await im.decode(); } catch (e) { toast('Não consegui gerar a imagem'); return; }
    const c = document.createElement('canvas'), k = Math.min(2, 8000 / Math.max(d.W, d.H)); c.width = d.W * k; c.height = d.H * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    c.toBlob((b) => baixar(`mapa-${norm(M.titulo).replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'mental'}.png`, b, 'image/png'), 'image/png');
  }
};
