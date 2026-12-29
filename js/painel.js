// Tela Hoje: jardim, hábitos que florescem, água, estante, árvore, respiração, sono, equilíbrio, metas e mural.
import { esc, icon, uid, todayISO, addDays, parseISO, openSheet, closeSheet, toast } from './ui.js';
import { S, savePrefs, saveItem, rerender, weekStartMon, suave } from './core.js';
import { regs, reg, saveReg, formSheet, simpleForm, diaReg, plural, norm, photo, WD } from './regs.js';
import { errosHoje } from './concursos.js';
import { HUMOR, rosto, saudacao } from './vida.js';
import { capa } from './biblioteca.js';
import { cena, faseAgora, FASES, flor } from './cena.js';

export const PET = [['aula', 'Sala de aula', '#f2a09a'], ['conc', 'Concurso', '#a9b6ff'], ['curs', 'Cursos', '#f5bb84'], ['leit', 'Leituras', '#9fdcb4'], ['vida', 'Vida', '#f4d67c']];
const VIVAS = ['#f2a09a', '#a9b6ff', '#cbb8f7', '#f5bb84', '#f4d67c', '#9fdcb4', '#8fd8cf', '#f0aed3'];
const habitos = () => regs('habito').sort((a, b) => a.createdAt - b.createdAt);
const corH = (h, i = 0) => h.color || VIVAS[i % 8];
const cfg = () => reg('cfg-vida') || { id: 'cfg-vida', agua: 8 };
const salvaDia = (d) => saveReg('dia', d, { flor: false });
const card = (id, cls, titulo, sub, corpo, extra = '') => `<section class="pn ${cls}" data-bloco="${id}"><header><div><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</header>${corpo}</section>`;
let fx = '';

// ---------- Pontos: calculados a partir do que já está registrado, nada novo é gravado ----------
function pontos() {
  const m = new Map(), so = (d, n) => { if (d && n) m.set(d, (m.get(d) || 0) + n); };
  for (const r of S.regs) {
    if (r.kind === 'dia') so(r.date, Object.values(r.hab || {}).filter(Boolean).length * 10 + Object.values(r.flor || {}).filter(Boolean).length * 5 + Math.min(r.agua || 0, 12) * 2 + Math.min(r.calma || 0, 20) * 2);
    else if (r.kind === 'aula' && r.dada) so(r.date, 10);
    else if (r.kind === 'questao') so(r.date, Math.min(100, r.total || 0));
    else if (r.kind === 'sessao') so(r.date, Math.round((r.min || 0) / 5));
    else if (r.kind === 'livro' && r.status === 'lido') so(r.fim, 50);
  }
  for (const t of S.tasks) if (t.status === 'final' && t.finishedAt) { const d = new Date(t.finishedAt); so(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, 10); }
  return m;
}
const NOMES = ['Semente', 'Broto', 'Muda', 'Arbusto', 'Arvoreta', 'Árvore', 'Pomar', 'Bosque', 'Floresta', 'Mata viva'];
function nivelDe(m) {
  const xp = [...m.values()].reduce((a, b) => a + b, 0), n = Math.floor((1 + Math.sqrt(1 + 8 * xp / 60)) / 2), ini = 30 * n * (n - 1), fim = 30 * n * (n + 1);
  return { xp, n, nome: NOMES[Math.min(n, NOMES.length) - 1], falta: fim - xp, pct: (xp - ini) / (fim - ini) * 100, hoje: m.get(todayISO()) || 0 };
}
// Avisa quando a árvore sobe de nível. Na primeira vez só anota onde ela está.
export function comemora() {
  const n = nivelDe(pontos()); if (S.ui.nivel === n.n) return;
  const subiu = S.ui.nivel && n.n > S.ui.nivel; S.ui.nivel = n.n; savePrefs();
  if (subiu) toast(`Sua árvore cresceu: ${n.nome}, nível ${n.n}`);
}
function sequencia(feito) { let n = 0, d = todayISO(); if (!feito(d)) d = addDays(d, -1); while (feito(d)) { n++; d = addDays(d, -1); } return n; }

