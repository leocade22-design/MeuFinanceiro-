# pdf.js (cópia local)

Biblioteca da Mozilla que lê o texto de arquivos PDF. O app usa só pra ler a
fatura do cartão em PDF na conciliação, **no próprio aparelho**: a fatura não
vai pra servidor nenhum.

- Versão: pdfjs-dist **3.11.174**, build `legacy` (roda em navegadores mais antigos também)
- Arquivos: `pdf.min.js` e `pdf.worker.min.js`, sem alteração
- Licença: Apache 2.0 (arquivo `LICENSE` nesta pasta)

O app só carrega estes arquivos quando alguém escolhe um PDF na conciliação.
O service worker guarda os dois num cache separado (`meu-financeiro-pdfjs-3.11.174`),
que não é apagado a cada versão nova do app — assim funciona offline sem baixar
1,5 MB de novo a cada atualização.

Ao trocar a versão: substitua os dois arquivos e mude `VERSAO_PDFJS` no `sw.js`.
