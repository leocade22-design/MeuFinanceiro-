const { chromium } = require('playwright');
const OUT = __dirname + '/img';
const fs = require('fs');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  // o campo de data mostra o formato do idioma do sistema: em pt-BR sai 16/11/2026, e não 11/16/2026
  const b = await chromium.launch({ channel:'chromium', args:['--lang=pt-BR'],
    env: Object.assign({}, process.env, { LANG:'pt_BR.UTF-8', LC_ALL:'pt_BR.UTF-8', LANGUAGE:'pt_BR' }) });
  const page = await b.newPage({ viewport:{width:412,height:915}, deviceScaleFactor:3, locale:'pt-BR' });
  const erros=[]; page.on('pageerror',e=>erros.push(e.message));
  page.on('dialog', async d=>await d.accept());
  await page.goto('file://' + __dirname + '/../index.html');
  await page.waitForTimeout(900);
  // o app instalado do zero começa sem contas; o cenário de demonstração usa
  // as contas de exemplo (Itaú, PicPay...)
  await page.evaluate(()=>{ localStorage.clear(); localStorage.setItem(STORAGE_KEY_CONTAS, JSON.stringify(CONTAS_PADRAO)); localStorage.setItem('meu_financeiro_tutorial_visto_v1', '1'); });
  await page.reload(); await page.waitForTimeout(900);

  // ---- dados de demonstração (fictícios) ----
  await page.evaluate(()=>{
    const hoje = obterDataBrasilia();
    const d = n => { const x=new Date(hoje+'T12:00:00'); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); };
    const mes = n => { const x=new Date(hoje+'T12:00:00'); x.setMonth(x.getMonth()+n); return x.toISOString().slice(0,10); };
    const desp=(desc,v,cat,dt,forma,conta,extra)=>lancamentos.push(Object.assign({id:novoIdLancamento(),tipo:'despesa',
      descricao:desc,valor:v,data:dt,conta:conta||'Itaú',formaModo:forma||'À Vista / Débito',categoria:cat},extra||{}));

    // Datas ancoradas no dia do mês corrente, pra nenhum lançamento escapar pro
    // mês passado e bagunçar os totais que o manual mostra.
    const hojeDia = parseInt(hoje.slice(8,10), 10);
    const dia = n => hoje.slice(0,8) + String(Math.min(n, hojeDia)).padStart(2,'0');

    lancamentos.push({id:novoIdLancamento(),tipo:'receita',descricao:'Salário',valor:'6.500,00',data:dia(5),conta:'Itaú'});
    lancamentos.push({id:novoIdLancamento(),tipo:'receita',descricao:'Freela de design',valor:'900,00',data:dia(6),conta:'PicPay'});

    desp('Aluguel','1.800,00','Casa',dia(2));
    desp('Mercado Extra','412,30','Alimentação',dia(1));
    desp('Farmácia','86,40','Saúde',dia(4));
    desp('Uber centro','32,00','Transporte',dia(7));
    desp('iFood','58,90','Alimentação',dia(8));
    desp('Gasolina','220,00','Transporte',dia(9),'Crédito à Vista');
    desp('Notebook (1/6)','1.250,00','Outros',dia(3),'Crédito Parcelado','Itaú',{grupoId:'gNb',numParcelas:'6'});
    for (let i=1;i<=5;i++) desp('Notebook ('+(i+1)+'/6)','1.250,00','Outros',mes(i),'Crédito Parcelado','Itaú',{grupoId:'gNb',numParcelas:'6'});
    desp('Cinema','76,00','Lazer',dia(3),'Crédito à Vista');
    // Observação comprida de propósito: é ela que mostra o "ver tudo" da ficha
    desp('Restaurante','188,10','Lazer',dia(7),'À Vista / Débito','Itaú',{observacao:
      'Rooftop do hotel em Copacabana. Fomos conhecer e foi lindo demais, o pôr do sol bateu '
      + 'na pedra na hora certa. Dividimos o couvert, dois drinks e a entrada de polvo. O garçom '
      + 'sugeriu ficar até o show começar e valeu cada centavo — anotar pra repetir no aniversário, '
      + 'de preferência reservando a mesa da ponta. Estacionamento sai R$ 40 e não vale: dá pra ir '
      + 'de metrô até a Cardeal Arcoverde e subir a pé em dez minutos.'});

    // empréstimos
    desp('Airbnb da galera','200,00','Viagens ✈️',d(-14),'Crédito à Vista','Itaú',{emprestimoPara:'Bernardo',emprestimoVence:d(-4),observacao:'Ele me paga quando voltarmos da viagem'});
    desp('Gympass','140,00','Saúde',d(-10),'Crédito à Vista','Itaú',{emprestimoPara:'Bernardo',emprestimoVence:d(2)});
    desp('Ingresso do show','120,00','Lazer',d(-5),'À Vista / Débito','Itaú',{emprestimoPara:'Carlos',emprestimoVence:d(3)});
    desp('Almoço','48,00','Alimentação',d(-6),'À Vista / Débito','Itaú',{emprestimoPara:'Ana',emprestimoVence:d(45)});

    // grupo de viagem
    grupos.push({id:'gUb',nome:'Viagem Ubatuba',status:'aberto',dataCriacao:d(-20)});
    desp('Pousada','980,00','Viagens ✈️',d(-18),'Crédito à Vista','Itaú',{grupoViagemId:'gUb',grupoViagemNome:'Viagem Ubatuba'});
    desp('Restaurante da praia','264,50','Alimentação',d(-17),'Crédito à Vista','Itaú',{grupoViagemId:'gUb',grupoViagemNome:'Viagem Ubatuba'});
    desp('Combustível da viagem','310,00','Transporte',d(-19),'À Vista / Débito','Itaú',{grupoViagemId:'gUb',grupoViagemNome:'Viagem Ubatuba'});

    fixos.push({id:'f1',descricao:'Aluguel',valor:'1.800,00',conta:'Itaú',diaVencimento:'5',categoria:'Casa',forma:'À Vista / Débito'});
    fixos.push({id:'f2',descricao:'Netflix',valor:'55,90',conta:'Itaú',diaVencimento:'15',categoria:'Lazer',forma:'Crédito Parcelado'});
    fixos.push({id:'f3',descricao:'Academia',valor:'129,90',conta:'Itaú',diaVencimento:'10',categoria:'Saúde',forma:'Crédito Parcelado'});

    // o planejamento do mês: orçamento, renda somada das receitas e três limites
    gravarPlanoDoMes(chaveDoMesAtual(), { renda: { modo: 'receitas' }, gastoTotal: 6000, aviso: 80,
      limites: { 'Alimentação': 600, 'Transporte': 400, 'Lazer': 300 } });

    transferencias.unshift({id:Date.now(),data:dia(8),origem:'PicPay',destino:'Itaú',valor:'400,00'});
    contatos['Bernardo'] = { tel:'5511987654321', tom:'neutro' };
    contatos['Ana']      = { tel:'5511912345678', tom:'neutro' };
    contatos['Carlos']   = { tel:'', tom:'neutro' };

    /* Bernardo entra nos DOIS lados: ele te deve o Airbnb e o Gympass, e você
       pegou um dinheiro com ele. É esse cruzamento que liga o encontro de
       contas — sem ele, a tela do acerto não existiria pra fotografar. */
    lancamentos.push({id:novoIdLancamento(),tipo:'receita',descricao:'Peguei com o Bernardo',
      valor:'90,00',data:d(-8),conta:'Itaú',formaModo:'Pix',categoria:'Outros',
      emprestimoPara:'Bernardo',emprestimoVence:d(6),emprestimoTipo:'direto'});

    // saldo inicial: o dinheiro que já estava na conta antes do app
    const cItau = contas.find(c => c.nome === 'Itaú');
    if (cItau) { cItau.saldoInicial = '2.500,00'; cItau.saldoInicialEm = dia(1); }
    salvarContas();

    // dois grupos de investimento com aporte: um rendendo e outro parado. Dois
    // porque o resumo do topo da aba só mostra do que serve com mais de um tipo.
    ['Tesouro Direto','CDB'].forEach(t => { if (!tiposAtivo.includes(t)) tiposAtivo.push(t); });
    investimentos.push({id:novoIdLancamento(),tipoAtivo:'Tesouro Direto',valor:'1.200,00',
      data:d(-30),origem:'Itaú',valorAtual:'1.284,00',atualizadoEm:d(-2)});
    investimentos.push({id:novoIdLancamento(),tipoAtivo:'CDB',valor:'800,00',
      data:d(-60),origem:'PicPay'});
    salvarTiposAtivo(); salvarInvest();

    uiPrefs.chavePix = '(11) 98765-4321';

    salvarLocalStorage(); salvarFixos(); salvarGrupos(); salvarOrcamentos(); salvarTransferencias(); salvarContatos();
    atualizarTudo();
  });
  await page.waitForTimeout(600);

  const tiro = async (nome, seletor, opts) => {
    const el = await page.$(seletor);
    if (!el) { console.log('!! não achou', seletor); return; }
    await el.screenshot(Object.assign({ path: OUT + '/' + nome + '.png' }, opts||{}));
    console.log('✓', nome);
  };
  const abrir = async (aba) => { await page.click(`.nav-tab:has-text("${aba}")`); await page.waitForTimeout(500); };
  const secao = async (nome, on=true) => {
    await page.evaluate(([n,o])=>{ uiPrefs['secao_'+n]=o; salvarUiPrefs(); aplicarSecao(n); }, [nome,on]);
    await page.waitForTimeout(350);
  };

  // 1) abas
  await abrir('Lançamentos');
  await tiro('abas', '.nav-tabs');

  // 2) formulário
  await page.fill('#descricao','Mercado do mês');
  await page.fill('#valor','41230');
  await page.waitForTimeout(200);
  await tiro('form', '#cardFormLancamento');
  await page.fill('#descricao',''); await page.fill('#valor','');

  // 3) perguntas
  await page.evaluate(()=>{
    document.getElementById('inputPergunta').value='onde gastei mais este mes';
    responderPergunta();
  });
  await page.waitForTimeout(400);
  await tiro('perguntas', '#abaLancamentos > .card:last-child');

  // 4) faturas — resumo
  await abrir('Faturas');
  await tiro('resumo', '#cardResumoFaturas');

  // 5) popup do saldo
  await page.click('.card-saldo-destaque'); await page.waitForTimeout(500);
  await tiro('popup_saldo', '#modalResumoFatura .modal-content');
  await page.evaluate(()=>fecharModal('modalResumoFatura')); await page.waitForTimeout(300);

  // 6) lançamentos do mês (com a transferência azul)
  await secao('lancamentosMes', true);
  await tiro('lista', '[data-card="lancamentosMes"]', { });
  // a mesma lista com o filtro "Cartão" ligado, pra mostrar a separação
  await page.evaluate(()=>setFiltroFormaLanc('cartao'));
  await page.waitForTimeout(400);
  await tiro('lista_cartao', '[data-card="lancamentosMes"]');
  // a janela de filtros aberta
  await page.evaluate(()=>abrirFiltrosLanc());
  await page.waitForTimeout(300);
  await tiro('filtros_lanc', '#modalFiltrosLanc .modal-content');
  await page.evaluate(()=>{ fecharModal('modalFiltrosLanc'); setFiltroFormaLanc('tudo'); });
  await page.waitForTimeout(300);
  await secao('lancamentosMes', false);

  // 7) pagamento da fatura
  await secao('pagamentoFatura', true);
  await tiro('fatura', '[data-card="pagamentoFatura"]');
  await page.click('#listaPagamentoFatura .item-lancamento');
  await page.waitForTimeout(450);
  await tiro('fatura_extrato', '[data-card="pagamentoFatura"]');
  await secao('pagamentoFatura', false);

  // 8) fixos
  await secao('fixos', true);
  await tiro('fixos', '[data-card="fixos"]');
  await secao('fixos', false);

  // 9) empréstimos + cobrança
  await secao('emprestimos', true);
  await page.evaluate(()=>alternarPessoaEmprestimo('recebo:Bernardo'));
  await page.waitForTimeout(400);
  await tiro('emprestimos', '[data-card="emprestimos"]');
  await secao('emprestimos', false);

  // 10) gráficos
  await abrir('Gráficos');
  await page.evaluate(()=>setFiltroPeriodoGraficos('mesAtual','Este mês'));
  await page.waitForTimeout(600);
  await tiro('graficos_topo', '#cardPeriodoGraficos');
  const cardGrafico = await page.$$('#abaGraficos > .card');
  if (cardGrafico[1]) { await cardGrafico[1].screenshot({path:OUT+'/graficos_barras.png'}); console.log('✓ graficos_barras'); }
  await secao('metas', true);
  await tiro('metas', '[data-card="metas"]');
  await page.evaluate(()=>abrirPlanejarMes()); await page.waitForTimeout(350);
  await tiro('planejar_mes', '#modalPlanejarMes .modal-content');
  await page.evaluate(()=>fecharModal('modalPlanejarMes')); await page.waitForTimeout(300);
  await secao('metas', false);

  // 11) grupos: agora um card na aba Faturas
  await abrir('Faturas');
  await secao('grupos', true);
  await tiro('grupos', '#abaFaturas > [data-card="grupos"]');
  await secao('grupos', false);

  // 11b) o detalhe do grupo, em pizza
  await page.evaluate(()=>{
    setTipoGraficoGrupo('pizza');
    abrirModalGrupo('gUb');
  });
  await page.waitForTimeout(450);
  await tiro('grupo_pizza', '#modalPanorama .modal-content');
  // setTipoGraficoGrupo() reabre o modal (é assim que ele troca de gráfico),
  // então volta pra barras ANTES de fechar — na ordem errada, o fechar reabria.
  await page.evaluate(()=>{ setTipoGraficoGrupo('barras'); fecharModal('modalPanorama'); });

  // 12) transferência
  await abrir('Lançamentos');
  await page.click('button[title="Transferências pessoais"]'); await page.waitForTimeout(400);
  await tiro('transferencia', '#modalTransferencia .modal-content');
  await page.evaluate(()=>fecharModal('modalTransferencia')); await page.waitForTimeout(300);

  // 13) ajustes: tudo recolhido, com o card Preferências no meio
  await abrir('Ajustes');
  await page.waitForTimeout(300);
  await tiro('ajustes', '#abaConfig');

  // 14) o seletor de contatos no empréstimo
  await abrir('Lançamentos');
  await page.evaluate(()=>{
    alternarTipo('despesa');
    document.getElementById('descricao').value = 'Conta do bar';
    document.getElementById('valor').value = 'R$ 100,00';
    abrirModalEmprestimo();
    alternarPessoaRateio('Bernardo', 'emprestimo');
    abrirSeletorPessoas('emprestimo');
  });
  await page.waitForTimeout(500);
  await tiro('contatos_seletor', '#modalEmprestimo .modal-content');
  await page.evaluate(()=>{ fecharSeletorPessoas('emprestimo'); limparEmprestimoModal(); });
  await page.waitForTimeout(300);

  // 15) a caixa de ditado (o plano B do microfone no iPhone)
  await page.evaluate(()=>{
    abrirDitado(true);
    document.getElementById('textoDitado').value = 'mercado 240 em 3 vezes no cartão';
  });
  await page.waitForTimeout(400);
  await tiro('ditado', '#modalDitado .modal-content');
  await page.evaluate(()=>fecharModal('modalDitado'));
  await page.waitForTimeout(300);

  // 16) encontro de contas: o Bernardo está nos dois lados
  await abrir('Faturas');
  await secao('emprestimos', true);
  await page.evaluate(()=>{
    emprestimosPessoasAbertas = new Set(['devo:Bernardo']);
    renderizarEmprestimos();
  });
  await page.waitForTimeout(450);
  await tiro('acerto_contas', '[data-card="emprestimos"]');

  // 16b) a ficha que abre ao tocar na linha da cobrança
  await page.evaluate(()=>{
    const c = cobrancasAbertas().find(x => x.lanc.observacao && !x.devo);
    if (c) abrirDetalheCobranca(c.chave);
  });
  await page.waitForTimeout(450);
  await tiro('detalhe_cobranca', '#modalDetalheCobranca .modal-content');
  await page.evaluate(()=>fecharModal('modalDetalheCobranca'));
  await secao('emprestimos', false);

  // 17) a Consulta com as duas réguas: conta e forma de pagamento
  await abrir('Gráficos');
  await page.evaluate(()=>{ setFiltroPeriodoGraficos('mesAtual','Este mês'); abrirModalConsulta('despesa'); });
  await page.waitForTimeout(600);
  await tiro('consulta_filtros', '#modalPanorama .modal-content');
  await page.evaluate(()=>fecharModal('modalPanorama'));
  await page.waitForTimeout(300);

  // 18) corrigir saldo — o caminho de acertar com o banco sem lançamento
  await abrir('Ajustes');
  await page.evaluate(()=>{
    abrirModalContas();
    const c = contas.find(x => x.nome === 'Itaú');
    contaAcoesId = c.id;
    abrirCorrigirSaldo();
    document.getElementById('saldoRealConta').value = 'R$ 9.000,00';
    previewCorrecaoSaldo();
  });
  await page.waitForTimeout(500);
  await tiro('corrigir_saldo', '#modalCorrigirSaldo .modal-content');
  await page.evaluate(()=>{ fecharModal('modalCorrigirSaldo'); fecharModal('modalContas'); });
  await page.waitForTimeout(300);

  // 19) o saldo inicial no cadastro da conta
  await page.evaluate(()=>{
    abrirModalContas();
    editarConta(contas.find(x => x.nome === 'Itaú').id);
  });
  await page.waitForTimeout(500);
  await tiro('saldo_inicial', '#modalFormConta .modal-content');
  await page.evaluate(()=>{ fecharFormConta(); fecharModal('modalContas'); });
  await page.waitForTimeout(300);

  // 20) o card fixo do topo de Investimentos e um item da lista unificada
  await abrir('Investim.');
  await page.evaluate(()=>renderizarInvestimentos());
  await page.waitForTimeout(500);
  await tiro('investimentos_resumo', '#cardResumoInvestimentos');
  await tiro('grupo_investimento', '#listaInvestimentosUnificada > .card[data-grupo-inv]');

  // 20a) a revisão dos rendimentos, com os aportes atrasados na mesma tela
  await page.evaluate(()=>abrirRevisaoAportes());
  await page.waitForTimeout(450);
  await tiro('revisar_aportes', '#modalRevisarAportes .modal-content');
  await page.evaluate(()=>fecharModal('modalRevisarAportes'));
  await page.waitForTimeout(300);

  // 20a2) a ficha com uma observação comprida, mostrando o "ver tudo"
  await abrir('Faturas');
  await secao('lancamentosMes', true);
  await page.evaluate(()=>{
    const l = lancamentos.find(x => /Rooftop/.test(x.observacao || ''));
    if (l) abrirDetalheLancamentoPorId(l.id);
  });
  await page.waitForTimeout(450);
  await tiro('obs_completa', '#modalDetalheCobranca .modal-content');
  await page.evaluate(()=>fecharModal('modalDetalheCobranca'));
  await secao('lancamentosMes', false);

  // 20b) a ficha de uma compra da fatura
  await abrir('Faturas');
  await secao('pagamentoFatura', true);
  await page.evaluate(()=>{
    const cartao = contas.find(c => c.temCredito);
    faturasExpandidas = new Set([cartao.nome]);
    renderizarPagamentoFaturas();
    const linha = [...document.querySelectorAll('#listaPagamentoFatura [data-detalhe]')]
      .find(x => /Notebook|Airbnb|Gasolina/.test(x.innerText)) 
      || document.querySelector('#listaPagamentoFatura [data-detalhe]');
    if (linha) linha.click();
  });
  await page.waitForTimeout(450);
  await tiro('detalhe_fatura', '#modalDetalheCobranca .modal-content');
  await page.evaluate(()=>{ fecharModal('modalDetalheCobranca'); });
  await secao('pagamentoFatura', false);

  // 20c) o acerto de contas sendo confirmado, e o registro dos ajustes de saldo
  await abrir('Faturas');
  await secao('emprestimos', true);
  await page.evaluate(()=>{ abrirAcertoFeito('Bernardo'); });
  await page.waitForTimeout(450);
  await tiro('acerto_feito', '#modalAcertoFeito .modal-content');
  await page.evaluate(()=>fecharModal('modalAcertoFeito'));
  await secao('emprestimos', false);

  await page.evaluate(()=>{
    // dois ajustes de saldo, pra o histórico ter o que mostrar
    const c = contas.find(x => x.nome === 'Itaú');
    contaAcoesId = c.id; abrirCorrigirSaldo();
    document.getElementById('saldoRealConta').value = 'R$ 9.000,00';
    confirmarCorrecaoSaldo(); fecharModal('modalAviso');
    contaAcoesId = c.id; abrirCorrigirSaldo();
    document.getElementById('saldoRealConta').value = 'R$ 8.750,00';
    confirmarCorrecaoSaldo(); fecharModal('modalAviso');
    atualizarFaturas();
  });
  await page.waitForTimeout(450);
  await tiro('aviso_ajuste', '#cardResumoFaturas');
  await page.evaluate(()=>abrirHistoricoCorrecoes());
  await page.waitForTimeout(400);
  await tiro('historico_ajustes', '#modalCorrecoesSaldo .modal-content');
  await page.evaluate(()=>fecharModal('modalCorrecoesSaldo'));

  // 21) os dois cards de gráfico que ganharam o seletor Barras/Colunas
  await abrir('Gráficos');
  await secao('evolucaoMensal', true);
  await secao('comprometidoFuturo', true);
  await page.evaluate(()=>{ setTipoEvolucao('colunas'); setTipoComprometido('colunas'); });
  await page.waitForTimeout(500);
  await tiro('evolucao_colunas', '[data-card="evolucaoMensal"]');
  await tiro('futuro_colunas', '[data-card="comprometidoFuturo"]');
  await page.evaluate(()=>{ setTipoEvolucao('barras'); setTipoComprometido('barras'); });
  await secao('evolucaoMensal', false);
  await secao('comprometidoFuturo', false);

  // 22) pagar fatura com diferença: as três saídas, nenhuma marcada
  await abrir('Faturas');
  await secao('pagamentoFatura', true);
  const faturaDoMes = await page.evaluate(()=>{
    const cartao = contas.find(c => c.temCredito);
    const h = new Date(obterDataBrasilia() + 'T12:00:00');
    for (let k = 0; k <= 2; k++) {
      const x = new Date(h.getFullYear(), h.getMonth() + k, 1);
      if (totalFaturaConta(cartao.nome, x.getMonth(), x.getFullYear()) > 0) return { conta: cartao.nome, mes: x.getMonth(), ano: x.getFullYear() };
    }
    return null;
  });
  if (faturaDoMes) {
    await page.evaluate(f => {
      abrirPagarFatura(f.conta, f.mes, f.ano);
      const total = totalFaturaConta(f.conta, f.mes, f.ano);
      document.getElementById('faturaValorCobrado').value = fmtVal(Math.round((total - 76) * 100) / 100);
      previewAjusteFatura();
    }, faturaDoMes);
    await page.waitForTimeout(400);
    await tiro('fatura_diferenca', '#modalPagarFatura .modal-content');
    await page.evaluate(()=>fecharModal('modalPagarFatura'));

    // 23) a conciliação, com um arquivo do banco (fictício) já importado
    await page.evaluate(f => {
      abrirConciliacaoFatura(f.conta, f.mes, f.ano);
      const itens = itensDaConciliacao(f.conta, f.mes, f.ano).filter(i => i.lanc);
      const br = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
      // o banco tem tudo menos o cinema, e uma assinatura que não estava no app
      const linhas = ['Data;Lançamento;Valor'].concat(itens.filter(i => !/Cinema/.test(i.desc))
        .map(i => br(i.data) + ';' + i.desc.toUpperCase() + ';' + fmtVal(i.valor).replace('R$ ', '')));
      linhas.push(br(itens[0].data) + ';STREAMING MUSICA;21,90');
      receberLinhasDoBanco(lerArquivoDoBanco(linhas.join('\n'), conciliacaoAtual));
      aplicarSugestoesConciliacao();
    }, faturaDoMes);
    await page.waitForTimeout(400);
    await tiro('conciliacao', '#modalConciliarFatura .modal-content');
    await page.evaluate(()=>fecharConciliacaoFatura());
  }

  // 23b) a fatura do Itaú em PDF: a tela de revisão, com a fatura FICTÍCIA dos
  // testes (a de outubro de 2026, no layout real do Itaú)
  {
    const { gerarPdf } = require('../testes/fatura-itau-ficticia');
    const arqPdf = await gerarPdf(b, require('path').join(require('os').tmpdir(), 'fatura-itau-ficticia-manual.pdf'));
    await page.evaluate(() => abrirConciliacaoFatura('Itaú', 9, 2026));
    await page.setInputFiles('#arquivoConciliacao', arqPdf);
    await page.waitForFunction(() => !!revisaoPdf, null, { timeout: 30000 });
    await page.waitForTimeout(300);
    await tiro('conciliacao_pdf', '#modalRevisaoPdf .modal-content');
    await page.evaluate(() => {
      const k = revisaoPdf.linhas.findIndex(l => /LOJA X/.test(l.desc));
      editarLinhaRevisaoPdf(k);
      document.querySelector('.editor-linha-pdf').scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(300);
    await tiro('conciliacao_pdf_editar', '#modalRevisaoPdf .modal-content');
    await page.evaluate(() => { fecharRevisaoPdf(); fecharConciliacaoFatura(); });

    // 23c) de onde veio a diferença: alguns gastos da fatura fictícia lançados
    // no app, o PDF usado, uma linha "não incluir", o fechamento com os dois
    // blocos e o resumo guardado. Tudo isso é desfeito no fim, pra não mexer
    // nas telas seguintes.
    const antesDoCenario = await page.evaluate(() => JSON.stringify({ l: lancamentos.length, c: Object.keys(conciliacoes), f: Object.keys(faturasPagas) }));
    await page.evaluate(() => {
      const L = (descricao, valor, data, extra) => lancamentos.push(Object.assign({ id: novoIdLancamento(), tipo: 'despesa', descricao, valor, data,
        conta: 'Itaú', formaModo: 'Crédito à Vista', numParcelas: '1', categoria: 'Outros', manualDemo: true }, extra || {}));
      L('Mercado', '300,00', '2026-09-05', { categoria: 'Alimentação' });
      L('Farmácia', '54,95', '2026-09-08', { categoria: 'Saúde' });
      L('Presente', '66,66', '2026-09-12');
      L('Uber', '18,00', '2026-09-30', { categoria: 'Transporte' });
      L('Streaming', '57,80', '2026-09-15', { categoria: 'Lazer', fixoId: 'fxManualDemo', formaModo: 'Crédito Parcelado' });
      abrirConciliacaoFatura('Itaú', 9, 2026);
    });
    await page.setInputFiles('#arquivoConciliacao', arqPdf);
    await page.waitForFunction(() => !!revisaoPdf, null, { timeout: 30000 });
    await page.click('#btnUsarRevisaoPdf');
    await page.evaluate(() => {
      const b = conciliacaoAtual.soNoBanco.find(x => /ESTORNO TARIFA/.test(x.desc));
      if (b) naoIncluirLinhaBanco(b.id, true);
      fecharConciliacaoFatura();
      abrirPagarFatura('Itaú', 9, 2026);
      document.getElementById('faturaValorCobrado').value = 'R$ 945,84';
      document.getElementById('faturaDataPagamento').value = '2026-10-10';
      previewAjusteFatura();
      document.querySelector('input[name="comoDiferencaFatura"][value="ajuste"]').checked = true;
      previewAjusteFatura();
      document.querySelector('#blocosFechamentoFatura details').open = false;
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => document.getElementById('blocosFechamentoFatura').scrollIntoView({ block: 'start' }));
    await page.evaluate(() => { const m = document.querySelector('#modalPagarFatura .modal-content'); m.scrollTop = Math.max(0, m.scrollTop - 60); });
    await page.waitForTimeout(200);
    await tiro('fechamento_blocos', '#modalPagarFatura .modal-content');
    await page.evaluate(() => {
      confirmarPagarFatura();
      abrirBlocosFatura('Itaú', 9, 2026);
      const k = faturasPagas[chaveFatura('Itaú', 9, 2026)].blocos.soNoBanco.findIndex(x => /ASSINATURA/.test(x.desc));
      abrirLancarDoBloco(k);
      document.getElementById('blocoCategoria').value = 'Lazer';
    });
    await page.waitForTimeout(300);
    await tiro('diferenca_resumo', '#modalBlocosFatura .modal-content');
    await page.evaluate(antes => {
      const a = JSON.parse(antes);
      fecharModal('modalBlocosFatura'); blocosAbertos = null;
      const dif = (faturasPagas[chaveFatura('Itaú', 9, 2026)] || {}).diferenca || {};
      lancamentos = lancamentos.filter(l => !l.manualDemo && l.id !== dif.ajusteId);
      Object.keys(conciliacoes).forEach(k => { if (!a.c.includes(k)) delete conciliacoes[k]; });
      Object.keys(faturasPagas).forEach(k => { if (!a.f.includes(k)) delete faturasPagas[k]; });
      salvarLocalStorage(); salvarConciliacoes(); salvarFaturasPagas();
      atualizarTudo();
    }, antesDoCenario);
  }
  await secao('pagamentoFatura', false);

  // 24) mês sem cobrança num gasto fixo
  await page.evaluate(()=>{ gerarLancamentosFixos(); abrirMesSemCobranca('f2'); });
  await page.waitForTimeout(400);
  await tiro('mes_sem_cobranca', '#modalMesSemCobranca .modal-content');
  await page.evaluate(()=>fecharModal('modalMesSemCobranca'));

  // 25) o relatório do consultor
  await abrir('Gráficos');
  await page.evaluate(()=>abrirRelatorioConsultor());
  await page.waitForTimeout(500);
  await tiro('relatorio', '#modalRelatorio .modal-content');
  await page.evaluate(()=>fecharModal('modalRelatorio'));

  // 26) manual e novidades em Ajustes (como num Android: "Salvar como" e folha de compartilhamento)
  await abrir('Ajustes');
  await page.evaluate(()=>{
    if (typeof window.showSaveFilePicker !== 'function') window.showSaveFilePicker = async () => { throw new DOMException('', 'AbortError'); };
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    ajustarTextoDoBackup();
  });
  await secao('manual', true);
  await page.evaluate(()=>{ document.getElementById('corpo-manual').closest('.card').id = 'cardManualTela'; });
  await tiro('manual_novidades', '#cardManualTela');
  await page.evaluate(()=>abrirNovidades());
  await page.waitForTimeout(400);
  await tiro('novidades', '#modalNovidades .modal-content');
  await page.evaluate(()=>fecharModal('modalNovidades'));
  await secao('manual', false);

  // 27) a faixa que aparece uma vez depois de cada atualização
  await page.evaluate(()=>{ localStorage.setItem(CHAVE_VERSAO_VISTA, '2026.11.13-1'); verificarNovidades(); });
  await abrir('Lançamentos');
  await tiro('faixa_novidades', '#avisoNovidades');
  await page.evaluate(()=>marcarNovidadesVistas());

  // 28) os sons: receita, despesa e transferência, cada um com o seu liga/desliga
  await abrir('Ajustes');
  await page.evaluate(()=>{ localStorage.setItem(CONFIG_SOM.despesa.ligado, '1'); renderizarSons(); });
  await secao('preferencias', true);
  await secao('sons', true);
  await secao('som-receita', true);
  await page.evaluate(()=>{ document.getElementById('corpo-sons').closest('.secao-pref').id = 'cardSonsTela'; });
  await tiro('sons', '#cardSonsTela');
  await secao('som-receita', false);
  await secao('sons', false);
  await secao('preferencias', false);
  await page.evaluate(()=>{ localStorage.removeItem(CONFIG_SOM.despesa.ligado); });

  // 29) o Resumo do mês com o "corrigir" ao lado de cada conta
  await abrir('Faturas');
  await page.evaluate(()=>abrirModalResumoFatura());
  await page.waitForTimeout(400);
  await page.evaluate(()=>{ document.querySelector('#corpoResumoFatura .box-resumo-modal').id = 'boxSaldoContasTela'; });
  await tiro('resumo_corrigir', '#boxSaldoContasTela');
  await page.evaluate(()=>fecharModal('modalResumoFatura'));

  // ---- FOTOS E MEMÓRIAS (imagens desenhadas aqui mesmo: nenhuma foto real) ----
  const desenho = async (cena) => Buffer.from((await page.evaluate(cena => {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1200;
    const g = c.getContext('2d');
    if (cena === 'bolo') {
      const f = g.createLinearGradient(0, 0, 0, 1200); f.addColorStop(0, '#ffe3ec'); f.addColorStop(1, '#ffd0a8');
      g.fillStyle = f; g.fillRect(0, 0, 1600, 1200);
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(800, 930, 560, 110, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8d5a3b'; g.fillRect(380, 560, 840, 340);
      g.fillStyle = '#f7b7c9'; g.fillRect(380, 520, 840, 90);
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(430 + i * 92, 610, 34, 0, Math.PI); g.fill(); }
      ['#7cc7e8', '#ffd166', '#a88be6', '#7cc7e8', '#ffd166'].forEach((cor, i) => {
        const x = 540 + i * 130; g.fillStyle = cor; g.fillRect(x, 360, 34, 160);
        g.fillStyle = '#ff9f1c'; g.beginPath(); g.ellipse(x + 17, 330, 20, 34, 0, 0, Math.PI * 2); g.fill();
      });
    } else {
      const ceu = g.createLinearGradient(0, 0, 0, 700); ceu.addColorStop(0, '#5fb4f0'); ceu.addColorStop(1, '#bfe6ff');
      g.fillStyle = ceu; g.fillRect(0, 0, 1600, 700);
      g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(1220, 230, 120, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2f86c6'; g.fillRect(0, 640, 1600, 260);
      g.fillStyle = '#e9d3a3'; g.beginPath(); g.moveTo(0, 860); g.quadraticCurveTo(800, 760, 1600, 880); g.lineTo(1600, 1200); g.lineTo(0, 1200); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 10;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(120 + i * 380, 720); g.quadraticCurveTo(220 + i * 380, 690, 320 + i * 380, 720); g.stroke(); }
      g.fillStyle = '#6b4f3a'; g.fillRect(300, 560, 30, 380);
      g.fillStyle = '#3f9b5a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(315, 560, 170, 40, -0.6 + i * 0.3, 0, Math.PI * 2); g.fill(); }
    }
    return c.toDataURL('image/png');
  }, cena)).split(',')[1], 'base64');
  const imgBolo = await desenho('bolo');
  const imgPraia = await desenho('praia');

  // 31) a janela da observação com as fotos
  await abrir('Lançamentos');
  await page.evaluate(()=>{ cancelarEdicao(); alternarTipo('despesa'); document.getElementById('descricao').value = 'Bolo do aniversário';
    document.getElementById('valor').value = 'R$ 180,00'; abrirModalObs(); document.getElementById('obsTemp').value = 'Festa da Nanda, 7 anos'; });
  await page.setInputFiles('#inputFotoGaleria', [{ name: 'bolo.png', mimeType: 'image/png', buffer: imgBolo }, { name: 'praia.png', mimeType: 'image/png', buffer: imgPraia }]);
  await page.waitForFunction(()=>document.querySelectorAll('#miniaturasObs .miniatura-foto').length === 2);
  await page.waitForTimeout(300);
  await tiro('obs_fotos', '#modalObs .modal-content');
  // tira a segunda (era só pra mostrar as duas) e salva o lançamento com o bolo
  await page.evaluate(()=>{ document.querySelectorAll('#miniaturasObs .tirar-foto')[1].click(); salvarObsModal();
    document.getElementById('conta').value = 'Itaú'; atualizarVisibilidadeForma();
    document.getElementById('formaModo').value = 'Crédito à Vista'; document.getElementById('categoria').value = 'Lazer';
    document.getElementById('dataCompra').value = obterDataBrasilia(); executarSalvarLancamento(180); });
  await page.waitForFunction(()=>lancamentos.some(l => l.descricao === 'Bolo do aniversário' && temFotos(l)));
  // e um segundo lançamento com foto, pras Memórias terem dois cards
  await page.evaluate(()=>{ alternarTipo('despesa'); document.getElementById('descricao').value = 'Quiosque na praia';
    document.getElementById('valor').value = 'R$ 96,00'; abrirModalObs(); document.getElementById('obsTemp').value = 'Fim de semana em Ubatuba'; });
  await page.setInputFiles('#inputFotoGaleria', [{ name: 'praia.png', mimeType: 'image/png', buffer: imgPraia }, { name: 'bolo.png', mimeType: 'image/png', buffer: imgBolo }]);
  await page.waitForFunction(()=>document.querySelectorAll('#miniaturasObs .miniatura-foto').length === 2);
  await page.evaluate(()=>{ salvarObsModal(); document.getElementById('conta').value = 'PicPay'; atualizarVisibilidadeForma();
    document.getElementById('formaModo').value = 'Pix'; document.getElementById('categoria').value = 'Alimentação';
    // 3 dias atrás, sem sair do mês (a lista do passo 33 mostra só o mês atual)
    const d = new Date(obterDataBrasilia() + 'T12:00:00'); d.setDate(Math.max(1, d.getDate() - 3));
    document.getElementById('dataCompra').value = d.toISOString().slice(0, 10); executarSalvarLancamento(96); });
  await page.waitForFunction(()=>lancamentos.some(l => l.descricao === 'Quiosque na praia' && temFotos(l)));
  await page.waitForTimeout(300);

  // 32) a ficha com o carrossel
  await page.evaluate(()=>abrirDetalheLancamentoPorId(lancamentos.find(l => l.descricao === 'Quiosque na praia').id));
  await page.waitForFunction(()=>document.querySelectorAll('#fotosDaFicha .quadro-foto').length === 2);
  await page.waitForTimeout(400);
  await tiro('ficha_fotos', '#modalDetalheCobranca .modal-content');
  await page.evaluate(()=>fecharModal('modalDetalheCobranca'));

  // 33) a lista com o ícone de câmera e as Memórias
  await abrir('Faturas');
  await secao('lancamentosMes', true);
  await page.evaluate(()=>{ const linha = [...document.querySelectorAll('#listaLancamentos .item-lancamento')].find(d => /Quiosque/.test(d.textContent));
    linha.id = 'linhaComFotoTela'; });
  await tiro('lista_foto', '#linhaComFotoTela');
  await page.evaluate(()=>alternarMemorias());
  await page.waitForFunction(()=>document.querySelectorAll('#listaLancamentos .capa-memoria img').length === 2);
  await page.waitForTimeout(300);
  await tiro('memorias', '[data-card="lancamentosMes"]');
  await page.evaluate(()=>alternarMemorias());

  // 34) o backup mostrando o espaço das fotos e a opção de levá-las
  await abrir('Ajustes');
  await secao('backup', true);
  await page.evaluate(()=>atualizarInfoFotos());
  await page.waitForFunction(()=>/Fotos guardadas/.test(document.getElementById('infoFotos').textContent));
  await page.evaluate(()=>{ document.getElementById('corpo-backup').closest('.card').id = 'cardBackupTela'; });
  await tiro('backup_fotos', '#cardBackupTela');
  await secao('backup', false);

  // 35) ordem dos cards: um card só, com a aba no seletor, e um card desligado
  await secao('preferencias', true);
  await secao('ordemCards', true);
  await page.evaluate(()=>{ escolherAbaDaOrdem('abaFaturas'); alternarCardLigado('abaFaturas', 'emprestimos', false); });
  await page.waitForTimeout(200);
  await tiro('cards_ligar', '#cardOrdemCards');
  await page.evaluate(()=>alternarCardLigado('abaFaturas', 'emprestimos', true));
  await secao('ordemCards', false);

  // 35b) temas: escuros à esquerda, claros à direita
  await secao('tema', true);
  await page.evaluate(()=>{ document.getElementById('corpo-tema').closest('.secao-pref').id = 'cardTemaTela'; });
  await tiro('temas', '#cardTemaTela');
  await secao('tema', false);

  // 35c) a janela da cobrança: tom, personagem e prévia editável
  await page.evaluate(()=>{ uiPrefs.meuNome = 'Léo'; salvarUiPrefs();
    contatos['Bernardo'] = Object.assign(contatos['Bernardo'] || {}, { genero: 'm', apelido: 'Bernardão', relacao: 'amigo' }); salvarContatos();
    const chaves = cobrancasAbertas().filter(c => c.nome === 'Bernardo' && !c.devo).map(c => c.chave);
    abrirCobrancaWhatsApp('Bernardo', chaves, false); escolherTomCobranca('zoeira'); escolherPersonaCobranca('capanga'); });
  await page.waitForTimeout(300);
  await tiro('cobranca_previa', '#modalTomCobranca .modal-content');
  await page.evaluate(()=>fecharModal('modalTomCobranca'));

  // 35d) o cadastro do contato, com gênero, apelido e relação
  await page.evaluate(()=>abrirModalContatoCobranca('Bernardo'));
  await page.waitForTimeout(300);
  await tiro('contato_genero', '#modalContatoCobranca .modal-content');
  await page.evaluate(()=>fecharModal('modalContatoCobranca'));

  // 36) o card Preferências, com a parte Acessibilidade aberta
  await secao('preferencias', true);
  await secao('acessibilidade', true);
  await tiro('acessibilidade', '#cardPreferencias');
  await secao('acessibilidade', false);
  await secao('preferencias', false);

  // 36a) Contatos de cobrança: "Meus dados" aberto, "Contatos salvos" recolhido
  await secao('contatos', true);
  await secao('meusDados', true);
  await page.evaluate(()=>{ document.getElementById('corpo-contatos').closest('.card').id = 'cardContatosTela'; });
  await tiro('contatos_dados', '#cardContatosTela');
  await secao('meusDados', false);
  await secao('contatos', false);

  // 36b) grupo novo: viagem internacional e pessoas
  await page.evaluate(()=>{
    abrirNovoGrupo();
    document.getElementById('inputNomeGrupo').value = 'Chile 2027';
    ligarViagemInternacional();
    alternarListaMoedas();
    const b = document.getElementById('buscaMoeda'); b.value = 'peso'; b.dispatchEvent(new Event('input'));
  });
  await page.waitForTimeout(300);
  await tiro('moedas_lista', '#modalNovoGrupo .modal-content');
  await page.evaluate(()=>{
    escolherMoedaGrupo('CLP');
    abrirListaPessoasGrupo(); alternarPessoaGrupo('Ana'); alternarPessoaGrupo('Carlos'); fecharListaPessoasGrupo();
  });
  await page.waitForTimeout(300);
  await tiro('grupo_novo', '#modalNovoGrupo .modal-content');
  await page.evaluate(()=>document.getElementById('btnSalvarNovoGrupo').click());
  await page.waitForTimeout(300);

  // 36c) a carteira de câmbio: duas compras e um gasto em pesos
  await page.evaluate(()=>{
    const g = grupos.find(x => x.nome === 'Chile 2027');
    const dd = n => { const x = new Date(obterDataBrasilia() + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    transferencias.unshift(
      { id: 9101, data: dd(-3), origem: 'Itaú', destino: g.carteira, valor: '500,00', moedaValor: 100000, moeda: 'CLP', cotacao: 0.005, grupoId: g.id, cambio: 'compra' },
      { id: 9102, data: dd(-1), origem: 'Itaú', destino: g.carteira, valor: '600,00', moedaValor: 100000, moeda: 'CLP', cotacao: 0.006, grupoId: g.id, cambio: 'compra' });
    salvarTransferencias();
    lancamentos.unshift({ id: 9201, tipo: 'despesa', descricao: 'Empanadas', conta: g.carteira, formaModo: 'Dinheiro', numParcelas: '1',
      categoria: 'Alimentação', observacao: '', data: dd(0), valor: '110,00', grupoViagemId: g.id, grupoViagemNome: g.nome,
      emprestimoPara: '', emprestimoQuitado: false, valorMoeda: 20000, moeda: 'CLP', cotacao: 0.0055 });
    salvarLocalStorage(); atualizarTudo();
    abrirModalGrupo(g.id);
    document.querySelector('#carteiraDoGrupo details').open = true;
  });
  await page.waitForTimeout(400);
  await tiro('carteira_grupo', '#modalPanorama .modal-content');
  await page.evaluate(()=>fecharModal('modalPanorama'));
  await abrir('Lançamentos');
  await page.evaluate(()=>{
    cancelarEdicao();
    const g = grupos.find(x => x.nome === 'Chile 2027');
    document.getElementById('descricao').value = 'Café da manhã';
    const sel = document.getElementById('conta'); sel.value = g.carteira; sel.dispatchEvent(new Event('change'));
    const c = document.getElementById('valor'); c.value = '6500'; c.dispatchEvent(new Event('input'));
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
  await tiro('carteira_lancamento', '#cardFormLancamento');
  // 36c2) a mesma compra de câmbio, pela tela de transferência
  await page.evaluate(()=>{
    const g = grupos.find(x => x.nome === 'Chile 2027');
    abrirModalTransferencia();
    const selO = document.getElementById('transfOrigem'); selO.value = 'Itaú'; selO.dispatchEvent(new Event('change'));
    const selD = document.getElementById('transfDestino'); selD.value = g.carteira; selD.dispatchEvent(new Event('change'));
    const v = document.getElementById('transfValor'); v.value = '30000'; v.dispatchEvent(new Event('input'));
    const m = document.getElementById('transfMoeda'); m.value = '60000'; m.dispatchEvent(new Event('input'));
  });
  await page.waitForTimeout(300);
  await tiro('transf_cambio', '#modalTransferencia .modal-content');
  await page.evaluate(()=>fecharModal('modalTransferencia'));
  await page.evaluate(()=>{
    cancelarEdicao();
    const g = grupos.find(x => x.nome === 'Chile 2027');
    transferencias = transferencias.filter(t => t.id !== 9101 && t.id !== 9102); salvarTransferencias();
    lancamentos = lancamentos.filter(l => l.id !== 9201); salvarLocalStorage();
    grupos = grupos.filter(x => x !== g); salvarGrupos(); popularSelectsContas(); atualizarTudo();
  });

  // 36d) ajuste de saldo digitado errado: tocar nele abre a correção
  await abrir('Ajustes');
  await page.evaluate(()=>{
    // um ajuste de verdade (+ R$ 50,03 digitado no lugar de + R$ 30,03), desfeito depois do print
    const c = contas.find(x => x.nome === 'Itaú');
    window.__antesDoAjuste = { correcoes: correcoesSaldo.slice(), saldoInicial: c.saldoInicial, saldoInicialEm: c.saldoInicialEm };
    const antes = Math.round(saldoHojeDaConta('Itaú') * 100) / 100;
    registrarCorrecaoSaldo('Itaú', antes, antes + 50.03, 50.03);
    moverPontoDePartida(c, 50.03); salvarContas(); atualizarTudo();
    abrirHistoricoCorrecoes();
    abrirEdicaoAjuste(correcoesSaldo[0].id);
    const v = document.getElementById('valorAjusteCerto');
    v.value = String(Math.round((antes + 30.03) * 100)); v.dispatchEvent(new Event('input'));
  });
  await page.waitForTimeout(300);
  await tiro('ajuste_editar', '#modalEditarAjuste .modal-content');
  await page.evaluate(()=>{ fecharModal('modalEditarAjuste'); fecharModal('modalCorrecoesSaldo');
    const c = contas.find(x => x.nome === 'Itaú'); const a = window.__antesDoAjuste;
    c.saldoInicial = a.saldoInicial; if (a.saldoInicialEm) c.saldoInicialEm = a.saldoInicialEm; else delete c.saldoInicialEm;
    correcoesSaldo = a.correcoes; salvarCorrecoes(); salvarContas(); atualizarTudo(); });

  // 36e) pagou um pouco a menos: a caixinha de perdoar o que faltou
  await page.evaluate(()=>{
    const total = cobrancasDaPessoa('Bernardo', false).reduce((s, c) => s + c.valor, 0);
    abrirAbaterValor('Bernardo', false);
    const v = document.getElementById('valorAbater'); v.value = String(Math.round((total - 3.5) * 100)); v.dispatchEvent(new Event('input'));
    if (!document.getElementById('wrapPerdoarAbater').classList.contains('escondido')) document.getElementById('chkPerdoarAbater').click();
  });
  await page.waitForTimeout(300);
  await tiro('perdao_abater', '#modalAbaterValor .modal-content');
  await page.evaluate(()=>fecharModal('modalAbaterValor'));

  // 37) o Modo Simples na aba Faturas (o nome da aba muda pra "Meu mês")
  await page.evaluate(()=>{ escolherModo(true); mudarAba('abaFaturas', document.querySelector('.nav-tab[onclick*="abaFaturas"]')); window.scrollTo(0, 0); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '/modo_simples.png', clip: { x: 0, y: 0, width: 412, height: 860 } });
  console.log('✓ modo_simples');
  await page.evaluate(()=>{ escolherModo(false); });

  // 38) o tema Fofo
  await page.evaluate(()=>{ aplicarTema('fofo'); mudarAba('abaLancamentos', document.querySelector('.nav-tab[onclick*="abaLancamentos"]')); window.scrollTo(0, 0); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '/tema_fofo.png', clip: { x: 0, y: 0, width: 412, height: 640 } });
  console.log('✓ tema_fofo');
  await page.evaluate(()=>aplicarTema('escuro'));

  // 39) o passo a passo do backup e o aviso em linguagem simples
  await page.evaluate(()=>abrirGuia('backup'));
  await page.waitForTimeout(300);
  await tiro('guia_backup', '#modalGuia .modal-content');
  await page.evaluate(()=>fecharModal('modalGuia'));
  await page.evaluate(()=>{ localStorage.removeItem(CHAVE_ULTIMO_BACKUP); localStorage.removeItem(CHAVE_ADIAR_BACKUP); atualizarAvisoBackup(); });
  if (await page.evaluate(()=>!document.getElementById('avisoBackup').classList.contains('escondido'))) await tiro('faixa_backup', '#avisoBackup');
  else console.log('!! a faixa de backup não apareceu (histórico com menos de 15 dias)');
  await page.evaluate(()=>{ localStorage.setItem(CHAVE_ULTIMO_BACKUP, obterDataBrasilia()); atualizarAvisoBackup(); });

  // 40) voz: a confirmação com a observação ditada e o microfone pequeno
  await page.evaluate(()=>{ mudarAba('abaLancamentos', document.querySelector('.nav-tab[onclick*="abaLancamentos"]')); interpretarFala('padaria 18 reais no débito');
    definirObservacaoVoz('pão de queijo pro café da tarde'); });
  await page.waitForTimeout(300);
  await tiro('voz_observacao', '#modalVoz .modal-content');
  await page.evaluate(()=>{ fecharModal('modalVoz'); lancamentoVozPendente = null; });

  // 41) local do lançamento: a janela de observação com o local marcado, e a ficha
  await page.evaluate(()=>{
    abrirModalObs();
    localForm = { lat: -23.561414, lng: -46.655881, precisao: 12, em: new Date().toISOString() };
    renderizarLocalDoModalObs(); atualizarLinkObs();
    document.getElementById('obsTemp').value = 'café da tarde com o pessoal';
  });
  await page.waitForTimeout(300);
  await tiro('local_obs', '#modalObs .modal-content');
  const idLocal = await page.evaluate(()=>{
    salvarObsModal();
    document.getElementById('descricao').value = 'Cafeteria';
    document.getElementById('valor').value = 'R$ 32,50';
    document.getElementById('conta').value = contas[0].nome;
    atualizarVisibilidadeForma();
    executarSalvarLancamento(32.5);
    const l = lancamentos.find(x => x.descricao === 'Cafeteria');
    abrirDetalheLancamentoPorId(l.id);
    return l.id;
  });
  await page.waitForTimeout(400);
  await tiro('local_ficha', '#modalDetalheCobranca .modal-content');
  await page.evaluate(id=>{ fecharModal('modalDetalheCobranca'); lancamentos = lancamentos.filter(l => l.id !== id); salvarLocalStorage(); atualizarTudo(); }, idLocal);

  // 41b) lugares perto: a lista (fictícia; a busca de verdade só com a chave ligada e internet)
  await page.evaluate(()=>{
    abrirModalObs();
    document.getElementById('obsTemp').value = '';
    localForm = { lat: -23.561414, lng: -46.655881, precisao: 10, em: new Date().toISOString() };
    lugaresPerto = { alvo: localForm, aberta: true, lista: [
      { nome: 'Café da Esquina', tipo: 'café', dist: 12 }, { nome: 'Padaria Exemplo', tipo: 'padaria', dist: 31 },
      { nome: 'Farmácia Modelo', tipo: 'farmácia', dist: 58 }, { nome: 'Mercadinho do Bairro', tipo: 'supermercado', dist: 86 } ] };
    renderizarLocalDoModalObs(); atualizarLinkObs();
  });
  await page.waitForTimeout(300);
  await tiro('local_lugares', '#modalObs .modal-content');
  await page.evaluate(()=>{ localForm = null; renderizarLocalDoModalObs(); fecharModal('modalObs'); });

  // 42) a chave da busca de nome, em Ajustes → Preferências
  await abrir('Ajustes');
  await page.evaluate(()=>{ ['preferencias', 'localPref'].forEach(n => { uiPrefs['secao_' + n] = true; aplicarSecao(n); }); salvarUiPrefs();
    document.getElementById('corpo-localPref').closest('.secao-pref').scrollIntoView({ block: 'start' }); });
  await page.waitForTimeout(300);
  await tiro('pref_local', '#corpo-localPref');
  await page.evaluate(()=>{ ['localPref', 'preferencias'].forEach(n => { uiPrefs['secao_' + n] = false; aplicarSecao(n); }); salvarUiPrefs(); });

  // 43) metas de poupança e desejos (fictícios), na aba Investimentos
  await abrir('Investim.');
  await page.evaluate(async ()=>{
    const qs = sortearQuadradinhos(500000, 30);
    metasPoupanca = [{ id: 'mDemo', nome: 'Reserva de emergência', total: 500000, quadrados: qs, criadaEm: obterDataBrasilia() }];
    salvarMetasPoupanca();
    [2, 5, 6, 11, 17, 23].forEach(k => registrarAporteComLancamento(qs[k] / 100, contas[0].nome, garantirCaixinha('Poupança'), obterDataBrasilia(),
      'Aporte - meta: Reserva de emergência', '', { metaId: 'mDemo', metaQuadrado: k }));
    // a foto do desejo: um desenho feito aqui mesmo (céu, mar e areia)
    const c = document.createElement('canvas'); c.width = 600; c.height = 400;
    const g = c.getContext('2d');
    g.fillStyle = '#7cc6f2'; g.fillRect(0, 0, 600, 200);
    g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(470, 80, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1f7bb6'; g.fillRect(0, 200, 600, 110);
    g.fillStyle = '#f2d9a0'; g.fillRect(0, 310, 600, 90);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
    abrirDesejo();
    desejoAberto.foto = await comprimirFoto(new File([blob], 'praia.png', { type: 'image/png' }));
    document.getElementById('nomeDesejo').value = 'Viagem pro litoral';
    document.getElementById('valorDesejo').value = 'R$ 6.000,00';
    await salvarDesejo();
    registrarAporteComLancamento(1800, contas[0].nome, 'Tesouro Direto', obterDataBrasilia(), 'Aporte - desejo: Viagem pro litoral', '', { desejoId: desejos[0].id });
    desejos.push({ id: 'dDemo2', nome: 'Curso de inglês', total: 240000, criadoEm: obterDataBrasilia() });
    salvarDesejos();
    metasPoupanca.push({ id: 'mDemo2', nome: 'Viagem de férias', total: 300000, quadrados: sortearQuadradinhos(300000, 20), criadaEm: obterDataBrasilia() });
    salvarMetasPoupanca();
    ['metasPoupanca', 'desejos', 'metaPoup-mDemo'].forEach(n => { uiPrefs['secao_' + n] = true; aplicarSecao(n); }); salvarUiPrefs();
    renderizarInvestimentos();
    document.querySelector('[data-card="metasPoupanca"]').scrollIntoView({ block: 'start' });
  });
  await page.waitForTimeout(800);
  await tiro('metas_poupanca', '[data-card="metasPoupanca"]');
  await page.evaluate(()=>abrirQuadradinho('mDemo', 0));
  await page.waitForTimeout(300);
  await tiro('meta_quadradinho', '#modalQuadradinho .modal-content');
  await page.evaluate(()=>{ fecharModal('modalQuadradinho'); abrirEditarMetaPoupanca('mDemo'); document.getElementById('valorMetaPoup').value = 'R$ 6.000,00'; previaNovaMetaPoupanca(); });
  await page.waitForTimeout(300);
  await tiro('meta_editar', '#modalNovaMetaPoup .modal-content');
  await page.evaluate(()=>fecharModal('modalNovaMetaPoup'));
  await page.evaluate(()=>{ fecharModal('modalQuadradinho'); document.querySelector('[data-card="desejos"]').scrollIntoView({ block: 'start' }); });
  await page.waitForTimeout(500);
  await tiro('desejos', '[data-card="desejos"]');
  await page.evaluate(()=>{ abrirGuardarDesejo(desejos[0].id, 'R$ 300,00'); previaGuardarDesejo(); document.activeElement.blur(); });
  await page.waitForTimeout(300);
  await tiro('desejo_guardar', '#modalGuardarDesejo .modal-content');
  await page.evaluate(()=>fecharModal('modalGuardarDesejo'));

  // 30) primeira vez no app: o tutorial abre por cima e, embaixo, o cartão de boas-vindas
  await page.evaluate(()=>localStorage.clear());
  await page.reload(); await page.waitForTimeout(900);
  await tiro('tutorial', '#modalTutorial .modal-content');
  await page.evaluate(()=>fecharTutorial());
  await page.waitForTimeout(200);
  await tiro('boas_vindas', '#cartaoBoasVindas');

  console.log('\nerros:', erros.length?erros:'nenhum');
  await b.close();
})();