// ---------- Topo ----------
export function topoHoje(dia, texto, aviso) {
  const d = diaReg(), hs = habitos().slice(0, 9), fase = S.fase || faseAgora(), tipo = S.ui.cena === 'montanha' ? 'montanha' : 'jardim';
  const itens = [...PET.map(([k, l, c]) => ({ id: k, nome: l, cor: c, on: !!d.flor[k] })), ...hs.map((h, i) => ({ id: h.id.slice(-5), nome: h.nome, cor: corH(h, i), on: !!d.hab[h.id] }))];
  const n = itens.filter((i) => i.on).length, seq = sequencia((x) => { const r = reg('dia-' + x); return r && (Object.values(r.hab || {}).some(Boolean) || Object.values(r.flor || {}).some(Boolean)); }), nv = nivelDe(pontos());
  return `<section class="hero" data-fase="${fase}">${cena(tipo, fase, itens)}
  <div class="hero-t"><div><h1 class="h1">${esc(saudacao())}</h1><div class="path">${esc(dia)}, ${esc(texto)}. ${n} de ${itens.length} em flor.</div></div><a class="icon-btn vidro" href="#/config" aria-label="Ajustes e backup">${icon.gear}</a></div>
  <div class="hero-b"><span class="vidro pilula">${esc(aviso)}</span>${seq > 1 ? `<span class="vidro pilula">${CHAMA}${seq} dias</span>` : ''}<span class="vidro pilula">${nv.hoje} pontos hoje</span></div>
  <div class="hero-f vidro" role="group" aria-label="Hora da paisagem">${FASES.map(([k, l], i) => `<button type="button" data-act="fase" data-v="${k}" aria-pressed="${fase === k}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${['<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 9V4M9.500 6.500L12 4l2.500 2.500M4 12l1.500 1M20 12l-1.500 1"/>', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>', '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9.500 6.500L12 9l2.500-2.500M4 12l1.500 1M20 12l-1.500 1"/>', '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500z"/>'][i]}</svg></button>`).join('')}</div></section>`;
}
const CHAMA = '<svg class="chama" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7C10 8 11 9 11.500 10.500 12.500 8 12.500 5 12 2z" fill="currentColor"/></svg>';

