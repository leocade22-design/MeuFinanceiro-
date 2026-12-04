/* RODADA DE 04/12 — Contatos de cobrança em "Meus dados" e "Contatos salvos",
   Grupos de investimento dentro de Contas e categorias, observação no aporte e
   no consórcio, títulos da aba Gráficos sem cor própria, a frase do card
   principal em duas linhas, a janela "Vincular a um grupo" sem seletor
   duplicado (e sem perder o grupo encerrado ao editar) e a chave Pix sem
   padrão fixo. */
const { iniciar } = require('./ajuda');

iniciar('21 · ajustes, aporte, consórcio, gráficos e vínculo de grupo', async t => {
  let p = await t.abrir();

  t.secao('CONTATOS DE COBRANÇA: MEUS DADOS E CONTATOS SALVOS');
  await p.evaluate(() => { __semear({ contatos: { 'Bia': { tel: '11987654321', tom: 'neutro' }, 'Carlos': { tel: '', tom: 'neutro' } } }); });
  await t.recarregar(p);
  const contatosCard = await p.evaluate(() => {
    __aba('abaConfig');
    const dentro = (id, sec) => !!document.getElementById(id).closest('#corpo-' + sec);
    const r = {
      meusFechado: document.getElementById('corpo-meusDados').classList.contains('escondido'),
      salvosFechado: document.getElementById('corpo-contatosSalvos').classList.contains('escondido'),
      meus: ['inputMeuNome', 'seletorMeuGenero', 'inputChavePix'].every(id => dentro(id, 'meusDados')),
      salvos: dentro('listaContatos', 'contatosSalvos') && !!document.querySelector('#corpo-contatosSalvos [onclick*="abrirModalContatoCobranca"]'),
      generoSolto: !!document.querySelector('#corpo-contatos > .seletor-opcoes, #corpo-contatosSalvos #seletorMeuGenero'),
      resumoMeus: __texto('#resumoFechado-meusDados'),
      resumoSalvos: __texto('#resumoFechado-contatosSalvos'),
      pix: chavePix(), campoPix: document.getElementById('inputChavePix').value,
      numeroAntigo: document.documentElement.innerHTML.includes('99952')
    };
    alternarSecao('meusDados');
    r.abreSozinho = !document.getElementById('corpo-meusDados').classList.contains('escondido')
      && document.getElementById('corpo-contatosSalvos').classList.contains('escondido');
    const nome = document.getElementById('inputMeuNome'); nome.value = 'Léo'; nome.dispatchEvent(new Event('input'));
    const pix = document.getElementById('inputChavePix'); pix.value = 'leo@exemplo.com'; pix.dispatchEvent(new Event('input'));
    r.resumoDepois = __texto('#resumoFechado-meusDados');
    return r;
  });
  t.ok(contatosCard.meusFechado && contatosCard.salvosFechado, 'dentro do card, "Meus dados" e "Contatos salvos" nascem recolhidos');
  t.ok(contatosCard.meus && contatosCard.salvos && !contatosCard.generoSolto,
    'nome, gênero e chave Pix moram em "Meus dados"; a lista e o "+ Novo contato" em "Contatos salvos"');
  t.ok(contatosCard.resumoMeus === 'sem nome · sem Pix' && contatosCard.resumoSalvos === '2 contatos',
    'fechados, cada um diz o que tem: "' + contatosCard.resumoMeus + '" e "' + contatosCard.resumoSalvos + '"');
  t.ok(contatosCard.abreSozinho && contatosCard.resumoDepois === 'Léo · Pix cadastrado', 'cada bloco abre sozinho, e o resumo acompanha o que você digita');
  t.ok(contatosCard.pix === '' && contatosCard.campoPix === '' && !contatosCard.numeroAntigo,
    'instalação nova não vem com chave Pix de ninguém: o campo começa em branco');

  t.secao('GRUPOS DE INVESTIMENTO EM CONTAS E CATEGORIAS');
  const gruposInv = await p.evaluate(() => {
    const titulos = [...document.querySelectorAll('#abaConfig > .card h3')].map(h => h.textContent.trim());
    const botao = [...document.querySelectorAll('#corpo-contasCategorias button')].find(b => /Grupos de investimento/.test(b.textContent));
    const r = { cardSolto: titulos.includes('Grupos de investimento'), botao: botao ? botao.textContent.replace(/\s+/g, ' ').trim() : '' };
    botao.click();
    r.janela = !document.getElementById('modalGruposInvestimento').classList.contains('escondido');
    r.lista = [...document.querySelectorAll('#listaTiposAtivoGerenciar [data-item]')].map(d => d.dataset.item);
    r.pegador = !!document.querySelector('#listaTiposAtivoGerenciar [data-pegador]');
    document.querySelector('#listaTiposAtivoGerenciar [data-abrir]').click();
    r.acoes = !document.getElementById('modalAcoesTipoAtivo').classList.contains('escondido');
    fecharModal('modalAcoesTipoAtivo');
    document.querySelector('#modalGruposInvestimento .btn-adicionar').click();
    document.getElementById('nomeTipoAtivo').value = 'Cripto';
    salvarTipoAtivo();
    r.criado = tiposAtivo.includes('Cripto') && [...document.querySelectorAll('#listaTiposAtivoGerenciar [data-item]')].some(d => d.dataset.item === 'Cripto');
    fecharModal('modalGruposInvestimento');
    // o atalho do aporte abre a mesma janela por cima, sem fechar o aporte
    abrirFormAporte();
    document.querySelector('#modalAporte [onclick="irParaGruposInvestimento()"]').click();
    r.atalho = !document.getElementById('modalGruposInvestimento').classList.contains('escondido')
      && !document.getElementById('modalAporte').classList.contains('escondido');
    r.selectDoAporte = [...document.querySelectorAll('#tipoAtivoAporte option')].some(o => o.value === 'Cripto');
    fecharModal('modalGruposInvestimento'); fecharModal('modalAporte');
    return r;
  });
  t.ok(!gruposInv.cardSolto && /Grupos de investimento · \d+ grupos/.test(gruposInv.botao), 'o card solto saiu de Ajustes; virou o 3º botão de Contas e categorias (' + gruposInv.botao + ')');
  t.ok(gruposInv.janela && gruposInv.lista.length >= 3 && gruposInv.pegador && gruposInv.acoes, 'a janela tem a mesma lista: arrastar pra reordenar e tocar pra renomear ou excluir');
  t.ok(gruposInv.criado && gruposInv.selectDoAporte, 'criar grupo continua funcionando, e ele já aparece no aporte');
  t.ok(gruposInv.atalho, '"gerenciar grupos" no aporte abre a janela por cima, sem perder o aporte');

  t.secao('OBSERVAÇÃO NO NOVO APORTE');
  const aporte = await p.evaluate(() => {
    abrirFormAporte();
    const r = { linkVisivel: !document.getElementById('linkObsAporte').classList.contains('escondido'),
      campoEscondido: document.getElementById('obsAporte').classList.contains('escondido'), rotulo: __texto('#linkObsAporte') };
    document.getElementById('linkObsAporte').click();
    r.abriu = !document.getElementById('obsAporte').classList.contains('escondido');
    document.getElementById('valorAporte').value = 'R$ 300,00';
    document.getElementById('obsAporte').value = 'Reserva da viagem';
    salvarAporteModal(new Event('submit'));
    const l = lancamentos.find(x => x.categoria === 'Investimento');
    r.obs = l && l.observacao;
    r.lista = [...document.querySelectorAll('#listaLancamentos .item-lancamento')].map(el => el.innerText).find(t => /Aporte/.test(t)) || '';
    abrirFormAporte();
    r.limpo = document.getElementById('obsAporte').value === '' && document.getElementById('obsAporte').classList.contains('escondido');
    fecharModal('modalAporte');
    return r;
  });
  t.ok(aporte.linkVisivel && aporte.campoEscondido && aporte.rotulo === '+ adicionar observação' && aporte.abriu,
    'o aporte tem o "+ adicionar observação" discreto, que vira campo ao tocar');
  t.ok(aporte.obs === 'Reserva da viagem' && /Reserva da viagem/.test(aporte.lista), 'a observação vai no lançamento do aporte (campo observacao) e aparece na lista');
  t.ok(aporte.limpo, 'o próximo aporte começa sem observação');

  t.secao('OBSERVAÇÃO NO CONSÓRCIO, REPASSADA ÀS PARCELAS');
  const consorcio = await p.evaluate(() => {
    abrirFormConsorcio();
    const r = { link: !document.getElementById('linkObsConsorcio').classList.contains('escondido') };
    document.getElementById('nomeConsorcio').value = 'Consórcio Moto';
    document.getElementById('parcelaConsorcio').value = 'R$ 250,00';
    document.getElementById('totalParcelasConsorcio').value = '10';
    document.getElementById('inicioConsorcio').value = __mes(-1, 10);
    document.getElementById('linkObsConsorcio').click();
    document.getElementById('obsConsorcio').value = 'grupo 1234, cota 56';
    salvarConsorcioModal(new Event('submit'));
    const c = consorcios.find(x => x.nome === 'Consórcio Moto');
    const parcelas = () => lancamentos.filter(l => l.fixoId === c.fixoId);
    r.guardou = c.observacao;
    r.obsParcelas = [...new Set(parcelas().map(l => l.observacao))];
    r.card = __texto('#abaInvestimentos');
    // editar a observação muda as parcelas que ainda vão vencer; as que já venceram são histórico
    abrirFormConsorcio(c.id);
    r.reabre = document.getElementById('obsConsorcio').value === 'grupo 1234, cota 56' && !document.getElementById('obsConsorcio').classList.contains('escondido');
    document.getElementById('obsConsorcio').value = 'grupo 1234, cota 56 · lance em março';
    salvarConsorcioModal(new Event('submit'));
    const hoje = obterDataBrasilia();
    r.futuras = [...new Set(parcelas().filter(l => l.data >= hoje && !l.consorcioPagoEm).map(l => l.observacao))];
    r.passadas = [...new Set(parcelas().filter(l => l.data < hoje).map(l => l.observacao))];
    // dar baixa mantém a anotação junto
    const futura = parcelas().find(l => l.data >= hoje);
    const f = fixos.find(x => x.id === c.fixoId);
    registrarPagamentoFixo(f, futura.data.slice(0, 7), 250, futura.data, 'Pix', 'Itaú');
    r.baixa = lancamentos.find(l => l.id === futura.id).observacao;
    return r;
  });
  t.ok(consorcio.link && consorcio.guardou === 'grupo 1234, cota 56', 'o consórcio tem a observação discreta e guarda no cadastro');
  t.ok(consorcio.obsParcelas.join('|') === 'Gasto fixo mensal · grupo 1234, cota 56', 'cada parcela gerada leva a observação: "' + consorcio.obsParcelas.join('|') + '"');
  t.ok(/grupo 1234, cota 56/.test(consorcio.card), 'o card do consórcio na aba Investimentos mostra a observação');
  t.ok(consorcio.reabre && consorcio.futuras.join('|') === 'Gasto fixo mensal · grupo 1234, cota 56 · lance em março'
    && consorcio.passadas.join('|') === 'Gasto fixo mensal · grupo 1234, cota 56',
    'editar a observação muda as parcelas que ainda vão vencer; as que já passaram ficam como estavam');
  t.ok(consorcio.baixa === 'Consórcio · pago via Pix · grupo 1234, cota 56 · lance em março', 'dar baixa numa parcela mantém a observação: "' + consorcio.baixa + '"');

  t.secao('ABA GRÁFICOS: TÍTULOS SEM COR PRÓPRIA E A FRASE EM DUAS LINHAS');
  const graficos = await p.evaluate(() => {
    __aba('abaGraficos');
    const h3s = [...document.querySelectorAll('#abaGraficos h3')];
    const titulo = document.getElementById('tituloGraficoUnico');
    const corNormal = getComputedStyle(document.querySelector('#abaConfig .card h3')).color;
    const r = { comCor: h3s.filter(h => h.style.color).map(h => h.textContent.trim()) };
    const cores = new Set();
    ['receitas', 'contas', 'despesas'].forEach(v => { setVisaoGrafico(v); cores.add(getComputedStyle(titulo).color); r['texto_' + v] = titulo.textContent; });
    r.cores = [...cores]; r.corNormal = corNormal;
    r.outras = [...new Set(h3s.map(h => getComputedStyle(h).color))];
    const spans = [...document.querySelectorAll('#abaGraficos p span[style*="block"]')].filter(s => /crédito|Faturas/.test(s.textContent));
    r.frases = spans.map(s => s.textContent.trim());
    r.umaLinhaCada = spans.every(s => s.getClientRects().length === 1 && s.getBoundingClientRect().height < 20);
    r.semPonto = !spans.some(s => s.textContent.includes('·'));
    return r;
  });
  t.ok(graficos.comCor.length === 0, 'nenhum título da aba Gráficos tem cor própria (nem o amarelo dos outros cards)');
  t.ok(graficos.cores.length === 1 && graficos.cores[0] === graficos.corNormal && graficos.outras.length === 1,
    'Gastos por Categoria fica na cor normal nas três visões, igual aos outros títulos');
  t.ok(graficos.texto_receitas === 'Receitas por Fonte' && graficos.texto_contas === 'Gastos por Conta / Cartão' && graficos.texto_despesas === 'Gastos por Categoria',
    'o texto do título continua trocando com a visão');
  t.ok(graficos.frases.join(' / ') === 'gasto do período, incluindo o que foi no crédito / o saldo da conta fica em Faturas' && graficos.umaLinhaCada && graficos.semPonto,
    'a frase do card principal sai em duas linhas fixas, quebrando depois de "crédito", sem o "·"');

  t.secao('VINCULAR A UM GRUPO: UM SELETOR SÓ');
  const vinculo = await p.evaluate(() => {
    grupos = [{ id: 'gA', nome: 'Praia', status: 'aberto', dataCriacao: __dia(-5) }, { id: 'gB', nome: 'Show', status: 'aberto', dataCriacao: __dia(-5) }];
    salvarGrupos(); popularSelectGrupos(''); renderizarGrupos();
    __aba('abaLancamentos'); cancelarEdicao();
    abrirModalGrupoVinculo();
    const modal = document.getElementById('modalGrupoVinculo');
    const sel = document.getElementById('grupoViagem');
    const botoes = () => [...document.querySelectorAll('#listaGruposVinculo button')].map(b => b.textContent.trim());
    const r = {
      selectEscondido: sel.hidden && sel.offsetParent === null,
      semNovoNoSelect: ![...sel.options].some(o => o.value === '__novo__'),
      antes: botoes(),
      wrapVelho: !!document.getElementById('grupoGrupoViagemWrap')
    };
    [...document.querySelectorAll('#listaGruposVinculo button')].find(b => b.textContent.trim() === 'Praia').click();
    r.link = __texto('#linkGrupo');
    abrirModalGrupoVinculo();
    r.marcado = botoes();
    [...document.querySelectorAll('#listaGruposVinculo button')].find(b => b.textContent.trim() === '✓ Praia').click();
    r.desmarcou = sel.value === '' && __texto('#linkGrupo') === 'vincular a um grupo';
    fecharModal('modalGrupoVinculo');
    return r;
  });
  t.ok(vinculo.selectEscondido && vinculo.semNovoNoSelect && !vinculo.wrapVelho, 'a janela não mostra mais o seletor de lista (ele virou só estado interno, sem "+ Criar novo grupo..." dentro)');
  t.ok(vinculo.antes.join(' | ') === 'Praia | Show | + criar novo grupo', 'sobram os balões dos grupos e um "+ criar novo grupo" no fim: ' + vinculo.antes.join(' | '));
  t.ok(vinculo.link === 'grupo: Praia' && vinculo.marcado.join(' | ') === '✓ Praia | Show | + criar novo grupo',
    'marcado, o grupo ganha ✓ e não aparece botão "desvincular" à parte');
  t.ok(vinculo.desmarcou, 'tocar de novo no grupo marcado desvincula');

  t.secao('EDITAR GASTO DE GRUPO ENCERRADO NÃO PERDE O GRUPO');
  const encerrado = await p.evaluate(() => {
    cancelarEdicao();
    __lancar({ descricao: 'Quiosque', valor: '80,00', conta: 'Itaú', categoria: 'Lazer', forma: 'Pix' });
    const l = lancamentos.find(x => x.descricao === 'Quiosque');
    l.grupoViagemId = 'gA'; l.grupoViagemNome = 'Praia'; salvarLocalStorage();
    alternarStatusGrupo('gA');                         // a viagem acabou
    prepararEdicao(l.id);
    const r = { link: __texto('#linkGrupo') };
    abrirModalGrupoVinculo();
    r.naJanela = [...document.querySelectorAll('#listaGruposVinculo button')].map(b => b.textContent.trim());
    fecharModal('modalGrupoVinculo');
    document.getElementById('descricao').value = 'Quiosque da praia';
    salvarLancamento(new Event('submit'));
    const depois = lancamentos.find(x => x.id === l.id);
    r.grupo = depois.grupoViagemId + '|' + depois.grupoViagemNome;
    r.descricao = depois.descricao;
    return r;
  });
  t.ok(encerrado.link === 'grupo: Praia' && encerrado.naJanela[0] === '✓ Praia (encerrado)', 'editando, o grupo encerrado aparece marcado (e dá pra desmarcar se quiser)');
  t.ok(encerrado.descricao === 'Quiosque da praia' && encerrado.grupo === 'gA|Praia', 'salvar a edição mantém o vínculo com o grupo encerrado (antes ele sumia)');
});
