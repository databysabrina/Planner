// Registros novos (turmas, livros, gastos, hábitos…): ficam todos no mesmo lugar, separados pelo campo "kind".
// Aqui também ficam as peças que as telas novas dividem: formulário, abas, barra de progresso e busca.
import { db } from './db.js';
import { esc, uid, icon, todayISO, openSheet, closeSheet, confirmBox, toast, compressImage, safeUrl, clearDraft, parseISO } from './ui.js';
import { S, savePrefs, saveItem, removeItem, rerender, notifyChange, PALETTE, toMin } from './core.js';

// ---------- Cadernos ----------
export const CAD = {
  planner: { nome: 'Planner', c: 'var(--lilac)', sub: 'semana, tarefas e vida' },
  aula: { nome: 'Sala de aula', c: 'var(--aula)', sub: 'turmas, planos e registros' },
  conc: { nome: 'Concurso', c: 'var(--conc)', sub: 'edital, erros e questões' },
  curs: { nome: 'Cursos', c: 'var(--curs)', sub: 'aulas, resumos e certificados' },
  leit: { nome: 'Leituras', c: 'var(--leit)', sub: 'biblioteca e o que senti' },
  bolso: { nome: 'Bolso', c: 'var(--vida)', sub: 'ideias rápidas' }
};
// Qual pétala da flor do dia cada registro abre.
const PETALA = {
  turma: 'aula', aula: 'aula', entrega: 'aula', chamada: 'aula', obs: 'aula', atividade: 'aula',
  erro: 'conc', questao: 'conc', sessao: 'conc', curso: 'curs', cert: 'curs', cornell: 'curs',
  livro: 'leit', gasto: 'vida', conta: 'vida', lista: 'vida', semana: 'vida'
};

export const regs = (kind) => S.regs.filter((r) => r.kind === kind);
export const reg = (id) => S.regs.find((r) => r.id === id);

export async function saveReg(kind, obj, { flor = true } = {}) {
  obj.kind = kind;
  if (!obj.id) obj.id = uid();
  await saveItem('regs', obj);
  if (flor && PETALA[kind]) await abrirPetala(PETALA[kind]);
  return obj;
}
export async function abrirPetala(p) {
  const d = diaReg();
  if (d.flor[p]) return;
  d.flor[p] = true;
  await saveReg('dia', d, { flor: false });
}
export function diaReg(iso = todayISO()) {
  const d = reg('dia-' + iso) || { id: 'dia-' + iso, date: iso };
  d.hab ||= {}; d.flor ||= {};
  return d;
}
export async function delImage(id) {
  if (!id) return;
  await db.del('images', id);
  notifyChange('images', id, true);
}
export async function delReg(r) {
  await delImage(r.img); await delImage(r.capa);
  await removeItem('regs', r.id);
}

