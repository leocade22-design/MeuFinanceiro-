/* FATURA DO ITAÚ EM PDF NA CONCILIAÇÃO
   O Itaú só entrega a fatura do cartão em PDF. A conciliação passa a ler o
   PDF aqui no aparelho (pdf.js em vendor/pdfjs, sem servidor), mostra uma
   tela de revisão com a soma das linhas contra o "Total desta fatura", deixa
   corrigir, tirar e pôr linha, e só no "Usar na conciliação" as linhas entram
   no mesmo motor do CSV/OFX. O que bate com segurança já fica conferido; o
   valor parecido continua só sugestão; nada vira lançamento sozinho.

   O PDF é a fatura fictícia de testes/fatura-itau-ficticia.js, no layout real
   do Itaú (a fatura de verdade tem dados pessoais e fica fora do repositório). */
const path = require('path');
const fs = require('fs');
const { iniciar, RAIZ, FOTOS } = require('./ajuda');
const { gerarPdf, htmlDaFatura, TOTAL } = require('./fatura-itau-ficticia');

iniciar('23 · fatura do Itaú em PDF', async t => {
  const p = await t.abrir();
  fs.mkdirSync(FOTOS, { recursive: true });
  const PDF = await gerarPdf(p.context(), path.join(FOTOS, 'fatura-itau-ficticia.pdf'));
  const OUTRO = await gerarPdf(p.context(), path.join(FOTOS, 'fatura-outro-banco.pdf'), { banco: 'Banco Qualquer' });
  const SEM_TEXTO = await gerarPdf(p.context(), path.join(FOTOS, 'pdf-sem-texto.pdf'),
    { html: '<!doctype html><html><body style="margin:0"><svg width="400" height="300"><rect x="20" y="20" width="300" height="200" fill="#ccc"/></svg></body></html>' });

  const CONTAS = [
    { id: 'c1', nome: 'Itaú', temCredito: true, diaFechamento: 3, diaVencimento: 10 },
    { id: 'c2', nome: 'PicPay', temCredito: false }
  ];
  // o que está no app: 4 batem com o PDF (uma é parcela, com a data da parcela),
  // a corrida foi lançada com R$ 18,00 e o banco cobrou R$ 18,30, e o streaming
  // o banco não cobrou
  const L = (id, descricao, valor, data, extra) => Object.assign({ id, tipo: 'despesa', descricao, valor, data, conta: 'Itaú',
    formaModo: 'Crédito à Vista', numParcelas: '1', categoria: 'Outros' }, extra || {});
  const LANCAMENTOS = [
    L(1, 'Mercado', '300,00', '2026-09-05', { categoria: 'Alimentação' }),
    L(2, 'Farmácia', '54,95', '2026-09-08', { categoria: 'Saúde' }),
    L(3, 'Presente', '66,66', '2026-09-12'),
    L(4, 'Loja X (3/10)', '150,00', '2026-09-20', { formaModo: 'Crédito Parcelado', grupoId: 'g1', numParcelas: '10' }),
    L(5, 'Uber', '18,00', '2026-09-30', { categoria: 'Transporte' }),
    L(6, 'Streaming', '57,80', '2026-09-15', { categoria: 'Lazer' })
  ];
  const cenario = async () => {
    await p.evaluate(() => localStorage.clear());
    await t.recarregar(p);
    await p.evaluate(([contas, lancamentos]) => __semear({ contas, lancamentos }), [CONTAS, LANCAMENTOS]);
    await t.recarregar(p);
  };
  // abre a conciliação da fatura de outubro/2026 (ou outra) e escolhe o arquivo
  const importar = async (arquivo, mes = 9) => {
    await p.evaluate(m => { window.__ultimoAviso = null; abrirConciliacaoFatura('Itaú', m, 2026); }, mes);
    await p.setInputFiles('#arquivoConciliacao', arquivo);
    await p.waitForFunction(() => !!revisaoPdf || !!window.__ultimoAviso, null, { timeout: 30000 });
  };
  const resumo = () => p.evaluate(() => __texto('#resumoRevisaoPdf'));

  t.secao('O BOTÃO ACEITA PDF, E O LEITOR É LOCAL');
  await cenario();
  const base = await p.evaluate(() => ({
    botao: [...document.querySelectorAll('#modalConciliarFatura .btn-mini')].map(b => b.textContent.trim()),
    aceita: document.getElementById('arquivoConciliacao').accept,
    pdfjsAntes: !!window.pdfjsLib
  }));
  t.ok(base.botao.includes('Importar PDF/CSV/OFX'), 'o botão da conciliação passa a ser "Importar PDF/CSV/OFX"');
  t.ok(/\.pdf/.test(base.aceita) && /\.csv/.test(base.aceita) && /\.ofx/.test(base.aceita), 'o arquivo aceito: PDF, CSV e OFX');
  t.ok(!base.pdfjsAntes, 'o leitor de PDF não é carregado à toa: só quando alguém escolhe um PDF');
  const sw = fs.readFileSync(path.join(RAIZ, 'sw.js'), 'utf8');
  t.ok(fs.existsSync(path.join(RAIZ, 'vendor/pdfjs/pdf.min.js')) && fs.existsSync(path.join(RAIZ, 'vendor/pdfjs/pdf.worker.min.js'))
    && fs.existsSync(path.join(RAIZ, 'vendor/pdfjs/LICENSE')), 'o pdf.js mora no próprio app (vendor/pdfjs), com a licença');
  t.ok(/CACHE_PDFJS/.test(sw) && /n !== CACHE_NAME && n !== CACHE_PDFJS/.test(sw) && /vendor\/pdfjs\/pdf\.worker\.min\.js/.test(sw),
    'o service worker guarda o pdf.js num cache que não é apagado a cada versão (funciona offline)');
  const pedidos = [];
  p.on('request', r => pedidos.push(r.url()));

  t.secao('TELA DE REVISÃO: O QUE FOI LIDO, E A SOMA CONTRA O TOTAL');
  await importar(PDF);
  const rev = await p.evaluate(() => ({
    aberta: !document.getElementById('modalRevisaoPdf').classList.contains('escondido'),
    titulo: document.getElementById('tituloRevisaoPdf').textContent,
    linhas: revisaoPdf.linhas.map(l => l.data + ' ' + l.desc + ' ' + l.valor),
    secoes: [...document.querySelectorAll('#listaRevisaoPdf .titulo-secao-pdf')].map(x => x.textContent),
    btn: __texto('#btnUsarRevisaoPdf'),
    lancamentos: lancamentos.length,
    pdfjs: !!window.pdfjsLib
  }));
  const txt = await resumo();
  t.ok(rev.aberta && /Itaú/.test(rev.titulo), 'o PDF abre a tela de revisão, por cima da conciliação');
  t.ok(rev.pdfjs, 'o pdf.js foi carregado na hora');
  t.ok(pedidos.every(u => u.startsWith(t.BASE)), 'nada sai do aparelho: todo pedido foi pro próprio app (' + pedidos.length + ' pedidos)');
  t.ok(rev.linhas.length === 14, '14 linhas lidas (10 compras e saques, 1 internacional, o IOF, 1 de produtos e os encargos): ' + rev.linhas.length);
  t.ok(rev.linhas.includes('2026-09-05 MERCADO EXEMPLO 300'), 'cada linha com data, descrição e valor (05/09 MERCADO EXEMPLO R$ 300,00)');
  t.ok(rev.linhas.includes('2026-05-20 LOJA X 03/10 150'), 'a parcela fica com a data da compra e o número da parcela na descrição (o "03/10" não vira data)');
  t.ok(rev.linhas.includes('2026-09-22 CANCELAMENTO DE COMPRA -12.74') && rev.linhas.includes('2026-09-26 ESTORNO TARIFA -10'),
    'cancelamento e estorno vêm negativos (abatem a fatura)');
  t.ok(rev.linhas.includes('2026-09-24 SHOPIFY* 123456DUBLI 118.18') && rev.linhas.includes('2026-09-24 Repasse de IOF (compras internacionais) 4.14'),
    'a compra internacional entra pelo valor em R$, e o repasse de IOF vira uma linha');
  t.ok(rev.linhas.includes('2026-10-03 Encargos da fatura (juros e IOF de financiamento) 3.1'), 'os encargos do resumo entram como uma linha, na data da emissão');
  t.ok(!rev.linhas.some(l => /PAGAMENTO/.test(l)) && !rev.linhas.some(l => /0[45]\/10/.test(l)),
    'o pagamento da fatura anterior e as parcelas das próximas faturas não estão nas linhas');
  t.ok(/Total desta fatura \(no PDF\) R\$ 945,84/.test(txt) && /Soma das 14 linhas abaixo R\$ 945,84/.test(txt) && /✓ A soma bate com o total do PDF/.test(txt),
    'a soma das linhas (R$ 945,84) bate com o "Total desta fatura": a prova de que nada foi lido errado');
  t.ok(/o pagamento da fatura anterior \(R\$ 1\.500,00\) e 2 parcelas que são das próximas faturas/.test(txt),
    'diz o que ficou de fora: o pagamento de R$ 1.500,00 e 2 parcelas das próximas faturas');
  t.ok(/Vencimento no PDF: 10\/10\/2026/.test(txt) && !/parece ser da fatura/.test(txt), 'mostra o vencimento, e não reclama do mês (é a fatura de outubro mesmo)');
  t.ok(rev.secoes.join('|') === 'Compras e saques|Internacionais|Produtos e serviços|Encargos', 'as linhas vêm separadas pelas seções da fatura');
  t.ok(rev.btn === 'Usar as 14 linhas na conciliação', 'o botão diz quantas linhas vão: "Usar as 14 linhas na conciliação"');
  t.ok(rev.lancamentos === LANCAMENTOS.length, 'ler o PDF não lança nada');
  await t.foto(p, '23-revisao-pdf.png');

  t.secao('CORRIGIR ANTES DE USAR: TIRAR, PÔR DE VOLTA, EDITAR, PÔR LINHA');
  const k = await p.evaluate(() => revisaoPdf.linhas.findIndex(l => /ASSINATURA NOVA/.test(l.desc)));
  await p.click(`[data-tirar-pdf="${k}"]`);
  const tirada = await p.evaluate(k => ({ txt: __texto('#resumoRevisaoPdf'), cls: document.querySelectorAll('.linha-revisao-pdf')[k].className, btn: __texto('#btnUsarRevisaoPdf') }), k);
  t.ok(/A soma está R\$ 19,90 abaixo do total do PDF/.test(tirada.txt) && /tirada/.test(tirada.cls) && /13 linhas/.test(tirada.btn),
    'o × tira a linha da conta (riscada): a soma fica R$ 19,90 abaixo e o botão passa a 13 linhas');
  await p.click(`[data-tirar-pdf="${k}"]`);
  t.ok(/✓ A soma bate/.test(await resumo()), 'o ↺ põe de volta, e a soma bate de novo');

  await p.click(`[data-editar-pdf="${k}"]`);
  const editor = await p.evaluate(() => ({ data: document.getElementById('revPdfData').value, valor: document.getElementById('revPdfValor').value,
    desc: document.getElementById('revPdfDesc').value, credito: document.getElementById('revPdfCredito').checked, travado: document.getElementById('btnUsarRevisaoPdf').disabled }));
  t.ok(editor.data === '2026-09-18' && editor.valor === 'R$ 19,90' && editor.desc === 'ASSINATURA NOVA' && !editor.credito,
    'tocar na linha abre data, valor e descrição como foram lidos');
  t.ok(editor.travado, 'com uma linha aberta, o "Usar" espera você salvar ou cancelar');
  await p.evaluate(() => { document.getElementById('revPdfValor').value = 'R$ 9,90'; document.getElementById('revPdfDesc').value = 'ASSINATURA CORRIGIDA'; });
  await p.click('text=Salvar linha');
  const editada = await p.evaluate(k => ({ txt: __texto('#resumoRevisaoPdf'), linha: __texto(`.linha-revisao-pdf:nth-of-type(1)`), l: revisaoPdf.linhas[k] }), k);
  t.ok(editada.l.valor === 9.9 && editada.l.desc === 'ASSINATURA CORRIGIDA' && editada.l.editada, 'salvar troca a linha e marca como corrigida');
  t.ok(/R\$ 10,00 abaixo do total/.test(editada.txt), 'e a soma mostra na hora que agora falta R$ 10,00');
  await p.click(`[data-editar-pdf="${k}"]`);
  await p.evaluate(() => { document.getElementById('revPdfValor').value = 'R$ 19,90'; document.getElementById('revPdfDesc').value = 'ASSINATURA NOVA'; });
  await p.click('text=Salvar linha');
  t.ok(/✓ A soma bate/.test(await resumo()), 'voltando o valor certo, bate de novo');

  // crédito: o mesmo campo, com a caixinha
  const kc = await p.evaluate(() => revisaoPdf.linhas.findIndex(l => /CANCELAMENTO/.test(l.desc)));
  await p.click(`[data-editar-pdf="${kc}"]`);
  t.ok(await p.evaluate(() => document.getElementById('revPdfCredito').checked && document.getElementById('revPdfValor').value === 'R$ 12,74'),
    'na linha de cancelamento a caixinha "É crédito" já vem marcada, com o valor sem sinal');
  await p.click('.editor-linha-pdf .btn-cancelar');
  t.ok(await p.evaluate(() => revisaoPdf.editando === -1 && revisaoPdf.linhas.find(l => /CANCELAMENTO/.test(l.desc)).valor === -12.74),
    'cancelar fecha sem mudar nada');

  await p.click('text=+ linha que faltou');
  const nova = await p.evaluate(() => ({ n: revisaoPdf.linhas.length, aberta: revisaoPdf.editando === revisaoPdf.linhas.length - 1 }));
  t.ok(nova.n === 15 && nova.aberta, '"+ linha que faltou" abre uma linha nova em branco');
  await p.click('text=Salvar linha');
  t.ok(await p.evaluate(() => window.__ultimoAviso === 'semDescricao' && revisaoPdf.editando >= 0), 'linha nova sem descrição não salva');
  await p.evaluate(() => fecharModal('modalAviso'));
  await p.evaluate(() => {
    document.getElementById('revPdfDesc').value = 'TARIFA AVULSA';
    document.getElementById('revPdfValor').value = 'R$ 5,00';
    document.getElementById('revPdfData').value = '2026-09-29';
  });
  await p.click('text=Salvar linha');
  const pos = await p.evaluate(() => ({ txt: __texto('#resumoRevisaoPdf'), secoes: [...document.querySelectorAll('#listaRevisaoPdf .titulo-secao-pdf')].map(x => x.textContent) }));
  t.ok(/R\$ 5,00 acima do total/.test(pos.txt) && pos.secoes.includes('Que você pôs'), 'a linha que você pôs entra na soma (R$ 5,00 acima) e aparece em "Que você pôs"');
  const kn = await p.evaluate(() => revisaoPdf.linhas.length - 1);
  await p.click(`[data-tirar-pdf="${kn}"]`);
  await p.click('text=+ linha que faltou');
  await p.click('.editor-linha-pdf .btn-cancelar');
  t.ok(await p.evaluate(() => revisaoPdf.linhas.length === 15), 'linha nova cancelada em branco some');
  t.ok(/✓ A soma bate/.test(await resumo()), 'tirada a linha extra, a soma bate de novo');

  t.secao('USAR NA CONCILIAÇÃO: O MESMO MOTOR DO CSV/OFX');
  await p.click('#btnUsarRevisaoPdf');
  await p.waitForTimeout(200);
  const usada = await p.evaluate(() => {
    const cc = conciliacaoAtual;
    const reg = conciliacoes[cc.chave] || {};
    return {
      revisao: !document.getElementById('modalRevisaoPdf').classList.contains('escondido'),
      total: document.getElementById('conciliarTotalBanco').value,
      banco: reg.banco,
      ok: (reg.ok || []).slice().sort(),
      pares: Object.fromEntries(Object.entries(cc.pares).map(([k, v]) => [k, v.tipo])),
      soNoBanco: cc.soNoBanco.map(b => b.desc),
      pagamentos: cc.banco.filter(b => b.pagamento).length,
      sug: __texto('#sugestoesConciliacao'),
      resumo: __texto('#resumoConciliacao'),
      streaming: __texto('#listaConciliacao .linha-conciliar.pendente'),
      lancamentos: lancamentos.length
    };
  });
  t.ok(!usada.revisao, 'a revisão fecha e volta pra conciliação');
  t.ok(usada.total === 'R$ 945,84' && usada.banco === '945,84', 'o total da fatura no banco vem do PDF (R$ 945,84)');
  t.ok(usada.pares['l:1'] === 'exato' && usada.pares['l:2'] === 'exato' && usada.pares['l:3'] === 'exato' && usada.pares['l:4'] === 'exato',
    'mercado, farmácia (um dia depois), presente e a parcela (data diferente) casam pelo mesmo motor do CSV/OFX');
  t.ok(usada.pares['l:5'] === 'aproximado', 'a corrida de R$ 18,00 contra R$ 18,30 é par aproximado');
  t.ok(usada.ok.join(',') === 'l:1,l:2,l:3,l:4', 'os 4 que batem com segurança já ficam conferidos; o aproximado e o streaming não');
  t.ok(/Fatura em PDF: 14 itens, R\$ 945,84/.test(usada.sug) && /fora o pagamento da fatura anterior/.test(usada.sug) && usada.pagamentos === 1,
    'o quadro diz "Fatura em PDF: 14 itens, R$ 945,84" (a linha tirada não vai), com o pagamento de fora');
  t.ok(/4 itens ficaram marcados como conferidos ao usar o PDF/.test(usada.sug), 'e avisa que 4 itens ficaram marcados (dá pra desmarcar)');
  t.ok(!/Marcar .* como conferido/.test(usada.sug), 'sem sobrar o botão de marcar os pares: já foram');
  t.ok(usada.soNoBanco.includes('ASSINATURA NOVA') && usada.soNoBanco.includes('ESTORNO TARIFA') && usada.soNoBanco.includes('Encargos da fatura (juros e IOF de financiamento)')
    && usada.soNoBanco.length === 9, 'o que só está no PDF fica em "Só no banco", com o "lançar" de sempre (9 linhas): ' + usada.soNoBanco.length);
  t.ok(/Streaming/.test(usada.streaming), 'o que só está no app fica em destaque na lista, como sempre');
  t.ok(usada.lancamentos === LANCAMENTOS.length, 'nada foi lançado: o "lançar" de cada linha continua sendo decisão sua');
  t.ok(/Falta conferir \(2\)/.test(usada.resumo), 'faltam 2 pra conferir (a corrida e o streaming)');
  await t.foto(p, '23-conciliacao-com-pdf.png');

  // desmarcar um conferido automático: é um item como outro qualquer
  await p.evaluate(() => marcarItemConciliado('l:3', false));
  t.ok(await p.evaluate(() => !conciliacoes[conciliacaoAtual.chave].ok.includes('l:3')), 'dá pra desmarcar um item que o PDF marcou');

  // lançar uma linha que só está no PDF: o formulário de sempre, com os dados da linha
  await p.evaluate(() => { const b = conciliacaoAtual.soNoBanco.find(x => x.desc === 'ASSINATURA NOVA'); lancarItemSoNoBanco(b.id); });
  const form = await p.evaluate(() => ({ aberto: !document.getElementById('formItemDoBanco').classList.contains('escondido'),
    desc: document.getElementById('itemBancoDesc').value, valor: document.getElementById('itemBancoValor').value, n: lancamentos.length }));
  t.ok(form.aberto && form.desc === 'ASSINATURA NOVA' && form.valor === 'R$ 19,90' && form.n === LANCAMENTOS.length,
    '"lançar" abre o formulário com a linha do PDF, e só lança quando você confirma');
  await p.evaluate(() => confirmarItemDoBanco());
  t.ok(await p.evaluate(n => lancamentos.length === n + 1 && lancamentos[0].descricao === 'ASSINATURA NOVA' && lancamentos[0].data === '2026-09-18', LANCAMENTOS.length),
    'confirmado, vira lançamento na fatura com a data do PDF (18/09)');
  await p.evaluate(() => fecharConciliacaoFatura());

  t.secao('TOTAL JÁ DIGITADO, MÊS ERRADO, E O CSV CONTINUA IGUAL');
  await cenario();
  await p.evaluate(() => {
    abrirConciliacaoFatura('Itaú', 9, 2026);
    document.getElementById('conciliarTotalBanco').value = 'R$ 900,00';
    salvarTotalBancoConciliacao();
  });
  await importar(PDF);
  const troca = await p.evaluate(() => ({ visivel: !document.getElementById('wrapTotalDoPdf').classList.contains('escondido'),
    rotulo: document.getElementById('rotuloTotalDoPdf').textContent, marcado: document.getElementById('chkTotalDoPdf').checked }));
  t.ok(troca.visivel && troca.marcado && /Trocar o total da conciliação \(R\$ 900,00\) pelo total desta fatura no PDF \(R\$ 945,84\)/.test(troca.rotulo),
    'com outro total já digitado, a revisão pergunta se troca pelo do PDF (marcado)');
  await p.evaluate(() => { document.getElementById('chkTotalDoPdf').checked = false; });
  await p.click('#btnUsarRevisaoPdf');
  t.ok(await p.evaluate(() => document.getElementById('conciliarTotalBanco').value === 'R$ 900,00'), 'desmarcado, o total digitado fica');
  await p.evaluate(() => fecharConciliacaoFatura());

  await importar(PDF, 10);
  t.ok(/parece ser da fatura de outubro, e você está conciliando a de novembro/.test(await resumo()),
    'PDF de outubro na conciliação de novembro: a revisão avisa que parece ser de outra fatura');
  await p.evaluate(() => fecharRevisaoPdf());
  t.ok(await p.evaluate(() => (conciliacaoAtual.banco || []).length === 0 && !conciliacoes[conciliacaoAtual.chave]),
    'cancelar a revisão não muda nada na conciliação');

  // CSV depois de um PDF: o quadro volta a dizer "Arquivo do banco"
  await cenario();
  await importar(PDF);
  await p.evaluate(() => fecharRevisaoPdf());
  await p.setInputFiles('#arquivoConciliacao', PDF);
  await p.waitForFunction(() => !!revisaoPdf, null, { timeout: 30000 });
  await p.click('#btnUsarRevisaoPdf');
  await p.evaluate(() => { conciliacoes = {}; salvarConciliacoes(); fecharConciliacaoFatura(); abrirConciliacaoFatura('Itaú', 9, 2026); });
  await p.setInputFiles('#arquivoConciliacao', { name: 'fatura.csv', mimeType: 'text/csv',
    buffer: Buffer.from('Data;Lançamento;Valor\n05/09/2026;MERCADO;300,00\n18/09/2026;ASSINATURA NOVA;19,90\n', 'utf8') });
  await p.waitForTimeout(300);
  const csv = await p.evaluate(() => ({ sug: __texto('#sugestoesConciliacao'), ok: (conciliacoes[conciliacaoAtual.chave] || {}).ok || [], rev: !document.getElementById('modalRevisaoPdf').classList.contains('escondido') }));
  t.ok(!csv.rev && /Arquivo do banco: 2 itens/.test(csv.sug) && /Marcar o par que bate como conferido/.test(csv.sug) && !/ao usar o PDF/.test(csv.sug),
    'o CSV continua como antes: sem tela de revisão, e o par que bate espera o "Marcar"');
  t.ok(csv.ok.length === 0, 'no CSV nada é marcado sozinho (como sempre foi)');
  await p.evaluate(() => fecharConciliacaoFatura());

  t.secao('PDF QUE NÃO É DO ITAÚ, OU SEM TEXTO');
  await importar(OUTRO);
  t.ok(await p.evaluate(() => window.__ultimoAviso === 'pdfNaoItau' && document.getElementById('modalRevisaoPdf').classList.contains('escondido')
    && /só o PDF da fatura do cartão Itaú/.test(__texto('#avisoDetalhe'))), 'PDF de outro banco: avisa que por enquanto é só o Itaú, e não abre a revisão');
  await p.evaluate(() => fecharModal('modalAviso'));
  await importar(SEM_TEXTO);
  t.ok(await p.evaluate(() => window.__ultimoAviso === 'pdfSemTexto'), 'PDF que é só imagem: avisa que não tem texto pra ler');
  await p.evaluate(() => fecharModal('modalAviso'));
  await p.setInputFiles('#arquivoConciliacao', { name: 'quebrado.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 isto não é um pdf de verdade') });
  await p.waitForFunction(() => !!window.__ultimoAviso && window.__ultimoAviso !== 'pdfSemTexto', null, { timeout: 30000 });
  t.ok(await p.evaluate(() => window.__ultimoAviso === 'pdfNaoAbriu'), 'PDF quebrado: avisa que não abriu');
  t.ok(await p.evaluate(() => /PDF da fatura do Itaú/.test(AVISOS.arquivoBancoVazio.detalhe) && !/PDF não dá/.test(AVISOS.arquivoBancoVazio.detalhe)),
    'o aviso de arquivo vazio não diz mais que "PDF não dá"');

  t.secao('O LEITOR SOZINHO (SEM PDF): COLUNAS E PEDAÇOS QUEBRADOS');
  const puro = await p.evaluate(() => {
    // duas colunas, palavra quebrada em pedaços e o número da parcela solto
    const it = (s, x, y, w) => ({ s, x, y, w: w === undefined ? s.length * 4.5 : w });
    const pag = { itens: [
      it('Itaú Cartões', 40, 800), it('Total desta fatura', 40, 780), it('R$ 70,00', 200, 780),
      it('Lan', 40, 700, 13.5), it('ç', 53.5, 700, 4), it('amentos: compras e saques', 57.5, 700),
      it('01/09', 40, 680), it('LOJA A', 70, 680), it(' ', 100, 680, 40), it('10,00', 220, 680),
      it('02/09', 40, 660), it('LOJA B', 70, 660), it('02/05', 150, 660), it('20,00', 220, 660),
      it('03/09', 40, 640), it('LOJA C', 70, 640), it('30,00', 220, 640),
      it('04/09', 300, 680), it('LOJA D', 330, 680), it('5,00', 480, 680),
      it('05/09', 300, 660), it('LOJA E', 330, 660), it('5,00', 480, 660),
      it('06/09', 300, 640), it('LOJA F', 330, 640), it('0,00', 480, 640)
    ] };
    const r = lerFaturaItauDoPdf([pag], { mes: 9, ano: 2026 });
    return { itens: r.itens.map(i => i.data + ' ' + i.desc + ' ' + i.valor), total: r.resumo.totalFatura, erro: r.erro || '' };
  });
  t.ok(puro.erro === '' && puro.total === 70, 'acha o Itaú e o total mesmo com "Lan"+"ç"+"amentos" em pedaços');
  t.ok(puro.itens.join('|') === '2026-09-01 LOJA A 10|2026-09-02 LOJA B 02/05 20|2026-09-03 LOJA C 30|2026-09-04 LOJA D 5|2026-09-05 LOJA E 5|2026-09-06 LOJA F 0',
    'lê a coluna da esquerda e depois a da direita, e o "02/05" solto fica na descrição: ' + puro.itens.join(' | '));
  const naoItau = await p.evaluate(() => lerFaturaItauDoPdf([{ itens: [{ s: 'Banco X', x: 0, y: 0, w: 30 }] }], { mes: 0, ano: 2026 }).erro);
  t.ok(naoItau === 'naoItau', 'texto de outro banco: erro "naoItau"');
});
