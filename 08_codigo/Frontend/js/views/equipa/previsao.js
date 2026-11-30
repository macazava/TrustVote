/* View · área da equipa, separador "Previsão": cartão da previsão de votos por IA.
   Os números vêm de GET /ia/previsao-proxima e são apenas para uso interno da equipa. */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { escapeHtml, number, percent } = TV.format;
  const { head, cardHead } = TV.blocks;

  // previsao segue o formato de app/schemas/previsao.py
  function previsaoCard(previsao) {
    if (!previsao) return "";

    if (!previsao.disponivel) {
      return `
        <article class="dash-card">
          ${cardHead("PREVISÃO IA", "Estimativa para a próxima eleição")}
          <div class="empty-box">${escapeHtml(previsao.aviso || "Previsão indisponível de momento.")}</div>
        </article>`;
    }

    const max = Math.max(1, ...previsao.previsoes.map((p) => p.percentagem_prevista));
    const meta = `<div class="row-actions">
      ${previsao.erro_medio_abs != null ? `<span class="model-tag">Erro médio (MAE): ${number(previsao.erro_medio_abs)} p.p.</span>` : ""}
      <span class="model-tag">${number(previsao.eleicoes_analisadas)} eleições analisadas</span>
    </div>`;

    return `
      <article class="dash-card">
        ${cardHead("PREVISÃO IA", "Estimativa para a próxima eleição", meta)}
        ${previsao.eleicao_base_titulo ? `<p class="muted">Projeção baseada nas listas de "${escapeHtml(previsao.eleicao_base_titulo)}" (uso interno da equipa).</p>` : ""}
        ${previsao.aviso ? `<p class="notice">${TV.icon("circle-alert")} ${escapeHtml(previsao.aviso)}</p>` : ""}
        <div class="bar-chart" role="img" aria-label="Previsão de percentagem de votos por lista">
          ${previsao.previsoes
            .map(
              (p) => `
              <div class="bar-chart-row" title="${escapeHtml(`${p.lista}: ${percent(p.percentagem_prevista)}`)}">
                <span class="bar-chart-label"><b>${escapeHtml(p.lista)}</b></span>
                <span class="bar-chart-track"><i style="width:${(p.percentagem_prevista / max) * 100}%"></i></span>
                <span class="bar-chart-value"><b>${percent(p.percentagem_prevista)}</b>${p.percentagem_anterior != null ? `<small>anterior: ${percent(p.percentagem_anterior)}</small>` : ""}</span>
              </div>`
            )
            .join("")}
        </div>
      </article>`;
  }

  // Página do separador: título + cartão (o aviso de "indisponível" vem já dentro do cartão)
  const previsaoPage = (previsao) => `
    ${head("ANÁLISE", "Previsão IA", "Estimativa da percentagem de votos por lista na próxima eleição. Apenas para uso interno da equipa.")}
    ${previsaoCard(previsao)}`;

  Object.assign((TV.teamView = TV.teamView || {}), { previsaoPage });
})();
