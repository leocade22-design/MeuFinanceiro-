/* BRIEFING DE 30/12/2026
   1. Voz: a observação não ganha mais "Lançamento via voz" sozinha, e a tela
      de confirmação tem um microfone pequeno ao lado de "Observação": ouve a
      observação, mostra no card pra conferir e só salva no Confirmar (o
      "salvar na hora" de 29/12 foi trocado pelo briefing de 30/12).
   2. Local: "Marcar local" na janela de observação grava a posição (GPS, sem
      internet) e a ficha ganha "ver no mapa". O nome do lugar pela internet
      só com a chave ligada em Ajustes, por um módulo único (RedeExterna), e a
      política de segurança do index.html só deixa o app conectar nele mesmo
      e no serviço de mapas.
   3. Metas de poupança (quadradinhos sorteados de R$ 1 a R$ 300) e Desejos,
      na aba Investimentos. Marcar um quadradinho e guardar num desejo são
      aportes de verdade: descem o saldo da conta e sobem os investimentos.

   Nomes e valores fictícios. */
const fs = require('fs');
const path = require('path');
const { iniciar, RAIZ } = require('./ajuda');

// foto mínima (PNG 2x2) pra testar a foto do desejo sem arquivo no repositório
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');

iniciar('25 · voz, local, metas e desejos', async t => {
  const p = await t.abrir();
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');

  // um "microfone" de mentira: devolve o que estiver em window.__fala, ou o erro em window.__erroFala
  const instalarMicrofone = () => p.evaluate(() => {
    window.SpeechRecognition = class {
      start() {
        setTimeout(() => {
          if (this.onstart) this.onstart();
          setTimeout(() => {
            if (window.__erroFala) { if (this.onerror) this.onerror({ error: window.__erroFala }); }
            else if (this.onresult) this.onresult({ results: [[{ transcript: window.__fala }]] });
            if (this.onend) this.onend();
          }, 30);
        }, 10);
      }
      stop() {}
      abort() { if (this.onerror) this.onerror({ error: 'aborted' }); }
    };
    window.webkitSpeechRecognition = window.SpeechRecognition;
    localStorage.removeItem('meu_financeiro_voz_sem_motor');
  });

  t.secao('VOZ: SEM TEXTO AUTOMÁTICO NA OBSERVAÇÃO');
  t.ok(!/value = 'Lançamento via voz'/.test(html), 'o app não escreve mais "Lançamento via voz" na observação');
  await instalarMicrofone();
  await p.evaluate(() => { interpretarFala('mercado 50 reais no pix'); });
  const conf = await p.evaluate(() => ({ aberto: !document.getElementById('modalVoz').classList.contains('escondido'),
    botoes: [...document.querySelectorAll('#modalVoz button')].map(b => b.textContent.trim()), mic: document.getElementById('btnObsVoz').getAttribute('aria-label'),
    obs: __texto('#vozObservacao'), noCard: !!document.querySelector('.resumo-voz #btnObsVoz') }));
  t.ok(conf.aberto && conf.botoes.includes('Editar') && conf.botoes.includes('Confirmar') && conf.mic === 'Ditar a observação' && conf.noCard && conf.obs === 'nenhuma',
    'a confirmação tem Editar e Confirmar, e um microfone pequeno ao lado de "Observação" (nenhuma), dentro do card');
  await p.evaluate(() => confirmarLancamentoVoz());
  const sem = await p.evaluate(() => lancamentos.find(l => /mercado/i.test(l.descricao)));
  t.ok(sem && sem.observacao === '', 'confirmar sem falar observação: o lançamento sai com a observação vazia');

  await p.evaluate(() => { interpretarFala('uber 32 no pix'); editarLancamentoVoz(); });
  t.ok(await p.evaluate(() => document.getElementById('observacao').value === ''), '"Editar" também abre o formulário com a observação vazia');
  await p.evaluate(() => cancelarEdicao());

  t.secao('VOZ: O MICROFONE DA OBSERVAÇÃO PREENCHE, O CONFIRMAR SALVA');
  await p.evaluate(() => { window.__fala = 'compras da semana com a família'; window.__erroFala = null; interpretarFala('padaria 18 reais no pix'); });
  const n0 = await p.evaluate(() => lancamentos.length);
  await p.click('#btnObsVoz');
  await p.waitForFunction(() => /Compras da semana/.test(__texto('#vozObservacao')), null, { timeout: 5000 });
  const preenchida = await p.evaluate(n => ({ salvou: lancamentos.length !== n, aberto: !document.getElementById('modalVoz').classList.contains('escondido'),
    obs: __texto('#vozObservacao'), mic: document.getElementById('btnObsVoz').getAttribute('aria-label') }), n0);
  t.ok(!preenchida.salvou && preenchida.aberto && preenchida.obs === 'Compras da semana com a família',
    'a fala aparece no card pra conferir, e nada é salvo ainda: "' + preenchida.obs + '"');
  t.ok(preenchida.mic === 'Regravar a observação', 'com observação, o mesmo microfone vira "regravar"');
  await p.evaluate(() => { window.__fala = 'compras do mês com a família'; });
  await p.click('#btnObsVoz');
  await p.waitForFunction(() => /Compras do mês/.test(__texto('#vozObservacao')), null, { timeout: 5000 });
  t.ok(await p.evaluate(n => lancamentos.length === n, n0), 'regravar troca o texto, e ainda não salva');
  await p.evaluate(() => confirmarLancamentoVoz());
  const comObs = await p.evaluate(() => ({ l: lancamentos.find(l => /padaria/i.test(l.descricao)), modal: document.getElementById('modalVoz').classList.contains('escondido') }));
  t.ok(comObs.l && comObs.l.observacao === 'Compras do mês com a família' && comObs.l.valor === '18,00' && comObs.modal,
    'só no Confirmar o lançamento é salvo, com a observação regravada');

  await p.evaluate(() => { window.__erroFala = 'no-speech'; interpretarFala('farmacia 40 no pix'); });
  const n1 = await p.evaluate(() => lancamentos.length);
  await p.click('#btnObsVoz');
  await p.waitForFunction(() => !document.getElementById('statusObsVoz').classList.contains('escondido'), null, { timeout: 5000 });
  const falhou = await p.evaluate(n => ({ salvou: lancamentos.length !== n, aberto: !document.getElementById('modalVoz').classList.contains('escondido'),
    status: __texto('#statusObsVoz'), obs: __texto('#vozObservacao'), pulsa: document.getElementById('btnObsVoz').classList.contains('mic-animando') }), n1);
  t.ok(!falhou.salvou && falhou.aberto && /Não entendi/.test(falhou.status) && falhou.obs === 'nenhuma' && !falhou.pulsa,
    'não ouviu nada: não salva, a confirmação continua aberta e diz pra tocar de novo ou confirmar sem');
  await p.evaluate(() => fecharModal('modalVoz'));

  // aparelho em que o app não ouve direto: a observação vai pela caixa de ditado (mic do teclado)
  await p.evaluate(() => { window.__erroFala = null; localStorage.setItem('meu_financeiro_voz_sem_motor', '1'); interpretarFala('cinema 60 no pix'); });
  await p.click('#btnObsVoz');
  const ditado = await p.evaluate(() => ({ aberto: !document.getElementById('modalDitado').classList.contains('escondido'),
    titulo: __texto('#tituloDitado'), botao: __texto('#btnLancarDitado'), exemplo: document.getElementById('exemploDitado').classList.contains('escondido') }));
  t.ok(ditado.aberto && ditado.titulo === 'Ditar a observação' && ditado.botao === 'Usar na observação' && ditado.exemplo,
    'sem o ouvido do navegador, abre a caixa de ditado pra observação (título e botão certos)');
  await p.evaluate(() => { document.getElementById('textoDitado').value = 'estreia do filme'; lancarTextoDitado(); });
  t.ok(await p.evaluate(() => __texto('#vozObservacao') === 'Estreia do filme' && !lancamentos.some(x => /cinema/i.test(x.descricao))),
    'o texto ditado vai pro card da confirmação, sem salvar');
  await p.evaluate(() => confirmarLancamentoVoz());
  t.ok(await p.evaluate(() => { const l = lancamentos.find(x => /cinema/i.test(x.descricao)); return l && l.observacao === 'Estreia do filme'; }),
    'e o Confirmar salva com a observação ditada');
  await p.evaluate(() => { localStorage.removeItem('meu_financeiro_voz_sem_motor'); abrirDitado(true); });
  t.ok(await p.evaluate(() => { destinoFalaVoz = 'lancamento'; abrirDitado(true); return __texto('#tituloDitado') === 'Ditar o lançamento' && __texto('#btnLancarDitado') === 'Entendi, lançar'; }),
    'o ditado do lançamento continua igual');
  await p.evaluate(() => fecharModal('modalDitado'));

  t.secao('LOCAL: GPS NO APARELHO, "VER NO MAPA" NA FICHA');
  const ctx = p.context();
  await ctx.grantPermissions(['geolocation']);
  await ctx.setGeolocation({ latitude: -23.561414, longitude: -46.655881, accuracy: 12 });
  const externos = [];
  p.on('request', r => { if (!r.url().startsWith(t.BASE) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) externos.push(r.url()); });
  await p.evaluate(() => abrirModalObs());
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => !!localForm, null, { timeout: 10000 });
  const marcado = await p.evaluate(() => ({ local: localForm, info: __texto('#infoLocalObs'), link: __texto('#linkObs'),
    ativo: document.getElementById('btnMarcarLocal').classList.contains('ativo'), rot: document.getElementById('btnMarcarLocal').getAttribute('aria-label') }));
  t.ok(marcado.local.lat === -23.561414 && marcado.local.lng === -46.655881 && marcado.local.precisao === 12,
    '"Marcar local" grava latitude, longitude e a precisão (±12 m)');
  t.ok(/📍 -23\.56141, -46\.65588/.test(marcado.info) && /✕/.test(marcado.info) && marcado.ativo && marcado.rot === 'Local marcado: ver o local' && /📍 local/.test(marcado.link),
    'o ícone do local fica ativo, a etiqueta embaixo mostra a coordenada com ✕, e o link da observação avisa que tem local');
  await p.click('#btnMarcarLocal');
  t.ok(await p.evaluate(() => /±12 m · ver no mapa marcar de novo/.test(__texto('#infoLocalObs')) && localForm.lat === -23.561414),
    'tocar no ícone ativo não marca de novo: mostra o local (precisão, ver no mapa, marcar de novo)');
  await p.evaluate(() => { document.getElementById('obsTemp').value = 'almoço'; salvarObsModal(); __lancar({ descricao: 'Restaurante', valor: '45,00', conta: 'PicPay', forma: 'Pix' }); });
  const rest = await p.evaluate(() => lancamentos.find(x => x.descricao === 'Restaurante'));
  t.ok(rest.local && rest.local.lat === -23.561414 && rest.observacao === 'almoço', 'salvo, o lançamento leva o local (e a observação)');
  t.ok(await p.evaluate(() => localForm === null), 'o próximo lançamento começa sem local');
  await p.evaluate(id => abrirDetalheLancamentoPorId(id), rest.id);
  const ficha = await p.evaluate(() => ({ txt: __texto('#localDaFicha'), href: document.querySelector('#localDaFicha a').href, alvo: document.querySelector('#localDaFicha a').target }));
  t.ok(/Local 📍 Local marcado ver no mapa/.test(ficha.txt) && ficha.href === 'https://www.google.com/maps/search/?api=1&query=-23.561414,-46.655881' && ficha.alvo === '_blank',
    'a ficha ganha "Local · ver no mapa", que abre a posição no Google Maps');
  await p.evaluate(() => fecharModal('modalDetalheCobranca'));
  t.ok(externos.length === 0, 'com a chave desligada (o padrão), marcar o local não fez nenhuma conexão pra fora: ' + externos.length);

  // editar: o local vem junto, e "tirar" tira
  await p.evaluate(id => { prepararEdicao(id); abrirModalObs(); }, rest.id);
  t.ok(await p.evaluate(() => !!localForm && /📍 -23\.56141/.test(__texto('#infoLocalObs')) && document.getElementById('btnMarcarLocal').classList.contains('ativo')),
    'editar o lançamento traz o local de volta pra janela');
  await p.evaluate(() => { tirarLocalDoFormulario(); salvarObsModal(); executarSalvarLancamento(45); });
  t.ok(await p.evaluate(id => !lancamentos.find(x => x.id === id).local, rest.id), '"tirar" e salvar: o lançamento fica sem local');

  // compra parcelada: o local vai pra todas as parcelas, como a foto
  await p.evaluate(() => { abrirModalObs(); });
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => !!localForm, null, { timeout: 10000 });
  await p.evaluate(() => { salvarObsModal(); __lancar({ descricao: 'Geladeira', valor: '3.000,00', conta: 'Itaú', forma: 'Crédito Parcelado', parcelas: 3 }); });
  t.ok(await p.evaluate(() => { const ps = lancamentos.filter(l => /Geladeira/.test(l.descricao)); return ps.length === 3 && ps.every(l => l.local && l.local.lat === -23.561414); }),
    'na compra parcelada, as 3 parcelas ficam com o local');

  // sem permissão: o aviso explica
  await ctx.clearPermissions();
  await p.evaluate(() => { cancelarEdicao(); abrirModalObs(); });
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => /permissão/.test(__texto('#avisoLocalObs')), null, { timeout: 10000 });
  t.ok(await p.evaluate(() => !localForm), 'sem permissão de localização: não marca e explica como liberar');
  await p.evaluate(() => fecharModal('modalObs'));

  t.secao('LOCAL: NOME PELA INTERNET SÓ COM A CHAVE, NUM MÓDULO SÓ');
  const pref = await p.evaluate(() => ({ chk: document.getElementById('chkBuscarNomeLocal').checked, resumo: __texto('#resumoFechado-localPref'),
    aviso: __texto('#corpo-localPref') }));
  t.ok(!pref.chk && pref.resumo === 'só no aparelho', 'em Ajustes → Preferências, "Buscar nome do local pela internet" nasce desligada');
  t.ok(/OpenStreetMap \(overpass-api\.de e nominatim\.openstreetmap\.org\)/.test(pref.aviso) && /nada sai do aparelho: o app continua 100% offline/.test(pref.aviso),
    'o aviso diz pra onde a localização vai quando liga, e que desligada nada sai');
  t.ok(await p.evaluate(async () => (await RedeExterna.nomeDoLocal(-23.5, -46.6)) === null), 'desligada, o módulo devolve nada sem tocar na rede');
  t.ok(externos.length === 0, 'e nenhuma conexão saiu');
  await ctx.grantPermissions(['geolocation']);
  // sem nenhum estabelecimento cadastrado em volta, o app cai na rua (a lista dos lugares é testada na 26)
  await p.route('https://overpass-api.de/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ elements: [] }) }));
  await p.route('https://nominatim.openstreetmap.org/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ name: '', display_name: 'Rua Exemplo, 10, Bairro Exemplo' }) }));
  await p.evaluate(() => { document.getElementById('chkBuscarNomeLocal').checked = true; alternarBuscaNomeLocal(); });
  t.ok(await p.evaluate(() => uiPrefs.buscarNomeLocal === true && __texto('#resumoFechado-localPref') === 'busca o nome pela internet'), 'ligar pede confirmação e fica guardado no aparelho');
  await p.evaluate(() => abrirModalObs());
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => localForm && localForm.nome, null, { timeout: 10000 });
  const comNome = await p.evaluate(() => ({ nome: localForm.nome, info: __texto('#infoLocalObs') }));
  t.ok(comNome.nome === 'Rua Exemplo, 10' && /📍 Rua Exemplo, 10/.test(comNome.info), 'ligada e sem estabelecimento perto, fica o nome da rua: "Rua Exemplo, 10"');
  t.ok(externos.length === 2 && /^https:\/\/overpass-api\.de\/api\/interpreter$/.test(externos[0]) && /^https:\/\/nominatim\.openstreetmap\.org\/reverse\?/.test(externos[1])
    && /lat=-23\.561414&lon=-46\.655881$/.test(externos[1]),
    'as conexões foram só pros dois endereços do OpenStreetMap (lugares perto, depois a rua), levando só a latitude e a longitude');
  await p.evaluate(() => fecharModal('modalObs'));
  const csp = await p.evaluate(async () => { try { await fetch('https://example.com/'); return 'passou'; } catch (e) { return 'recusado'; } });
  t.ok(csp === 'recusado', 'qualquer outro endereço o navegador recusa (política de segurança do index.html)');
  t.ok(/<meta http-equiv="Content-Security-Policy" content="connect-src 'self' https:\/\/nominatim\.openstreetmap\.org https:\/\/overpass-api\.de">/.test(html),
    'a política só deixa o app conectar nele mesmo e nos dois endereços do OpenStreetMap');
  const chamadas = (html.match(/\bfetch\(/g) || []).length - (html.match(/procure "fetch\(" no arquivo/g) || []).length;
  t.ok(chamadas === 2 && /const r = await fetch\(url, Object\.assign\(\{ credentials: 'omit'/.test(html) && /fetch\(urlDoManual\(\)\)/.test(html),
    'no código inteiro só há duas chamadas de rede: o manual (do próprio app) e a do RedeExterna');
  await p.evaluate(() => { document.getElementById('chkBuscarNomeLocal').checked = false; alternarBuscaNomeLocal(); });

  t.secao('METAS DE POUPANÇA: O SORTEIO');
  const sorteio = await p.evaluate(() => {
    let ruins = 0, total = 0;
    [[1000000, 50], [1000000, 34], [500, 5], [1000050, 50], [30000, 1], [12345, 100], [149999, 500]].forEach(([c, n]) => {
      for (let i = 0; i < 25; i++) {
        total++;
        const v = sortearQuadradinhos(c, n);
        if (!v || v.length !== n || v.reduce((a, b) => a + b, 0) !== c || v.some(x => x < 100 || x > 30000)) ruins++;
      }
    });
    return { ruins, total, inviavel: sortearQuadradinhos(1000000, 20), baixo: sortearQuadradinhos(1000, 20), faixa: faixaDeQuadradinhos(1000000),
      cents: sortearQuadradinhos(1000050, 50).filter(x => x % 100).length };
  });
  t.ok(sorteio.ruins === 0, `${sorteio.total} sorteios: a soma bate no centavo e cada quadradinho fica entre R$ 1 e R$ 300`);
  t.ok(sorteio.cents === 1, 'meta com centavos (R$ 10.000,50): os centavos vão num quadradinho só, os outros são reais inteiros');
  t.ok(sorteio.inviavel === null && sorteio.baixo === null && sorteio.faixa.min === 34, 'R$ 10.000 em 20 quadradinhos não dá (média acima de R$ 300): são pelo menos 34');

  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('meu_financeiro_tutorial_visto_v1', '1');
    localStorage.setItem(STORAGE_KEY_CONTAS, JSON.stringify([{ id: 'c1', nome: 'Itaú', temCredito: true, diaFechamento: 3, diaVencimento: 10 }, { id: 'c2', nome: 'PicPay', temCredito: false }]));
    localStorage.setItem('meu_financeiro_tipos_ativo_v1', JSON.stringify(['Tesouro Direto', 'Outros'])); });
  await t.recarregar(p);
  await p.evaluate(() => { __aba('abaInvestimentos'); abrirNovaMetaPoupanca();
    document.getElementById('nomeMetaPoup').value = 'Reserva'; document.getElementById('valorMetaPoup').value = 'R$ 10.000,00';
    document.getElementById('qtdMetaPoup').value = '20'; previaNovaMetaPoupanca(); });
  const previa20 = await p.evaluate(() => ({ txt: __texto('#previaMetaPoup'), off: document.getElementById('btnCriarMetaPoup').disabled }));
  t.ok(previa20.off && /Com 20 quadradinhos a média passa de R\$ 300 \(o teto de cada um\)\. Aumente pra pelo menos 34\./.test(previa20.txt),
    'na criação, 20 quadradinhos pra R$ 10.000: avisa e sugere pelo menos 34 (o botão espera)');
  await p.evaluate(() => { document.getElementById('qtdMetaPoup').value = '50'; previaNovaMetaPoupanca(); });
  t.ok(/Média de R\$ 200,00 por quadradinho/.test(await p.evaluate(() => __texto('#previaMetaPoup'))), 'com 50: média de R$ 200,00, e cria');
  await p.evaluate(() => criarMetaPoupanca());
  const meta = await p.evaluate(() => metasPoupanca[0]);
  t.ok(meta && meta.quadrados.length === 50 && meta.quadrados.reduce((a, b) => a + b, 0) === 1000000 && meta.total === 1000000,
    'a meta nasce com 50 quadradinhos sorteados somando R$ 10.000,00');
  t.ok(await p.evaluate(() => document.querySelectorAll('#listaMetasPoupanca .quadradinho').length === 50 && !document.getElementById('corpo-metasPoupanca').classList.contains('escondido')),
    'o card mostra a grade de quadradinhos');

  t.secao('METAS DE POUPANÇA: MARCAR É APORTE, DESMARCAR DESFAZ');
  await p.evaluate(() => abrirQuadradinho(metasPoupanca[0].id, 3));
  const janela = await p.evaluate(() => ({ titulo: __texto('#tituloQuadradinho'), texto: __texto('#textoQuadradinho'), conta: !document.getElementById('wrapContaQuadradinho').classList.contains('escondido'),
    opcoes: [...document.querySelectorAll('#contaQuadradinho option')].map(o => o.value) }));
  const v3 = meta.quadrados[3] / 100;
  t.ok(janela.titulo === 'Guardar R$ ' + v3.toFixed(2).replace('.', ',') && janela.conta && janela.opcoes.join() === 'Itaú,PicPay' && /aporte .* em Poupança/.test(janela.texto),
    'tocar num quadradinho vazio pergunta de qual conta saiu o dinheiro, antes de marcar');
  t.ok(await p.evaluate(() => !investimentos.length), 'só abrir a pergunta não cria nada');
  await p.evaluate(() => { document.getElementById('contaQuadradinho').value = 'PicPay'; confirmarQuadradinho(); });
  const marc = await p.evaluate(() => {
    const m = metasPoupanca[0]; const inv = investimentos.find(i => i.metaId === m.id);
    const l = inv && lancamentos.find(x => x.aporteId === inv.id);
    return { inv, l, saldo: saldoHojeDaConta('PicPay'), total: __texto('#totalInvestido'), tipos: tiposAtivo, marcado: document.querySelectorAll('#listaMetasPoupanca .quadradinho.marcado').length,
      sub: __texto('#listaMetasPoupanca .sub-progresso') };
  });
  t.ok(marc.inv && marc.inv.tipoAtivo === 'Poupança' && marc.inv.metaQuadrado === 3 && parseFloat(marc.inv.valor.replace(',', '.')) === v3 && marc.inv.origem === 'PicPay',
    'confirmado, vira um aporte de verdade em Poupança, no valor do quadradinho, saindo do PicPay');
  t.ok(marc.tipos.includes('Poupança'), 'sem o grupo Poupança no aparelho, ele é criado na hora');
  t.ok(marc.l && marc.l.categoria === 'Investimento' && marc.l.conta === 'PicPay' && /Aporte - meta: Reserva/.test(marc.l.descricao),
    'com a despesa "Investimento" no PicPay, como todo aporte');
  t.ok(Math.abs(marc.saldo + v3) < 0.005 && marc.total === 'R$ ' + v3.toFixed(2).replace('.', ','), 'o saldo do PicPay desce e o total investido sobe no mesmo valor');
  t.ok(marc.marcado === 1 && /1 de 50 quadradinhos/.test(marc.sub), 'e só então o quadradinho fica marcado (1 de 50)');

  await p.evaluate(() => abrirQuadradinho(metasPoupanca[0].id, 3));
  const desm = await p.evaluate(() => ({ titulo: __texto('#tituloQuadradinho'), texto: __texto('#textoQuadradinho'), conta: document.getElementById('wrapContaQuadradinho').classList.contains('escondido'), botao: __texto('#btnConfirmarQuadradinho') }));
  t.ok(/^Desmarcar R\$/.test(desm.titulo) && /vai ser desfeito junto/.test(desm.texto) && desm.conta && desm.botao === 'Desmarcar',
    'tocar num marcado pergunta se quer desmarcar, avisando que o aporte é desfeito');
  await p.evaluate(() => confirmarQuadradinho());
  const desfeito = await p.evaluate(() => ({ inv: investimentos.length, l: lancamentos.length, lix: lixeira.length, saldo: saldoHojeDaConta('PicPay'),
    marcado: document.querySelectorAll('#listaMetasPoupanca .quadradinho.marcado').length }));
  t.ok(desfeito.inv === 0 && desfeito.l === 0 && desfeito.lix === 1 && Math.abs(desfeito.saldo) < 0.005 && desfeito.marcado === 0,
    'desmarcado: o aporte sai, o lançamento vai pra lixeira, o saldo volta e o quadradinho fica vazio');
  await p.evaluate(() => restaurarDaLixeira(0));
  t.ok(await p.evaluate(() => document.querySelectorAll('#listaMetasPoupanca .quadradinho.marcado').length === 1 && investimentos.length === 1),
    'restaurar o lançamento da lixeira traz o aporte e marca o quadradinho de novo');

  t.secao('METAS DE POUPANÇA: SORTEAR DE NOVO E EXCLUIR');
  await p.evaluate(() => { const m = metasPoupanca[0]; abrirQuadradinho(m.id, 10); document.getElementById('contaQuadradinho').value = 'Itaú'; confirmarQuadradinho(); });
  const antes = await p.evaluate(() => metasPoupanca[0].quadrados.slice());
  await p.evaluate(() => sortearDeNovo(metasPoupanca[0].id));
  const depois = await p.evaluate(() => metasPoupanca[0].quadrados.slice());
  t.ok(depois[3] === antes[3] && depois[10] === antes[10], 'sortear de novo mantém os quadradinhos já marcados (o 4º e o 11º)');
  t.ok(depois.reduce((a, b) => a + b, 0) === 1000000 && depois.every(x => x >= 100 && x <= 30000) && depois.some((x, k) => x !== antes[k]),
    'e reembaralha os outros, com a soma ainda em R$ 10.000,00');
  await p.evaluate(() => excluirMetaPoupanca(metasPoupanca[0].id));
  const excl = await p.evaluate(() => ({ metas: metasPoupanca.length, inv: investimentos.length, ligados: investimentos.filter(i => i.metaId).length }));
  t.ok(excl.metas === 0 && excl.inv === 2 && excl.ligados === 0, 'excluir a meta mantém os 2 aportes na carteira (é dinheiro de verdade), só sem o vínculo');
  const ordem = await p.evaluate(() => ({ abas: abasComOrdem(), cards: chavesCardsDaAba('abaInvestimentos') }));
  t.ok(ordem.abas.includes('abaInvestimentos') && ordem.cards.join() === 'meusInvestimentos,metasPoupanca,desejos',
    'a aba Investimentos entra em "Ordem dos cards" (dá pra reordenar ou esconder Metas e Desejos)');

  t.secao('DESEJOS: FOTO NO APARELHO, GUARDAR É APORTE');
  await p.evaluate(() => abrirDesejo());
  await p.setInputFiles('#inputFotoDesejoGaleria', { name: 'desejo.png', mimeType: 'image/png', buffer: PNG });
  await p.waitForFunction(() => desejoAberto && desejoAberto.foto, null, { timeout: 5000 });
  await p.evaluate(async () => { document.getElementById('nomeDesejo').value = 'Viagem pro litoral'; document.getElementById('valorDesejo').value = 'R$ 5.000,00'; await salvarDesejo(); });
  await p.waitForFunction(() => document.querySelector('#listaDesejos img.foto-desejo'), null, { timeout: 5000 });
  const des = await p.evaluate(async () => { const d = desejos[0]; const fotos = await fotosDaChave(chaveFotoDesejo(d)); return { d, fotos: fotos.length, card: __texto('#listaDesejos') }; });
  t.ok(des.d.nome === 'Viagem pro litoral' && des.d.total === 500000 && des.d.temFoto && des.fotos === 1, 'o desejo nasce com nome, valor e a foto guardada no aparelho');
  t.ok(/Viagem pro litoral 0% ▾ R\$ 0,00 de R\$ 5\.000,00 · falta R\$ 5\.000,00/.test(des.card), 'o card mostra a barra, quanto já foi, quanto falta e o percentual');
  await p.evaluate(() => abrirGuardarDesejo(desejos[0].id));
  const guardar = await p.evaluate(() => ({ contas: [...document.querySelectorAll('#contaGuardarDesejo option')].map(o => o.value), caixinhas: [...document.querySelectorAll('#caixinhaGuardarDesejo option')].map(o => o.value) }));
  t.ok(guardar.contas.join() === 'Itaú,PicPay' && guardar.caixinhas.includes('Tesouro Direto') && guardar.caixinhas.includes('Poupança'),
    '"guardar dinheiro" pergunta de qual conta sai e em qual caixinha entra (os grupos de investimento que já existem)');
  await p.evaluate(() => { document.getElementById('valorGuardarDesejo').value = 'R$ 1.250,00'; document.getElementById('contaGuardarDesejo').value = 'PicPay';
    document.getElementById('caixinhaGuardarDesejo').value = 'Tesouro Direto'; previaGuardarDesejo(); window.__prev = __texto('#previaGuardarDesejo'); confirmarGuardarDesejo(); });
  const guardou = await p.evaluate(() => { const inv = investimentos.find(i => i.desejoId === desejos[0].id); return { inv, prev: window.__prev,
    l: inv && lancamentos.find(x => x.aporteId === inv.id), card: __texto('#listaDesejos'), saldo: saldoHojeDaConta('PicPay') }; });
  t.ok(/Depois disso: R\$ 1\.250,00 de R\$ 5\.000,00 \(25%\)/.test(guardou.prev), 'antes de confirmar, a janela mostra como fica (25%)');
  t.ok(guardou.inv && guardou.inv.tipoAtivo === 'Tesouro Direto' && guardou.inv.valor === '1250,00' && guardou.inv.origem === 'PicPay',
    'guardar vira um aporte de verdade, na caixinha escolhida (Tesouro Direto), ligado ao desejo');
  t.ok(guardou.l && guardou.l.categoria === 'Investimento' && /Aporte - desejo: Viagem pro litoral/.test(guardou.l.descricao), 'com a despesa "Investimento" na conta');
  t.ok(/25% ▾ R\$ 1\.250,00 de R\$ 5\.000,00 · falta R\$ 3\.750,00/.test(guardou.card), 'a barra do desejo anda: R$ 1.250,00 de R$ 5.000,00, falta R$ 3.750,00');
  // outro aporte na mesma caixinha, sem desejo: não conta pro desejo
  await p.evaluate(() => { registrarAporteComLancamento(300, 'Itaú', 'Tesouro Direto', obterDataBrasilia(), 'Aporte - poupança/investimento', ''); renderizarInvestimentos(); });
  t.ok(/25% ▾ R\$ 1\.250,00/.test(await p.evaluate(() => __texto('#listaDesejos'))), 'outro aporte no mesmo Tesouro Direto, sem o desejo, não entra na conta dele');

  t.secao('METAS E DESEJOS NO BACKUP');
  const bk = await p.evaluate(async () => {
    const dados = JSON.parse(await montarBackup([]).blob.text());
    const fotos = await fotosParaBackup();
    return { metas: Array.isArray(dados.metasPoupanca), desejos: dados.desejos.length, foto: fotos.some(f => f.chave === chaveFotoDesejo(desejos[0])) };
  });
  t.ok(bk.metas && bk.desejos === 1 && bk.foto, 'metas, desejos e a foto do desejo vão junto no backup');

  await p.evaluate(() => { abrirDesejo(desejos[0].id); excluirDesejo(); });
  await p.waitForTimeout(200);
  const exd = await p.evaluate(async () => ({ desejos: desejos.length, inv: investimentos.filter(i => i.tipoAtivo === 'Tesouro Direto').length, ligado: investimentos.some(i => i.desejoId),
    fotos: (await todasAsFotos()).filter(f => /^d:/.test(f.chave)).length }));
  t.ok(exd.desejos === 0 && exd.inv === 2 && !exd.ligado && exd.fotos === 0, 'excluir o desejo mantém o dinheiro guardado (o aporte fica) e apaga a foto');
});
