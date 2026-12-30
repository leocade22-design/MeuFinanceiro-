/* RODADA DE 01/12 — card Preferências (Aparência, Acessibilidade, Sons e Ordem
   dos cards num card só, cada um recolhível; Ajuda dentro de Manual e
   novidades), janela "Novo grupo" no lugar do prompt, participantes opcionais
   que já vêm marcados no rateio, e viagem com moeda de fora e carteira de câmbio. */
const { iniciar } = require('./ajuda');

const CONTATOS = {
  'Bia': { tel: '11987654321', tom: 'neutro', genero: 'f' },
  'Ana': { tel: '11912345678', tom: 'neutro', genero: 'f' },
  'Carlos': { tel: '11955554444', tom: 'neutro', genero: 'm' },
  'Sam': { tel: '', tom: 'neutro', genero: 'n' }
};

iniciar('20 · preferências, grupos com pessoas e viagem', async t => {
  let p = await t.abrir();

  /* ───────────────────────── PREFERÊNCIAS ───────────────────────── */
  t.secao('PREFERÊNCIAS: UM CARD, QUATRO SEÇÕES');
  const estrutura = await p.evaluate(() => {
    __aba('abaConfig');
    const titulos = [...document.querySelectorAll('#abaConfig > .card > h3, #abaConfig > .card h3')].map(h => h.textContent.trim());
    const secoes = [...document.querySelectorAll('#cardPreferencias .titulo-pref')].map(s => s.firstChild.textContent.trim());
    const corpos = ['tema', 'acessibilidade', 'sons', 'ordemCards'].map(n => document.getElementById('corpo-' + n));
    return {
      titulos, secoes,
      dentro: corpos.every(c => c && c.closest('#corpo-preferencias')),
      fechadas: corpos.every(c => c.classList.contains('escondido')),
      cardFechado: document.getElementById('corpo-preferencias').classList.contains('escondido'),
      velhos: ['Letra, modo e ajuda', 'Aparência', 'Sons', 'Ordem dos cards'].filter(x => titulos.includes(x)),
      posicao: titulos.indexOf('Preferências'), antes: titulos[titulos.indexOf('Preferências') - 1]
    };
  });
  t.ok(estrutura.velhos.length === 0, 'os cards antigos (Letra/modo, Aparência, Sons, Ordem dos cards) não existem mais como card');
  t.ok(estrutura.antes === 'Contatos de cobrança', 'Preferências fica onde estava o primeiro deles, logo depois de Contatos de cobrança');
  // (30/12/2026: entrou "Local dos lançamentos", a chave da busca do nome do lugar)
  t.ok(estrutura.secoes.join(' | ') === 'Aparência | Acessibilidade | Sons | Local dos lançamentos | Ordem dos cards', 'cinco seções, na ordem: ' + estrutura.secoes.join(' | '));
  t.ok(estrutura.dentro && estrutura.fechadas, 'as quatro moram dentro do card e nascem fechadas');
  t.ok(estrutura.cardFechado, 'o card Preferências também nasce fechado: só o título aparece');
  const cardTodo = await p.evaluate(() => {
    const aberto = n => !document.getElementById('corpo-' + n).classList.contains('escondido');
    document.querySelector('#cardPreferencias > [onclick="alternarSecao(\'preferencias\')"]').click();
    const r = { abriu: aberto('preferencias'), secoesFechadas: !aberto('tema') && !aberto('sons') };
    alternarSecao('tema');
    document.querySelector('#cardPreferencias > [onclick="alternarSecao(\'preferencias\')"]').click();
    r.fechou = !aberto('preferencias');
    document.querySelector('#cardPreferencias > [onclick="alternarSecao(\'preferencias\')"]').click();
    r.lembrou = aberto('preferencias') && aberto('tema');
    alternarSecao('tema');
    return r;
  });
  t.ok(cardTodo.abriu && cardTodo.secoesFechadas && cardTodo.fechou && cardTodo.lembrou,
    'tocar no título abre e fecha o card inteiro; dentro, cada seção guarda o próprio aberto/fechado');

  const abre = await p.evaluate(() => {
    const aberto = n => !document.getElementById('corpo-' + n).classList.contains('escondido');
    const estado = () => ['tema', 'acessibilidade', 'sons', 'ordemCards'].map(n => aberto(n) ? 1 : 0).join('');
    const clicar = n => document.querySelector(`#cardPreferencias [onclick="alternarSecao('${n}')"]`).click();
    const r = [];
    clicar('tema'); r.push(estado());
    clicar('sons'); r.push(estado());
    clicar('tema'); r.push(estado());
    clicar('acessibilidade'); clicar('ordemCards'); r.push(estado());
    clicar('sons'); clicar('acessibilidade'); clicar('ordemCards'); r.push(estado());
    return r;
  });
  t.ok(abre.join(' ') === '1000 1010 0010 0111 0000', 'cada seção abre e fecha sozinha, sem mexer nas outras (' + abre.join(' → ') + ')');

  t.secao('PREFERÊNCIAS: O QUE SE ESCOLHE CONTINUA SALVANDO');
  await p.evaluate(() => {
    alternarSecao('tema'); alternarSecao('acessibilidade'); alternarSecao('sons');
    const botaoTema = [...document.querySelectorAll('#listaTemas [onclick]')].find(b => /grafite/.test(b.getAttribute('onclick')));
    botaoTema.click();
    document.querySelector('#corpo-acessibilidade [data-letra="grande"]').click();
    const chk = document.getElementById('chkTravarZoom'); chk.checked = true; chk.dispatchEvent(new Event('change'));
    fecharModal('modalAviso');
    alternarSecao('som-despesa');
    const som = document.getElementById('chkSom-despesa'); som.checked = false; som.dispatchEvent(new Event('change'));
  });
  await t.recarregar(p);
  const salvo = await p.evaluate(() => ({
    tema: temaAtual(), letra: tamanhoLetra(), zoom: localStorage.getItem(CHAVE_TRAVAR_ZOOM),
    somDespesa: somLigadoPara('despesa'), somReceita: somLigadoPara('receita'),
    abertas: ['tema', 'acessibilidade', 'sons'].every(n => !document.getElementById('corpo-' + n).classList.contains('escondido'))
  }));
  t.ok(salvo.tema === 'grafite', 'tema escolhido na seção Aparência fica salvo (' + salvo.tema + ')');
  t.ok(salvo.letra === 'grande', 'tamanho da letra fica salvo (' + salvo.letra + ')');
  t.ok(salvo.zoom === '1', 'travar o zoom fica salvo');
  t.ok(salvo.somDespesa === false && salvo.somReceita === true, 'desligar o som da despesa fica salvo, e só o dela');
  t.ok(salvo.abertas, 'as seções que você abriu continuam abertas depois de recarregar');

  const modo = await p.evaluate(() => {
    document.querySelector('#corpo-acessibilidade [data-modo="simples"]').click();
    const simples = document.body.classList.contains('modo-simples');
    const segueAberta = !document.getElementById('corpo-acessibilidade').classList.contains('escondido');
    document.querySelector('#corpo-acessibilidade [data-modo="completo"]').click();
    return { simples, segueAberta, completo: !document.body.classList.contains('modo-simples') };
  });
  t.ok(modo.simples && modo.completo, 'o Modo Simples liga e desliga pela seção Acessibilidade');
  t.ok(modo.segueAberta, 'trocar de modo não fecha a seção onde você está mexendo');

  t.secao('AJUDA EM MANUAL E NOVIDADES');
  const ajuda = await p.evaluate(() => {
    const botoes = [...document.querySelectorAll('#corpo-manual #botoesAjuda button')].map(b => b.textContent.trim());
    document.querySelectorAll('#corpo-manual #botoesAjuda button')[1].click();
    const guia = !document.getElementById('modalGuia').classList.contains('escondido');
    fecharModal('modalGuia');
    return { botoes, guia, foraDaAcess: !document.querySelector('#cardPreferencias .botoes-ajuda') };
  });
  t.ok(ajuda.botoes.join(' | ') === 'Ver o tutorial de novo | Como salvar uma cópia dos dados | Como pôr o app na tela inicial',
    'os três botões de ajuda moram em Manual e novidades: ' + ajuda.botoes.join(' | '));
  t.ok(ajuda.guia && ajuda.foraDaAcess, 'o guia abre de lá, e a Acessibilidade não tem mais ajuda');

  t.secao('ORDEM DOS CARDS DENTRO DE PREFERÊNCIAS');
  const ordem = await p.evaluate(() => {
    __aba('abaConfig');
    if (document.getElementById('corpo-ordemCards').classList.contains('escondido')) alternarSecao('ordemCards');
    const lista = () => [...document.querySelectorAll('#ordemCardsLista [data-item]')].map(el => el.dataset.item).join(',');
    const botao = rot => [...document.querySelectorAll('#seletorAbaOrdem button')].find(b => b.textContent.trim() === rot);
    const n = document.querySelectorAll('#seletorAbaOrdem button').length;
    botao('Gráficos').click();
    const graf = lista();
    botao('Investim.').click();
    const inv = lista();
    botao('Faturas').click();
    return { graf, inv, fat: lista(), n };
  });
  t.ok(ordem.n === 3 && /metas/.test(ordem.graf) && /grupos/.test(ordem.fat) && /desejos/.test(ordem.inv),
    'o seletor Faturas | Gráficos | Investim. troca a lista de cards');

  /* ───────────────────────── JANELA NOVO GRUPO ───────────────────────── */
  p = await t.abrir();
  await p.evaluate(c => { __semear({ contatos: c }); }, CONTATOS);
  await t.recarregar(p);

  t.secao('NOVO GRUPO: JANELA NO LUGAR DO PROMPT');
  const janela = await p.evaluate(() => {
    window.__resposta = 'NÃO DEVIA PERGUNTAR';
    __aba('abaFaturas');
    document.querySelector('#corpo-grupos .btn-adicionar').click();
    const m = document.getElementById('modalNovoGrupo');
    const r = {
      aberta: !m.classList.contains('escondido'),
      titulo: __texto('#tituloModalNovoGrupo'),
      linkPessoas: !document.getElementById('linkPessoasGrupo').classList.contains('escondido'),
      pessoasFechado: document.getElementById('painelPessoasGrupo').classList.contains('escondido'),
      viagemDesligada: !document.getElementById('linkViagemInternacional').classList.contains('escondido')
        && document.getElementById('linkViagemInternacional').tagName === 'BUTTON' && !document.querySelector('#modalNovoGrupo input[type="checkbox"]'),
      moedaEscondida: document.getElementById('blocoMoedaGrupo').classList.contains('escondido'),
      gruposAntes: grupos.length
    };
    document.getElementById('btnSalvarNovoGrupo').click();     // sem nome
    r.aviso = !document.getElementById('modalAviso').classList.contains('escondido');
    fecharModal('modalAviso');
    r.gruposSemNome = grupos.length;
    document.getElementById('inputNomeGrupo').value = 'Show no sábado';
    document.getElementById('btnSalvarNovoGrupo').click();
    r.fechou = m.classList.contains('escondido');
    r.grupo = grupos[grupos.length - 1];
    return r;
  });
  t.ok(janela.aberta && janela.titulo === 'Novo grupo', '"+ Novo grupo" abre a janela "Novo grupo", sem prompt');
  t.ok(janela.linkPessoas && janela.pessoasFechado && janela.viagemDesligada && janela.moedaEscondida,
    '"+ Viagem internacional" e "+ adicionar pessoas" são links discretos, fechados (sem quadradinho de marcar)');
  t.ok(janela.aviso && janela.gruposSemNome === janela.gruposAntes, 'sem nome não cria (o nome é obrigatório)');
  t.ok(janela.fechou && janela.grupo.nome === 'Show no sábado' && janela.grupo.status === 'aberto'
    && !('moeda' in janela.grupo) && !('participantes' in janela.grupo), 'com nome cria o grupo de sempre, sem moeda nem pessoas');

  t.secao('PESSOAS: LISTA COMPACTA COM BUSCA E ETIQUETAS');
  const pessoas = await p.evaluate(() => {
    abrirNovoGrupo();
    document.getElementById('linkPessoasGrupo').click();
    const nomes = () => [...document.querySelectorAll('#listaPessoasGrupo [data-pessoa]')].map(b => b.dataset.pessoa);
    const r = { lista: nomes(), linkSome: document.getElementById('linkPessoasGrupo').classList.contains('escondido'),
      rola: getComputedStyle(document.getElementById('listaPessoasGrupo')).overflowY === 'auto',
      cadastrar: !!document.querySelector('#painelPessoasGrupo .cadastrar') };
    const busca = document.getElementById('buscaPessoasGrupo'); busca.value = 'car'; busca.dispatchEvent(new Event('input'));
    r.filtrada = nomes();
    document.querySelector('#listaPessoasGrupo [data-pessoa="Carlos"]').click();
    busca.value = ''; busca.dispatchEvent(new Event('input'));
    document.querySelector('#listaPessoasGrupo [data-pessoa="Bia"]').click();
    r.etiquetasComListaAberta = !document.getElementById('etiquetasPessoasGrupo').classList.contains('escondido');
    document.querySelector('#painelPessoasGrupo .rodape-seletor').click();      // Pronto
    r.recolheu = document.getElementById('painelPessoasGrupo').classList.contains('escondido');
    r.etiquetas = [...document.querySelectorAll('#etiquetasPessoasGrupo [data-pessoa]')].map(b => b.dataset.pessoa);
    r.linkVolta = !document.getElementById('linkPessoasGrupo').classList.contains('escondido');
    document.querySelector('#etiquetasPessoasGrupo [data-pessoa="Carlos"]').click();   // tira o Carlos
    r.depoisDeTirar = [...document.querySelectorAll('#etiquetasPessoasGrupo [data-pessoa]')].map(b => b.dataset.pessoa);
    document.getElementById('linkPessoasGrupo').click();
    r.reabriu = !document.getElementById('painelPessoasGrupo').classList.contains('escondido');
    r.marcadosNaLista = [...document.querySelectorAll('#listaPessoasGrupo .on')].map(b => b.dataset.pessoa);
    fecharModal('modalNovoGrupo');
    r.contatos = Object.keys(contatos).length;
    return r;
  });
  t.ok(pessoas.lista.join(',') === 'Ana,Bia,Carlos,Sam' && pessoas.linkSome && pessoas.rola && !pessoas.cadastrar && pessoas.contatos === 4,
    '"+ adicionar pessoas" abre uma lista rolável com os contatos (' + pessoas.lista.join(', ') + '), sem cadastrar ninguém');
  t.ok(pessoas.filtrada.join(',') === 'Carlos', 'a busca filtra a lista ("car" → Carlos)');
  t.ok(!pessoas.etiquetasComListaAberta && pessoas.recolheu && pessoas.etiquetas.join(',') === 'Carlos,Bia' && pessoas.linkVolta,
    'recolhida, a lista some e ficam as etiquetas de quem foi marcado: ' + pessoas.etiquetas.join(', '));
  t.ok(pessoas.depoisDeTirar.join(',') === 'Bia' && pessoas.reabriu && pessoas.marcadosNaLista.join(',') === 'Bia',
    'tocar na etiqueta tira a pessoa; "+ adicionar pessoas" reabre a lista com quem ficou marcado');

  // cria um grupo pela janela, marcando pessoas
  const criarGrupo = (nome, quem) => p.evaluate(([nome, quem]) => {
    abrirNovoGrupo();
    document.getElementById('inputNomeGrupo').value = nome;
    if (quem.length) {
      document.getElementById('linkPessoasGrupo').click();
      quem.forEach(n => document.querySelector(`#listaPessoasGrupo [data-pessoa="${n}"]`).click());
      document.querySelector('#painelPessoasGrupo .rodape-seletor').click();
    }
    document.getElementById('btnSalvarNovoGrupo').click();
    return grupos.find(g => g.nome === nome);
  }, [nome, quem]);

  // gasto pelo formulário de verdade: vincula o grupo pela janela de vínculo
  const gastar = (o) => p.evaluate(o => {
    cancelarEdicao();
    alternarTipo('despesa');
    document.getElementById('descricao').value = o.descricao;
    document.getElementById('valor').value = 'R$ ' + o.valor;
    document.getElementById('conta').value = 'Itaú';
    atualizarVisibilidadeForma();
    document.getElementById('formaModo').value = 'À Vista / Débito';
    verificarParcelamento('À Vista / Débito');
    document.getElementById('categoria').value = 'Lazer';
    if (o.grupo) {
      abrirModalGrupoVinculo();
      [...document.querySelectorAll('#listaGruposVinculo button')].find(b => b.textContent.trim() === o.grupo).click();
    }
    const marcado = {
      para: document.getElementById('emprestimoPara').value,
      meio: document.getElementById('emprestimoDividirComigo').value,
      inclui: document.getElementById('emprestimoRateioIncluiVoce').value,
      link: document.getElementById('linkEmprestimo').textContent.trim()
    };
    if (o.tirar && o.tirar.length) {
      abrirModalEmprestimo();
      o.tirar.forEach(n => alternarPessoaRateio(n, 'emprestimo'));
      salvarEmprestimoModal();
    }
    executarSalvarLancamento(parseVal(o.valor));
    const item = lancamentos.find(l => l.descricao === o.descricao);
    const deve = {};
    cobrancasAbertas().filter(c => c.lanc.id === item.id).forEach(c => { deve[c.nome] = Math.round(c.valor * 100) / 100; });
    return { marcado, deve, grupo: item.grupoViagemNome || '' };
  }, o);

  t.secao('GRUPO SEM PESSOAS: IGUAL A HOJE');
  const semGente = await gastar({ descricao: 'Ingresso', valor: '150,00', grupo: 'Show no sábado' });
  t.ok(semGente.marcado.para === '' && semGente.grupo === 'Show no sábado' && !Object.keys(semGente.deve).length,
    'vincular um grupo sem pessoas não marca rateio nenhum');

  t.secao('GRUPO COM UMA PESSOA');
  const praia = await criarGrupo('Praia com a Bia', ['Bia']);
  t.ok(JSON.stringify(praia.participantes) === '["Bia"]', 'o grupo guarda participantes: ["Bia"]');
  const airbnb = await gastar({ descricao: 'Airbnb', valor: '800,00', grupo: 'Praia com a Bia' });
  t.ok(airbnb.marcado.para === 'Bia' && airbnb.marcado.meio === '1' && /empréstimo: Bia/.test(airbnb.marcado.link),
    'o formulário já vem com "empréstimo: Bia", meio a meio');
  t.ok(airbnb.deve.Bia === 400, 'Airbnb de R$ 800 rateado: Bia deve R$ 400 (' + JSON.stringify(airbnb.deve) + ')');
  const gracinha = await gastar({ descricao: 'Lembrancinha', valor: '60,00', grupo: 'Praia com a Bia', tirar: ['Bia'] });
  t.ok(gracinha.marcado.para === 'Bia' && !Object.keys(gracinha.deve).length && gracinha.grupo === 'Praia com a Bia',
    'gasto só seu: desmarcando a Bia, fica no grupo e ninguém deve nada');

  t.secao('GRUPO COM VÁRIAS PESSOAS');
  await criarGrupo('Sítio da turma', ['Ana', 'Carlos', 'Sam']);
  const mercado = await gastar({ descricao: 'Mercado do sítio', valor: '200,00', grupo: 'Sítio da turma' });
  t.ok(mercado.marcado.para === 'Ana, Carlos, Sam' && mercado.marcado.inclui === '1' && mercado.marcado.meio === '',
    'vem marcado com os três, você incluído');
  t.ok(mercado.deve.Ana === 50 && mercado.deve.Carlos === 50 && mercado.deve.Sam === 50,
    'R$ 200 em quatro partes: cada um deve R$ 50 (' + JSON.stringify(mercado.deve) + ')');
  const trilha = await gastar({ descricao: 'Guia da trilha', valor: '120,00', grupo: 'Sítio da turma', tirar: ['Sam'] });
  t.ok(trilha.deve.Ana === 40 && trilha.deve.Carlos === 40 && !('Sam' in trilha.deve),
    'gasto de parte do grupo: sem o Sam, R$ 120 em três (' + JSON.stringify(trilha.deve) + ')');

  t.secao('O QUE O GRUPO NÃO FAZ');
  const limites = await p.evaluate(() => {
    const r = {};
    cancelarEdicao();
    abrirModalGrupoVinculo();
    [...document.querySelectorAll('#listaGruposVinculo button')].find(b => b.textContent.trim() === 'Sítio da turma').click();
    alternarTipo('receita');
    r.receitaLimpa = document.getElementById('emprestimoPara').value === '';
    alternarTipo('despesa');
    r.despesaVolta = document.getElementById('emprestimoPara').value === 'Ana, Carlos, Sam';
    abrirModalGrupoVinculo();
    [...document.querySelectorAll('#listaGruposVinculo button')].find(b => /Praia com a Bia/.test(b.textContent)).click();
    r.trocaJunto = document.getElementById('emprestimoPara').value === 'Bia';
    // tocar de novo no grupo marcado (✓) desvincula
    abrirModalGrupoVinculo();
    [...document.querySelectorAll('#listaGruposVinculo button')].find(b => b.textContent.trim() === '✓ Praia com a Bia').click();
    r.desvinculaLimpa = document.getElementById('emprestimoPara').value === '' && document.getElementById('grupoViagem').value === '';
    // edição de um gasto antigo não ganha rateio sozinha
    cancelarEdicao();
    const ingresso = lancamentos.find(l => l.descricao === 'Ingresso');
    prepararEdicao(ingresso.id);
    abrirModalGrupoVinculo();
    [...document.querySelectorAll('#listaGruposVinculo button')].find(b => b.textContent.trim() === 'Sítio da turma').click();
    r.edicaoIntacta = document.getElementById('emprestimoPara').value === '';
    cancelarEdicao();
    r.contatos = Object.keys(contatos).sort().join(',');
    return r;
  });
  t.ok(limites.receitaLimpa && limites.despesaVolta, 'virar receita tira o rateio do grupo; voltar pra despesa põe de novo');
  t.ok(limites.trocaJunto && limites.desvinculaLimpa, 'trocar de grupo troca as pessoas; tocar no grupo marcado desvincula e tira');
  t.ok(limites.edicaoIntacta, 'editar um gasto antigo e vincular o grupo não cria rateio sozinho');
  t.ok(limites.contatos === 'Ana,Bia,Carlos,Sam', 'ninguém novo foi cadastrado');

  t.secao('EDITAR GRUPO E RENOMEAR CONTATO');
  const editar = await p.evaluate(() => {
    const g = grupos.find(x => x.nome === 'Praia com a Bia');
    abrirModalGrupo(g.id);
    document.querySelector('#rodapeGrupo [onclick="abrirEditarGrupo()"]').click();
    const r = { titulo: __texto('#tituloModalNovoGrupo'),
      pessoasAbertas: [...document.querySelectorAll('#etiquetasPessoasGrupo [data-pessoa]')].map(b => b.dataset.pessoa).join(',') === 'Bia' };
    document.getElementById('linkPessoasGrupo').click();
    document.querySelector('#listaPessoasGrupo [data-pessoa="Carlos"]').click();
    document.getElementById('btnSalvarNovoGrupo').click();
    r.participantes = g.participantes.join(',');
    r.subtitulo = __texto('#subtituloModal');
    fecharModal('modalPanorama');
    renomearContato('Carlos', 'Carlos Eduardo');
    r.depoisDeRenomear = grupos.find(x => x.nome === 'Praia com a Bia').participantes.join(',');
    return r;
  });
  t.ok(editar.titulo === 'Editar grupo' && editar.pessoasAbertas, '"Editar" no detalhe do grupo abre a mesma janela, já com a etiqueta de quem vai junto');
  t.ok(editar.participantes === 'Bia,Carlos' && /com Bia e Carlos/.test(editar.subtitulo), 'dá pra pôr gente num grupo que já existe (' + editar.subtitulo + ')');
  t.ok(editar.depoisDeRenomear === 'Bia,Carlos Eduardo', 'renomear o contato renomeia no grupo também');

  /* ───────────────────────── VIAGEM COM MOEDA DE FORA ───────────────────────── */
  p = await t.abrir();
  await p.evaluate(c => { __semear({ contatos: c }); }, CONTATOS);
  await t.recarregar(p);

  t.secao('VIAGEM INTERNACIONAL: MOEDA E CARTEIRA');
  const viagem = await p.evaluate(() => {
    abrirNovoGrupo();
    document.getElementById('inputNomeGrupo').value = 'Chile 2027';
    document.getElementById('linkViagemInternacional').click();
    const moedaAparece = !document.getElementById('blocoMoedaGrupo').classList.contains('escondido')
      && document.getElementById('linkViagemInternacional').classList.contains('escondido');
    const opcoes = [...document.querySelectorAll('#seletorMoedaGrupo button')].map(b => b.textContent.trim());
    const listaFechada = document.getElementById('painelMoedas').classList.contains('escondido')
      && __texto('#linkOutraMoeda') === '+ outra moeda';
    document.getElementById('btnSalvarNovoGrupo').click();          // sem escolher a moeda
    const pediuMoeda = !document.getElementById('modalAviso').classList.contains('escondido');
    fecharModal('modalAviso');
    // "+ outra moeda": lista com busca, por nome ou sigla
    document.getElementById('linkOutraMoeda').click();
    const moedasNaLista = [...document.querySelectorAll('#listaMoedas [data-moeda]')].map(b => b.dataset.moeda);
    const busca = document.getElementById('buscaMoeda');
    busca.value = 'libra'; busca.dispatchEvent(new Event('input'));
    const porNome = [...document.querySelectorAll('#listaMoedas [data-moeda]')].map(b => b.dataset.moeda);
    busca.value = 'ars'; busca.dispatchEvent(new Event('input'));
    const porSigla = [...document.querySelectorAll('#listaMoedas [data-moeda]')].map(b => b.dataset.moeda);
    busca.value = 'Florim de Aruba'; busca.dispatchEvent(new Event('input'));
    const usarDigitada = __texto('#listaMoedas');
    busca.value = 'chileno'; busca.dispatchEvent(new Event('input'));
    document.querySelector('#listaMoedas [data-moeda="CLP"]').click();
    const depois = { botoes: [...document.querySelectorAll('#seletorMoedaGrupo button')].map(b => b.textContent.trim() + (b.getAttribute('aria-pressed') === 'true' ? '✓' : '')),
      fechouLista: document.getElementById('painelMoedas').classList.contains('escondido') };
    document.getElementById('btnSalvarNovoGrupo').click();
    const g = grupos.find(x => x.nome === 'Chile 2027');
    const sel = document.getElementById('conta');
    return {
      moedaAparece, opcoes, listaFechada, pediuMoeda, moedasNaLista, porNome, porSigla, usarDigitada, depois,
      codigo: g && g.moeda.codigo, carteira: g && g.carteira, casas: g && g.moeda.casas,
      naLista: [...sel.querySelectorAll('optgroup[data-carteiras] option')].map(o => o.value)
    };
  });
  t.ok(viagem.moedaAparece && viagem.opcoes.join('|') === 'Dólar|Euro' && viagem.listaFechada,
    'tocar em "+ Viagem internacional" mostra Dólar e Euro em destaque e "+ outra moeda", com a lista fechada');
  t.ok(viagem.moedasNaLista.length >= 30 && viagem.moedasNaLista.includes('CLP') && viagem.moedasNaLista.includes('GBP') && viagem.moedasNaLista.includes('JPY') && !viagem.moedasNaLista.includes('USD'),
    '"+ outra moeda" abre a lista (' + viagem.moedasNaLista.length + ' moedas, peso chileno sem destaque)');
  t.ok(viagem.porNome.join() === 'GBP,EGP' && viagem.porSigla.join() === 'ARS' && /Usar “Florim de Aruba” como moeda/.test(viagem.usarDigitada),
    'a busca acha por nome ("libra" → GBP, EGP) e por sigla ("ars" → ARS); o que não está na lista entra pelo nome');
  t.ok(viagem.depois.botoes.join('|') === 'Dólar|Euro|Peso chileno✓' && viagem.depois.fechouLista,
    'escolhida na lista, a moeda aparece marcada junto de Dólar e Euro, e a lista fecha');
  t.ok(viagem.pediuMoeda, 'viagem internacional sem moeda escolhida não salva');
  t.ok(viagem.codigo === 'CLP' && viagem.casas === 0 && viagem.carteira === 'Pesos · Chile 2027', 'o grupo guarda a moeda (CLP, sem centavos) e ganha a carteira "' + viagem.carteira + '"');
  t.ok(viagem.naLista.join() === 'Pesos · Chile 2027', 'a carteira aparece em Conta / Cartão do lançamento');

  // escolhe a carteira no formulário de verdade
  const escolherCarteira = () => p.evaluate(() => {
    cancelarEdicao();
    const sel = document.getElementById('conta');
    sel.value = 'Pesos · Chile 2027';
    sel.dispatchEvent(new Event('change'));
  });
  const digitar = (v) => p.evaluate(v => {
    const campo = document.getElementById('valor');
    campo.value = v;
    campo.dispatchEvent(new Event('input'));
  }, v);

  t.secao('SEM COMPRA DE CÂMBIO, NÃO HÁ COTAÇÃO');
  await escolherCarteira();
  await digitar('350');
  const semCompra = await p.evaluate(() => {
    const r = { previa: __texto('#previaCarteira'), alerta: document.getElementById('previaCarteira').classList.contains('alerta') };
    document.getElementById('descricao').value = 'Café';
    salvarLancamento(new Event('submit'));
    r.aviso = window.__ultimoAviso;
    fecharModal('modalAviso');
    r.qtd = lancamentos.length;
    return r;
  });
  t.ok(semCompra.alerta && /compra de câmbio/.test(semCompra.previa) && semCompra.aviso === 'semCambio' && semCompra.qtd === 0,
    'gasto em pesos antes de comprar câmbio: a prévia avisa e não salva');

  t.secao('COMPRA DE CÂMBIO DUAS VEZES, COTAÇÕES DIFERENTES');
  const comprar = (reais, pesos, data) => p.evaluate(([reais, pesos, data]) => {
    const g = grupos.find(x => x.nome === 'Chile 2027');
    abrirModalGrupo(g.id);
    [...document.querySelectorAll('#carteiraDoGrupo button')].find(b => /Comprar/.test(b.textContent)).click();
    document.getElementById('cambioData').value = data;
    document.getElementById('cambioConta').value = 'Itaú';
    const r = document.getElementById('cambioReais'); r.value = reais; r.dispatchEvent(new Event('input'));
    const m = document.getElementById('cambioMoedaCompra'); m.value = pesos; m.dispatchEvent(new Event('input'));
    const previa = __texto('#previaCambio');
    document.getElementById('btnSalvarCambio').click();
    fecharModal('modalPanorama');
    return previa;
  }, [reais, pesos, data]);
  const saldoAntes = await p.evaluate(() => { const h = new Date(obterDataBrasilia() + 'T12:00:00'); const r = resumoDoMes(h.getMonth(), h.getFullYear()).porContaAcumulado; return { itau: r['Itaú'] || 0, total: Object.values(r).reduce((a, b) => a + b, 0) }; });
  const previa1 = await comprar('50000', '100000', await p.evaluate(() => __dia(-3)));
  const previa2 = await comprar('60000', '100000', await p.evaluate(() => __dia(-1)));
  const compras = await p.evaluate(() => {
    const g = grupos.find(x => x.nome === 'Chile 2027');
    const est = estadoDaCarteira(g);
    const h = new Date(obterDataBrasilia() + 'T12:00:00');
    const r = resumoDoMes(h.getMonth(), h.getFullYear()).porContaAcumulado;
    const ts = transferencias.filter(t => t.destino === g.carteira);
    return { moeda: est.moeda, reais: est.reais, media: est.media, cotacoes: ts.map(t => t.cotacao).sort(),
      itau: r['Itaú'] || 0, carteira: r[g.carteira] || 0, total: Object.values(r).reduce((a, b) => a + b, 0),
      despesas: lancamentos.length };
  });
  t.ok(/1 peso = R\$ 0,0050/.test(previa1) && /R\$ 0,0060/.test(previa2), 'a janela mostra a cotação da compra (' + previa1.split('·')[0].trim() + ')');
  t.ok(compras.cotacoes.join() === '0.005,0.006', 'cada compra guarda a sua cotação: ' + compras.cotacoes.join(' e '));
  t.ok(compras.moeda === 200000 && compras.reais === 1100 && Math.abs(compras.media - 0.0055) < 1e-9,
    'carteira com 200.000 pesos que custaram R$ 1.100 → cotação média R$ 0,0055');
  t.ok(Math.abs((saldoAntes.itau - compras.itau) - 1100) < 0.001 && Math.abs(compras.carteira - 1100) < 0.001 && Math.abs(compras.total - saldoAntes.total) < 0.001 && compras.despesas === 0,
    'compra de câmbio é transferência: sai R$ 1.100 do Itaú, entra na carteira, o saldo total não muda e não vira despesa');

  t.secao('GASTO EM PESOS: CONVERTE PELA MÉDIA E DESCONTA DA CARTEIRA');
  await escolherCarteira();
  const form = await p.evaluate(() => ({
    rotulo: __texto('#labelValor'), formaEscondida: document.getElementById('grupoFormaModo').classList.contains('escondido'),
    grupo: __texto('#linkGrupo')
  }));
  t.ok(form.rotulo === 'Valor em pesos' && form.formaEscondida && form.grupo === 'grupo: Chile 2027',
    'escolher a carteira troca o Valor pra pesos, tira a Forma/Modo e já vincula o grupo da viagem');
  await digitar('20000');
  const gasto = await p.evaluate(() => {
    const r = { campo: document.getElementById('valor').value, previa: __texto('#previaCarteira') };
    document.getElementById('descricao').value = 'Empanadas';
    document.getElementById('categoria').value = 'Alimentação';
    salvarLancamento(new Event('submit'));
    r.confirma = __texto('#confirmLancValor');
    confirmarSalvarLancamento();
    const l = lancamentos.find(x => x.descricao === 'Empanadas');
    r.l = l;
    r.lista = [...document.querySelectorAll('#listaLancamentos .item-lancamento')].map(el => el.innerText.replace(/\s+/g, ' ')).find(t => /Empanadas/.test(t)) || '';
    const g = grupos.find(x => x.nome === 'Chile 2027');
    r.est = estadoDaCarteira(g);
    return r;
  });
  t.ok(gasto.campo === 'CLP 20.000' && /≈ R\$ 110,00/.test(gasto.previa) && /0,0055/.test(gasto.previa),
    'digitando 20.000 pesos a prévia mostra ≈ R$ 110,00 pela cotação média R$ 0,0055');
  t.ok(/20\.000 pesos ≈ R\$ 110,00/.test(gasto.confirma), 'a confirmação mostra os dois: ' + gasto.confirma);
  t.ok(gasto.l && gasto.l.valor === '110,00' && gasto.l.valorMoeda === 20000 && gasto.l.cotacao === 0.0055 && gasto.l.conta === 'Pesos · Chile 2027' && gasto.l.grupoViagemNome === 'Chile 2027',
    'o lançamento guarda R$ 110,00, os 20.000 pesos e a cotação 0,0055, na carteira e no grupo');
  t.ok(/20\.000 pesos · cotação R\$ 0,0055/.test(gasto.lista), 'na lista: "20.000 pesos · cotação R$ 0,0055"');
  t.ok(gasto.est.moeda === 180000 && gasto.est.reais === 990, 'a carteira fica com 180.000 pesos (R$ 990)');

  t.secao('EDITAR O GASTO MANTÉM A COTAÇÃO DELE');
  const edicao = await p.evaluate(() => {
    const l = lancamentos.find(x => x.descricao === 'Empanadas');
    prepararEdicao(l.id);
    const r = { campo: document.getElementById('valor').value, rotulo: __texto('#labelValor'), previa: __texto('#previaCarteira') };
    const campo = document.getElementById('valor'); campo.value = '30000'; campo.dispatchEvent(new Event('input'));
    salvarLancamento(new Event('submit'));
    const depois = lancamentos.find(x => x.descricao === 'Empanadas');
    r.valor = depois.valor; r.moeda = depois.valorMoeda; r.cotacao = depois.cotacao;
    return r;
  });
  t.ok(edicao.campo === 'CLP 20.000' && edicao.rotulo === 'Valor em pesos' && /a deste gasto/.test(edicao.previa), 'editar volta o valor em pesos, com a cotação do próprio gasto');
  t.ok(edicao.valor === '165,00' && edicao.moeda === 30000 && edicao.cotacao === 0.0055, 'corrigido pra 30.000 pesos: R$ 165,00 na mesma cotação');

  t.secao('GASTO MAIOR QUE A CARTEIRA: LANÇA E AVISA');
  await escolherCarteira();
  await digitar('170000');
  const exato = await p.evaluate(() => __texto('#previaCarteira'));
  await digitar('180000');
  const estouro = await p.evaluate(() => ({ previa: __texto('#previaCarteira'), alerta: document.getElementById('previaCarteira').classList.contains('alerta') }));
  t.ok(/≈ R\$ 935,00/.test(exato) && /Fica na carteira: 0 pesos/.test(exato), 'gastar o que sobrou leva os R$ 935 que restavam, sem sobra de centavo');
  t.ok(estouro.alerta && /≈ R\$ 995,00/.test(estouro.previa) && /negativa em 10\.000 pesos/.test(estouro.previa),
    '10.000 pesos além da carteira: o que tinha sai pela média, o resto pela última compra (R$ 935 + R$ 60) e a prévia avisa');
  await p.evaluate(() => cancelarEdicao());

  t.secao('DÉBITO E CRÉDITO NO EXTERIOR CONTINUAM COMO HOJE');
  const cartao = await p.evaluate(() => {
    cancelarEdicao();
    const g = grupos.find(x => x.nome === 'Chile 2027');
    abrirModalGrupoVinculo();
    [...document.querySelectorAll('#listaGruposVinculo button')].find(b => b.textContent.trim() === 'Chile 2027').click();
    document.getElementById('descricao').value = 'Jantar no cartão';
    document.getElementById('valor').value = 'R$ 230,00';
    document.getElementById('conta').value = 'Itaú';
    atualizarVisibilidadeForma();
    document.getElementById('formaModo').value = 'Crédito à Vista';
    verificarParcelamento('Crédito à Vista');
    salvarLancamento(new Event('submit'));
    confirmarSalvarLancamento();
    const l = lancamentos.find(x => x.descricao === 'Jantar no cartão');
    return { l, rotulo: __texto('#labelValor'), carteira: estadoDaCarteira(g).moeda };
  });
  t.ok(cartao.l.valor === '230,00' && cartao.l.valorMoeda === undefined && cartao.l.grupoViagemNome === 'Chile 2027' && cartao.carteira === 170000,
    'gasto no cartão vinculado à viagem: em reais, sem mexer na carteira');

  t.secao('TROCAR DE VOLTA: A DIFERENÇA VIRA LANÇAMENTO');
  const volta = await p.evaluate(() => {
    const g = grupos.find(x => x.nome === 'Chile 2027');
    const h = new Date(obterDataBrasilia() + 'T12:00:00');
    const itauAntes = resumoDoMes(h.getMonth(), h.getFullYear()).porContaAcumulado['Itaú'];
    abrirModalGrupo(g.id);
    [...document.querySelectorAll('#carteiraDoGrupo button')].find(b => /Trocar de volta/.test(b.textContent)).click();
    const r = { sugerido: document.getElementById('cambioMoedaVolta').value };
    document.getElementById('cambioConta').value = 'Itaú';
    const campo = document.getElementById('cambioReais'); campo.value = '85000'; campo.dispatchEvent(new Event('input'));
    r.previa = __texto('#previaCambio');
    document.getElementById('btnSalvarCambio').click();
    const t = transferencias.find(x => x.origem === g.carteira);
    const perda = lancamentos.find(l => l.cambioDe === t.id);
    const depois = resumoDoMes(h.getMonth(), h.getFullYear()).porContaAcumulado;
    r.t = t; r.perda = perda;
    r.itau = Math.round((depois['Itaú'] - itauAntes) * 100) / 100;
    r.carteira = Math.round((depois[g.carteira] || 0) * 100) / 100;
    r.est = estadoDaCarteira(g);
    r.bloco = __texto('#carteiraDoGrupo');
    fecharModal('modalPanorama');
    return r;
  });
  t.ok(volta.sugerido === 'CLP 170.000', 'a troca já sugere o saldo inteiro da carteira (' + volta.sugerido + ')');
  t.ok(/custaram R\$ 935,00/.test(volta.previa) && /perda de R\$ 85,00/.test(volta.previa), 'a prévia mostra o custo (R$ 935) e a perda (R$ 85)');
  t.ok(volta.t && volta.t.valor === '935,00' && volta.t.destino === 'Itaú' && volta.t.recebido === '850,00', 'vira transferência carteira → Itaú pelo custo');
  t.ok(volta.perda && volta.perda.tipo === 'despesa' && volta.perda.descricao === 'Perda no câmbio' && volta.perda.valor === '85,00' && volta.perda.grupoViagemNome === 'Chile 2027',
    'a diferença vira a despesa "Perda no câmbio" de R$ 85,00, no grupo');
  t.ok(volta.itau === 850 && volta.carteira === 0 && volta.est.moeda === 0, 'no fim: entram R$ 850 líquidos no Itaú e a carteira zera');

  t.secao('ENCERRAR, RENOMEAR, EXCLUIR A TROCA');
  const fim = await p.evaluate(() => {
    const g = grupos.find(x => x.nome === 'Chile 2027');
    const r = {};
    abrirModalGrupo(g.id);
    abrirEditarGrupo();
    r.travada = [...document.querySelectorAll('#seletorMoedaGrupo button')].every(b => b.disabled)
      && document.getElementById('linkTirarViagem').classList.contains('escondido')
      && document.getElementById('linkOutraMoeda').classList.contains('escondido') && /não muda/.test(__texto('#notaMoedaFixa'));
    document.getElementById('inputNomeGrupo').value = 'Chile';
    document.getElementById('btnSalvarNovoGrupo').click();
    fecharModal('modalPanorama');
    r.carteira = g.carteira;
    r.contaDoGasto = lancamentos.find(l => l.descricao === 'Empanadas').conta;
    r.transf = transferencias.every(t => t.origem === 'Pesos · Chile' || t.destino === 'Pesos · Chile');
    alternarStatusGrupo(g.id);
    r.saiuDaLista = ![...document.querySelectorAll('#conta option')].some(o => o.value === 'Pesos · Chile');
    abrirModalGrupo(g.id);
    r.blocoNoFechado = !!document.getElementById('carteiraDoGrupo') && !/Comprar/.test(__texto('#carteiraDoGrupo'));
    fecharModal('modalPanorama');
    const tv = transferencias.find(t => t.origem === 'Pesos · Chile');
    abrirAcoesTransferencia(tv.id);
    excluirTransferencia();
    r.perdaFoi = !lancamentos.some(l => l.descricao === 'Perda no câmbio');
    r.voltaSaldo = estadoDaCarteira(g).moeda;
    return r;
  });
  t.ok(fim.travada, 'com movimento na carteira, a moeda do grupo não muda mais');
  t.ok(fim.carteira === 'Pesos · Chile' && fim.contaDoGasto === 'Pesos · Chile' && fim.transf, 'renomear o grupo renomeia a carteira nos gastos e nas compras');
  t.ok(fim.saiuDaLista && fim.blocoNoFechado, 'grupo encerrado: a carteira sai de Conta / Cartão, mas continua no detalhe como histórico');
  t.ok(fim.perdaFoi && fim.voltaSaldo === 170000, 'excluir a troca de volta leva a "Perda no câmbio" junto e os pesos voltam pra carteira');

  /* ───────────────────────── AJUSTE DE SALDO: CORRIGIR OU EXCLUIR ───────────────────────── */
  p = await t.abrir();
  t.secao('AJUSTE DE SALDO DIGITADO ERRADO');
  const ajuste = await p.evaluate(() => {
    const c = contas.find(x => x.nome === 'Itaú');
    c.saldoInicial = '1.000,00'; c.saldoInicialEm = __dia(-10); salvarContas(); atualizarTudo();
    const r = { inicio: saldoHojeDaConta('Itaú') };
    // o ajuste errado: digitou 1.050 em vez de 1.030
    contaAcoesId = c.id;
    abrirCorrigirSaldo();
    const campo = document.getElementById('saldoRealConta'); campo.value = '105000'; campo.dispatchEvent(new Event('input'));
    confirmarCorrecaoSaldo();
    fecharModal('modalAviso');
    r.depoisDoErrado = saldoHojeDaConta('Itaú');
    abrirHistoricoCorrecoes();
    document.querySelector('#listaCorrecoesSaldo [data-ajuste]').click();
    r.aberto = !document.getElementById('modalEditarAjuste').classList.contains('escondido');
    r.campo = document.getElementById('valorAjusteCerto').value;
    r.texto = __texto('#textoEditarAjuste');
    const v = document.getElementById('valorAjusteCerto'); v.value = '103000'; v.dispatchEvent(new Event('input'));
    r.previa = __texto('#previaEditarAjuste');
    document.getElementById('btnSalvarAjuste').click();
    r.corrigido = saldoHojeDaConta('Itaú');
    r.registros = correcoesSaldo.length;
    r.registro = Object.assign({}, correcoesSaldo[0]);
    r.lista = __texto('#listaCorrecoesSaldo');
    // e agora exclui
    document.querySelector('#listaCorrecoesSaldo [data-ajuste]').click();
    excluirAjusteSaldo();
    r.excluido = saldoHojeDaConta('Itaú');
    r.registrosDepois = correcoesSaldo.length;
    r.saldoInicial = contas.find(x => x.nome === 'Itaú').saldoInicial;
    return r;
  });
  t.ok(ajuste.inicio === 1000 && ajuste.depoisDoErrado === 1050, 'o ajuste errado leva o Itaú de R$ 1.000 pra R$ 1.050');
  t.ok(ajuste.aberto && ajuste.campo === 'R$ 1.050,00' && /mostrava R\$ 1\.000,00/.test(ajuste.texto), 'tocar no ajuste abre a janela com o que foi digitado (R$ 1.050,00)');
  t.ok(/passa a ser de \+ R\$ 30,00 \(era \+ R\$ 50,00\)/.test(ajuste.previa) && /fica R\$ 1\.030,00/.test(ajuste.previa), 'a prévia diz como fica: ' + ajuste.previa);
  t.ok(ajuste.corrigido === 1030 && ajuste.registros === 1 && ajuste.registro.diferenca === 30 && ajuste.registro.depois === 1030 && ajuste.registro.antes === 1000,
    'corrigir refaz o mesmo ajuste (+ R$ 30), sem criar outro: saldo R$ 1.030');
  t.ok(/corrigido em/.test(ajuste.lista), 'a lista mostra que o ajuste foi corrigido');
  t.ok(ajuste.excluido === 1000 && ajuste.registrosDepois === 0 && ajuste.saldoInicial === '1000,00', 'excluir desfaz o ajuste inteiro: volta pra R$ 1.000 e o registro sai');
});
