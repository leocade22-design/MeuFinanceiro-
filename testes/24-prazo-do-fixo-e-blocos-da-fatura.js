/* PRAZO DA COBRANÇA DE GASTO FIXO E "DE ONDE VEIO A DIFERENÇA" DA FATURA
   (briefing de 11/12/2026)

   1. Prazo: a cobrança de um gasto fixo vence no PRÓXIMO dia de cobrança
      depois do gasto, no cartão também. Antes, no cartão, ela seguia o mês em
      que a fatura vencia: com o cartão fechando dia 1, o gasto do dia 2 ia
      pra fatura do mês seguinte e a pessoa sumia do quadro de Empréstimos
      por um mês inteiro. No cartão a cobrança só aparece depois do gasto.

   2. Fechamento da fatura: com o arquivo do banco (PDF, CSV ou OFX) guardado
      na conciliação, o fechamento mostra e GUARDA dois blocos — "cobrado no
      banco, não lançado no app" e "lançado no app, não veio na fatura". O
      que você escolheu "não incluir" fica de fora. Depois, pelo card da
      fatura, dá pra lançar uma linha do banco ali mesmo; se a diferença tinha
      ido pra um ajuste, o ajuste diminui no mesmo valor.

   Nomes e valores fictícios; o PDF é o de testes/fatura-itau-ficticia.js. */
const path = require('path');
const { iniciar, FOTOS } = require('./ajuda');
const { gerarPdf } = require('./fatura-itau-ficticia');