// ---------- Blocos ----------
const meta = (h) => Number(h.meta) || 0;
const passo = (h) => (meta(h) <= 12 ? 1 : Math.max(1, Math.round(meta(h) / 4)));
function bHabitos() {
  const d = diaReg(), hs = habitos(), f = hs.filter((h) => d.hab[h.id]).length;
  return card('habitos', 'larga', 'Hábitos', hs.length ? `${f} de ${hs.length} feitos hoje` : 'Cada hábito é uma flor no jardim', `<div class="hbs">${hs.map((h, i) => {
    const on = !!d.hab[h.id], m = meta(h), v = d.prog?.[h.id] || 0, p = on ? 1 : m ? Math.min(1, v / m) : 0, s = sequencia((x) => !!reg('dia-' + x)?.hab?.[h.id]);
    return `<div class="hb ${on ? 'on' : ''} ${fx === 'hab-' + h.id ? 'fx' : ''}" style="--v:${corH(h, i)};--p:${p * 100}%"><button type="button" class="hb-b" data-act="hab-toque" data-id="${h.id}" aria-pressed="${on}"><span class="hb-t"><span class="anel" style="--g:${p * 360}deg"><i>${on ? icon.check : ''}</i></span>${s ? `<span class="hb-s">${CHAMA}${s}</span>` : ''}</span><b>${esc(h.nome)}</b><small>${m ? `${on ? m : v} de ${m} ${esc(h.un || '')}` : on ? 'feito' : 'ainda não'}</small><svg class="hb-f" viewBox="-22 -72 44 76" aria-hidden="true">${flor(0, 0, 1, corH(h, i), on, i)}</svg>${fx === 'hab-' + h.id && on ? '<em class="mais10">+10</em>' : ''}</button><button class="hb-e" type="button" data-act="reg" data-kind="habito" data-id="${h.id}" aria-label="Editar ${esc(h.nome)}">⋯</button></div>`;
  }).join('')}<button type="button" class="hb novo" data-act="reg" data-kind="habito"><svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 12c0-4 2-6 7-6 0 4-2 6-7 6z"/></svg>Plantar hábito</button></div>`);
}
function bAgua() {
  const m = cfg().agua || 8, v = diaReg().agua || 0, y = (x) => 150 - Math.min(1, x / m) * 112, de = fx === 'agua+' ? v - 1 : fx === 'agua-' ? v + 1 : v;
  return card('agua', 'agua', 'Beber água', `<b>${v}</b> de ${m} copos${v >= m ? ', meta cumprida' : ''}`, `<svg class="copo ${fx === 'agua+' ? 'verte' : ''}" viewBox="0 0 200 176" role="img" aria-label="${v} de ${m} copos"><defs><clipPath id="vidro"><path d="M52 30H148L138 152Q137 160 129 160H71Q63 160 62 152Z"/></clipPath><linearGradient id="agua" x2="0" y2="1"><stop stop-color="#8ecbf7"/><stop offset="1" stop-color="#3f7fc4"/></linearGradient></defs>
  <g clip-path="url(#vidro)"><g class="nivel" style="--y:${y(v)}px;--de:${y(de)}px"><path class="onda" d="M-60 6Q-40-2-20 6T20 6T60 6T100 6T140 6T180 6T220 6T260 6V190H-60Z" fill="url(#agua)"/>${v ? '<g class="gelo" fill="#fff" opacity=".5"><rect x="76" y="0" width="17" height="17" rx="4" transform="rotate(12 84 8)"/><rect x="104" y="2" width="15" height="15" rx="4" transform="rotate(-14 111 9)"/></g>' : ''}<circle class="bolha" cx="86" cy="80" r="3" fill="#fff"/><circle class="bolha b2" cx="112" cy="90" r="2" fill="#fff"/></g></g>
  <path d="M50 28H150L140 153Q139 162 129 162H71Q61 162 60 153Z" fill="#fff" fill-opacity=".07" stroke="#dcecff" stroke-opacity=".75" stroke-width="2.500"/><path d="M128 60h12M130 86h8M126 112h11" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><g class="jarra"><path d="M118-22h44l-5 40h-34z" transform="rotate(-42 140 0)" fill="#8ecbf7" stroke="#dcecff" stroke-width="2.500"/><rect x="103" y="14" width="6" height="110" rx="3" fill="#a9d9fb"/></g></svg>
  <div class="duo"><button type="button" class="redondo" data-act="agua" data-v="-1" aria-label="Tirar um copo" ${v ? '' : 'disabled'}>−</button><button type="button" class="cheio" data-act="agua" data-v="1">+ Encher um copo</button></div>`, '<button class="mini-l" type="button" data-act="agua-meta">meta</button>');
}
const bHumor = () => { const d = diaReg(); return card('humor', '', 'Como você está?', d.nota ? esc(d.nota) : '', `<div class="humores">${HUMOR.map(([v, l]) => `<button type="button" aria-pressed="${d.humor === v}" data-act="humor" data-v="${v}">${rosto(v)}<span>${l}</span></button>`).join('')}</div><button class="link-btn" type="button" data-act="dia-nota">${d.nota ? 'Editar a frase do dia' : 'Escrever uma frase'}</button>`); };
const bAssuntos = () => { const f = diaReg().flor; return card('assuntos', '', 'Assuntos de hoje', 'Registrar abre a flor. Fez no papel? Toque nela.', `<div class="canteiro">${PET.map(([k, l, c], i) => `<button type="button" style="--v:${c}" aria-pressed="${!!f[k]}" data-act="petala" data-v="${k}"><svg viewBox="-22 -72 44 76" aria-hidden="true">${flor(0, 0, 1, c, f[k], i)}</svg>${l}</button>`).join('')}</div>`); };
function bTop() {
  const hoje = todayISO(), ini = parseISO(hoje).getTime(), ab = S.tasks.filter((t) => t.top && t.status !== 'final').sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.createdAt - b.createdAt), ok = S.tasks.filter((t) => t.top && t.status === 'final' && t.finishedAt >= ini);
  return card('top', '', 'Prioridades de hoje', ab.length + ok.length ? `${plural(ok.length, 'feita', 'feitas')}, ${ab.length} por fazer` : '', `<div class="tops">${ab.map((t, i) => `<div class="top3"><button type="button" class="top-n" data-act="finish-task" data-id="${t.id}" aria-label="Finalizar: ${esc(t.title)}"><span>${i + 1}</span>${icon.check}</button><button type="button" class="top-t" data-act="open-task" data-id="${t.id}">${esc(t.title)}</button></div>`).join('')}${ok.map((t) => `<div class="top3 ok"><span class="top-n">${icon.check}</span><button type="button" class="top-t" data-act="open-task" data-id="${t.id}">${esc(t.title)}</button></div>`).join('')}</div>${ab.length + ok.length ? '' : '<p class="sub m0">Marque uma tarefa como prioridade e ela aparece aqui.</p>'}<button class="link-btn" type="button" data-act="new-task">+ Nova tarefa</button>`);
}
const LOMBO = ['#7c3a4b', '#33507f', '#2f6a58', '#a4643a', '#5b4a8c', '#8a3f36', '#3f6f7f', '#94783a'];
function bEstante() {
  const ls = regs('livro').filter((l) => !l.excluidoEm), lendo = ls.filter((l) => l.status === 'lendo').slice(0, 3), ano = todayISO().slice(0, 4), lidos = ls.filter((l) => l.status === 'lido'), noAno = lidos.filter((l) => (l.fim || '').startsWith(ano)).length;
  const lomb = [...lidos.sort((a, b) => (b.fim || '').localeCompare(a.fim || '')), ...ls.filter((l) => l.status === 'quero'), ...ls.filter((l) => !l.status)].slice(0, 13);
  return card('estante', 'larga madeira', 'Biblioteca', `${plural(noAno, 'livro terminado', 'livros terminados')} em ${ano}`, `${lendo.length ? `<div class="prat">${lendo.map((l) => `<button type="button" class="empe" data-act="abrir-livro" data-id="${esc(l.id)}">${capa(l)}<span><b>${esc(l.titulo)}</b><small>${Number(l.paginas) ? `página ${l.pag || 0} de ${Number(l.paginas)}` : `página ${l.pag || 0}`}</small></span></button>`).join('')}</div>` : ''}
  <div class="prat lomb">${lomb.map((l, i) => `<button type="button" class="lombada" style="--l:${LOMBO[i % 8]};--h:${104 + (i * 37) % 26}px" data-act="go" data-v="#/livro/${esc(l.id)}" title="${esc(l.titulo)}"><span>${esc(l.titulo)}</span></button>`).join('')}<svg class="gato" viewBox="0 0 50 60" aria-hidden="true"><path d="M8 58C4 40 10 30 14 26L12 8L20 15H30L38 8L36 26C42 32 46 44 42 58Z" fill="#241c2e"/><g class="olhos" fill="#f6cf62"><circle cx="20" cy="21" r="2.600"/><circle cx="30" cy="21" r="2.600"/></g><path class="rabo" d="M41 56C52 52 50 38 44 36" stroke="#241c2e" stroke-width="5" fill="none" stroke-linecap="round"/></svg></div>${lendo.length ? '' : '<p class="sub m0">Marque um livro como Lendo e ele fica de frente nesta estante.</p>'}`, '<button class="mini-l" type="button" data-act="go" data-v="#/biblioteca">ver tudo</button>');
}
// Árvore desenhada galho a galho, sempre igual para o mesmo nível.
function arvore(n) {
  let sem = 7; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; }, g = [], f = [], prof = Math.min(7, 1 + Math.ceil(n * .8));
  const ramo = (x, y, a, t, k) => {
    const x2 = x + Math.cos(a) * t, y2 = y + Math.sin(a) * t; g.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="${Math.max(1.5, k * 1.9)}"/>`);
    if (k <= 3) for (let i = 0; i < (n < 3 ? 2 : 4); i++) f.push(`<ellipse class="folha" cx="${(x2 + (rnd() - .5) * 26).toFixed(1)}" cy="${(y2 + (rnd() - .5) * 22).toFixed(1)}" rx="6.500" ry="4.200" transform="rotate(${Math.round(rnd() * 180)} ${x2.toFixed(1)} ${y2.toFixed(1)})" fill="${['#e9a3b8', '#f6cdd6', '#6fb584', '#4f9a6c', '#f2b7c6'][Math.floor(rnd() * 5)]}"/>`);
    if (k > 1) { ramo(x2, y2, a - .28 - rnd() * .3, t * (.72 + rnd() * .1), k - 1); ramo(x2, y2, a + .28 + rnd() * .3, t * (.72 + rnd() * .1), k - 1); }
  };
  ramo(130, 196, -Math.PI / 2, 14 + Math.min(n, 8) * 4.2, prof);
  return `<svg class="arv" viewBox="0 0 260 220" role="img" aria-label="Árvore no nível ${n}"><ellipse cx="130" cy="202" rx="96" ry="13" fill="#5fae6a"/><g class="copa"><g stroke="#8a5f49" stroke-linecap="round" fill="none">${g.join('')}</g>${f.join('')}</g><g class="caem"></g></svg>`;
}
function bArvore() { const n = nivelDe(pontos()); return card('arvore', 'verde', n.nome, `Nível ${n.n}. Faltam ${n.falta} pontos para crescer.`, `<button type="button" class="arv-b" data-act="balanca" aria-label="Balançar a árvore">${arvore(n.n)}</button><div class="fio"><i style="width:${n.pct}%"></i></div><p class="sub m0">${n.xp} pontos no total, ${n.hoje} hoje</p>`); }
function bCalma() { const m = S.ui.calma || 1, t = diaReg().calma || 0; return card('calma', 'azulado', 'Respirar', t ? `${plural(t, 'minuto', 'minutos')} de calma hoje` : 'Um minuto já ajuda', `<button type="button" class="calma-f" data-act="respirar">${[...Array(8)].map((_, i) => `<i style="--a:${i * 45}deg"></i>`).join('')}<span>Começar</span></button><div class="mins">${[1, 3, 5, 10].map((x) => `<button type="button" aria-pressed="${m === x}" data-act="calma-min" data-v="${x}">${x} min</button>`).join('')}</div>`); }
function bEquilibrio() {
  const ds = [...Array(7)].map((_, i) => reg('dia-' + addDays(todayISO(), -i))?.flor || {}), v = PET.map(([k, l, c]) => [l, c, ds.filter((f) => f[k]).length]), tot = Math.round(v.reduce((a, x) => a + x[2], 0) / 35 * 100);
  return card('equilibrio', '', 'Equilíbrio da vida', 'Dias com registro nos últimos sete', `<div class="aneis"><svg viewBox="0 0 160 160" role="img" aria-label="${v.map((x) => `${x[0]}: ${x[2]} de 7`).join(', ')}">${v.map(([, c, n], i) => { const r = 72 - i * 11, p = 2 * Math.PI * r; return `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${c}" stroke-opacity=".17" stroke-width="8"/>${n ? `<circle class="arco" cx="80" cy="80" r="${r}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${p * n / 7} ${p}" transform="rotate(-90 80 80)"/>` : ''}`; }).join('')}<text x="80" y="87" text-anchor="middle">${tot}%</text></svg><ul>${v.map(([l, c, n]) => `<li><i style="background:${c}"></i>${l}<b>${n}</b></li>`).join('')}</ul></div>`);
}
function bSono() {
  const hoje = diaReg(), v = hoje.sono ?? '', ds = [...Array(7)].map((_, i) => addDays(todayISO(), i - 6));
  return card('sono', 'roxo', 'Sono', v === '' ? 'Quanto você dormiu esta noite?' : `${String(v).replace('.', ',')} horas esta noite`, `<div class="caps">${ds.map((d) => { const h = reg('dia-' + d)?.sono || 0; return `<div><span><i style="height:${Math.min(100, h / 10 * 100)}%"></i></span><small>${WD[parseISO(d).getDay()]}</small></div>`; }).join('')}</div><label class="desliza"><span class="sr-only">Horas de sono</span><input type="range" min="0" max="12" step="0.5" value="${v === '' ? 8 : v}" data-sono></label>`);
}
function bConstancia() {
  const m = pontos(), sem = innerWidth >= 900 ? 38 : 22, ini = addDays(weekStartMon(todayISO()), -7 * (sem - 1)), hoje = todayISO(); let n = 0, h = '';
  for (let i = 0; i < sem * 7; i++) { const d = addDays(ini, i), x = m.get(d) || 0; if (x) n++; h += `<i class="${d > hoje ? 'fut' : x ? 'q' + (x < 15 ? 1 : x < 35 ? 2 : x < 70 ? 3 : 4) : ''}" title="${d.split('-').reverse().join('/')}: ${plural(x, 'ponto', 'pontos')}"></i>`; }
  return card('constancia', 'larga', 'Constância', `${plural(n, 'dia', 'dias')} com registro nas últimas ${sem} semanas`, `<div class="calor" style="--n:${sem}">${h}</div>`);
}
function bMetas() { const ms = regs('objetivo').sort((a, b) => a.createdAt - b.createdAt); return card('metas', '', 'Metas de 2027', ms.length ? `${ms.filter((x) => (x.feito || 0) >= x.alvo).length} de ${ms.length} alcançadas` : 'O que você quer ver crescer neste ano?', `${ms.map((o, i) => { const p = Math.min(1, (o.feito || 0) / (o.alvo || 1)); return `<div class="obj" style="--v:${VIVAS[i % 8]}"><span class="anel" style="--g:${p * 360}deg"><i>${p >= 1 ? icon.check : ''}</i></span><button type="button" class="obj-t" data-act="reg" data-kind="objetivo" data-id="${o.id}"><b>${esc(o.nome)}</b><small>${o.feito || 0} de ${o.alvo} ${esc(o.un || '')}</small></button><button type="button" class="redondo" data-act="obj-mais" data-id="${o.id}" aria-label="Somar um em ${esc(o.nome)}">+</button></div>`; }).join('')}<button class="link-btn" type="button" data-act="reg" data-kind="objetivo">+ Nova meta</button>`); }
function bMural() { const vs = regs('visao').sort((a, b) => a.createdAt - b.createdAt); return card('mural', 'larga', 'Mural de sonhos', vs.length ? '' : 'Fotos do que você quer viver em 2027', `<div class="polas">${vs.map((v, i) => `<button type="button" class="pola" style="--r:${[-3, 2, -1.5, 3, -2][i % 5]}deg" data-act="reg" data-kind="visao" data-id="${v.id}">${v.img ? photo(v.img, v.titulo) : '<span class="photo sem"></span>'}<span>${esc(v.titulo)}</span></button>`).join('')}<button type="button" class="pola mais" data-act="reg" data-kind="visao">${icon.plus}<span>Colar foto</span></button></div>`); }
simpleForm('objetivo', { novo: 'Nova meta', editar: 'Editar meta', color: 'var(--act-f)', defaults: () => ({ alvo: 12, feito: 0 }), fields: [{ n: 'nome', l: 'Meta', req: 1, ph: 'Ex.: Ler 24 livros' }, { n: 'alvo', l: 'Chegar a', t: 'num', min: 1 }, { n: 'un', l: 'Contar em', ph: 'livros, simulados, aulas' }, { n: 'feito', l: 'Já fiz', t: 'num' }] });
simpleForm('visao', { novo: 'Novo sonho', editar: 'Editar sonho', color: 'var(--act-f)', fields: [{ n: 'titulo', l: 'Legenda', req: 1 }, { n: 'img', l: 'Foto', t: 'img' }] });

export const BLOCOS = [['habitos', 'Hábitos', bHabitos], ['agua', 'Água', bAgua], ['top', 'Prioridades', bTop], ['tempo', 'Linha do tempo'], ['humor', 'Humor', bHumor], ['assuntos', 'Assuntos', bAssuntos], ['estante', 'Biblioteca', bEstante], ['arvore', 'Árvore', bArvore], ['calma', 'Respirar', bCalma], ['equilibrio', 'Equilíbrio', bEquilibrio], ['sono', 'Sono', bSono], ['constancia', 'Constância', bConstancia], ['metas', 'Metas', bMetas], ['mural', 'Mural de sonhos', bMural]];
export function painel(tempo) {
  const off = S.ui.ocultos || [], rev = errosHoje().length;
  const h = `<form class="falar" data-rapido><span aria-hidden="true">✦</span><label class="cresce"><span class="sr-only">Adicionar escrevendo</span><input name="t" autocomplete="off" placeholder="dentista quinta 15h" value="${esc(S.rapido || '')}"></label><button type="submit" class="cheio">Adicionar</button><p class="falar-p" aria-live="polite">${previa(S.rapido)}</p></form>
  <div class="atalhos"><button type="button" class="btn ghost sm" data-act="go" data-v="#/busca">Buscar em tudo</button>${rev ? `<button type="button" class="btn sm" style="--c:var(--conc)" data-act="go" data-v="#/estudos/erros">${plural(rev, 'erro', 'erros')} para revisar</button>` : ''}${[0, 5, 6].includes(new Date().getDay()) && !reg('sem-' + weekStartMon(todayISO())) ? '<button type="button" class="btn sm" style="--c:var(--vida)" data-act="go" data-v="#/vida/semana">Fechar a semana</button>' : ''}</div>
  <div class="painel">${BLOCOS.filter(([k]) => !off.includes(k)).map(([k, , f]) => (f ? f() : card(k, 'ceu-c', 'Linha do tempo', '', tempo))).join('')}</div>`;
  fx = ''; return h;
}

// ---------- Adicionar escrevendo ----------
const MES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const pad = (n) => String(n).padStart(2, '0');
export function interpretar(txt) {
  let o = String(txt || '').normalize('NFC').trim(), n = norm(o); const hoje = todayISO(); let date = '', start = '', end = '';
  if (n.length !== o.length) n = o.toLowerCase();
  const tira = (re, f) => { const m = n.match(re); if (!m || f(m) === false) return; o = o.slice(0, m.index) + ' ' + o.slice(m.index + m[0].length); n = n.slice(0, m.index) + ' ' + n.slice(m.index + m[0].length); };
  const hm = (h, m) => (h > 23 || m > 59 ? '' : `${pad(h)}:${pad(m)}`);
  const prox = (m, d, a) => { let y = a || Number(hoje.slice(0, 4)); const v = (yy) => { const x = new Date(yy, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d; }; if (m < 1 || m > 12 || !v(y)) return ''; if (!a && `${y}-${pad(m)}-${pad(d)}` < hoje) y++; return v(y) ? `${y}-${pad(m)}-${pad(d)}` : ''; };
  tira(/\b(?:(as|das) )?(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?: ?(?:as|ate|-) ?(\d{1,2})(?:h(\d{2})?|:(\d{2})))?(?![\w:])/, (m) => { const h = +m[2]; if (h < 6 && !m[1]) return false; start = hm(h, +(m[3] || m[4] || 0)); if (!start) return false; if (m[5]) { end = hm(+m[5], +(m[6] || m[7] || 0)); if (end <= start) end = ''; } });
  if (!start) tira(/\bas (\d{1,2})\b(?!\/)/, (m) => { start = hm(+m[1], 0); return !!start; });
  tira(/\bdepois de amanha\b/, () => { date = addDays(hoje, 2); });
  if (!date) tira(/\bamanha\b/, () => { date = addDays(hoje, 1); });
  if (!date) tira(/\bhoje\b/, () => { date = hoje; });
  if (!date) tira(/\b(?:dia |em )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/, (m) => { date = prox(+m[2], +m[1], m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : 0); return !!date; });
  if (!date) tira(new RegExp(`\\b(?:dia |em )?(\\d{1,2}) de (${MES.join('|')})\\b`), (m) => { date = prox(MES.indexOf(m[2]) + 1, +m[1]); return !!date; });
  if (!date) tira(/\bdia (\d{1,2})\b/, (m) => { const d = +m[1]; for (let i = 0; i < 3 && !date; i++) { const x = new Date(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1 + i, d), s = `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; if (x.getDate() === d && s >= hoje) date = s; } return !!date; });
  if (!date) tira(/\b(?:(?:na|no|nesta|neste|proxima|proximo) )*(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira| feira)?\b/, (m) => { const w = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'].indexOf(m[1]); date = addDays(hoje, ((w - parseISO(hoje).getDay() + 7) % 7) || 7); });
  if (start && !date) date = start > new Date().toTimeString().slice(0, 5) ? hoje : addDays(hoje, 1);
  const t = o.replace(/\s+/g, ' ').replace(/^[\s,.-]+|[\s,.-]+$/g, '').replace(/ (?:às|as|na|no|em|dia)$/i, ''), title = t.charAt(0).toUpperCase() + t.slice(1);
  return { tipo: start ? 'evento' : 'tarefa', title, date, start, end, cat: /\b(aula|reuniao|conselho|escola|prova|turma|alun|plano|diario|corrigir|coordenacao)/.test(norm(title)) ? 'trabalho' : 'pessoal' };
}
const previa = (t) => { if (!t?.trim()) return ''; const r = interpretar(t); if (!r.title) return 'Escreva também o que é.'; const d = r.date && parseISO(r.date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return `<b>${r.tipo === 'evento' ? 'Evento' : 'Tarefa'}:</b> ${esc(r.title)}${d ? ` · ${d}` : ' · sem prazo'}${r.start ? ` · ${r.start}${r.end ? ' às ' + r.end : ''}` : ''}`; };
export async function salvarRapido(form, novaTarefa) {
  const r = interpretar(form.t.value); if (!r.title) return;
  if (r.tipo === 'evento') await saveItem('events', { id: uid(), exdates: [], title: r.title, cat: r.cat, date: r.date, start: r.start, end: r.end, place: '', desc: '', repeat: 'none', until: '' });
  else await saveItem('tasks', novaTarefa({ title: r.title, cat: r.cat, due: r.date }));
  S.rapido = ''; rerender(); toast(r.tipo === 'evento' ? 'Evento na agenda' : 'Tarefa criada');
}

// ---------- Livro que abre ----------
function abrirLivro(l) {
  const t = Number(l.paginas) || 0;
  const el = openSheet(`<div class="livro3d" role="dialog" aria-label="${esc(l.titulo)}"><div class="l3-capa" aria-hidden="true">${capa(l)}</div><div class="l3-pag esq"><p class="l3-k">O que ficou com você?</p><textarea rows="7" placeholder="Uma frase, uma ideia, alguém para emprestar." aria-label="Impressões">${esc(l.resenha || '')}</textarea></div><div class="l3-pag dir"><h2>${esc(l.titulo)}</h2><small>${esc(l.autor || '')}</small><p class="l3-n"><b>${l.pag || 0}</b> ${t ? `de ${t} páginas` : 'página'}</p>${t ? `<input type="range" min="0" max="${t}" value="${l.pag || 0}" aria-label="Página atual">` : ''}<div class="mins">${[5, 10, 25].map((n) => `<button type="button" data-mais="${n}">+${n}</button>`).join('')}</div><p class="l3-f"></p><div class="duo"><button type="button" class="cheio" data-fim>Terminei o livro</button><button type="button" class="mini-l" data-sair>Fechar</button></div></div></div>`, { center: true, onClose: () => { clearTimeout(h); if (mudou) grava(); } });
  const im = el.querySelector('.l3-capa img'), ja = im && document.querySelector(`#view img[data-img="${CSS.escape(im.dataset.img)}"][src]`); if (ja) im.src = ja.src;
  const rg = el.querySelector('[type=range]'), nn = el.querySelector('.l3-n b'), ff = el.querySelector('.l3-f'), tx = el.querySelector('textarea'); let h, mudou = false;
  const grava = async () => { mudou = false; l.resenha = tx.value.trim(); await saveReg('livro', l); rerender(); };
  const mostra = () => { nn.textContent = l.pag || 0; if (rg) rg.value = l.pag || 0; const f = t - (l.pag || 0); ff.innerHTML = t && f > 0 ? `Faltam ${plural(f, 'página', 'páginas')}. Lendo 20 por dia, termina em <b>${parseISO(addDays(todayISO(), Math.ceil(f / 20))).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</b>.` : ''; };
  const muda = (p) => { l.pag = Math.max(0, t ? Math.min(t, p) : p); mostra(); mudou = true; clearTimeout(h); h = setTimeout(grava, 900); };
  mostra(); rg?.addEventListener('input', () => muda(Number(rg.value))); tx.addEventListener('input', () => { mudou = true; clearTimeout(h); h = setTimeout(grava, 900); });
  el.querySelectorAll('[data-mais]').forEach((b) => b.addEventListener('click', () => muda((l.pag || 0) + Number(b.dataset.mais))));
  el.querySelector('[data-sair]').addEventListener('click', () => closeSheet());
  el.querySelector('[data-fim]').addEventListener('click', () => { l.status = 'lido'; l.fim = todayISO(); if (t) l.pag = t; mudou = true; closeSheet(); toast('Mais um na estante!'); });
}
function respirar() {
  const min = S.ui.calma || 1, fim = Date.now() + min * 60000; let t;
  const el = openSheet(`<div class="resp" role="dialog" aria-label="Respirar"><div class="calma-f grande">${[...Array(8)].map((_, i) => `<i style="--a:${i * 45}deg"></i>`).join('')}<span aria-live="polite">Inspire</span></div><b></b><button type="button" class="btn ghost sm" data-close>Parar</button></div>`, { center: true, onClose: () => clearInterval(t) });
  const sp = el.querySelector('span'), b = el.querySelector('b'), ini = Date.now(), f = el.querySelector('.calma-f');
  const tique = async () => {
    const r = Math.ceil((fim - Date.now()) / 1000), c = ((Date.now() - ini) / 1000) % 12, x = c < 4 ? 'Inspire' : c < 6 ? 'Segure' : 'Solte devagar';
    if (sp.textContent !== x) sp.textContent = x; f.classList.toggle('cheia', c < 6); b.textContent = `${Math.floor(Math.max(0, r) / 60)}:${pad(Math.max(0, r) % 60)}`;
    if (r <= 0) { clearInterval(t); closeSheet(); const d = diaReg(); d.calma = (d.calma || 0) + min; d.flor.vida = true; await salvaDia(d); rerender(); toast('Respiração feita'); }
  };
  t = setInterval(tique, 200); setTimeout(tique, 30);
}

export function ligarPainel(view) {
  const f = view.querySelector('[data-rapido]');
  if (f) f.t.addEventListener('input', () => { S.rapido = f.t.value; f.querySelector('.falar-p').innerHTML = previa(S.rapido); });
  view.querySelector('[data-sono]')?.addEventListener('change', async (e) => { const d = diaReg(); d.sono = Number(e.target.value); d.flor.vida = true; await salvaDia(d); rerender(); });
}
export const painelActions = {
  fase: (el) => { S.fase = el.dataset.v === S.fase || el.dataset.v === faseAgora() ? '' : el.dataset.v; rerender(); },
  'flor-nome': (el) => { const g = el.querySelector('.haste'); g.classList.remove('mexida'); void g.getBoundingClientRect(); g.classList.add('mexida'); toast(`${el.dataset.v}: ${el.classList.contains('on') ? 'em flor' : 'ainda em botão'}`); },
  'hab-toque': async (el) => {
    const d = diaReg(), h = reg(el.dataset.id), m = meta(h); if (!h) return;
    d.prog ||= {};
    if (d.hab[h.id]) { d.hab[h.id] = false; d.prog[h.id] = 0; }
    else if (m) { d.prog[h.id] = Math.min(m, (d.prog[h.id] || 0) + passo(h)); if (d.prog[h.id] >= m) d.hab[h.id] = true; }
    else d.hab[h.id] = true;
    if (d.hab[h.id]) { d.flor.vida = true; navigator.vibrate?.(20); }
    fx = 'hab-' + h.id; await salvaDia(d); rerender();
  },
  agua: async (el) => { const d = diaReg(), n = Number(el.dataset.v), a = d.agua || 0; if (a + n < 0) return; d.agua = a + n; if (n > 0) d.flor.vida = true; fx = n > 0 ? 'agua+' : 'agua-'; await salvaDia(d); rerender(); },
  'agua-meta': () => { const c = cfg(); formSheet({ title: 'Meta de água', color: 'var(--conc)', data: { agua: c.agua || 8 }, fields: [{ n: 'agua', l: 'Copos por dia', t: 'num', min: 1 }], onSave: async (o) => { c.agua = Math.min(20, Math.round(o.agua)); await saveReg('cfg', c); } }); },
  'abrir-livro': (el) => abrirLivro(reg(el.dataset.id)),
  balanca: (el) => { const s = el.querySelector('svg'), c = s.querySelector('.caem'); s.classList.remove('mexe'); void s.getBoundingClientRect(); s.classList.add('mexe'); c.innerHTML = [...Array(14)].map((_, i) => `<ellipse class="cai" style="animation-delay:${i * 90}ms" cx="${60 + (i * 53) % 140}" cy="${70 + (i * 31) % 60}" rx="5" ry="3.200" fill="${['#e9a3b8', '#f6cdd6', '#6fb584'][i % 3]}"/>`).join(''); },
  respirar, 'calma-min': (el) => { S.ui.calma = Number(el.dataset.v); savePrefs(); rerender(); },
  'obj-mais': async (el) => { const o = reg(el.dataset.id); o.feito = (o.feito || 0) + 1; await saveReg('objetivo', o); rerender(); if (o.feito === o.alvo) toast('Meta alcançada!'); },
  bloco: (el) => { const o = new Set(S.ui.ocultos || []); if (!o.delete(el.dataset.v)) o.add(el.dataset.v); S.ui.ocultos = [...o]; savePrefs(); rerender(); }
};
