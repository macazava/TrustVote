/* View · área do eleitor, separador "Recibos" */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml, dateTime, volta } = TV.format;
  const { head, campo } = TV.blocks;
  const v = (TV.voterView = TV.voterView || {});

  // ===== Recibos =====
  const titulo = (r) => escapeHtml(r.eleicao_titulo || `Eleição #${r.eleicao_id}`);

  // Página: os documentos do eleitor, um por voto depositado
  const receiptsPage = () => `
    ${head("COMPROVATIVOS DE VOTO", "Os meus recibos", "Os documentos que provam a sua participação, sem revelar a escolha.")}
    <div class="receipts-layout">
      <div class="receipts-main" data-receipts></div>
    </div>`;

  const noReceipts = () =>
    `<article class="dash-card">${TV.ui.empty("Ainda não existem recibos", "O recibo é emitido quando deposita um voto.", { label: "Ver eleições", go: "elections" })}</article>`;

  // Resumo por cima da lista: quantos documentos há e onde estão guardados
  const receiptsSummary = (nRecibos, nComprovativos) => `
    <div class="receipts-summary">
      <span>${TV.icon("inbox")} <b>${nRecibos}</b> ${nRecibos === 1 ? "recibo" : "recibos"} neste dispositivo</span>
      ${nComprovativos ? `<span>${TV.icon("circle-check")} <b>${nComprovativos}</b> ${nComprovativos === 1 ? "comprovativo" : "comprovativos"} de participação</span>` : ""}
    </div>`;

  // Votou, mas o recibo não está neste navegador (o servidor nunca guarda recibos):
  // mostra o comprovativo de participação que o servidor conhece — eleição, volta e data, sem a escolha
  const participationCard = (c, i) => `
    <article class="dash-card receipt-doc is-proof">
      <header class="receipt-doc-head">
        <span class="receipt-doc-icon">${TV.icon("circle-check")}</span>
        <div><small>COMPROVATIVO DE PARTICIPAÇÃO</small><h2>${titulo(c)}</h2></div>
        <span class="status-pill"><i></i> VOTO REGISTADO</span>
      </header>
      <dl class="receipt-doc-data">
        ${campo("Volta", volta(c.ronda))}
        ${campo("Data do voto", c.data ? dateTime(c.data) : "—")}
        ${campo("Escolha", "Não incluída")}
      </dl>
      <p class="receipt-doc-note">${TV.icon("info")} Confirma que votou nesta eleição, mas não indica em quem.</p>
      <footer class="receipt-doc-actions">
        <button class="button button-primary" type="button" data-proof="${i}">${TV.icon("download")} Descarregar comprovativo (PDF)</button>
      </footer>
    </article>`;

  const receiptCard = (r, i) => `
    <article class="dash-card receipt-doc">
      <header class="receipt-doc-head">
        <span class="receipt-doc-icon">${TV.icon("shield-check")}</span>
        <div><small>RECIBO DE VOTO</small><h2>${titulo(r)}</h2></div>
        <span class="status-pill status-plain"><i></i> DEPOSITADO</span>
      </header>
      <dl class="receipt-doc-data">
        ${campo("Volta", volta(r.ronda))}
        ${campo("Data do voto", dateTime(r.data))}
        ${campo("Escolha", "Não incluída")}
      </dl>
      <div class="receipt-doc-code">
        <div><small>CÓDIGO DO RECIBO</small><b>${escapeHtml(r.recibo)}</b></div>
        <button class="icon-button" type="button" data-copy="${escapeHtml(r.recibo)}" aria-label="Copiar código" title="Copiar código">${TV.icon("copy")}</button>
      </div>
      <footer class="receipt-doc-actions">
        <button class="button button-outline" type="button" data-download="${i}">${TV.icon("download")} Descarregar recibo (PDF)</button>
      </footer>
    </article>`;

  // O recibo descarregado é um PDF (js/views/recibo-pdf.js)
  Object.assign(v, { receiptsPage, noReceipts, receiptsSummary, participationCard, receiptCard });
})();