// ---------- Formatos ----------
export const brDate = (iso) => (iso ? parseISO(iso).toLocaleDateString('pt-BR') : '');
export const dm = (iso) => (iso ? `${iso.slice(8)}/${iso.slice(5, 7)}` : '');
export const money = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function parseMoney(raw) {
  let s = String(raw ?? '').replace(/[^\d.,-]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const mesNome = (ym) => `${MESES[Number(ym.slice(5, 7)) - 1]} de ${ym.slice(0, 4)}`;
export const mesMais = (ym, n) => { const d = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const fmtTempo = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`);

// ---------- Peças de tela ----------
export const head = (kicker, title, sub = '', right = '') => `
  <div class="head"><div><div class="path">${esc(kicker)}</div><h1 class="h1">${esc(title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>${right}</div>`;
export const win = (title, color, body, extra = '') => `<section class="win"><div class="win-bar" style="--c:${color}"><span>${esc(title)}</span>${extra}</div><div class="win-body">${body}</div></section>`;
export const empty = (html) => `<div class="empty">${html}</div>`;
export const back = (hash, label) => `<button class="back" type="button" data-act="go" data-v="${esc(hash)}">${icon.back}${esc(label)}</button>`;
export const bar = (pct, color = 'var(--lilac)', label = 'progresso') => `<div class="pbar" style="--c:${color}" role="img" aria-label="${esc(label)}: ${Math.round(pct)}%"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
export const btnNew = (kind, label, color = 'var(--lilac)', data = '') => `<button class="btn sm" type="button" style="--c:${color}" data-act="reg" data-kind="${kind}" ${data}>+ ${esc(label)}</button>`;
export const editBtn = (r, label = 'Editar') => `<button class="icon-btn" type="button" data-act="reg" data-kind="${r.kind}" data-id="${esc(r.id)}" aria-label="${esc(label)}">${icon.edit}</button>`;
// Abas em forma de links: cada uma tem endereço próprio, então o "voltar" do celular funciona.
export const abas = (base, list, on, color = 'var(--lilac)') => `<div class="chips" role="group" aria-label="Seções">${list.map(([id, l]) => `<button type="button" class="fchip" style="--c:${color}" aria-pressed="${on === id}" data-act="go" data-v="${base}${id ? '/' + id : ''}">${esc(l)}</button>`).join('')}</div>`;
// Filtros guardados nas preferências da tela.
export const filtros = (key, list, color = 'var(--lilac)', label = 'Filtrar') => `<div class="chips" role="group" aria-label="${esc(label)}">${list.map(([id, l]) => `<button type="button" class="fchip sm" style="--c:${color}" aria-pressed="${(S.ui[key] || '') === id}" data-act="ui" data-k="${key}" data-v="${esc(id)}">${esc(l)}</button>`).join('')}</div>`;
export const pick = (key, list, label) => `<label class="field"><span>${esc(label)}</span><select class="input" data-pick="${key}">${list.map(([v, l]) => `<option value="${esc(v)}" ${(S.ui[key] || '') === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
export const search = (key, ph) => `<label class="field"><span class="sr-only">${esc(ph)}</span><input class="input" type="search" data-search="${key}" placeholder="${esc(ph)}" value="${esc(S.q[key] || '')}" autocomplete="off"></label>`;
export const linkOut = (url, label) => { const u = safeUrl(url); return u ? `<a class="out" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${icon.link}<span>${esc(label || u)}</span></a>` : ''; };
export const photo = (id, alt = 'Foto') => (id ? `<img class="photo" data-img="${esc(id)}" alt="${esc(alt)}">` : '');
export const stars = (n, id = '') => `<span class="stars" ${id ? 'role="group" aria-label="Sua nota"' : `role="img" aria-label="${n || 0} de 5 estrelas"`}>${[1, 2, 3, 4, 5].map((i) => (id ? `<button type="button" data-act="livro-nota" data-id="${esc(id)}" data-v="${i}" aria-pressed="${i <= (n || 0)}" aria-label="${plural(i, 'estrela', 'estrelas')}">★</button>` : `<i class="${i <= (n || 0) ? 'on' : ''}">★</i>`)).join('')}</span>`;

// ---------- Horários (dia, início e fim) ----------
export const WDL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const slotRow = (sl) => `<div class="slot" data-slot>
  <label><span class="sr-only">Dia</span><select class="input" name="wd">${[1, 2, 3, 4, 5, 6, 0].map((w) => `<option value="${w}" ${sl.weekday === w ? 'selected' : ''}>${WDL[w]}</option>`).join('')}</select></label>
  <label><span class="sr-only">Início</span><input class="input" type="time" name="st" value="${esc(sl.start)}"></label>
  <label><span class="sr-only">Fim</span><input class="input" type="time" name="en" value="${esc(sl.end)}"></label>
  <button class="icon-btn" type="button" data-rm aria-label="Remover horário">${icon.trash}</button></div>`;
function readSlots(box) {
  const out = [];
  for (const row of box.querySelectorAll('[data-slot]')) {
    const start = row.querySelector('[name=st]').value, end = row.querySelector('[name=en]').value;
    if (!start || !end) throw new Error('Preencha início e fim de todos os horários (ou remova o horário).');
    if (toMin(end) <= toMin(start)) throw new Error('Em cada horário, o fim precisa ser depois do início.');
    out.push({ id: uid(), weekday: Number(row.querySelector('[name=wd]').value), start, end });
  }
  return out.sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7) || toMin(a.start) - toMin(b.start));
}

// ---------- Formulário ----------
// fields: [{ n: nome, l: rótulo, t: tipo, o: opções, ph, req, hint }]
// tipos: text, area, date, time, num, money, url, check, select, chips, color, slots, img
export function formSheet({ title, fields, data = {}, ok = 'Salvar', color = 'var(--lilac)', draft = '', onSave, onDelete, deleteMsg = 'Excluir este registro? Isso não pode ser desfeito.' }) {
  const val = (f) => data[f.n] ?? f.d ?? '';
  const dr = (f) => (draft ? `data-draft="${esc(draft)}:${f.n}"` : '');
  const html = fields.map((f) => {
    const v = val(f), hint = f.hint ? `<small class="hint">${esc(f.hint)}</small>` : '';
    const attr = `name="${f.n}" ${f.req ? 'required' : ''} placeholder="${esc(f.ph || '')}" autocomplete="off"`;
    if (f.t === 'area') return `<label class="field">${esc(f.l)}<textarea class="textarea" rows="${f.rows || 3}" ${attr} ${dr(f)}>${esc(v)}</textarea>${hint}</label>`;
    if (f.t === 'check') return `<label class="check"><input type="checkbox" name="${f.n}" ${v ? 'checked' : ''}><span class="check-text">${esc(f.l)}${hint}</span></label>`;
    if (f.t === 'select') return `<label class="field">${esc(f.l)}<select class="input" name="${f.n}">${f.o.map(([k, l]) => `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${hint}</label>`;
    if (f.t === 'chips') return `<div class="field" role="radiogroup" aria-label="${esc(f.l)}">${esc(f.l)}<div class="chips wrap">${f.o.map(([k, l, c]) => `<label class="fchip radio" style="--c:${c || color}"><input type="radio" name="${f.n}" value="${esc(k)}" ${String(v) === String(k) ? 'checked' : ''} class="sr-only">${esc(l)}</label>`).join('')}</div>${hint}</div>`;
    if (f.t === 'color') { const list = v && !PALETTE.includes(v) ? [v, ...PALETTE] : PALETTE; return `<div class="field">${esc(f.l)}<div class="palette" role="radiogroup" aria-label="${esc(f.l)}">${list.map((c, i) => `<label class="swatch" style="background:${esc(c)}"><input type="radio" name="${f.n}" value="${esc(c)}" ${(v || PALETTE[0]) === c ? 'checked' : ''} class="sr-only"><span class="sr-only">cor ${i + 1}</span></label>`).join('')}</div></div>`; }
    if (f.t === 'slots') return `<div class="field">${esc(f.l)}<div class="slots" data-slots="${f.n}">${(v || []).map(slotRow).join('')}</div><button class="dashed" type="button" data-add-slot>+ Outro horário</button></div>`;
    if (f.t === 'img') return `<div class="field">${esc(f.l)}<div data-imgbox>${v ? photo(v, 'Imagem atual') : ''}</div><label class="btn ghost sm">${icon.image}<span>${v ? 'Trocar imagem' : 'Escolher imagem'}</span><input type="file" accept="image/*" data-imgfield="${f.n}" class="sr-only"></label>${v ? `<label class="check"><input type="checkbox" name="${f.n}__rm"><span class="check-text">Remover a imagem</span></label>` : ''}</div>`;
    const type = { date: 'date', time: 'time', num: 'number', month: 'month' }[f.t] || 'text';
    const mode = f.t === 'money' ? 'inputmode="decimal"' : f.t === 'url' ? 'inputmode="url" autocapitalize="off" spellcheck="false"' : '';
    const shown = f.t === 'money' && v !== '' ? Number(v).toFixed(2).replace('.', ',') : v;
    return `<label class="field">${esc(f.l)}<input class="input" type="${type}" ${type === 'number' ? `min="${f.min ?? 0}" step="any" inputmode="decimal"` : ''} ${mode} value="${esc(shown)}" ${attr} ${type === 'text' ? dr(f) : ''}>${hint}</label>`;
  }).join('');
  const el = openSheet(`<form class="sheet" role="dialog" aria-label="${esc(title)}" novalidate><div class="grip"></div><h2 class="h2 big">${esc(title)}</h2>${html}
    <p class="err" role="alert" hidden></p><button class="btn block" type="submit" style="--c:${color}">${esc(ok)}</button>
    ${onDelete ? '<button class="btn danger sm" type="button" data-del>Excluir</button>' : ''}</form>`);
  const form = el.querySelector('form');
  const files = {};
  form.querySelectorAll('img[data-img]').forEach(async (im) => { const rec = await db.get('images', im.dataset.img); if (rec?.blob) im.src = URL.createObjectURL(rec.blob); });
  form.querySelectorAll('[data-imgfield]').forEach((i) => i.addEventListener('change', () => {
    if (!i.files[0]) return;
    files[i.dataset.imgfield] = i.files[0];
    i.closest('.field').querySelector('[data-imgbox]').innerHTML = `<img class="photo" src="${URL.createObjectURL(i.files[0])}" alt="Nova imagem">`;
  }));
  form.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (rm) rm.closest('[data-slot]').remove();
    const add = e.target.closest('[data-add-slot]');
    if (add) {
      const box = add.previousElementSibling, last = [...box.querySelectorAll('[data-slot]')].pop();
      box.insertAdjacentHTML('beforeend', slotRow(last ? { weekday: (Number(last.querySelector('[name=wd]').value) % 6) + 1, start: last.querySelector('[name=st]').value, end: last.querySelector('[name=en]').value } : { weekday: 1, start: '07:30', end: '08:20' }));
    }
  });
  let busy = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const err = form.querySelector('.err');
    const btn = form.querySelector('[type=submit]');
    const fd = new FormData(form), out = {};
    try {
      busy = true; btn.disabled = true; err.hidden = true;
      for (const f of fields) {
        if (f.t === 'check') { out[f.n] = !!fd.get(f.n); continue; }
        if (f.t === 'slots') { out[f.n] = readSlots(form.querySelector(`[data-slots="${f.n}"]`)); continue; }
        if (f.t === 'img') continue;
        const raw = String(fd.get(f.n) ?? '').trim();
        if (f.req && !raw) throw new Error(`Preencha: ${f.l}.`);
        if (f.t === 'money') { out[f.n] = raw ? parseMoney(raw) : 0; if (Number.isNaN(out[f.n]) || (f.req && out[f.n] <= 0)) throw new Error('Digite um valor válido, por exemplo 45,90.'); continue; }
        if (f.t === 'num') { out[f.n] = raw === '' ? 0 : Number(raw); if (!Number.isFinite(out[f.n]) || out[f.n] < (f.min ?? 0)) throw new Error(`Número inválido em: ${f.l}.`); continue; }
        if (f.t === 'url') { out[f.n] = raw ? safeUrl(raw) : ''; if (raw && !out[f.n]) throw new Error('Esse endereço não parece um link válido.'); continue; }
        out[f.n] = raw;
      }
      for (const f of fields.filter((x) => x.t === 'img')) {
        out[f.n] = data[f.n] || '';
        if (!files[f.n] && !fd.get(f.n + '__rm')) continue;
        let novo = '';
        if (files[f.n]) {
          const rec = { id: uid(), blob: await compressImage(files[f.n], 1400), createdAt: Date.now() };
          await db.put('images', rec); notifyChange('images', rec.id, false);
          novo = rec.id;
        }
        await delImage(data[f.n]);
        out[f.n] = novo;
      }
      await onSave(out);
      if (draft) fields.forEach((f) => clearDraft(`${draft}:${f.n}`));
      closeSheet();
      rerender();
      toast('Salvo');
    } catch (ex) {
      err.textContent = ex.message || 'Não consegui salvar.'; err.hidden = false;
      err.scrollIntoView({ block: 'nearest' });
    } finally { busy = false; btn.disabled = false; }
  });
  const del = form.querySelector('[data-del]');
  if (del) del.addEventListener('click', async () => {
    closeSheet();
    if (!(await confirmBox(deleteMsg, { ok: 'Excluir' }))) return;
    await onDelete();
    rerender();
    toast('Excluído');
  });
  return el;
}

// Formulários por tipo: FORMS[kind](registro ou undefined, dados do botão)
export const FORMS = {};
// Atalho para o caso comum: criar ou editar um registro simples.
export function simpleForm(kind, { novo, editar, fields, color, antes, depois, defaults = () => ({}) }) {
  FORMS[kind] = (r, ds = {}) => {
    const base = r || { ...defaults(ds) };
    formSheet({
      title: r ? editar : novo, color, data: base, draft: r ? '' : 'novo:' + kind,
      fields: typeof fields === 'function' ? fields(base, ds) : fields,
      onSave: async (o) => { const rec = Object.assign(base, o); if (antes) antes(rec); await saveReg(kind, rec); if (depois) await depois(rec, !r); },
      onDelete: r ? () => delReg(r) : null
    });
  };
}
export const projOpts = () => [['', 'Sem projeto'], ...S.projects.map((p) => [p.id, p.name])];
export const turmaOpts = () => regs('turma').sort((a, b) => a.nome.localeCompare(b.nome)).map((t) => [t.id, `${t.nome}${t.disciplina ? ' · ' + t.disciplina : ''}`]);

// Endereços pessoais (artifacts) ficam nos dados dela, nunca no código, porque o repositório é público.
export const atalho = (k) => (reg('atalhos') || {})[k] || '';
FORMS.atalhos = () => formSheet({
  title: 'Meus atalhos', data: reg('atalhos') || {},
  fields: [
    { n: 'financas', l: 'Finanças do casal', t: 'url', ph: 'https://claude.ai/…' },
    { n: 'radar', l: 'Radar de concursos', t: 'url', ph: 'https://claude.ai/…' },
    { n: 'biblioteca', l: 'Biblioteca para visitantes', t: 'url', ph: 'https://claude.ai/…' }
  ],
  onSave: async (o) => { await saveReg('atalhos', { ...(reg('atalhos') || { id: 'atalhos' }), ...o }); }
});
export const atalhoBtn = (k, label) => (atalho(k)
  ? `<a class="btn ghost block" href="${esc(safeUrl(atalho(k)))}" target="_blank" rel="noopener noreferrer">${icon.link}${esc(label)}</a>`
  : `<button class="btn ghost block" type="button" data-act="reg" data-kind="atalhos">${icon.link}Cadastrar o link: ${esc(label)}</button>`);

export async function copiar(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const t = document.createElement('textarea');
    t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
    t.remove();
    return ok;
  }
}
export function baixar(nome, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export async function lerJSON(file) {
  try { return JSON.parse(await file.text()); } catch (e) { throw new Error('Este arquivo não é um JSON válido.'); }
}

export const regsActions = {
  ui: (el) => { S.ui[el.dataset.k] = el.dataset.v; savePrefs(); rerender(); },
  reg: (el) => { const f = FORMS[el.dataset.kind]; if (f) f(el.dataset.id ? reg(el.dataset.id) : undefined, el.dataset); }
};
