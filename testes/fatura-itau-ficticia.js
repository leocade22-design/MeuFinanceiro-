/* FATURA DO ITAÚ FICTÍCIA, EM PDF
   A fatura real que serviu de modelo tem dados pessoais e não entra no
   repositório. Esta reproduz o LAYOUT dela, com nomes e valores inventados:
   a primeira página com o resumo (total, encargos, vencimento, emissão) e a
   segunda com os lançamentos em DUAS colunas, nas mesmas seções e na mesma
   ordem do Itaú — pagamento, compras e saques, internacionais (com o repasse
   de IOF numa linha sem data), produtos e serviços e as parcelas das
   próximas faturas, que não entram. Também tem as manias do PDF real: o
   número da parcela solto no meio da linha ("03/10", que parece uma data),
   data e estabelecimento num pedaço só, a linha de categoria e cidade embaixo
   de cada compra e o valor negativo do cancelamento.

   O PDF sai do próprio Chromium (page.pdf), na hora do teste.

   A conta: compras 830,42 + internacionais 118,18 + IOF 4,14 + produtos −10,00
   + encargos 3,10 = 945,84, que é o "Total desta fatura". Fatura de outubro de
   2026 de um cartão que fecha dia 3 e vence dia 10. */

const COMPRAS_ESQ = [
  ['05/09', 'MERCADO EXEMPLO', '', '300,00', 'alimentação . SAO PAULO'],
  ['09/09', 'FARMACIA MODELO', '', '54,95', 'saúde . SAO PAULO'],
  ['12/09', 'PRESENTES LTDA', '', '66,66', 'diversos . SAO PAULO'],
  ['20/05', 'LOJA X', '03/10', '150,00', 'vestuário . SAO PAULO'],
  ['18/09', 'ASSINATURA NOVA', '', '19,90', 'serviços . SAO PAULO'],
  ['22/09', 'CANCELAMENTO DE COMPRA', '', '-12,74', 'diversos . SAO PAULO']
];
const COMPRAS_DIR = [
  ['25/09', 'POSTO EXEMPLO', '', '120,00', 'veículos . SAO PAULO'],
  ['28/09', 'PADARIA DO BAIRRO', '', '23,45', 'alimentação . SAO PAULO'],
  ['30/09', 'UBER *TRIP', '', '18,30', 'transporte . SAO PAULO'],
  ['01/10', 'LIVRARIA CENTRAL', '', '89,90', 'educação . SAO PAULO']
];

function linhaCompra([data, desc, parcela, valor, cat], juntarData) {
  // juntarData: data e estabelecimento no mesmo pedaço de texto, como o Itaú faz às vezes
  const ini = juntarData
    ? `<span class="d" style="width:auto">${data} ${desc}</span>`
    : `<span class="d">${data}</span><span class="e">${desc}</span>`;
  return `<div class="l">${ini}${parcela ? `<span class="p">${parcela}</span>` : ''}<span class="v">${valor}</span></div>`
    + `<div class="c">${cat}</div>`;
}

function htmlDaFatura(opcoes = {}) {
  const banco = opcoes.banco || 'Itaú';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; margin: 0; color: #111; }
    .pg { width: 210mm; height: 297mm; position: relative; page-break-after: always; overflow: hidden; }
    .pg:last-child { page-break-after: auto; }
    .topo { position: absolute; left: 14mm; top: 12mm; font-size: 14pt; font-weight: bold; }
    .res { position: absolute; left: 14mm; top: 30mm; width: 90mm; }
    .res div { display: flex; justify-content: space-between; margin-bottom: 3mm; }
    .col { position: absolute; top: 20mm; width: 84mm; }
    .col.esq { left: 14mm; } .col.dir { left: 110mm; }
    .t { font-weight: bold; margin: 4mm 0 2mm; }
    .l { position: relative; height: 4.2mm; }
    .l span { position: absolute; top: 0; white-space: nowrap; }
    .d { left: 0; width: 12mm; } .e { left: 16mm; } .p { left: 56mm; } .v { right: 0; }
    .c { font-size: 7pt; color: #666; margin: 0 0 1.6mm 16mm; }
  </style></head><body>
  <div class="pg">
    <div class="topo">${banco} Cartões · Fatura do cartão</div>
    <div class="res">
      <div><span>Titular</span><span>TITULAR EXEMPLO</span></div>
      <div><span>Vencimento: 10/10/2026</span><span>Emissão: 03/10/2026</span></div>
      <div><span>Total desta fatura</span><span>R$ 945,84</span></div>
      <div><span>Total da fatura anterior</span><span>1.500,00</span></div>
      <div><span>Pagamentos efetuados</span><span>-1.500,00</span></div>
      <div><span>Lançamentos atuais</span><span>942,74</span></div>
      <div><span>Encargos (Financiamento + moratório)</span><span>3,10</span></div>
    </div>
  </div>
  <div class="pg">
    <div class="col esq">
      <div class="t">Pagamentos efetuados</div>
      <div class="l"><span class="d">15/09</span><span class="e">PAGAMENTO EFETUADO</span><span class="v">-1.500,00</span></div>
      <div class="t">Lançamentos: compras e saques</div>
      ${COMPRAS_ESQ.map(c => linhaCompra(c)).join('')}
    </div>
    <div class="col dir">
      ${COMPRAS_DIR.map(c => linhaCompra(c)).join('')}
      <div class="t">Lançamentos internacionais</div>
      ${linhaCompra(['24/09', 'SHOPIFY* 123456DUBLI', '', '118,18', 'USD 22,00 . DUBLIN'], true)}
      <div class="l"><span class="d" style="width:auto">Repasse de IOF em R$</span><span class="v">4,14</span></div>
      <div class="t">Lançamentos: produtos e serviços</div>
      ${linhaCompra(['26/09', 'ESTORNO TARIFA', '', '-10,00', 'tarifa'])}
      <div class="t">Compras parceladas - próximas faturas</div>
      ${linhaCompra(['20/05', 'LOJA X', '04/10', '150,00', 'vestuário'])}
      ${linhaCompra(['20/05', 'LOJA X', '05/10', '150,00', 'vestuário'])}
      <div class="t">Limites de crédito</div>
      <div class="l"><span class="d" style="width:auto">Limite total</span><span class="v">5.000,00</span></div>
    </div>
  </div>
  </body></html>`;
}

// Gera o PDF com o Chromium do teste e devolve o caminho do arquivo. `contexto`
// é qualquer coisa com newPage(): o contexto do teste ou o próprio navegador
async function gerarPdf(contexto, destino, opcoes = {}) {
  const pagina = await contexto.newPage();
  await pagina.setContent(opcoes.html || htmlDaFatura(opcoes));
  await pagina.pdf({ path: destino, format: 'A4', printBackground: true });
  await pagina.close();
  return destino;
}

module.exports = { htmlDaFatura, gerarPdf, TOTAL: 945.84 };
