/* RODADA DE 04/12 (2ª parte) — compra e troca de câmbio também pela tela de
   Transferência (com a mesma conta da janela do grupo) e o perdão de diferença
   pequena quando a pessoa paga um pouco a menos (teto ajustável em Meus dados). */
const { iniciar } = require('./ajuda');

iniciar('22 · câmbio na transferência e perdão de diferença pequena', async t => {
  let p = await t.abrir();

  // viagem com moeda, criada pela janela de grupo
  const criarViagem = nome => p.evaluate(nome => {
    abrirNovoGrupo();
    document.getElementById('inputNomeGrupo').value = nome;
    ligarViagemInternacional();
    escolherMoedaGrupo('CLP');
    document.getElementById('btnSalvarNovoGrupo').click();
    return grupos.find(g => g.nome === nome).carteira;
  }, nome);
  const carteira = await criarViagem('Chile 2027');

  t.secao('A CARTEIRA APARECE NA TELA DE TRANSFERÊNCIA');
  const telas = await p.evaluate(cart => {
    abrirModalTransferencia();
    const opcoes = id => [...document.querySelectorAll('#' + id + ' option')].map(o => o.value);
    const r = { origem: opcoes('transfOrigem'), destino: opcoes('transfDestino'),
      normal: document.getElementById('wrapTransfMoeda').classList.contains('escondido') && __texto('#labelTransfValor') === 'Valor' };
    const selO = document.getElementById('transfOrigem'), selD = document.getElementById('transfDestino');
    selO.value = 'Itaú'; selO.dispatchEvent(new Event('change'));
    selD.value = cart; selD.dispatchEvent(new Event('change'));
    r.camposCompra = !document.getElementById('wrapTransfMoeda').classList.contains('escondido')
      && __texto('#labelTransfValor') === 'Quanto saiu em reais' && __texto('#labelTransfMoeda') === 'Quantos pesos entraram na carteira';
    const v = document.getElementById('transfValor'); v.value = '50000'; v.dispatchEvent(new Event('input'));
    const m = document.getElementById('transfMoeda'); m.value = '100000'; m.dispatchEvent(new Event('input'));
    r.campoMoeda = m.value;
    r.previa = __texto('#previaTransfCambio');
    salvarTransferencia();
    r.confirma = __texto('#resumoConfirmaTransf');
    confirmarTransferencia();
    const tr = transferencias.find(x => x.destino === cart);
    r.t = tr ? { origem: tr.origem, valor: tr.valor, moedaValor: tr.moedaValor, cotacao: tr.cotacao, cambio: tr.cambio, grupo: !!tr.grupoId } : null;
    r.fechou = document.getElementById('modalTransferencia').classList.contains('escondido');
    r.est = estadoDaCarteira(grupos.find(g => g.carteira === cart));
    return r;
  }, carteira);
  t.ok(telas.destino.includes(carteira) && telas.origem.includes(carteira) && telas.normal,
    'a carteira "' + carteira + '" aparece em De e em Para; entre contas comuns, a tela continua igual');
  t.ok(telas.camposCompra && telas.campoMoeda === 'CLP 100.000', 'com a carteira como destino, os campos viram "quanto saiu em reais" e "quantos pesos entraram"');
  t.ok(/1 peso = R\$ 0,0050/.test(telas.previa), 'a cotação sai sozinha, igual à do grupo: ' + telas.previa);
  t.ok(/R\$ 500,00/.test(telas.confirma) && /100\.000 pesos/.test(telas.confirma) && /0,0050/.test(telas.confirma), 'a confirmação mostra reais, pesos e cotação');
  t.ok(telas.t && telas.t.origem === 'Itaú' && telas.t.valor === '500,00' && telas.t.moedaValor === 100000 && telas.t.cotacao === 0.005
    && telas.t.cambio === 'compra' && telas.t.grupo && telas.fechou, 'grava a mesma compra de câmbio que o atalho do grupo grava');
  t.ok(telas.est.moeda === 100000 && telas.est.reais === 500, 'a carteira fica com 100.000 pesos (R$ 500)');

  t.secao('O ATALHO DO GRUPO CONTINUA, COM A MESMA CONTA');
  const atalho = await p.evaluate(cart => {
    const g = grupos.find(x => x.carteira === cart);
    abrirModalGrupo(g.id);
    [...document.querySelectorAll('#carteiraDoGrupo button')].find(b => /Comprar/.test(b.textContent)).click();
    document.getElementById('cambioConta').value = 'Itaú';
    const v = document.getElementById('cambioReais'); v.value = '60000'; v.dispatchEvent(new Event('input'));
    const m = document.getElementById('cambioMoedaCompra'); m.value = '100000'; m.dispatchEvent(new Event('input'));
    document.getElementById('btnSalvarCambio').click();
    fecharModal('modalPanorama');
    const est = estadoDaCarteira(g);
    return { moeda: est.moeda, reais: est.reais, media: est.media,
      chaves: transferencias.filter(x => x.destino === cart).map(x => Object.keys(x).sort().join(',')) };
  }, carteira);
  t.ok(atalho.moeda === 200000 && atalho.reais === 1100 && Math.abs(atalho.media - 0.0055) < 1e-9, '"Comprar pesos" no grupo segue funcionando: 200.000 pesos, média R$ 0,0055');
  t.ok(atalho.chaves.length === 2 && atalho.chaves[0] === atalho.chaves[1], 'as duas compras (pela transferência e pelo grupo) têm exatamente os mesmos campos');

  t.secao('TROCAR DE VOLTA PELA TRANSFERÊNCIA');
  const volta = await p.evaluate(cart => {
    abrirModalTransferencia();
    const selO = document.getElementById('transfOrigem'), selD = document.getElementById('transfDestino');
    selO.value = cart; selO.dispatchEvent(new Event('change'));
    selD.value = 'Itaú'; selD.dispatchEvent(new Event('change'));
    const r = { sugerido: document.getElementById('transfMoeda').value,
      rotulos: __texto('#labelTransfMoeda') + ' / ' + __texto('#labelTransfValor') };
    const m = document.getElementById('transfMoeda'); m.value = '20000'; m.dispatchEvent(new Event('input'));
    const v = document.getElementById('transfValor'); v.value = '10000'; v.dispatchEvent(new Event('input'));
    r.previa = __texto('#previaTransfCambio');
    salvarTransferencia();
    r.confirma = __texto('#resumoConfirmaTransf');
    confirmarTransferencia();
    const tv = transferencias.find(x => x.origem === cart);
    r.t = tv ? { destino: tv.destino, valor: tv.valor, recebido: tv.recebido, cambio: tv.cambio } : null;
    const perda = tv && lancamentos.find(l => l.cambioDe === tv.id);
    r.perda = perda ? perda.descricao + ' ' + perda.valor + ' ' + perda.grupoViagemNome : '';
    r.moeda = estadoDaCarteira(grupos.find(g => g.carteira === cart)).moeda;
    return r;
  }, carteira);
  t.ok(volta.sugerido === 'CLP 200.000' && volta.rotulos === 'Quantos pesos você trocou / Quanto entrou em reais', 'com a carteira como origem, vira "trocar de volta" e já sugere o saldo inteiro');
  t.ok(/custaram R\$ 110,00/.test(volta.previa) && /perda de R\$ 10,00/.test(volta.previa), 'a prévia mostra o custo pela média e a perda: ' + volta.previa);
  t.ok(/Perda no câmbio de R\$ 10,00/.test(volta.confirma), 'a confirmação avisa a perda que vai pro grupo');
  t.ok(volta.t && volta.t.destino === 'Itaú' && volta.t.valor === '110,00' && volta.t.recebido === '100,00' && volta.t.cambio === 'volta'
    && volta.perda === 'Perda no câmbio 10,00 Chile 2027' && volta.moeda === 180000,
    'grava a troca pelo custo e a "Perda no câmbio" no grupo, como no detalhe do grupo');

  t.secao('O QUE A TELA NÃO DEIXA');
  const limites = await p.evaluate(async cart => {
    const outra = (() => { abrirNovoGrupo(); document.getElementById('inputNomeGrupo').value = 'Lisboa'; ligarViagemInternacional(); escolherMoedaGrupo('EUR');
      document.getElementById('btnSalvarNovoGrupo').click(); return grupos.find(g => g.nome === 'Lisboa').carteira; })();
    abrirModalTransferencia();
    const selO = document.getElementById('transfOrigem'), selD = document.getElementById('transfDestino');
    selO.value = cart; selO.dispatchEvent(new Event('change'));
    selD.value = outra; selD.dispatchEvent(new Event('change'));
    const r = { previa: __texto('#previaTransfCambio') };
    const antes = transferencias.length;
    salvarTransferencia();
    r.avisou = !document.getElementById('modalAviso').classList.contains('escondido');
    fecharModal('modalAviso');
    r.nada = transferencias.length === antes;
    // trocar mais do que tem
    selD.value = 'Itaú'; selD.dispatchEvent(new Event('change'));
    const m = document.getElementById('transfMoeda'); m.value = '999999'; m.dispatchEvent(new Event('input'));
    const v = document.getElementById('transfValor'); v.value = '10000'; v.dispatchEvent(new Event('input'));
    salvarTransferencia();
    r.semSaldo = !document.getElementById('modalAviso').classList.contains('escondido') && transferencias.length === antes;
    fecharModal('modalAviso'); fecharModal('modalTransferencia');
    // viagem encerrada: some do destino, mas fica na origem enquanto tiver moeda
    alternarStatusGrupo(grupos.find(g => g.carteira === cart).id);
    abrirModalTransferencia();
    r.encerrada = [...selD.options].every(o => o.value !== cart) && [...selO.options].some(o => o.value === cart);
    // transferência comum continua igual
    selO.value = 'Itaú'; selO.dispatchEvent(new Event('change'));
    selD.value = 'PicPay'; selD.dispatchEvent(new Event('change'));
    const v2 = document.getElementById('transfValor'); v2.value = '2500'; v2.dispatchEvent(new Event('input'));
    salvarTransferencia(); confirmarTransferencia();
    const comum = transferencias[0];
    r.comum = comum.origem + '>' + comum.destino + ' ' + comum.valor + ' ' + (comum.moedaValor == null ? 'sem moeda' : 'com moeda');
    return r;
  }, carteira);
  t.ok(/De uma carteira de viagem pra outra não dá/.test(limites.previa) && limites.avisou && limites.nada, 'de uma carteira pra outra não dá: a tela avisa e não grava');
  t.ok(limites.semSaldo, 'trocar de volta mais do que a carteira tem não grava');
  t.ok(limites.encerrada, 'viagem encerrada sai do "Para", mas segue no "De" enquanto sobra moeda pra trocar de volta');
  t.ok(limites.comum === 'Itaú>PicPay 25,00 sem moeda', 'transferência entre contas comuns continua exatamente igual');

  /* ───────────────────────── PERDÃO DE DIFERENÇA PEQUENA ───────────────────────── */
  p = await t.abrir();
  await p.evaluate(() => {
    __semear({
      contatos: { 'Bia': { tel: '', tom: 'neutro' }, 'Carlos': { tel: '', tom: 'neutro' } },
      lancamentos: [
        { id: 1, tipo: 'despesa', descricao: 'Pizza', valor: '48,50', data: __dia(-6), conta: 'Itaú', formaModo: 'Pix', categoria: 'Alimentação', emprestimoPara: 'Bia', emprestimoVence: __dia(2) },
        { id: 2, tipo: 'despesa', descricao: 'Cinema', valor: '20,00', data: __dia(-6), conta: 'Itaú', formaModo: 'Pix', categoria: 'Lazer', emprestimoPara: 'Carlos', emprestimoVence: __dia(1) },
        { id: 3, tipo: 'despesa', descricao: 'Pipoca', valor: '2,00', data: __dia(-5), conta: 'Itaú', formaModo: 'Pix', categoria: 'Lazer', emprestimoPara: 'Carlos', emprestimoVence: __dia(3) }
      ]
    });
  });
  await t.recarregar(p);

  t.secao('PAGOU A MENOS, DENTRO DO TETO: DÁ PRA PERDOAR');
  const abater = (nome, valor) => p.evaluate(([nome, valor]) => {
    abrirAbaterValor(nome, false);
    const v = document.getElementById('valorAbater'); v.value = valor; v.dispatchEvent(new Event('input'));
    atualizarPreviaAbatimento();
    return {
      perdao: !document.getElementById('wrapPerdoarAbater').classList.contains('escondido'),
      rotulo: __texto('#rotuloPerdoarAbater'),
      diferenca: !document.getElementById('wrapDiferencaAbater').classList.contains('escondido'),
      previa: __texto('#previaAbatimento'),
      botao: !document.getElementById('btnConfirmarAbater').disabled
    };
  }, [nome, valor]);
  const faltou = await abater('Bia', '4500');
  t.ok(faltou.perdao && faltou.rotulo === 'Perdoar os R$ 3,50 que faltaram, fica tudo quitado' && !faltou.diferenca,
    'deve R$ 48,50 e pagou R$ 45,00: aparece "' + faltou.rotulo + '"');
  t.ok(/ainda deve R\$ 3,50/.test(faltou.previa) && faltou.botao, 'sem marcar, segue como hoje: fica devendo R$ 3,50');
  const perdoado = await p.evaluate(() => {
    document.getElementById('chkPerdoarAbater').click();
    const r = { previa: __texto('#previaAbatimento'), antes: lancamentos.length };
    confirmarAbatimento();
    const reemb = lancamentos.find(l => l.reembolsoPessoa === 'Bia');
    r.lancados = lancamentos.length - r.antes;
    r.reembolso = reemb ? reemb.tipo + ' ' + reemb.valor : '';
    r.obs = reemb ? reemb.observacao : '';
    r.aberta = cobrancasDaPessoa('Bia', false).length;
    r.historico = historicoDeQuitadas().filter(q => q.c.nome === 'Bia').map(q => textoDaQuitacao(q));
    r.idReemb = reemb && reemb.id;
    return r;
  });
  t.ok(/Os R\$ 3,50 que faltaram ficam perdoados/.test(perdoado.previa), 'marcando, a prévia diz que fica tudo quitado e o que foi perdoado');
  t.ok(perdoado.aberta === 0 && perdoado.lancados === 1 && perdoado.reembolso === 'receita 45,00',
    'a dívida fecha, e só entra o que foi pago de verdade (receita de R$ 45,00): o perdoado não vira receita nem despesa');
  t.ok(/R\$ 3,50 que faltaram foram perdoados/.test(perdoado.obs) && perdoado.historico.some(h => /diferença perdoada/.test(h)),
    'a observação do recebimento e o histórico de quitadas registram o perdão');
  const desfeito = await p.evaluate(id => {
    excluirLancamento(id);
    const abertas = cobrancasDaPessoa('Bia', false);
    return { qtd: abertas.length, total: Math.round(abertas.reduce((s, c) => s + c.valor, 0) * 100) / 100 };
  }, perdoado.idReemb);
  t.ok(desfeito.qtd === 1 && desfeito.total === 48.5, 'apagar o recebimento desfaz o perdão junto: a Bia volta a dever R$ 48,50');

  t.secao('VÁRIAS DÍVIDAS, ACIMA DO TETO E O TETO AJUSTÁVEL');
  const varias = await abater('Carlos', '1900');
  t.ok(varias.perdao && varias.rotulo === 'Perdoar os R$ 3,00 que faltaram, fica tudo quitado', 'Carlos deve R$ 22 em duas compras e pagou R$ 19: dá pra perdoar os R$ 3');
  const variasFim = await p.evaluate(() => {
    document.getElementById('chkPerdoarAbater').click();
    confirmarAbatimento();
    const r = { abertas: cobrancasDaPessoa('Carlos', false).length };
    const reemb = lancamentos.find(l => l.reembolsoPessoa === 'Carlos');
    excluirLancamento(reemb.id);
    r.depois = Math.round(cobrancasDaPessoa('Carlos', false).reduce((s, c) => s + c.valor, 0) * 100) / 100;
    return r;
  });
  t.ok(variasFim.abertas === 0 && variasFim.depois === 22, 'fecha as duas (inclusive a pipoca que nem foi tocada), e apagar o recebimento reabre as duas');
  const acima = await abater('Bia', '4000');
  t.ok(!acima.perdao && /ainda deve R\$ 8,50/.test(acima.previa), 'faltando R$ 8,50 (acima de R$ 5,00), não aparece o perdão: fica devendo, como hoje');
  const teto = await p.evaluate(() => {
    fecharModal('modalAbaterValor');
    __aba('abaConfig');
    if (!secaoEstaAberta('contatos')) alternarSecao('contatos');
    if (!secaoEstaAberta('meusDados')) alternarSecao('meusDados');
    const campo = document.getElementById('inputTetoPerdao');
    const r = { padrao: campo.value, dentro: !!campo.closest('#corpo-meusDados') };
    campo.value = 'R$ 10,00'; campo.dispatchEvent(new Event('change'));
    r.salvo = tetoPerdao();
    return r;
  });
  t.ok(teto.padrao === 'R$ 5,00' && teto.dentro && teto.salvo === 10, 'o teto mora em Meus dados, começa em R$ 5,00 e dá pra mudar (agora R$ 10,00)');
  const comTeto10 = await abater('Bia', '4000');
  t.ok(comTeto10.perdao && comTeto10.rotulo === 'Perdoar os R$ 8,50 que faltaram, fica tudo quitado', 'com teto de R$ 10,00, os R$ 8,50 já podem ser perdoados');
  await p.evaluate(() => { fecharModal('modalAbaterValor'); const c = document.getElementById('inputTetoPerdao'); c.value = ''; c.dispatchEvent(new Event('change')); });
  const desligado = await abater('Bia', '4500');
  t.ok(!desligado.perdao, 'teto zero desliga o perdão');

  t.secao('PAGOU A MAIS: CONTINUA COMO HOJE');
  await p.evaluate(() => { fecharModal('modalAbaterValor'); uiPrefs.tetoPerdao = 5; salvarUiPrefs(); });
  const mais = await abater('Bia', '5000');
  t.ok(mais.diferenca && !mais.perdao && !mais.botao, 'pagou R$ 50 por R$ 48,50: aparece a caixinha de sempre ("ficar com a diferença"), e sem ela não confirma');
  const eu = await p.evaluate(() => {
    fecharModal('modalAbaterValor');
    lancamentos.push({ id: 9, tipo: 'receita', descricao: 'Peguei com a Bia', valor: '30,00', data: __dia(-2), conta: '', formaModo: 'À Vista / Débito',
      emprestimoPara: 'Bia', emprestimoVence: __dia(5), emprestimoTipo: 'indireto' });
    salvarLocalStorage();
    abrirAbaterValor('Bia', true);
    const v = document.getElementById('valorAbater'); v.value = '2800'; v.dispatchEvent(new Event('input'));
    return __texto('#rotuloPerdoarAbater');
  });
  t.ok(eu === 'Bia perdoa os R$ 2,00 que faltaram, fica tudo quitado', 'quando é você que deve, o texto vira "Bia perdoa os R$ 2,00 que faltaram"');
});
