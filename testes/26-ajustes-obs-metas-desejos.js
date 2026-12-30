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
   PARTE 2 (30/12, à tarde)
   8. Meta: editar e excluir viram lápis e lixeira no canto; "sortear de
      novo" segue como botão no rodapé.
   9. Desejo: a linha do valor + Guardar + "sai de… entra em…" sai; no
      lugar, um botão só, "Incluir valor", que abre a janela (valor, conta
      e caixinha). Substitui o item 6 acima, na parte do Guardar.
  10. Local: com a busca ligada, a lista dos estabelecimentos em volta (do
      mais perto pro mais longe), pra tocar no certo; sem nenhum, a rua.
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

  t.secao('8 · META: LÁPIS E LIXEIRA NO CANTO, "SORTEAR DE NOVO" NO RODAPÉ');
  const rodape = await p.evaluate(() => { const el = document.querySelector('.meta-poup[data-meta="mV"]');
    const ic = [...el.querySelectorAll('.btn-icone-desejo')];
    const grade = el.querySelector('.grade-quadradinhos').getBoundingClientRect();
    return { icones: ic.map(b => b.getAttribute('aria-label') + ':' + b.textContent.trim() + ':' + !!b.querySelector('svg')),
      acima: ic.every(b => b.getBoundingClientRect().bottom <= grade.top),
      direita: ic.every(b => b.getBoundingClientRect().right > el.getBoundingClientRect().right - 110),
      rodape: [...el.querySelectorAll('.acoes-meta button')].map(b => b.textContent.trim()),
      mesmoDoDesejo: ic.every(b => b.className === 'btn-icone-desejo') }; });
  t.ok(rodape.icones.join('|') === 'Editar Viagem::true|Excluir Viagem::true' && rodape.mesmoDoDesejo,
    'editar e excluir viram lápis e lixeira, só o desenho (o mesmo botão dos desejos)');
  t.ok(rodape.acima && rodape.direita, 'no canto da meta, à direita, acima da grade');
  t.ok(rodape.rodape.join('|') === 'sortear de novo', 'no rodapé fica só o "sortear de novo", como antes');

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

  t.secao('5, 6 E 9 · DESEJOS: FECHADO, ABERTO, LÁPIS, LIXEIRA E "INCLUIR VALOR"');
  const desF = await p.evaluate(() => [...document.querySelectorAll('#listaDesejos .desejo')].map(el => el.innerText.replace(/\s+/g, ' ').trim()));
  t.ok(desF.length === 2 && desF[0] === 'Celular novo 0% ▸' && desF[1] === 'Curso 0% ▸', 'os desejos nascem fechados: só o nome e a porcentagem');
  await p.click('.desejo[data-desejo="dC"] [data-alternar]');
  const desA = await p.evaluate(() => { const el = document.querySelector('.desejo[data-desejo="dC"]');
    const bt = el.querySelector('[data-incluir]'); const novo = document.querySelector('[data-card="desejos"] .btn-adicionar');
    const cs = getComputedStyle(bt), cn = getComputedStyle(novo);
    return { txt: el.innerText.replace(/\s+/g, ' ').trim(), icones: [...el.querySelectorAll('.btn-icone-desejo')].map(b => b.getAttribute('aria-label') + ':' + b.textContent.trim()),
      botoes: [...el.querySelectorAll('button:not([data-alternar])')].map(b => b.textContent.trim()).filter(Boolean), campos: el.querySelectorAll('input').length,
      mesmaCor: cs.color === cn.color && cs.backgroundColor === cn.backgroundColor, menor: bt.getBoundingClientRect().height < novo.getBoundingClientRect().height
        && bt.getBoundingClientRect().width < novo.getBoundingClientRect().width }; });
  t.ok(/R\$ 0,00 de R\$ 3\.000,00 · falta R\$ 3\.000,00/.test(desA.txt), 'tocar abre: a barra, quanto foi e quanto falta (como estava)');
  t.ok(desA.icones.join('|') === 'Editar Celular novo:|Excluir Celular novo:', 'editar e excluir são ícones pequenos (lápis e lixeira), sem texto');
  t.ok(desA.campos === 0 && !/sai de|entra em|trocar|Guardar/.test(desA.txt), 'a linha do valor, do Guardar e do "sai de… entra em…" saiu');
  t.ok(desA.botoes.join('|') === 'Incluir valor', 'no lugar, um botão só: "Incluir valor" (além do lápis e da lixeira)');
  t.ok(desA.mesmaCor && desA.menor, 'verde como o "+ Novo desejo", só que menor');
  await p.click('.desejo[data-desejo="dC"] [data-incluir]');
  const janelaD = await p.evaluate(() => ({ aberto: !document.getElementById('modalGuardarDesejo').classList.contains('escondido'), titulo: __texto('#tituloGuardarDesejo'),
    valor: document.getElementById('valorGuardarDesejo').value, conta: document.getElementById('contaGuardarDesejo').value, cx: document.getElementById('caixinhaGuardarDesejo').value,
    foco: document.activeElement && document.activeElement.id, botao: __texto('#modalGuardarDesejo .btn-salvar') }));
  t.ok(janelaD.aberto && janelaD.titulo === 'Incluir valor · Celular novo' && janelaD.valor === '' && janelaD.foco === 'valorGuardarDesejo',
    'o botão abre a janela, com o cursor já no valor');
  t.ok(janelaD.conta === 'Itaú' && janelaD.cx === 'Poupança' && janelaD.botao === 'Incluir', 'nela: de qual conta sai e em qual caixinha entra (Itaú e Poupança, de início)');
  await p.evaluate(() => { document.getElementById('valorGuardarDesejo').value = 'R$ 450,00'; previaGuardarDesejo(); confirmarGuardarDesejo(); });
  const guardou = await p.evaluate(() => ({ inv: investimentos.find(i => i.desejoId === 'dC'), txt: __texto('.desejo[data-desejo="dC"]'), saldo: saldoHojeDaConta('Itaú'),
    fechou: document.getElementById('modalGuardarDesejo').classList.contains('escondido') }));
  t.ok(guardou.fechou && guardou.inv && guardou.inv.valor === '450,00' && guardou.inv.origem === 'Itaú' && guardou.inv.tipoAtivo === 'Poupança' && guardou.saldo === -450,
    'confirmando: aporte de verdade, R$ 450,00 saindo do Itaú pra Poupança');
  t.ok(/15%/.test(guardou.txt) && /R\$ 450,00 de R\$ 3\.000,00/.test(guardou.txt), 'e a barra do desejo anda (15%)');
  await p.click('.desejo[data-desejo="dC"] [data-incluir]');
  await p.evaluate(() => { document.getElementById('valorGuardarDesejo').value = 'R$ 100,00'; document.getElementById('contaGuardarDesejo').value = 'PicPay';
    document.getElementById('caixinhaGuardarDesejo').value = 'Tesouro Direto'; previaGuardarDesejo(); confirmarGuardarDesejo(); });
  await p.click('.desejo[data-desejo="dC"] [data-incluir]');
  const lembra = await p.evaluate(() => ({ conta: document.getElementById('contaGuardarDesejo').value, cx: document.getElementById('caixinhaGuardarDesejo').value,
    n: investimentos.filter(i => i.desejoId === 'dC').length }));
  t.ok(lembra.n === 2 && lembra.conta === 'PicPay' && lembra.cx === 'Tesouro Direto', 'da próxima vez, a janela já vem com a última conta e caixinha usadas nesse desejo');
  await p.evaluate(() => fecharModal('modalGuardarDesejo'));
  await p.click('.desejo[data-desejo="dC"] [data-editar-desejo]');
  t.ok(await p.evaluate(() => !document.getElementById('modalDesejo').classList.contains('escondido') && document.getElementById('nomeDesejo').value === 'Celular novo'
    && !document.getElementById('btnExcluirDesejo')), 'o lápis abre a edição (o excluir agora mora na lixeira do card)');
  await p.evaluate(() => fecharModal('modalDesejo'));
  await p.click('.desejo[data-desejo="dC"] [data-excluir-desejo]');
  t.ok(await p.evaluate(() => !desejos.some(d => d.id === 'dC') && investimentos.filter(i => i.tipoAtivo === 'Tesouro Direto' || i.tipoAtivo === 'Poupança').length === 4 && !investimentos.some(i => i.desejoId === 'dC')),
    'a lixeira exclui o desejo (com confirmação) e o dinheiro guardado continua nos investimentos');

  t.secao('10 · LOCAL: LUGARES PERTO, DO MAIS PERTO PRO MAIS LONGE');
  const ctx = p.context();
  await ctx.grantPermissions(['geolocation']);
  await ctx.setGeolocation({ latitude: -23.561414, longitude: -46.655881, accuracy: 10 });
  const fora = [];
  p.on('request', r => { if (/^https?:\/\//.test(r.url()) && !r.url().startsWith(t.BASE)) fora.push(r.method() + ' ' + r.url()); });
  let consulta = '';
  let lugares = [
    { type: 'node', lat: -23.5620, lon: -46.6563, tags: { name: 'Farmácia Modelo', amenity: 'pharmacy' } },
    { type: 'node', lat: -23.5617, lon: -46.6559, tags: { name: 'Padaria Exemplo', shop: 'bakery' } },
    { type: 'way', center: { lat: -23.5615, lon: -46.65585 }, tags: { name: 'Café da Esquina', amenity: 'cafe' } },
    { type: 'node', lat: -23.56145, lon: -46.65595, tags: { name: 'Café da Esquina', amenity: 'cafe' } },
    { type: 'node', lat: -23.5650, lon: -46.6600, tags: { name: 'Loja Longe', shop: 'clothes' } }
  ];
  await p.route('https://overpass-api.de/**', r => { consulta = decodeURIComponent((r.request().postData() || '').replace(/^data=/, ''));
    r.fulfill({ contentType: 'application/json', body: JSON.stringify({ elements: lugares }) }); });
  await p.route('https://nominatim.openstreetmap.org/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ name: '', display_name: 'Rua Exemplo, 100, Bairro Exemplo' }) }));
  await p.evaluate(() => { uiPrefs.buscarNomeLocal = true; salvarUiPrefs(); abrirModalObs(); });
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => document.querySelector('#infoLocalObs .lugares-perto'), null, { timeout: 10000 });
  const lista = await p.evaluate(() => [...document.querySelectorAll('#infoLocalObs .lugar-perto')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
  t.ok(lista.join('|') === 'Café da Esquina café · 10 m|Padaria Exemplo padaria · 30 m|Farmácia Modelo farmácia · 80 m',
    'mostra os lugares em volta, do mais perto pro mais longe, com o tipo e a distância: ' + lista.join(' / '));
  t.ok(!lista.some(l => /Loja Longe/.test(l)) && lista.filter(l => /Café da Esquina/.test(l)).length === 1, 'o que passa de 100 m fica de fora, e o mesmo nome aparece uma vez só');
  t.ok(/around:100,-23\.561414,-46\.655881/.test(consulta) && /\["shop"\]/.test(consulta) && /\["amenity"\]/.test(consulta) && /\["name"\]/.test(consulta),
    'a busca pede ao OpenStreetMap os estabelecimentos com nome num raio de 100 m');
  t.ok(fora.length === 1 && fora[0] === 'POST https://overpass-api.de/api/interpreter', 'achando lugares, nem pergunta a rua: uma conexão só, pro OpenStreetMap');
  await p.click('#infoLocalObs [data-lugar="1"]');
  const escolhido = await p.evaluate(() => ({ nome: localForm.nome, etiqueta: __texto('#infoLocalObs'), lista: !!document.querySelector('#infoLocalObs .lugares-perto') }));
  t.ok(escolhido.nome === 'Padaria Exemplo' && escolhido.etiqueta === '📍 Padaria Exemplo ✕' && !escolhido.lista, 'tocou na padaria: a etiqueta vira "Padaria Exemplo" e a lista fecha');
  await p.click('#btnMarcarLocal');
  t.ok(await p.evaluate(() => /trocar o lugar/.test(__texto('#infoLocalObs'))), 'tocando no alfinete de novo, dá pra trocar o lugar escolhido');
  await p.evaluate(() => salvarObsModal());
  // salva com o nome escolhido (o caminho de salvar o local já é testado na 25)
  await p.evaluate(() => { __lancar({ descricao: 'Pão e café', valor: 18, conta: 'PicPay', forma: 'Débito' }); });
  t.ok(await p.evaluate(() => { const l = lancamentos.find(x => x.descricao === 'Pão e café'); return !!(l && l.local && l.local.nome === 'Padaria Exemplo'); }),
    'o lançamento é salvo com o nome do lugar escolhido');
  // "nenhum destes": cai na rua
  fora.length = 0;
  await p.evaluate(() => abrirModalObs());
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => document.querySelector('#infoLocalObs .nenhum-lugar'), null, { timeout: 10000 });
  await p.click('#infoLocalObs .nenhum-lugar');
  await p.waitForFunction(() => localForm && localForm.nome, null, { timeout: 10000 });
  t.ok(await p.evaluate(() => localForm.nome === 'Rua Exemplo, 100' && !document.querySelector('#infoLocalObs .lugares-perto')), '"nenhum destes" usa o nome da rua');
  await p.click('#infoLocalObs .tirar-local');
  // nenhum lugar em volta: a rua, como antes
  lugares = [];
  fora.length = 0;
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => localForm && localForm.nome, null, { timeout: 10000 });
  t.ok(await p.evaluate(() => localForm.nome === 'Rua Exemplo, 100' && !document.querySelector('#infoLocalObs .lugares-perto')),
    'sem nenhum estabelecimento cadastrado em 100 m, fica a rua, como antes');
  t.ok(fora.length === 2 && /overpass-api\.de/.test(fora[0]) && /nominatim\.openstreetmap\.org\/reverse/.test(fora[1]), '(primeiro os lugares, depois a rua)');
  // serviço fora do ar: a rua também
  await p.unroute('https://overpass-api.de/**');
  await p.route('https://overpass-api.de/**', r => r.fulfill({ status: 504, body: '' }));
  await p.click('#infoLocalObs .tirar-local');
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => localForm && localForm.nome, null, { timeout: 10000 });
  t.ok(await p.evaluate(() => localForm.nome === 'Rua Exemplo, 100'), 'se a busca dos lugares falhar (serviço fora), também fica a rua');
  await p.evaluate(() => { fecharModal('modalObs'); uiPrefs.buscarNomeLocal = false; salvarUiPrefs(); });
  // desligada: nada
  fora.length = 0;
  await p.evaluate(() => abrirModalObs());
  await p.click('#infoLocalObs .tirar-local').catch(() => {});
  await p.click('#btnMarcarLocal');
  await p.waitForFunction(() => localForm, null, { timeout: 10000 });
  await p.waitForTimeout(300);
  t.ok(fora.length === 0 && await p.evaluate(() => !localForm.nome && !document.querySelector('#infoLocalObs .lugares-perto')),
    'com a busca desligada (o padrão), nada sai do aparelho: fica só a coordenada');
  await p.evaluate(() => fecharModal('modalObs'));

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
