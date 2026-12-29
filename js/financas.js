// Finanças: mês, contas fixas e o envio dos gastos do casal para a planilha compartilhada.
import { esc, icon, todayISO, confirmBox, toast } from './ui.js';
import { S, rerender, diaConta } from './core.js';
import { regs, reg, saveReg, delReg, simpleForm, head, win, empty, bar, btnNew, editBtn, abas, filtros, plural, money, dm, mesNome, mesMais, atalhoBtn, copiar, baixar } from './regs.js';

const C = 'var(--vida)';
// Os mesmos setores do Finanças do Casal, para os dois lados falarem a mesma língua.
const SETORES = ['Moradia/Contas', 'Alimentação/Mercado', 'Transporte/Combustível', 'Lazer/Restaurantes', 'Saúde/Farmácia', 'Assinaturas/Serviços', 'Compras', 'Educação', 'Casa/Manutenção', 'Outros'];
const so = SETORES.map((s) => [s, s]);
const mes = () => S.finMes || todayISO().slice(0, 7);
const doMes = (m) => regs('gasto').filter((g) => g.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
const soma = (l) => l.reduce((a, g) => a + g.valor, 0);
const navMes = () => `<div class="row between mes"><button class="icon-btn" type="button" data-act="fin-mes" data-v="-1" aria-label="Mês anterior">${icon.back}</button><b>${mesNome(mes())}</b><button class="icon-btn vira" type="button" data-act="fin-mes" data-v="1" aria-label="Próximo mês">${icon.back}</button></div>`;
const linha = (g) => `<button type="button" class="card linha" data-act="reg" data-kind="gasto" data-id="${g.id}"><span class="quando"><b>${dm(g.date)}</b></span><span class="miolo"><b>${esc(g.desc)}</b><small>${esc([g.tipo === 'entrada' ? 'entrada' : g.setor, g.casal ? 'do casal' : '', g.enviado ? 'já enviado' : ''].filter(Boolean).join(' · '))}</small></span><b class="${g.tipo === 'entrada' ? 'mais-v' : ''}">${g.tipo === 'entrada' ? '+' : ''}${money(g.valor)}</b></button>`;

export function viewFinancas(r) {
  const sub = r.id || '', tabs = abas('#/financas', [['', 'Mês'], ['contas', 'Contas'], ['casal', 'Casal']], sub, C), k = 'Caderno planner';
  if (sub === 'contas') return head(k, 'Contas', 'O que vence todo mês', btnNew('conta', 'Conta', C)) + tabs + navMes() + contas();
  if (sub === 'casal') return head(k, 'Finanças do casal', '', btnNew('gasto', 'Gasto', C, 'data-casal="1"')) + tabs + navMes() + casal();
  const m = mes(), list = doMes(m), sai = list.filter((g) => g.tipo !== 'entrada'), ent = list.filter((g) => g.tipo === 'entrada');
  const set = SETORES.map((s) => [s, soma(sai.filter((g) => g.setor === s))]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const f = S.ui.finF || '', ver = list.filter((g) => !f || (f === 'casal' ? g.casal : f === 'entrada' ? g.tipo === 'entrada' : g.tipo !== 'entrada'));
  return `${head(k, 'Finanças', '', btnNew('gasto', 'Lançar', C))}${tabs}${navMes()}
  <div class="stat-grid"><div class="stat"><b class="menor">${money(soma(ent))}</b><span>entrou</span></div><div class="stat"><b class="menor">${money(soma(sai))}</b><span>saiu</span></div><div class="stat"><b class="menor">${money(soma(ent) - soma(sai))}</b><span>saldo</span></div></div>
  ${set.length ? win('Para onde foi', C, set.map(([s, v]) => `<div class="linha-barra"><span>${esc(s)}</span><span class="sub m0">${money(v)}</span>${bar(v / set[0][1] * 100, C, s)}</div>`).join('')) : ''}
  ${list.length ? `${filtros('finF', [['', 'Tudo'], ['saida', 'Saídas'], ['entrada', 'Entradas'], ['casal', 'Do casal']], C)}<div class="list cards">${ver.map(linha).join('') || empty('Nada com esse filtro.')}</div>` : empty('Nenhum lançamento neste mês.')}
  ${atalhoBtn('financas', 'Abrir Finanças do casal')}`;
}
function contas() {
  const m = mes(), list = regs('conta').filter((c) => !c.inativa || (c.pagos || {})[m]).sort((a, b) => diaConta(a, m + '-01') - diaConta(b, m + '-01')), pend = list.filter((c) => !(c.pagos || {})[m]), pausadas = regs('conta').filter((c) => c.inativa && !(c.pagos || {})[m]);
  return `${list.length ? `<div class="stat-grid"><div class="stat"><b class="menor">${money(soma(list))}</b><span>no mês</span></div><div class="stat"><b class="menor">${money(soma(pend))}</b><span>falta pagar</span></div><div class="stat"><b>${list.length - pend.length}/${list.length}</b><span>pagas</span></div></div>` : ''}
  <div class="list cards">${list.length ? list.map((c) => { const ok = !!(c.pagos || {})[m]; return `<div class="card linha"><button type="button" class="ck ${ok ? 'on' : ''}" aria-pressed="${ok}" data-act="conta-paga" data-id="${c.id}" aria-label="${esc(c.nome)}: ${ok ? 'paga' : 'marcar como paga'}">${icon.check}</button><span class="miolo"><b>${esc(c.nome)}</b><small>dia ${diaConta(c, m + '-01')}${c.casal ? ' · do casal' : ''}</small></span><b>${money(c.valor)}</b>${editBtn(c, 'Editar conta')}</div>`; }).join('') : empty('Aluguel, internet, luz: cadastre uma vez e só marque quando pagar. O vencimento aparece na Agenda.')}</div>${pausadas.length ? `<h2 class="h2">Pausadas</h2><div class="list cards">${pausadas.map((c) => `<div class="card linha"><span class="miolo"><b>${esc(c.nome)}</b></span>${editBtn(c, 'Editar conta')}</div>`).join('')}</div>` : ''}`;
}
// Formato que o importador do Finanças do Casal lê: no cartão o gasto é positivo; na conta, o gasto é negativo.
export function csvCasal(list, origem) {
  const v = (g) => { const s = (g.tipo === 'entrada' ? 1 : -1) * (origem === 'cartao' ? -1 : 1); return (s * g.valor).toFixed(2).replace('.', ','); };
  const br = (d) => d.split('-').reverse().join('/');
  return ['data;descrição;valor', ...list.map((g) => `${br(g.date)};"${g.desc.replace(/"/g, '""').replace(/\s+/g, ' ')}";${v(g)}`)].join('\n');
}
const origem = (g) => (g.meio === 'cartao' ? 'cartao' : 'conta');
function casal() {
  const m = mes(), list = doMes(m).filter((g) => g.casal), novos = list.filter((g) => !g.enviado);
  const bloco = (o, nome) => { const l = novos.filter((g) => origem(g) === o); return l.length ? `<div class="envio"><div><b>${nome}</b><small>${plural(l.length, 'lançamento', 'lançamentos')}, ${money(soma(l))}</small></div><button class="btn sm" type="button" style="--c:${C}" data-act="casal-copiar" data-v="${o}">Copiar</button><button class="btn ghost sm" type="button" data-act="casal-baixar" data-v="${o}">Baixar CSV</button></div>` : ''; };
  return `${win('Enviar para a planilha compartilhada', C, novos.length ? `${bloco('cartao', 'Cartão')}${bloco('conta', 'Conta, Pix e dinheiro')}
  <ol class="passos"><li>Toque em <b>Copiar</b>.</li><li>Abra o Finanças do casal, escolha <b>${mesNome(m)}</b> e entre em <b>Importador</b>.</li><li>Cole o texto, escolha seu nome como titular e a origem: <b>cartão</b> ou <b>conta</b>.</li><li>Confira o setor e de quem é a despesa, depois salve.</li><li>Volte aqui e marque como enviado.</li></ol>${atalhoBtn('financas', 'Abrir Finanças do casal')}<button class="btn block" type="button" style="--c:var(--leit)" data-act="casal-enviado">Já importei, marcar como enviado</button>` : `<p class="desc">${list.length ? 'Tudo deste mês já foi enviado.' : 'Ao lançar um gasto, marque "É do casal". Ele aparece aqui, pronto para levar.'}</p>${atalhoBtn('financas', 'Abrir Finanças do casal')}`)}
  <div class="list cards">${list.map((g) => linha(g)).join('')}</div>${list.some((g) => g.enviado) ? '<button class="link-btn" type="button" data-act="casal-desfaz">Desmarcar os enviados deste mês</button>' : ''}`;
}

simpleForm('gasto', {
  novo: 'Novo lançamento', editar: 'Editar lançamento', color: C, defaults: (ds) => ({ tipo: 'saida', date: mes() === todayISO().slice(0, 7) ? todayISO() : mes() + '-01', setor: 'Outros', meio: 'cartao', casal: !!ds.casal }),
  fields: [{ n: 'tipo', l: 'Tipo', t: 'chips', o: [['saida', 'Saída'], ['entrada', 'Entrada']] }, { n: 'valor', l: 'Valor', t: 'money', req: 1, ph: '45,90' }, { n: 'desc', l: 'Descrição', req: 1, ph: 'Ex.: Mercado' }, { n: 'date', l: 'Data', t: 'date', req: 1 }, { n: 'setor', l: 'Setor', t: 'select', o: so }, { n: 'meio', l: 'Como', t: 'chips', o: [['cartao', 'Cartão'], ['conta', 'Conta, Pix ou dinheiro']] }, { n: 'casal', l: 'É do casal', t: 'check', hint: 'Fica separado para enviar à planilha compartilhada.' }],
  antes: (g) => { if (g.tipo === 'entrada') g.meio = 'conta'; g.enviado ||= false; }
});
simpleForm('conta', {
  novo: 'Nova conta', editar: 'Editar conta', color: C, defaults: () => ({ dia: 10, setor: 'Moradia/Contas', meio: 'conta', pagos: {} }),
  fields: [{ n: 'nome', l: 'Conta', req: 1, ph: 'Ex.: Internet' }, { n: 'valor', l: 'Valor aproximado', t: 'money' }, { n: 'dia', l: 'Vence no dia', t: 'num', req: 1, min: 1 }, { n: 'setor', l: 'Setor', t: 'select', o: so }, { n: 'meio', l: 'Como paga', t: 'chips', o: [['cartao', 'Cartão'], ['conta', 'Conta, Pix ou dinheiro']] }, { n: 'casal', l: 'É do casal', t: 'check' }, { n: 'inativa', l: 'Pausar esta conta', t: 'check' }],
  antes: (c) => { if (c.dia > 31) throw new Error('O dia precisa ser entre 1 e 31.'); }
});
export const financasActions = {
  'fin-mes': (el) => { S.finMes = mesMais(mes(), Number(el.dataset.v)); rerender(); },
  'conta-paga': async (el) => {
    const c = reg(el.dataset.id), m = mes(); c.pagos ||= {};
    if (c.pagos[m]) { const g = reg(c.pagos[m]); if (g && !g.enviado) await delReg(g); delete c.pagos[m]; } else {
      const hoje = todayISO(), date = m === hoje.slice(0, 7) ? hoje : `${m}-${String(diaConta(c, m + '-01')).padStart(2, '0')}`;
      const g = c.valor ? await saveReg('gasto', { tipo: 'saida', desc: c.nome, valor: c.valor, date, setor: c.setor, meio: c.meio || 'conta', casal: !!c.casal, enviado: false }) : null;
      c.pagos[m] = g ? g.id : 'sim';
      toast(g ? 'Paga e lançada no mês' : 'Paga');
    }
    await saveReg('conta', c); rerender();
  },
  'casal-copiar': async (el) => { const ok = await copiar(csvCasal(pendentes(el.dataset.v), el.dataset.v)); toast(ok ? 'Copiado! Agora cole no Importador' : 'Não consegui copiar. Use Baixar CSV'); },
  'casal-baixar': (el) => baixar(`casal-${mes()}-${el.dataset.v}.csv`, '\ufeff' + csvCasal(pendentes(el.dataset.v), el.dataset.v), 'text/csv'),
  'casal-enviado': async () => { if (!(await confirmBox('Marcar os lançamentos deste mês como enviados?', { ok: 'Marcar', danger: false }))) return; for (const g of [...pendentes('cartao'), ...pendentes('conta')]) { g.enviado = true; await saveReg('gasto', g); } rerender(); },
  'casal-desfaz': async () => { for (const g of doMes(mes()).filter((x) => x.casal && x.enviado)) { g.enviado = false; await saveReg('gasto', g); } rerender(); }
};
const pendentes = (o) => doMes(mes()).filter((g) => g.casal && !g.enviado && origem(g) === o);
