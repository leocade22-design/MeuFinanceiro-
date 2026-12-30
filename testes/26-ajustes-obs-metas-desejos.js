/* AJUSTES DE 30/12/2026 (sobre o briefing de 29/12)
   1. Observação: câmera, galeria e local numa linha só, só o ícone (cada um
      com aria-label); o local marcado vira etiqueta com ✕ e o ícone fica ativo.
   2. Voz: microfone pequeno ao lado de "Observação" no card da confirmação;
      o texto aparece ali e só é salvo no Confirmar (coberto também na 25).
   3. Cada meta abre e fecha: fechada, nome, barra e quanto foi guardado.
   4. Editar a meta: os marcados ficam, só os vazios são sorteados de novo.
   5. Cada desejo abre e fecha: fechado, nome e porcentagem.
   6. Desejo com lápis e lixeira no canto, e o valor + "Guardar" destacado.
   7. "Meus investimentos" abre e fecha: fechado, título e valor total.
   Nomes e valores fictícios. */
const { iniciar } = require('./ajuda');

iniciar('26 · ajustes de observação, metas e desejos', async t => {
  const p = await t.abrir();

  t.secao('1 · OBSERVAÇÃO: UMA LINHA DE ÍCONES');
  await p.evaluate(() => abrirModalObs());
  const icones = await p.evaluate(() => [...document.querySelectorAll('#modalObs .icones-obs button')]
    .map(b => ({ rot: b.getAttribute('aria-label'), texto: b.textContent.trim(), svg: !!b.querySelector('svg'), topo: Math.round(b.getBoundingClientRect().top) })));
  t.ok(icones.length === 3 && icones.map(i => i.rot).join('|') === 'Tirar foto|Escolher fotos da galeria|Marcar local',
    'três ícones: câmera, galeria e local, cada um com o seu rótulo pro leitor de tela');
  t.ok(icones.every(i => i.texto === '' && i.svg), 'só o desenho, sem texto na tela');
  t.ok(new Set(icones.map(i => i.topo)).size === 1, 'os três na mesma linha');
  t.ok(await p.evaluate(() => !document.querySelector('#modalObs .botoes-foto') && !/Marcar local|Tirar foto|Da galeria/.test(__texto('#modalObs .fotos-obs'))),
    'os botões grandes com texto saíram');
  await p.evaluate(() => { localForm = { lat: -23.5, lng: -46.6, precisao: 8, em: '' }; renderizarLocalDoModalObs(); atualizarLinkObs(); });
  const etiqueta = await p.evaluate(() => ({ txt: __texto('#infoLocalObs'), ativo: document.getElementById('btnMarcarLocal').classList.contains('ativo'),
    pressed: document.getElementById('btnMarcarLocal').getAttribute('aria-pressed'), abaixo: document.getElementById('infoLocalObs').getBoundingClientRect().top > document.getElementById('btnMarcarLocal').getBoundingClientRect().bottom - 1 }));
  t.ok(/📍 -23\.50000, -46\.60000/.test(etiqueta.txt) && /✕/.test(etiqueta.txt) && etiqueta.abaixo, 'com local, uma etiqueta pequena embaixo da linha, com a coordenada e o ✕');
  t.ok(etiqueta.ativo && etiqueta.pressed === 'true', 'e o ícone do local muda de estado (ativo)');
  await p.click('#infoLocalObs .tirar-local');
  t.ok(await p.evaluate(() => !localForm && document.getElementById('infoLocalObs').classList.contains('escondido') && !document.getElementById('btnMarcarLocal').classList.contains('ativo')),
    'o ✕ tira o local, e o ícone volta ao normal');
  await p.evaluate(() => fecharModal('modalObs'));

  t.secao('2 · VOZ: MICROFONE PEQUENO, EDITAR SEPARADO');
  await p.evaluate(() => interpretarFala('livraria 60 reais no pix'));
  const voz = await p.evaluate(() => ({
    grande: [...document.querySelectorAll('#modalVoz button')].some(b => /Adicionar observação/.test(b.textContent)),
    mic: document.getElementById('btnObsVoz').className, svg: !!document.querySelector('#btnObsVoz svg'),
    largura: document.getElementById('btnObsVoz').getBoundingClientRect().width
  }));
  t.ok(!voz.grande && /btn-mic-pergunta/.test(voz.mic) && voz.svg && voz.largura <= 40,
    'não tem mais o botão grande: é o mesmo microfone do lançamento, pequeno, na linha da observação');
  await p.evaluate(() => { definirObservacaoVoz('presente da semana que vem'); editarLancamentoVoz(); });
  t.ok(await p.evaluate(() => document.getElementById('observacao').value === 'Presente da semana que vem' && document.getElementById('descricao').value !== ''),
    '"Editar" continua separado: abre o formulário completo, já com a observação ditada');
  await p.evaluate(() => cancelarEdicao());

  t.secao('3 · CADA META ABRE E FECHA');
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('meu_financeiro_tutorial_visto_v1', '1');
    localStorage.setItem(STORAGE_KEY_CONTAS, JSON.stringify([{ id: 'c1', nome: 'Itaú', temCredito: true, diaFechamento: 3, diaVencimento: 10 }, { id: 'c2', nome: 'PicPay', temCredito: false }]));
    localStorage.setItem(STORAGE_KEY_METAS_POUP, JSON.stringify([
      { id: 'mV', nome: 'Viagem', total: 300000, quadrados: Array.from({ length: 20 }, () => 15000), criadaEm: '' },
      { id: 'mF', nome: 'Fundo de emergência', total: 500000, quadrados: Array.from({ length: 25 }, () => 20000), criadaEm: '' }]));
    localStorage.setItem(STORAGE_KEY_DESEJOS, JSON.stringify([{ id: 'dC', nome: 'Celular novo', total: 300000 }, { id: 'dT', nome: 'Curso', total: 100000 }]));
    localStorage.setItem(STORAGE_KEY_UI, JSON.stringify({ secao_metasPoupanca: true, secao_desejos: true }));
  });
  await t.recarregar(p);
  await p.evaluate(() => {
    __aba('abaInvestimentos');
    registrarAporteComLancamento(150, 'PicPay', garantirCaixinha('Poupança'), obterDataBrasilia(), 'Aporte - meta: Viagem', '', { metaId: 'mV', metaQuadrado: 0 });
    registrarAporteComLancamento(150, 'PicPay', 'Poupança', obterDataBrasilia(), 'Aporte - meta: Viagem', '', { metaId: 'mV', metaQuadrado: 7 });
    renderizarInvestimentos();
  });
  const fechadas = await p.evaluate(() => [...document.querySelectorAll('#listaMetasPoupanca .meta-poup')].map(el => ({
    txt: el.innerText.replace(/\s+/g, ' ').trim(), grade: !!el.querySelector('.grade-quadradinhos'), barra: !!el.querySelector('.barra-progresso') })));
  t.ok(fechadas.length === 2 && fechadas.every(m => !m.grade && m.barra), 'as metas nascem fechadas: sem a grade, com a barra');
  t.ok(/^Viagem R\$ 300,00 de R\$ 3\.000,00 ▸$/.test(fechadas[0].txt), 'fechada mostra só o nome, a barra e quanto já foi guardado: "' + fechadas[0].txt + '"');
  await p.click('#listaMetasPoupanca .meta-poup[data-meta="mV"] [data-alternar]');
  const aberta = await p.evaluate(() => { const el = document.querySelector('.meta-poup[data-meta="mV"]');
    return { q: el.querySelectorAll('.quadradinho').length, marcados: el.querySelectorAll('.quadradinho.marcado').length, editar: !!el.querySelector('[data-editar-meta]'),
      outra: !!document.querySelector('.meta-poup[data-meta="mF"] .grade-quadradinhos'), pref: uiPrefs['secao_metaPoup-mV'] }; });
  t.ok(aberta.q === 20 && aberta.marcados === 2 && aberta.editar && !aberta.outra, 'tocar abre a grade inteira só daquela meta (com o botão editar)');
  t.ok(aberta.pref === true, 'e o app lembra que ela está aberta');

  t.secao('4 · EDITAR A META: OS MARCADOS FICAM, OS VAZIOS SÃO SORTEADOS');
  await p.click('.meta-poup[data-meta="mV"] [data-editar-meta]');
  const janela = await p.evaluate(() => ({ titulo: __texto('#tituloMetaPoup'), nome: document.getElementById('nomeMetaPoup').value, valor: document.getElementById('valorMetaPoup').value,
    qtd: document.getElementById('qtdMetaPoup').value, botao: __texto('#btnCriarMetaPoup'), previa: __texto('#previaMetaPoup') }));
  t.ok(janela.titulo === 'Editar meta' && janela.nome === 'Viagem' && janela.valor === 'R$ 3.000,00' && janela.qtd === '20' && janela.botao === 'Salvar e sortear os vazios',
    'a janela abre com o nome, o valor e os quadradinhos de agora');
  t.ok(/Os 2 quadradinhos já marcados ficam como estão \(R\$ 300,00\)\. Os 18 vazios são sorteados de novo pra somar R\$ 2\.700,00/.test(janela.previa),
    'e explica: os 2 marcados ficam, os 18 vazios somam o que falta');
  const prev = v => p.evaluate(([valor, qtd]) => { document.getElementById('valorMetaPoup').value = valor; document.getElementById('qtdMetaPoup').value = String(qtd); previaNovaMetaPoupanca();
    return { txt: __texto('#previaMetaPoup'), off: document.getElementById('btnCriarMetaPoup').disabled }; }, v);
  const naoCabe = await prev(['R$ 10.000,00', 20]);
  t.ok(naoCabe.off && /Com 20 quadradinhos a média dos vazios passa de R\$ 300 \(o teto de cada um\)\. Aumente pra pelo menos 35\./.test(naoCabe.txt),
    'R$ 10.000 em 20 (2 já marcados): não cabe, sugere pelo menos 35 quadradinhos');
  const poucos = await prev(['R$ 3.000,00', 1]);
  t.ok(poucos.off && /já marcou 2 quadradinhos: a meta precisa de pelo menos 2/.test(poucos.txt), 'não dá pra ter menos quadradinhos do que os já marcados');
  const passou = await prev(['R$ 200,00', 2]);
  t.ok(passou.off && /O que já foi guardado passa da nova meta\. Aumente o valor total pra pelo menos R\$ 300,00/.test(passou.txt), 'nova meta menor que o já guardado: avisa');
  const antes = await p.evaluate(() => ({ q: metasPoupanca[0].quadrados.slice(), inv: investimentos.filter(i => i.metaId === 'mV').map(i => i.id + ':' + i.metaQuadrado) }));
  await prev(['R$ 5.000,00', 30]);
  await p.click('#btnCriarMetaPoup');
  const editada = await p.evaluate(() => { const m = metasPoupanca.find(x => x.id === 'mV'); const e = estadoDaMeta(m);
    return { total: m.total, n: m.quadrados.length, soma: m.quadrados.reduce((a, b) => a + b, 0), faixa: m.quadrados.every(c => c >= 100 && c <= 30000),
      marcados: e.marcados.map((x, k) => x ? k + ':' + m.quadrados[k] : null).filter(Boolean), aportes: investimentos.filter(i => i.metaId === 'mV').length, guardado: e.guardado }; });
  t.ok(editada.total === 500000 && editada.n === 30 && editada.soma === 500000 && editada.faixa,
    'salvo: R$ 5.000,00 em 30 quadradinhos, somando no centavo, cada um de R$ 1 a R$ 300');
  t.ok(editada.marcados.join() === '0:15000,7:15000' && editada.aportes === 2 && editada.guardado === 30000,
    'os 2 marcados continuam no mesmo lugar, com o mesmo valor e os mesmos aportes');
  // diminuir: os vazios do fim saem e o aporte acompanha o quadradinho que mudou de lugar
  await p.evaluate(() => { abrirEditarMetaPoupanca('mV'); document.getElementById('valorMetaPoup').value = 'R$ 1.000,00'; document.getElementById('qtdMetaPoup').value = '6';
    previaNovaMetaPoupanca(); criarMetaPoupanca(); });
  const menor = await p.evaluate(() => { const m = metasPoupanca.find(x => x.id === 'mV'); const e = estadoDaMeta(m);
    return { n: m.quadrados.length, soma: m.quadrados.reduce((a, b) => a + b, 0), marcados: e.n, idx: investimentos.filter(i => i.metaId === 'mV').map(i => i.metaQuadrado).sort().join() }; });
  // a ordem é mantida: o marcado que estava no 8º lugar passa pro 6º, e o aporte vai junto
  t.ok(menor.n === 6 && menor.soma === 100000 && menor.marcados === 2 && menor.idx === '0,5',
    'diminuindo pra 6: saem vazios, os 2 marcados ficam, na mesma ordem (o aporte acompanha o quadradinho)');
  t.ok(antes.inv.length === 2, '(os aportes da meta são os mesmos de antes)');

  t.secao('5 E 6 · DESEJOS: FECHADO, ABERTO, LÁPIS, LIXEIRA E GUARDAR');
  const desF = await p.evaluate(() => [...document.querySelectorAll('#listaDesejos .desejo')].map(el => el.innerText.replace(/\s+/g, ' ').trim()));
  t.ok(desF.length === 2 && desF[0] === 'Celular novo 0% ▸' && desF[1] === 'Curso 0% ▸', 'os desejos nascem fechados: só o nome e a porcentagem');
  await p.click('.desejo[data-desejo="dC"] [data-alternar]');
  const desA = await p.evaluate(() => { const el = document.querySelector('.desejo[data-desejo="dC"]');
    return { txt: el.innerText.replace(/\s+/g, ' ').trim(), icones: [...el.querySelectorAll('.btn-icone-desejo')].map(b => b.getAttribute('aria-label') + ':' + b.textContent.trim()),
      guardar: !!el.querySelector('[data-valor-desejo]') && __texto('.desejo[data-desejo="dC"] [data-guardar]'),
      cor: getComputedStyle(el.querySelector('[data-guardar]')).backgroundColor, botoesGrandes: [...el.querySelectorAll('.btn-mini')].length }; });
  t.ok(/R\$ 0,00 de R\$ 3\.000,00 · falta R\$ 3\.000,00/.test(desA.txt) && /sai de Itaú · entra em Poupança · trocar/.test(desA.txt),
    'tocar abre: barra, quanto foi e quanto falta, e de onde sai e pra onde vai');
  t.ok(desA.icones.join('|') === 'Editar Celular novo:|Excluir Celular novo:', 'editar e excluir viram ícones pequenos (lápis e lixeira), sem texto');
  t.ok(desA.guardar === 'Guardar' && desA.botoesGrandes === 0 && !/0, 0, 0, 0|transparent/.test(desA.cor), 'embaixo, só o valor e o "Guardar", com cor própria');
  await p.evaluate(() => { document.querySelector('.desejo[data-desejo="dC"] [data-valor-desejo]').value = 'R$ 450,00'; });
  await p.click('.desejo[data-desejo="dC"] [data-guardar]');
  const guardou = await p.evaluate(() => ({ inv: investimentos.find(i => i.desejoId === 'dC'), txt: __texto('.desejo[data-desejo="dC"]'), saldo: saldoHojeDaConta('Itaú') }));
  t.ok(guardou.inv && guardou.inv.valor === '450,00' && guardou.inv.origem === 'Itaú' && guardou.inv.tipoAtivo === 'Poupança' && guardou.saldo === -450,
    '"Guardar" no card: aporte de R$ 450,00 saindo do Itaú pra Poupança (o que a linha mostrava)');
  t.ok(/15%/.test(guardou.txt) && /R\$ 450,00 de R\$ 3\.000,00/.test(guardou.txt), 'a barra anda (15%) e o card continua aberto');
  await p.evaluate(() => { document.querySelector('.desejo[data-desejo="dC"] [data-valor-desejo]').value = 'R$ 100,00'; });
  await p.click('.desejo[data-desejo="dC"] [data-trocar]');
  const trocar = await p.evaluate(() => ({ aberto: !document.getElementById('modalGuardarDesejo').classList.contains('escondido'), valor: document.getElementById('valorGuardarDesejo').value }));
  t.ok(trocar.aberto && trocar.valor === 'R$ 100,00', '"trocar" abre a janela de conta e caixinha, com o valor que já estava digitado');
  await p.evaluate(() => { document.getElementById('contaGuardarDesejo').value = 'PicPay'; document.getElementById('caixinhaGuardarDesejo').value = 'Tesouro Direto'; confirmarGuardarDesejo(); });
  t.ok(await p.evaluate(() => /sai de PicPay · entra em Tesouro Direto/.test(__texto('.desejo[data-desejo="dC"]')) && investimentos.filter(i => i.desejoId === 'dC').length === 2),
    'guardado pela janela, o card passa a mostrar a conta e a caixinha escolhidas');
  await p.click('.desejo[data-desejo="dC"] [data-editar-desejo]');
  t.ok(await p.evaluate(() => !document.getElementById('modalDesejo').classList.contains('escondido') && document.getElementById('nomeDesejo').value === 'Celular novo'
    && !document.getElementById('btnExcluirDesejo')), 'o lápis abre a edição (o excluir agora mora na lixeira do card)');
  await p.evaluate(() => fecharModal('modalDesejo'));
  await p.click('.desejo[data-desejo="dC"] [data-excluir-desejo]');
  t.ok(await p.evaluate(() => !desejos.some(d => d.id === 'dC') && investimentos.filter(i => i.tipoAtivo === 'Tesouro Direto' || i.tipoAtivo === 'Poupança').length === 4 && !investimentos.some(i => i.desejoId === 'dC')),
    'a lixeira exclui o desejo (com confirmação) e o dinheiro guardado continua nos investimentos');

  t.secao('7 · "MEUS INVESTIMENTOS" ABRE E FECHA');
  const meus = await p.evaluate(() => ({ aberto: !document.getElementById('corpo-meusInvestimentos').classList.contains('escondido'),
    lista: !!document.getElementById('listaInvestimentosUnificada').children.length }));
  t.ok(meus.aberto && meus.lista, 'nasce aberto, com a lista de aportes e consórcios, como antes');
  await p.click('[data-card="meusInvestimentos"] > .card-header-toggle');
  const fechado = await p.evaluate(() => ({ corpo: document.getElementById('corpo-meusInvestimentos').classList.contains('escondido'),
    txt: __texto('[data-card="meusInvestimentos"]'), total: investimentos.reduce((s, i) => s + valorAtualDoAporte(i), 0) }));
  t.ok(fechado.corpo && fechado.txt === 'Meus investimentos ' + fmtValNode(fechado.total) + ' ▸', 'fechado: só o título e o valor total ("' + fechado.txt + '")');
  await t.recarregar(p);
  t.ok(await p.evaluate(() => document.getElementById('corpo-meusInvestimentos').classList.contains('escondido')), 'e continua fechado depois de reabrir o app');
});

function fmtValNode(v) {
  return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.');
}