iniciar('24 · prazo do fixo e blocos da fatura', async t => {
  const p = await t.abrir();

  t.secao('PRAZO: PRÓXIMO DIA DE COBRANÇA DEPOIS DO GASTO, NO CARTÃO TAMBÉM');
  const prazos = await p.evaluate(() => {
    contas = [{ id: 'c1', nome: 'Itaú', temCredito: true, diaFechamento: 1, diaVencimento: 10 }, { id: 'c2', nome: 'PicPay', temCredito: false }];
    salvarContas();
    const fx = (dia, cobra, forma, conta) => ({ id: 'x', descricao: 'Academia', valor: '100,00', conta: conta || 'Itaú', diaVencimento: dia,
      formaModo: forma || 'Crédito Parcelado', emprestimoPara: 'Ana', diaCobranca: cobra });
    return {
      dia2: venceEmprestimoFixo(fx(2, 10), '2026-12'),
      dia26: venceEmprestimoFixo(fx(26, 10), '2026-11'),
      dia10: venceEmprestimoFixo(fx(10, 10), '2026-12'),
      dia15pix: venceEmprestimoFixo(fx(15, 10, 'Pix', 'PicPay'), '2026-12'),
      semPessoa: venceEmprestimoFixo(Object.assign(fx(2, 10), { emprestimoPara: '' }), '2026-12')
    };
  });
  t.ok(prazos.dia2 === '2026-12-10', 'cartão fechando dia 1, gasto dia 2 e prazo dia 10: vence 10/12, no mesmo mês (antes ia pra 10/01)');
  t.ok(prazos.dia26 === '2026-12-10', 'gasto dia 26 com prazo dia 10: vence no dia 10 do mês seguinte (10/12), como antes');
  t.ok(prazos.dia10 === '2026-12-10', 'gasto no próprio dia 10: vence no mesmo dia');
  t.ok(prazos.dia15pix === '2027-01-10', 'fora do cartão a regra é a mesma de sempre (gasto dia 15 → dia 10 do mês seguinte)');
  t.ok(prazos.semPessoa === '', 'gasto fixo sem pessoa não tem prazo');

  // os dois fixos de verdade, num cenário que vale em qualquer dia do mês:
  // o da Ana cai no dia 2 e o do Bernardo no dia 26
  await p.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('meu_financeiro_tutorial_visto_v1', '1');
    contas = [{ id: 'c1', nome: 'Itaú', temCredito: true, diaFechamento: 1, diaVencimento: 10 }, { id: 'c2', nome: 'PicPay', temCredito: false }];
    salvarContas();
    const ini = __mes(-2, 1);
    fixos = [
      { id: 'fA', descricao: 'Academia - Ana', valor: '99,90', conta: 'Itaú', diaVencimento: 2, categoria: 'Empréstimo', formaModo: 'Crédito Parcelado',
        dataInicio: ini, emprestimoPara: 'Ana', diaCobranca: 10 },
      { id: 'fB', descricao: 'Academia - Bernardo', valor: '149,90', conta: 'Itaú', diaVencimento: 26, categoria: 'Empréstimo', formaModo: 'Crédito Parcelado',
        dataInicio: ini, emprestimoPara: 'Bernardo', diaCobranca: 10 }
    ];
    salvarFixos();
    lancamentos = [];
    salvarLocalStorage();
  });
  await t.recarregar(p);
  const gerado = await p.evaluate(() => {
    const doMes = (fid, k) => lancamentos.find(l => l.fixoId === fid && l.data.slice(0, 7) === __chaveMes(k));
    const a = doMes('fA', 0), b = doMes('fB', -1);
    return { a: a && a.emprestimoVence, aEsperado: __mes(0, 10), b: b && b.emprestimoVence, bEsperado: __mes(0, 10) };
  });
  t.ok(gerado.a === gerado.aEsperado, 'o gerador cria a Academia da Ana (dia 2) com prazo dia 10 do MESMO mês: ' + gerado.a);
  t.ok(gerado.b === gerado.bEsperado, 'a do Bernardo do mês passado (dia 26) vence dia 10 deste mês: ' + gerado.b);

  // prazo gravado pela regra antiga (mês da fatura) é refeito ao abrir o app;
  // o que você adiou na mão fica como está
  await p.evaluate(() => {
    const a = lancamentos.find(l => l.fixoId === 'fA' && l.data.slice(0, 7) === __chaveMes(0));
    a.emprestimoVence = __mes(1, 10);
    const a2 = lancamentos.find(l => l.fixoId === 'fA' && l.data.slice(0, 7) === __chaveMes(1));
    a2.emprestimoVence = __mes(3, 10); a2.adiamentos = 1;
    salvarLocalStorage();
  });
  await t.recarregar(p);
  const migrado = await p.evaluate(() => {
    const a = lancamentos.find(l => l.fixoId === 'fA' && l.data.slice(0, 7) === __chaveMes(0));
    const a2 = lancamentos.find(l => l.fixoId === 'fA' && l.data.slice(0, 7) === __chaveMes(1));
    return { a: a.emprestimoVence === __mes(0, 10), a2: a2.emprestimoVence === __mes(3, 10) };
  });
  t.ok(migrado.a, 'prazo gravado pela regra antiga (dia 10 do mês seguinte) volta pro dia 10 do mês do gasto');
  t.ok(migrado.a2, 'prazo adiado na mão não é mexido');

  const aparece = await p.evaluate(() => {
    const base = { tipo: 'despesa', conta: 'Itaú', formaModo: 'Crédito Parcelado', categoria: 'Empréstimo', numParcelas: '1' };
    lancamentos.push(Object.assign({}, base, { id: novoIdLancamento(), descricao: 'Clube', valor: '50,00', data: __dia(2), fixoId: 'fz',
      emprestimoPara: 'Carlos', emprestimoVence: __dia(6), emprestimoQuitado: false }));
    const antes = cobrancasAbertas().some(c => c.nome === 'Carlos');
    lancamentos[lancamentos.length - 1].data = __dia(0);
    const depois = cobrancasAbertas().some(c => c.nome === 'Carlos');
    lancamentos.pop();
    return { antes, depois };
  });
  t.ok(!aparece.antes && aparece.depois, 'no cartão a cobrança só entra no quadro no dia do gasto, nem que o prazo esteja a 6 dias');

  await p.evaluate(() => { abrirFormFixo('fA'); });
  const dica = await p.evaluate(() => __texto('#dicaFechamentoFixo'));
  t.ok(/conforme o fechamento \(dia 1\)/.test(dica) && !/dia 3/.test(dica), 'a dica do gasto fixo diz o fechamento do cartão escolhido (dia 1), não mais "dia 3" fixo');
  await p.evaluate(() => fecharModal('modalFixo'));

  t.secao('CONCILIAÇÃO: O ARQUIVO FICA GUARDADO E DÁ PRA "NÃO INCLUIR"');
  const PDF = await gerarPdf(p.context(), path.join(FOTOS, 'fatura-itau-ficticia-24.pdf'));
  const L = (id, descricao, valor, data, extra) => Object.assign({ id, tipo: 'despesa', descricao, valor, data, conta: 'Itaú',
    formaModo: 'Crédito à Vista', numParcelas: '1', categoria: 'Outros' }, extra || {});
  const cenario = async () => {
    await p.evaluate(() => localStorage.clear());
    await t.recarregar(p);
    await p.evaluate(l => __semear({
      contas: [{ id: 'c1', nome: 'Itaú', temCredito: true, diaFechamento: 3, diaVencimento: 10 }, { id: 'c2', nome: 'PicPay', temCredito: false }],
      lancamentos: l
    }), [L(1, 'Mercado', '300,00', '2026-09-05'), L(2, 'Farmácia', '54,95', '2026-09-08'), L(3, 'Presente', '66,66', '2026-09-12'),
      L(4, 'Loja X (3/10)', '150,00', '2026-09-20', { formaModo: 'Crédito Parcelado', grupoId: 'g1', numParcelas: '10' }),
      L(5, 'Uber', '18,00', '2026-09-30'), L(6, 'Streaming', '57,80', '2026-09-15', { fixoId: 'fxS', formaModo: 'Crédito Parcelado' })]);
    await t.recarregar(p);
  };
  const importarPdf = async () => {
    await p.evaluate(() => abrirConciliacaoFatura('Itaú', 9, 2026));
    await p.setInputFiles('#arquivoConciliacao', PDF);
    await p.waitForFunction(() => !!revisaoPdf, null, { timeout: 30000 });
    await p.click('#btnUsarRevisaoPdf');
  };
  const reg = () => p.evaluate(() => conciliacoes[chaveFatura('Itaú', 9, 2026)] || null);
  await cenario();
  await importarPdf();
  const guardado = await reg();
  t.ok(guardado && guardado.arquivo && guardado.arquivo.origem === 'pdf' && guardado.arquivo.linhas.length === 15,
    'as linhas do PDF ficam guardadas na conciliação da fatura (14 + o pagamento)');
  await p.evaluate(() => { const b = conciliacaoAtual.soNoBanco.find(x => /ESTORNO TARIFA/.test(x.desc)); naoIncluirLinhaBanco(b.id, true); });
  const sug = await p.evaluate(() => __texto('#sugestoesConciliacao'));
  t.ok(/8 só no banco/.test(sug) && /1 que você não incluiu/.test(sug) && /VOCÊ DECIDIU NÃO INCLUIR ESTORNO TARIFA/i.test(sug),
    '"não incluir" tira a linha do "Só no banco" e mostra em "Você decidiu não incluir"');
  t.ok((await reg()).naoIncluir.length === 1, 'e fica guardado');
  await p.evaluate(() => fecharConciliacaoFatura());
  await p.evaluate(() => abrirConciliacaoFatura('Itaú', 9, 2026));
  const reaberta = await p.evaluate(() => ({ banco: conciliacaoAtual.banco.length, sug: __texto('#sugestoesConciliacao') }));
  t.ok(reaberta.banco === 15 && /Fatura em PDF: 14 itens/.test(reaberta.sug) && /8 só no banco/.test(reaberta.sug),
    'reabrir a conciliação não pede o arquivo de novo: as linhas e o "não incluir" voltam');
  await p.evaluate(() => { const b = conciliacaoAtual.soNoBanco.find(x => /ESTORNO TARIFA/.test(x.desc)); naoIncluirLinhaBanco(b.id, false); });
  t.ok(!(await reg()).naoIncluir && /9 só no banco/.test(await p.evaluate(() => __texto('#sugestoesConciliacao'))), '"voltar" põe a linha de novo no "Só no banco"');
  await p.evaluate(() => { const b = conciliacaoAtual.soNoBanco.find(x => /ESTORNO TARIFA/.test(x.desc)); naoIncluirLinhaBanco(b.id, true); fecharConciliacaoFatura(); });

  t.secao('FECHAMENTO: OS DOIS BLOCOS, ANTES DE CONFIRMAR');
  const pagar = (valor) => p.evaluate(v => {
    abrirPagarFatura('Itaú', 9, 2026);
    document.getElementById('faturaValorCobrado').value = v;
    previewAjusteFatura();
    return __texto('#blocosFechamentoFatura');
  }, valor);
  const previa = await pagar('R$ 945,84');
  t.ok(/De onde vem a diferença · da fatura em PDF/.test(previa), 'ao fechar com diferença, a janela de pagar mostra "De onde vem a diferença"');
  t.ok(/Cobrado no banco, não lançado no app 8 itens · R\$ 365,93/.test(previa), 'bloco 1: 8 linhas só no banco, R$ 365,93 (sem a que você não incluiu)');
  t.ok(/Lançado no app, não veio na fatura 1 item · R\$ 57,80 Streaming 15\/09 Essa cobrança não veio este mês — confira se a assinatura acabou/.test(previa),
    'bloco 2: o Streaming (gasto fixo) que não veio, com o aviso da assinatura');
  t.ok(/1 item com valor diferente: Uber \(R\$ 18,00 aqui, R\$ 18,30 no banco\)/.test(previa), 'e o que bateu com valor diferente aparece embaixo');
  t.ok(!/ESTORNO TARIFA/.test(previa), 'a linha que você não incluiu fica de fora');
  const parcial = await p.evaluate(() => {
    setModoPagamentoFatura('parcial');
    document.getElementById('faturaValorPago').value = 'R$ 100,00';
    previewAjusteFatura();
    const t = __texto('#blocosFechamentoFatura');
    setModoPagamentoFatura('total');
    return t;
  });
  t.ok(parcial === '', 'pagamento de uma parte (a fatura não fecha): sem blocos');
  await p.evaluate(() => { document.querySelector('input[name="comoDiferencaFatura"][value="ajuste"]').checked = true; confirmarPagarFatura(); });
  const fechado = await p.evaluate(() => {
    const pg = faturasPagas[chaveFatura('Itaú', 9, 2026)];
    const aj = lancamentos.find(l => l.ajusteFatura);
    return { banco: pg.blocos.soNoBanco.length, app: pg.blocos.soNoApp.map(x => x.desc + (x.fixo ? ' (fixo)' : '')), aprox: pg.blocos.aproximados.length,
      origem: pg.blocos.origem, em: pg.blocos.em, aj: aj && aj.valor, n: lancamentos.length };
  });
  t.ok(fechado.banco === 8 && fechado.app.join() === 'Streaming (fixo)' && fechado.aprox === 1 && fechado.origem === 'pdf',
    'confirmado, os dois blocos ficam guardados no registro do fechamento (não é só a tela da hora)');
  t.ok(fechado.aj === '298,43' && fechado.n === 7, 'a diferença foi pra um ajuste de R$ 298,43, como você escolheu; nenhuma linha do banco foi lançada sozinha');

  t.secao('DEPOIS: O CARD DA FATURA MOSTRA, E DÁ PRA LANÇAR DALI');
  await t.recarregar(p);
  await p.evaluate(() => irParaFatura(9, 2026, true));
  const card = await p.evaluate(() => { const b = document.querySelector('[data-blocos]'); return b ? b.parentElement.innerText.replace(/\s+/g, ' ') : ''; });
  t.ok(/📋 De onde veio a diferença: 8 só no banco · 1 não veio na fatura/.test(card), 'depois de recarregar, o card diz "📋 De onde veio a diferença: 8 só no banco · 1 não veio na fatura"');
  await p.evaluate(() => document.querySelector('[data-blocos]').click());
  const resumo = await p.evaluate(() => ({ aberto: !document.getElementById('modalBlocosFatura').classList.contains('escondido'),
    intro: __texto('#introBlocosFatura'), botoes: document.querySelectorAll('[data-lancar-bloco]').length }));
  t.ok(resumo.aberto && /Guardado no fechamento de .*a partir da fatura em PDF/.test(resumo.intro) && /foi pra um ajuste; o que você lançar daqui sai dele/.test(resumo.intro),
    '"ver" abre o resumo guardado, dizendo de quando é e o que acontece com o ajuste');
  t.ok(resumo.botoes === 8, 'cada linha só no banco tem o seu "lançar"');
  await p.evaluate(() => { const k = faturasPagas[chaveFatura('Itaú', 9, 2026)].blocos.soNoBanco.findIndex(x => /ASSINATURA/.test(x.desc)); window.__k = k; });
  const k = await p.evaluate(() => window.__k);
  await p.click(`[data-lancar-bloco="${k}"]`);
  const form = await p.evaluate(k => __texto('#formBloco' + k), k);
  t.ok(/Compra de R\$ 19,90 na fatura de outubro do Itaú, já conferido\. O ajuste desta fatura passa de R\$ 298,43 pra R\$ 278,53/.test(form),
    '"lançar" abre ali mesmo descrição e categoria, e avisa que o ajuste passa de R$ 298,43 pra R$ 278,53');
  await t.foto(p, '24-resumo-da-diferenca.png', '#modalBlocosFatura .modal-content');
  await p.evaluate(() => { document.getElementById('blocoDesc').value = 'Assinatura de música'; document.getElementById('blocoCategoria').value = 'Lazer'; });
  await p.click(`#formBloco${k} .btn-salvar`);
  const lancou = await p.evaluate(() => {
    const l = lancamentos.find(x => x.descricao === 'Assinatura de música');
    const aj = lancamentos.find(x => x.ajusteFatura);
    const pg = faturasPagas[chaveFatura('Itaú', 9, 2026)];
    return { l: l && [l.tipo, l.valor, l.data, l.categoria, l.conta, !!l.origemBanco].join(' '), aj: aj && aj.valor, dif: pg.diferenca.valor,
      total: Math.round(totalFaturaConta('Itaú', 9, 2026) * 100) / 100, conferido: conciliacoes[chaveFatura('Itaú', 9, 2026)].ok.includes('l:' + (l && l.id)),
      linha: __texto('#corpoBlocosFatura'), botoes: document.querySelectorAll('[data-lancar-bloco]').length };
  });
  t.ok(lancou.l === 'despesa 19,90 2026-09-18 Lazer Itaú true', 'vira lançamento na fatura, com a data do banco e a categoria escolhida: ' + lancou.l);
  t.ok(lancou.aj === '278,53' && lancou.dif === 278.53 && lancou.total === 945.84,
    'o ajuste diminui no mesmo valor (R$ 278,53) e a fatura continua igual à do banco (R$ 945,84)');
  t.ok(lancou.conferido, 'e já entra conferido');
  t.ok(/Assinatura|ASSINATURA NOVA 18\/09 · ✓ lançado/.test(lancou.linha) && lancou.botoes === 7, 'a linha fica "✓ lançado", sem botão');
  // estorno do banco: o ajuste cresce, porque o crédito abate a fatura
  await p.evaluate(() => { const k = faturasPagas[chaveFatura('Itaú', 9, 2026)].blocos.soNoBanco.findIndex(x => /CANCELAMENTO/.test(x.desc));
    abrirLancarDoBloco(k); confirmarLancarDoBloco(k); });
  const estorno = await p.evaluate(() => ({ l: lancamentos.find(x => x.descricao === 'CANCELAMENTO DE COMPRA'), aj: lancamentos.find(x => x.ajusteFatura).valor,
    total: Math.round(totalFaturaConta('Itaú', 9, 2026) * 100) / 100 }));
  t.ok(estorno.l && estorno.l.tipo === 'receita' && estorno.l.valor === '12,74' && estorno.aj === '291,27' && estorno.total === 945.84,
    'crédito do banco vira estorno; o ajuste passa a R$ 291,27 e a fatura segue em R$ 945,84');
  await p.evaluate(() => fecharBlocosFatura());

  t.secao('AJUSTE QUE ZERA, DIFERENÇA LEVADA E A CONCILIAR');
  // diferença pequena, explicada inteira por uma linha: o ajuste some
  await cenario();
  await importarPdf();
  await p.evaluate(() => fecharConciliacaoFatura());
  await p.evaluate(() => {
    const chave = chaveFatura('Itaú', 9, 2026);
    abrirPagarFatura('Itaú', 9, 2026);
    document.getElementById('faturaValorCobrado').value = 'R$ 667,31';   // app 647,41 + a assinatura de 19,90
    previewAjusteFatura();
    document.querySelector('input[name="comoDiferencaFatura"][value="ajuste"]').checked = true;
    confirmarPagarFatura();
    abrirBlocosFatura('Itaú', 9, 2026);
    const k = faturasPagas[chave].blocos.soNoBanco.findIndex(x => /ASSINATURA/.test(x.desc));
    abrirLancarDoBloco(k);
    window.__nota = __texto('#formBloco' + k);
    confirmarLancarDoBloco(k);
    fecharBlocosFatura();
  });
  const zerou = await p.evaluate(() => ({ nota: window.__nota, aj: lancamentos.some(l => l.ajusteFatura), dif: faturasPagas[chaveFatura('Itaú', 9, 2026)].diferenca,
    total: Math.round(totalFaturaConta('Itaú', 9, 2026) * 100) / 100 }));
  t.ok(/O ajuste de R\$ 19,90 desta fatura deixa de existir/.test(zerou.nota) && !zerou.aj && zerou.dif.valor === 0 && !zerou.dif.ajusteId && zerou.total === 667.31,
    'quando a linha explica o ajuste inteiro, ele deixa de existir (e o formulário avisa antes)');

  // levada pra fatura seguinte: o que é lançado sai da diferença levada
  await cenario();
  await importarPdf();
  await p.evaluate(() => fecharConciliacaoFatura());
  const levada = await p.evaluate(() => {
    const chave = chaveFatura('Itaú', 9, 2026);
    abrirPagarFatura('Itaú', 9, 2026);
    document.getElementById('faturaValorCobrado').value = 'R$ 945,84';
    previewAjusteFatura();
    document.querySelector('input[name="comoDiferencaFatura"][value="proxima"]').checked = true;
    confirmarPagarFatura();
    const antes = itensTrazidosParaFatura('Itaú', 10, 2026).map(i => i.valor);
    abrirBlocosFatura('Itaú', 9, 2026);
    const intro = __texto('#introBlocosFatura');
    const k = faturasPagas[chave].blocos.soNoBanco.findIndex(x => /POSTO/.test(x.desc));
    abrirLancarDoBloco(k); confirmarLancarDoBloco(k); fecharBlocosFatura();
    return { antes, depois: itensTrazidosParaFatura('Itaú', 10, 2026).map(i => i.valor), intro };
  });
  t.ok(/foi pra fatura seguinte; o que você lançar daqui sai dela/.test(levada.intro) && levada.antes[0] === -298.43 && levada.depois[0] === -178.43,
    'diferença levada pra fatura seguinte: lançar o posto (R$ 120) tira R$ 120 do que foi levado');

  // a conciliar: o número é vivo, e o lançado já desconta
  await cenario();
  await importarPdf();
  await p.evaluate(() => fecharConciliacaoFatura());
  const aConciliar = await p.evaluate(() => {
    const chave = chaveFatura('Itaú', 9, 2026);
    abrirPagarFatura('Itaú', 9, 2026);
    document.getElementById('faturaValorCobrado').value = 'R$ 945,84';
    previewAjusteFatura();
    document.querySelector('input[name="comoDiferencaFatura"][value="conciliar"]').checked = true;
    confirmarPagarFatura();
    fecharConciliacaoFatura();
    const falta = () => Math.round((estadoFatura('Itaú', 9, 2026).cobrado - totalFaturaConta('Itaú', 9, 2026)) * 100) / 100;
    const antes = falta();
    abrirBlocosFatura('Itaú', 9, 2026);
    const intro = __texto('#introBlocosFatura');
    const k = faturasPagas[chave].blocos.soNoBanco.findIndex(x => /PADARIA/.test(x.desc));
    abrirLancarDoBloco(k); confirmarLancarDoBloco(k); fecharBlocosFatura();
    return { antes, depois: falta(), intro };
  });
  t.ok(/ficou a conciliar: cada item lançado daqui desconta dela/.test(aConciliar.intro) && aConciliar.antes === 298.43 && aConciliar.depois === 274.98,
    '"deixar a conciliar": lançar a padaria (R$ 23,45) desconta do que falta conciliar');

  t.secao('SEM ARQUIVO, E TIRAR O ARQUIVO');
  await cenario();
  const semArquivo = await pagar('R$ 945,84');
  t.ok(/importe a fatura do banco \(PDF, CSV ou OFX\) na conciliação antes de fechar/.test(semArquivo), 'sem arquivo do banco: a janela de pagar sugere importar, em vez de inventar blocos');
  await p.evaluate(() => { document.querySelector('input[name="comoDiferencaFatura"][value="ajuste"]').checked = true; confirmarPagarFatura(); });
  t.ok(await p.evaluate(() => !faturasPagas[chaveFatura('Itaú', 9, 2026)].blocos), 'e o fechamento não guarda blocos');
  const bateu = await p.evaluate(() => { desfazerPagamentoFatura('Itaú', 9, 2026); lancamentos = lancamentos.filter(l => !l.ajusteFatura); salvarLocalStorage();
    abrirPagarFatura('Itaú', 9, 2026); document.getElementById('faturaValorCobrado').value = 'R$ 647,41'; previewAjusteFatura();
    const t = __texto('#blocosFechamentoFatura'); fecharModal('modalPagarFatura'); return t; });
  t.ok(bateu === '', 'sem arquivo e sem diferença: nada a mostrar');

  await importarPdf();
  await p.evaluate(() => tirarArquivoConciliacao());
  const tirado = await p.evaluate(() => ({ reg: conciliacoes[chaveFatura('Itaú', 9, 2026)], banco: conciliacaoAtual.banco.length, sug: __texto('#sugestoesConciliacao') }));
  t.ok(!tirado.reg.arquivo && !tirado.reg.naoIncluir && tirado.reg.ok.length === 4 && tirado.banco === 0 && tirado.sug === '',
    '"tirar o arquivo" apaga as linhas guardadas; o que estava conferido continua');
  await p.evaluate(() => fecharConciliacaoFatura());
  const noBackup = await p.evaluate(async () => {
    abrirConciliacaoFatura('Itaú', 9, 2026);
    fecharConciliacaoFatura();
    const dados = JSON.parse(await montarBackup([]).blob.text());
    return { tem: 'conciliacoes' in dados, faturasPagas: 'faturasPagas' in dados };
  });
  t.ok(noBackup.tem && noBackup.faturasPagas, 'a conciliação (com o arquivo guardado) e o fechamento (com os blocos) vão junto no backup');
});
